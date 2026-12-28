// B1529: the rooms of the places stand inside their houses in the city (interior-rules.js, interiors.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {data} from '../server/geo.mjs'
import {inside} from '../public/city.js'
import {frontageFor} from '../public/places.js'
import {frameOf,zone,depth,floorOf,fits,level,plan,cutOf,overlaps,front,samples,covers,budget,room,door,facade,behind,hurried} from '../public/interior-rules.js'

const near=(a,b,e=1e-6)=>Math.abs(a-b)<e
// A house as a rectangle x0..x1, z0..z1, top metres high.
const rect=(x0,x1,z0,z1,top=12)=>({line:[[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]],top})

test('the budget builds the nearest rooms within 40 m, keeps them to 55 m and never more than three',()=>{
  assert.deepEqual([budget.live,budget.drop,budget.most,budget.perTick],[40,55,3,1])
  const me={x:0,z:0},door=(id,d,ok=true)=>({id,x:d,z:0,ok})
  // Nothing near: nothing built, everything let go.
  assert.deepEqual(plan([door('a',80),door('b',41)],me,new Set(['a'])),{build:[],drop:['a']})
  // One new room a check, the nearest first; the one that does not fit is never built.
  assert.deepEqual(plan([door('a',30),door('b',10),door('c',5,false)],me,new Set()),{build:['b'],drop:[]})
  // Hysteresis: built at 39 m, it stays at 50 m; not yet built, the same door at 50 m is not built.
  assert.deepEqual(plan([door('a',50)],me,new Set(['a'])),{build:[],drop:[]})
  assert.deepEqual(plan([door('a',50)],me,new Set()),{build:[],drop:[]})
  assert.deepEqual(plan([door('a',56)],me,new Set(['a'])),{build:[],drop:['a']})
  // A fourth, nearer door takes the place of the farthest of three.
  const r=plan([door('a',10),door('b',20),door('c',30),door('d',5)],me,new Set(['a','b','c']))
  assert.deepEqual(r,{build:['d'],drop:['c']})
  // The room the player is in stays, even with three nearer doors about.
  assert.deepEqual(plan([door('a',10),door('b',12),door('c',16),door('d',5)],me,new Set(['a','b','c']),'c'),{build:['d'],drop:['b']})
  assert.deepEqual(plan([door('a',70)],me,new Set(['a']),'a'),{build:[],drop:[]})
  // Never more than three, wherever they are.
  for(let k=0;k<200;k++){
    const doors=Array.from({length:8},(_,i)=>door('d'+i,((k*37+i*53)%90)))
    const live=new Set(doors.filter((_,i)=>(k>>i)&1).map(q=>q.id))
    const {build,drop}=plan(doors,me,live)
    const after=new Set([...live].filter(id=>!drop.includes(id)).concat(build))
    assert.ok(after.size<=budget.most)
    for(const id of after){const q=doors.find(o=>o.id===id);assert.ok(Math.hypot(q.x,q.z)<budget.drop)}
  }
})

test('the room stands behind the door: facade 1.1 m in, front wall 5 cm behind it, the room deeper',()=>{
  for(const a of [0,.7,Math.PI/2,-2.4]){
    const d={x:120,z:-40,a},f=frameOf(d),nx=Math.sin(a),nz=Math.cos(a)
    // The door point is behind+... in front of the frame's origin, along the outward normal.
    const o=f.world(0,behind)
    assert.ok(near(o.x,d.x,1e-9)&&near(o.z,d.z,1e-9))
    const face=f.world(0,facade)
    assert.ok(near(face.x,d.x-1.1*nx,1e-9)&&near(face.z,d.z-1.1*nz,1e-9))
    // Room-local +z points out to the street.
    const out=f.world(0,facade+1)
    assert.ok(near(out.x-face.x,nx,1e-9)&&near(out.z-face.z,nz,1e-9))
    assert.equal(zone(f,f.world(0,0).x,f.world(0,0).z),'room')
    assert.equal(zone(f,f.world(0,facade+.6).x,f.world(0,facade+.6).z),'door')
    assert.equal(zone(f,f.world(3,facade+.6).x,f.world(3,facade+.6).z),'')
    assert.equal(zone(f,f.world(0,facade+door.strip+.1).x,f.world(0,facade+door.strip+.1).z),'')
    assert.equal(zone(f,d.x,d.z),'door')
    // The light eases in through the door and is full inside.
    const at=(x,z)=>{const q=f.world(x,z);return depth(f,q.x,q.z)}
    assert.equal(at(0,0),1);assert.ok(near(at(0,facade+door.strip),0,1e-9));assert.equal(at(4,facade+.5),0)
    assert.ok(at(0,facade+.3)>0&&at(0,facade+.3)<1)
    // The floor: the room's level inside, a ramp from the street at the outer end of the strip.
    const street=()=>10.2,y0=10.5,fl=(x,z)=>{const q=f.world(x,z);return floorOf(f,y0,q.x,q.z,street)}
    assert.equal(fl(0,-5),y0);assert.equal(fl(0,facade-.01),y0)
    assert.ok(near(fl(0,facade),y0,1e-9)&&near(fl(0,facade+door.strip-1e-9),10.2,1e-6))
    assert.equal(fl(5,facade+.5),undefined)
    // The cut in the facade: on the facade, along it, as wide as the opening.
    const c=cutOf(f,9,13)
    assert.ok(near(c.x,face.x,1e-9)&&near(c.z,face.z,1e-9))
    assert.ok(near(c.ax*nx+c.az*nz,0,1e-9)&&near(Math.hypot(c.ax,c.az),1,1e-9))
    assert.equal(c.half,door.half)
  }
})

test('a room fits a house as large, or houses standing together, and not a smaller, low or open one',()=>{
  // A door on the south side (+z out) of a house 0..20 x -20..0: the facade is z=0.
  const d={x:10,z:1.1,a:0},f=frameOf(d)
  const r=fits(f,[rect(0,20,-20,0)])
  assert.deepEqual(r,{ok:true,h:7,houses:[0]})
  // Lower houses give a lower room, down to 4.4 m.
  assert.equal(fits(f,[rect(0,20,-20,0,6)]).h,5.65)
  assert.equal(fits(f,[rect(0,20,-20,0,4.6)]).ok,false)
  // Too narrow or too shallow.
  assert.equal(fits(f,[rect(4,16,-20,0)]).ok,false)
  assert.equal(fits(f,[rect(0,20,-12,0)]).ok,false)
  // Two houses wall to wall hide it together; the lower sets the height.
  assert.deepEqual(fits(f,[rect(0,10,-20,0),rect(10,20,-20,0,8),rect(40,50,0,10)]),{ok:true,h:7,houses:[0,1]})
  // A gap of 0.3 m between them, where the street could be seen, is not covered.
  assert.equal(fits(f,[rect(0,9.85,-20,0),rect(10.15,20,-20,0)]).ok,false)
  // A courtyard in the middle.
  const yard={...rect(0,20,-20,0),holes:[[[8,-12],[12,-12],[12,-8],[8,-8],[8,-12]]]}
  assert.equal(fits(f,[yard]).ok,false)
  // Every sample of a room that fits is under a house.
  for(const q of samples(f))assert.ok(covers(rect(0,20,-20,0),q.x,q.z))
  // Two places in one house: rooms that would meet are told apart from those that do not.
  const south=frameOf({x:10,z:1.1,a:0})
  assert.equal(overlaps(south,frameOf({x:10,z:-34.1,a:Math.PI})),false) // back to back in a house 35 m deep
  assert.equal(overlaps(south,frameOf({x:10,z:-21.1,a:Math.PI})),true) // the house only 22 m deep
  assert.equal(overlaps(south,frameOf({x:26,z:1.1,a:0})),false) // side by side on one street, 16 m apart
  assert.equal(overlaps(south,frameOf({x:22,z:1.1,a:0})),true)
  assert.equal(overlaps(south,frameOf({x:-1.1,z:-8,a:-Math.PI/2})),true) // round the corner, into the same rooms
  // The floor's level: over the highest ground, unless too uneven or too far from the street.
  assert.equal(level(f,()=>3,3),3.03)
  assert.equal(level(f,(x,z)=>3+(z<-10?.3:0),3),3.33)
  assert.equal(level(f,(x,z)=>3+(z<-10?2:0),3),null)
  assert.equal(level(f,()=>3,2),null)
})

test('on the map: a room that fits stands under the houses behind its own door on the street side',async()=>{
  let doors=0,fit=0
  const cpu=process.cpuUsage()
  for(const [i,j] of [[1,1],[1,2],[2,1],[2,2],[2,3],[3,2]]){
    const {places}=await data('tile',i,j),blocks=[]
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const b of (await data('tile',i+u,j+v))?.blocks||[]){
      const xs=b.line.map(q=>q[0]),zs=b.line.map(q=>q[1])
      blocks.push({...b,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)})
    }
    for(const place of places){
      const d=frontageFor(place,blocks,inside)
      if(!d)continue
      doors++
      const f=frameOf(d),r=fits(f,blocks.map(b=>({line:b.line,holes:b.holes,top:b.h})))
      if(!r.ok)continue
      fit++
      // The door is on the street side: its point and a step further out are under no house.
      for(const k of [0,.6])assert.ok(!blocks.some(b=>inside(b,d.x+k*Math.sin(d.a),d.z+k*Math.cos(d.a),0)),place.name+' door outside')
      // The facade point is on the outline of one of the houses the room stands in.
      const face=f.world(0,facade),host=r.houses.map(i=>blocks[i])
      assert.ok(host.some(b=>b.line.some(([x,z],k)=>{
        if(!k)return false
        const [u,v]=b.line[k-1],dx=x-u,dz=z-v,t=Math.max(0,Math.min(1,((face.x-u)*dx+(face.z-v)*dz)/(dx*dx+dz*dz)))
        return Math.hypot(u+dx*t-face.x,v+dz*t-face.z)<.05
      })),place.name+' facade')
      // Every point of its floor, and the four corners of its walls, under those houses, none of them lower than the room.
      for(const q of [...samples(f,.5),f.world(-room.half,room.back),f.world(room.half,room.back),f.world(-room.half,room.front),f.world(room.half,room.front)])
        assert.ok(host.some(b=>covers(b,q.x,q.z)),place.name+' covered')
      for(const q of samples(f,.5))assert.ok(Math.max(...host.filter(b=>covers(b,q.x,q.z)).map(b=>b.h))>=r.h+room.clear-1e-9,place.name+" under the roofs")
      assert.ok(r.h>=room.low&&r.h<=room.tall)
    }
  }
  assert.ok(doors>40,'doors '+doors)
  // Here 16 of 78 doors; over central Tallinn (tiles -6..6) 133 of 343 get their room in the house.
  assert.ok(fit/doors>.15,'fit '+fit+'/'+doors)
  // CPU time, not the clock: beside other work on the machine the clock ran past 20 s though nothing had got slower.
  const {user}=process.cpuUsage(cpu);assert.ok(user<4e7,(user/1e6).toFixed(1)+' s of CPU')
})

// Walks from (x,z) heading the world way (dx,dz) as movement.js does (axis by axis, a step undone when it ends within
// 0.32 m of a wall that stands above the knees), with the houses under the room giving way in its zone (rides.js).
function walk(f,blocks,houses,h,x,z,dx,dz,steps=400){
  const room=front(f,0,h),path=[]
  for(let i=0;i<steps;i++){
    const at=zone(f,x,z),walls=at?blocks.filter(b=>!houses.includes(b)).concat(room):blocks
    for(const axis of ['x','z']){
      const d=(axis==='x'?dx:dz)*.08
      if(axis==='x')x+=d;else z+=d
      if(walls.some(b=>b.h>.32&&inside(b,x,z,.32))){if(axis==='x')x-=d;else z-=d}
    }
    path.push({x,z,at})
  }
  return path
}

test('the doorway lines up with the house wall it is in, and one walks through it and nowhere else',async()=>{
  let n=0
  for(const [i,j] of [[1,1],[2,2],[2,3]]){
    const {places}=await data('tile',i,j),blocks=[]
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const b of (await data('tile',i+u,j+v))?.blocks||[]){
      const xs=b.line.map(q=>q[0]),zs=b.line.map(q=>q[1])
      blocks.push({...b,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)})
    }
    for(const place of places){
      const d=frontageFor(place,blocks,inside)
      if(!d)continue
      const f=frameOf(d),r=fits(f,blocks.map(b=>({line:b.line,holes:b.holes,top:b.h})))
      if(!r.ok)continue
      const houses=r.houses.map(k=>blocks[k]),nx=Math.sin(d.a),nz=Math.cos(d.a)
      // The cut lies on a wall of those houses, along it, and the opening's middle is the door's.
      const c=cutOf(f,-1,3)
      const wall=houses.flatMap(b=>b.line.slice(1).map((q,k)=>[b.line[k],q])).find(([[u,v],[x,z]])=>{
        const dx=x-u,dz=z-v,t=((c.x-u)*dx+(c.z-v)*dz)/(dx*dx+dz*dz)
        return t>=0&&t<=1&&Math.hypot(u+dx*t-c.x,v+dz*t-c.z)<.02
      })
      assert.ok(wall,place.name+': the cut is on a house wall')
      const [[u,v],[x,z]]=wall,len=Math.hypot(x-u,z-v)
      assert.ok(Math.abs(((x-u)*c.az-(z-v)*c.ax)/len)<1e-6,place.name+': the cut runs along the wall')
      assert.ok(near(c.x,d.x-1.1*nx,1e-9)&&near(c.z,d.z-1.1*nz,1e-9))
      // The cut is as wide as the opening the solids leave: half .8, the front wall from .8 on.
      const wing=front(f,0,r.h)[0]
      assert.ok(near(Math.abs((wing.x-c.x)*c.ax+(wing.z-c.z)*c.az)-wing.w/2,door.half,1e-6))
      const start=(side,out)=>({x:d.x+out*nx+side*c.ax,z:d.z+out*nz+side*c.az})
      if(blocks.some(b=>inside(b,start(0,3).x,start(0,3).z,.4)))continue
      n++
      // Straight at it, a little off the middle, and slanting in by 15° aimed at the opening: all go in, past the
      // front wall, to the room.
      for(const [side,turn] of [[0,0],[.3,0],[-.35,0],[0,.26],[.2,-.26]]){
        const dx=-nx*Math.cos(turn)+c.ax*Math.sin(turn),dz=-nz*Math.cos(turn)+c.az*Math.sin(turn)
        const s={x:c.x+side*c.ax-dx*4.1,z:c.z+side*c.az-dz*4.1}
        if(blocks.some(b=>inside(b,s.x,s.z,.4)))continue
        const path=walk(f,blocks,houses,r.h,s.x,s.z,dx,dz,200),end=f.local(path.at(-1).x,path.at(-1).z)
        assert.ok(end.z<2,place.name+' side '+side+' turn '+turn+': got to '+end.z.toFixed(2))
        assert.deepEqual([...new Set(path.map(q=>q.at))].filter(Boolean),['door','room'])
      }
      // Beside the door the facade stops the walk.
      for(const side of [-2.5,2.5]){
        const s=start(side,3)
        if(blocks.some(b=>inside(b,s.x,s.z,.4)))continue
        const path=walk(f,blocks,houses,r.h,s.x,s.z,-nx,-nz,80),end=f.local(path.at(-1).x,path.at(-1).z)
        assert.ok(end.z>facade+.3,place.name+' beside the door stopped at '+end.z.toFixed(2))
      }
    }
  }
  assert.ok(n>=5,'doors walked through '+n)
})

test('the city gives way to the room only at its door, and E at a door with its room built is not offered',()=>{
  const src=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8')
  assert.match(src('rides.js'),/if\(G\.indoor&&!w\.game\)G\.walls=G\.walls\.filter\(b=>!G\.indoor\.houses\.has\(b\)\)\.concat\(G\.indoor\.solids\)/)
  assert.match(src('prompts.js'),/onPrompt\(170,\(\)=>G\.venueDoor&&!G\.venueDoor\.live&&/)
  assert.match(src('game.js'),/G\.indoor\?\.floor\(x,z\)\?\?town\.height\(x,z,y\)/)
  // The room is built and let go through the budget, and walls are cut only for the live rooms.
  const s=src('interiors.js')
  assert.match(s,/const r=plan\(doors,p,new Set\(live\.keys\(\)\),G\.indoor\?\.door\)/)
  assert.match(s,/setCuts\(list\.map\(r=>r\.cut\)\)/)
  assert.doesNotMatch(s,/[^.a-z]enter\(|\.warp\(|arrivalFade|from .\.\/rooms\.js/)
})

test('a room begun is built with the place measured then, though a new tile takes the door\'s own away (B1982)',()=>{
  const src=readFileSync(new URL('../public/interiors.js',import.meta.url),'utf8'),from=src.indexOf('function* build(d,seam)'),body=src.slice(from,src.indexOf('\nfunction ',from+20))
  assert.ok(from>0&&body.length>1000)
  assert.doesNotMatch(body,/d\.seam/,'its first step may come pictures later')
  assert.match(src,/making=build\(d,d\.seam\)/)
})

test('passing by in a car, a tram or a taxi no shop is made; standing or walking it is (B1982)',()=>{
  const past=hurried()
  assert.equal(past(0,0,1000),false,'the first look')
  assert.equal(past(4,0,1250),true,'16 m/s')
  assert.equal(past(4,0,1251),true,'the same moment again')
  assert.equal(past(5,0,1500),false,'4 m/s')
  assert.equal(past(5,900,9000),false,'after a long pause')
})
