// B1279: the town's utilities (public/utility-rules.js, utilities.js, street-utilities.js): how much each kind of house
// gets, the parts keeping clear of windows, doors, the house number, posters and tags, the gas pipe's run, the flat
// roofs' units, the LOD of thin parts, the street cabinets' and transformer houses' places, and that it is all the same
// in every game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {UTIL,PAINTS,AMOUNTS,utilityKind,amountsOf,farOf,goneAt,keepClear,fits,pipeSpots,gasRoute,meterSpot,acSpots,
  balconyColumns,southern,dishAxes,roofLayout,alongLine,cabinetAt,roomFor,CABINET,SUBSTATION,yardSpots,scan} from '../public/utility-rules.js'
import {STRIP_WINDOWS,RANGES,openings} from '../public/facade-kits-rules.js'
import {look,plan,seedOf,STRIP} from '../public/housing-rules.js'
import {facades} from '../public/facades.js'
import {cabinet,substation} from '../public/street-utilities.js'
import {padsOf} from '../public/contact-pads-rules.js'
import {wallSpots} from '../public/decal-rules.js'
import {piers} from '../public/posters-rules.js'

const rect=(w,d,x=0,z=0)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]
const typed=(type,line,h,more={})=>({...look(type,seedOf(line[0])),...plan(line),front:s=>s.nz<0?0:10,...more})
const pen=new Proxy({},{get:(o,k)=>k==='canvas'?{}:()=>({addColorStop(){}})})
function recorder(){
  const frames=[],boxes=[]
  return {frames,boxes,places:[],wall:[],house(){},
    frame(x,y,z,n,w,h,kit,colour,opts={}){frames.push({x,y,z,n,w,h,kit,colour,opts});return true},
    slab(x,y,z,n,w,h,d,colour,opts={}){boxes.push({x,y,z,n,w,h,d,colour,opts});return true},
    solid(c,X,Y,Z,w,h,d,colour,opts={}){boxes.push({x:c[0],y:c[1],z:c[2],X,Y,Z,w,h,d,colour,opts,solid:true});return true}}
}
function draw(line,h,house,address){
  globalThis.document??={createElement:()=>({getContext:()=>pen,width:0,height:0})}
  const k=recorder()
  facades(k).add(line,0,h,address,[],undefined,undefined,house)
  return k
}
// The utilities' own parts (their colours; the B960 kits share only the concrete).
const ours=new Set(Object.entries(PAINTS).filter(([k])=>k!=='concrete'&&k!=='white').map(([,v])=>v))
const parts=(k,paint)=>k.boxes.filter(b=>b.colour===PAINTS[paint])

test('B1279 how much each kind of house gets: few on the Old Town and wooden houses, more on blocks and commercial ones',()=>{
  assert.equal(utilityKind({type:'panel9'}),'panel')
  assert.equal(utilityKind({type:'woodhouse'}),'wood')
  assert.equal(utilityKind({style:4}),'office')
  assert.equal(utilityKind({style:12}),'works')
  assert.equal(utilityKind({style:1,shop:true}),'shop')
  assert.equal(utilityKind({style:10}),'old')
  assert.equal(utilityKind({style:16}),'none')
  assert.equal(utilityKind({style:12,tag:'service'}),'substation','a building=service is a transformer house')
  const weight=k=>{const a=AMOUNTS[k];return (a.pipes||0)+(a.gas||0)+10*(a.ac||0)+5*(a.dish||0)+(a.meter||0)+Object.values(a.roof||{}).reduce((s,v)=>s+v,0)}
  for(const few of ['old','wood','farm'])for(const more of ['panel','block','newbuild','office','shop','flats'])assert.ok(weight(few)<weight(more),few+' < '+more)
  // Satellite dishes only on the blocks with balconies, gas on the older houses, roof units on the commercial ones.
  assert.ok(AMOUNTS.panel.dish&&AMOUNTS.block.dish&&!AMOUNTS.office.dish&&!AMOUNTS.old.dish)
  assert.ok(AMOUNTS.block.gas&&AMOUNTS.tallinn.gas&&!AMOUNTS.newbuild.gas&&!AMOUNTS.office.gas)
  assert.ok(AMOUNTS.office.roof.hvac>AMOUNTS.shop.roof.hvac&&!AMOUNTS.panel.roof.hvac)
  assert.ok(AMOUNTS.newbuild.ac>AMOUNTS.block.ac&&AMOUNTS.shop.ac>AMOUNTS.house.ac,'more air conditioners on new and commercial houses')
  assert.deepEqual(amountsOf({style:16}),{})
})

test('B1279 thin parts go before they shimmer: about 1.5 px at 1080 lines, never past the kits\' range',()=>{
  // A 12 cm downpipe goes at about 75 m, an 8 cm gas pipe nearer, anything 20 cm or more keeps the full range.
  assert.ok(goneAt(UTIL.pipe.w)>60&&goneAt(UTIL.pipe.w)<90)
  assert.ok(goneAt(UTIL.gas.w)<goneAt(UTIL.pipe.w))
  assert.equal(farOf(.2),1);assert.equal(farOf(1),1)
  assert.ok(Math.abs(RANGES[0]/farOf(UTIL.pipe.w)-goneAt(UTIL.pipe.w))<1e-9)
  for(const s of [.03,.06,.1,.15])assert.ok(farOf(s)>1&&farOf(s)<=RANGES[0]/goneAt(s)+1e-9)
  // Every part a drawn house gets carries a far of 1 or more (or none: the kits' own range).
  const line=rect(60,12),k=draw(line,14,typed('khrushchovka',line,14))
  for(const b of k.boxes.filter(b=>ours.has(b.colour)))assert.ok(b.opts.far===undefined||b.opts.far>=1,b.colour)
  // The thin ones get theirs: the downpipes themselves and the gas pipe; the funnels are big enough.
  const pipes=parts(k,'galvanised').filter(b=>b.w===UTIL.pipe.w)
  assert.ok(pipes.length>=8&&pipes.every(b=>b.opts.far>1))
  assert.ok(parts(k,'gas').filter(b=>b.h===UTIL.gas.w||b.w===UTIL.gas.w).every(b=>b.opts.far>1))
})

test('B1279 the wall\'s places to keep clear: windows with their frames, doors, balconies, the house number, poster piers',()=>{
  const storeys=[{low:0,high:2.8,strip:STRIP.panel9,bays:10},{low:2.8,high:5.6,strip:STRIP.panel9,bays:10}]
  const r=keepClear(33,{storeys,doors:[{u:16.5,w:2.8,top:9}],columns:[{u:5,w:1.5,low:2.55,high:6}]})
  // Every window of each storey is in it, a little wider than its frame.
  for(const s of storeys)for(const o of openings(STRIP_WINDOWS,s.strip,33,s.bays,s.low,s.high)){
    assert.ok(!fits(r,o.u-.01,o.u+.01,o.y+.1,o.y+.2),'window at '+o.u)
    assert.ok(!fits(r,o.u-o.w/2-.04,o.u-o.w/2,o.y+.1,o.y+.2),'its frame')
  }
  assert.ok(!fits(r,16.4,16.6,0,1),'the door');assert.ok(fits(r,16.4,16.6,0,1,'door'),'a run may pass a door')
  assert.ok(!fits(r,4.9,5.1,3,3.1),'a balcony column');assert.ok(!fits(r,16.4,16.6,2,2.1,'door'),'the house number')
  // Between two windows the wall is clear; a works' or office wall's glass is not.
  assert.ok(fits(r,3.2,3.4,1,1.5))
  assert.ok(!fits(keepClear(20,{storeys:[{low:0,high:3.3,strip:4,bays:6}]}),5,5.2,1,1.2))
  // On a general house the piers between the ground-floor windows (posters-rules.js piers) stay free up to 2.6 m.
  const p=piers(20,0),g=keepClear(20,{storeys:[{low:0,high:3.35,strip:0,bays:6}],style:0,plate:false})
  assert.ok(p.length)
  for(const q of p){assert.ok(!fits(g,q.at-.05,q.at+.05,1.5,2.4),'poster pier '+q.at);assert.ok(fits(g,q.at-.05,q.at+.05,2.95,3.05))}
})

test('B1279 downpipes at the corners, nudged off the windows, one more every so many metres on a works wall',()=>{
  const storeys=h=>Array.from({length:3},(_,j)=>({low:j*h,high:(j+1)*h,strip:STRIP.panel9,bays:10}))
  const r=keepClear(33,{storeys:storeys(2.8)}),u=pipeSpots(33,r,8.4)
  assert.deepEqual(u,[UTIL.pipe.corner,33-UTIL.pipe.corner])
  // Strip 12's ribbon windows come close to the corner: the pipe goes in to the first clear place.
  const works=Array.from({length:2},(_,j)=>({low:j*4,high:(j+1)*4,strip:12,bays:12}))
  const w=keepClear(40,{storeys:works,plate:false}),pw=pipeSpots(40,w,8,14)
  assert.ok(pw.length>=3,'corners and between: '+pw)
  for(const v of pw)assert.ok(fits(w,v-UTIL.pipe.w/2,v+UTIL.pipe.w/2,0,8),'clear all the way up at '+v)
  // On a wall all glass only the very corners.
  assert.ok(pipeSpots(20,keepClear(20,{storeys:[{low:0,high:3.3,strip:26,bays:6}]}),3.3).every(u=>u<.4||u>19.6))
  assert.equal(scan(10,1,u=>u>2),2.05);assert.equal(scan(10,-1,u=>u<7),6.95);assert.equal(scan(10,1,()=>false),null)
})

test('B1279 the gas pipe: from a riser with its box up over the doors\' canopies and the house number, along to the doors',()=>{
  // A khrushchovka's yard wall: 60 m, five storeys, three stairwells.
  const storeys=Array.from({length:5},(_,j)=>({low:j*2.75,high:(j+1)*2.75,strip:STRIP.brick5,bays:18}))
  const doors=[{u:10,w:2.6,top:14.5},{u:30,w:2.6,top:14.5},{u:50,w:2.6,top:14.5}]
  const rects=keepClear(60,{storeys,doors}),g=gasRoute(60,rects,doors)
  assert.ok(g,'a route')
  assert.ok(g.y>=UTIL.gas.low&&g.y<=UTIL.gas.high,'over the number plate and posters, under the first floor: '+g.y)
  assert.ok(g.riser<4,'the riser at the start: '+g.riser)
  assert.equal(g.valves.length,3,'a valve before each door')
  for(const [a,b] of g.segments){
    assert.ok(fits(rects,a,b,g.y-.05,g.y+.05,'door'),'the run crosses no window')
    for(const d of doors)assert.ok(b<=d.u-d.w/2||a>=d.u+d.w/2,'it stops at each stairwell and goes on past it')
  }
  assert.ok(Math.abs(g.end-(50-1.5))<.01,'it ends at the last door')
  // The same every time; the far end when asked; none on a short wall or where windows fill the band.
  assert.deepEqual(gasRoute(60,rects,doors),g)
  assert.ok(gasRoute(60,rects,doors,1).riser>56)
  assert.equal(gasRoute(3,[],[]),null)
  assert.equal(gasRoute(20,[[0,20,2,4.5,'window']],[]),null)
  // With no door the run goes to near the middle and into the house.
  const plainRun=gasRoute(20,keepClear(20,{storeys:[{low:0,high:3.35,strip:0,bays:6},{low:3.35,high:6.7,strip:0,bays:6}]}),[])
  assert.ok(plainRun&&plainRun.end>6&&plainRun.end<12,'to the middle: '+plainRun?.end)
  // The meter cabinet keeps off the riser, at the other end.
  const m=meterSpot(60,rects,g.riser)
  assert.ok(m!=null&&m>50,'meter at the far end: '+m)
  assert.ok(Math.abs(meterSpot(60,rects,58)-m)>1||m<10)
})

test('B1279 air conditioners only above the ground floor, between the windows; dishes on balconies facing south',()=>{
  const storeys=Array.from({length:5},(_,j)=>({low:j*2.8,high:(j+1)*2.8,strip:STRIP.panel9,bays:10}))
  const r=keepClear(33,{storeys}),all=acSpots(33,r,storeys,1)
  assert.ok(all.length>=20,'every pier of every upper floor at share 1: '+all.length)
  for(const q of all){
    assert.ok(q.j>=1&&q.y>2.8,'not at street level')
    assert.ok(fits(r,q.u-UTIL.ac.w/2,q.u+UTIL.ac.w/2,q.y-UTIL.ac.h/2,q.y+UTIL.ac.h/2))
  }
  const some=acSpots(33,r,storeys,.1)
  assert.ok(some.length<all.length/3);assert.deepEqual(acSpots(33,r,storeys,.1),some)
  assert.deepEqual(acSpots(33,r,storeys,0),[])
  // The panel block's columns as facades.js extras() draws them.
  const c=balconyColumns(90,{every:3,width:3})
  assert.ok(c.length>=8&&c.every(q=>(q.k-1)%3===0&&q.w<=1.5))
  assert.ok(southern([0,1])&&southern([1,0])&&!southern([0,-1])&&!southern([.6,-.8]))
  // The dish looks south and up, its two axes in its face.
  const {X,Y,Z}=dishAxes()
  assert.ok(Z[2]>.9&&Z[1]>.2)
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
  assert.ok(Math.abs(dot(X,Z))<1e-9&&Math.abs(dot(Y,Z))<1e-9&&Math.abs(dot(X,Y))<1e-9)
})

test('B1279 drawn houses: every part off the windows, the same every time, dishes only facing south',()=>{
  for(const [type,w,d,h,more] of [['panel9',90,12,28],['khrushchovka',60,12,14],['tallinnamaja',18,10,9],['functionalist',30,12,13],['newbuild',40,18,19]]){
    for(const line of [rect(w,d),rect(w,d).reverse()]){
      const k=draw(line,h,typed(type,line,h,more)),again=draw(line,h,typed(type,line,h,more))
      assert.deepEqual(k.boxes,again.boxes,type+' the same every time')
      // A wall part of ours does not cover a window frame on its wall.
      const flat=k.boxes.filter(b=>!b.solid&&ours.has(b.colour)&&b.y<h-1)
      for(const b of flat)for(const f of k.frames){
        if(f.n[0]!==b.n[0]||f.n[1]!==b.n[1])continue
        const t=[b.n[1],-b.n[0]],along=(f.x-b.x)*t[0]+(f.z-b.z)*t[1],off=Math.abs((f.x-b.x)*b.n[0]+(f.z-b.z)*b.n[1])
        if(off>.05)continue
        const overlap=Math.abs(along)<(f.w+b.w)/2-.02&&Math.abs(f.y-b.y)<(f.h+b.h)/2-.02
        assert.ok(!overlap,type+': '+b.colour+' over a '+f.kit+' frame at '+[b.x,b.y,b.z].map(v=>v.toFixed(2)))
      }
    }
  }
  const line=rect(90,12),south=draw(line,28,typed('panel9',line,28,{front:s=>s.nz>0?0:10}))
  const dishes=parts(south,'dish')
  assert.ok(dishes.length>=4,'a panel block has dishes: '+dishes.length/2)
  assert.ok(dishes.every(b=>b.z>12),'on its south side only, not the north')
  const north=draw(line,28,typed('panel9',line,28,{front:s=>s.nz<0?0:10}))
  assert.ok(parts(north,'dish').every(b=>b.z>12))
  // A block along the north-south line has them on both its long walls.
  const across=[[0,0],[12,0],[12,90],[0,90],[0,0]],side=draw(across,28,typed('panel9',across,28,{front:s=>s.nx<0?0:10}))
  assert.ok(parts(side,'dish').some(b=>b.x<0)&&parts(side,'dish').some(b=>b.x>12))
})

test('B1279 a house\'s parts by kind: pipes, the gas pipe and meter on a khrushchovka, roof units on an office, little in the Old Town',()=>{
  const kh=rect(60,12),k=draw(kh,14,typed('khrushchovka',kh,14))
  assert.ok(parts(k,'galvanised').length>=8,'downpipes')
  assert.ok(parts(k,'gas').length>=4&&parts(k,'valve').length>=2,'the gas pipe with valves')
  assert.ok(parts(k,'gas').every(b=>b.z>11.9||b.y<UTIL.gas.low+.2),'on the yard side with the doors')
  assert.equal(parts(k,'meter').length,1)
  assert.ok(parts(k,'mast').length>=1,'a TV mast on the roof')
  // Street-level parts give way to shop fronts (facade-kits.js finish keeps them off kept spots).
  for(const b of [...parts(k,'gasBox'),...parts(k,'meter')])assert.ok(b.opts.low)
  // An office: units, a tray and a mast on its roof; none of the wall parts.
  const office=draw(rect(40,20),30,null,[5,5,'X','1','office',''])
  assert.ok(parts(office,'hvac').length>=2&&parts(office,'tray').length>=1&&parts(office,'mast').length===1)
  for(const b of parts(office,'hvac'))assert.ok(b.x>1&&b.x<39&&b.z>1&&b.z<19&&b.y>30,'on the roof, in from its edge')
  assert.equal(parts(office,'gas').length+parts(office,'galvanised').length+parts(office,'dish').length,0)
  // A mapped transformer house: a steel door and its sign.
  const sub=draw(rect(5,4),3.5,null,[5,5,'X','','service',''])
  assert.equal(parts(sub,'sign').length,1);assert.equal(parts(sub,'door').length,1)
  // A church gets nothing.
  const church=draw(rect(30,14),14,null,[5,5,'X','1','church',''])
  assert.equal(church.boxes.filter(b=>ours.has(b.colour)).length,0)
})

test('B1279 the flat roof\'s layout: units on the roof clear of its edge, vents and lift rooms, the same every time',()=>{
  const box={lo:-20,hi:20,vlo:-9,vhi:9},inside=(u,v)=>Math.abs(u)<=20&&Math.abs(v)<=9
  const ok=(u,v,hu,hv)=>[[1,1],[1,-1],[-1,1],[-1,-1]].every(([a,b])=>inside(u+a*(hu+1.1),v+b*(hv+1.1)))
  const taken=[[-3,3,-2,2]],q=roofLayout(box,ok,taken,40*18,AMOUNTS.office.roof,7)
  assert.deepEqual(roofLayout(box,ok,taken,40*18,AMOUNTS.office.roof,7),q)
  const units=q.filter(p=>p.kind==='hvac')
  assert.ok(units.length>=2&&units.length<=6,'units: '+units.length)
  assert.equal(q.filter(p=>p.kind==='mast').length,1);assert.equal(q.filter(p=>p.kind==='tray').length,1)
  for(const p of q){
    const hu=(p.w||.5)/2,hv=(p.d||.5)/2
    assert.ok(Math.abs(p.u)+hu<=20-1&&Math.abs(p.v)+hv<=9-1,'in from the edge: '+p.kind)
    assert.ok(!(Math.abs(p.u)<3+hu&&Math.abs(p.v)<2+hv),'clear of the lift room: '+p.kind)
  }
  for(let i=0;i<q.length;i++)for(let j=i+1;j<q.length;j++){
    const a=q[i],b=q[j]
    assert.ok(Math.abs(a.u-b.u)>=((a.w||1)+(b.w||1))/2||Math.abs(a.v-b.v)>=((a.d||1)+(b.d||1))/2,'apart: '+a.kind+' '+b.kind)
  }
  // A panel block's roof only its TV masts; a small roof takes nothing big.
  assert.deepEqual(roofLayout(box,ok,[],720,AMOUNTS.panel.roof,3).map(p=>p.kind),['mast','mast'])
  assert.equal(roofLayout({lo:-3,hi:3,vlo:-3,vhi:3},()=>false,[],36,AMOUNTS.office.roof,1).length,0)
})

test('B1279 street cabinets: at the pavement\'s back edge facing the street, spaced, only where there is room to walk',()=>{
  const line=[[0,0],[100,0]],spots=alongLine(line,CABINET.step,5)
  assert.deepEqual(spots.map(p=>p.at),[5,5+CABINET.step,5+2*CABINET.step])
  assert.ok(spots.every(p=>p.z===0&&p.tx===1))
  // Across a bend the spots go on round it.
  assert.deepEqual(alongLine([[0,0],[10,0],[10,10]],4).map(p=>[p.x,p.z]),[[0,0],[4,0],[8,0],[10,2],[10,6],[10,10]])
  const W=3,q=cabinetAt(spots[0],8,W,1)
  // Its back a little in from the pavement's outer edge (8 m street: 4 + 3), its front to the street.
  const back=Math.abs(q.z)+q.d/2
  assert.ok(Math.abs(back-(4+W-CABINET.inset))<1e-9)
  assert.ok(q.nz*Math.sign(q.z)<0,'faces the street')
  assert.ok(Math.abs(q.a-Math.atan2(q.nx,q.nz))<1e-9)
  assert.ok(roomFor(3)&&!roomFor(1.8)&&!roomFor(2))
  // Grey ones mostly, a share green; by place, the same every time.
  let green=0
  for(let i=0;i<400;i++)if(cabinetAt({x:i*7.3,z:i*1.1,tx:1,tz:0},8,3,1).green)green++
  assert.ok(green>60&&green<180,'green ones: '+green)
  // Drawn into the kits whole (far 0, no flattening), with its pad's size.
  const k=recorder()
  cabinet(k,q,0)
  assert.ok(k.boxes.length>=4)
  assert.ok(k.boxes.filter(b=>b.w>.3).every(b=>b.opts.far===0))
  assert.ok(k.boxes.every(b=>b.y<q.h+.3))
})

test('B1279 transformer houses: in the yard behind a block, facing it; drawn whole, padded, solid',()=>{
  const spots=yardSpots([30,12],[0,1],60)
  assert.ok(spots.length===SUBSTATION.yard.length*SUBSTATION.along.length)
  for(const p of spots){
    assert.ok(p.z-12>=SUBSTATION.yard[0]-1e-9&&p.z-12<=SUBSTATION.yard.at(-1)+1e-9,'behind the back wall')
    assert.deepEqual([p.nx,p.nz],[-0,-1])
  }
  assert.equal(yardSpots([5,0],[0,1],6).length,SUBSTATION.yard.length,'a short wall: only straight behind it')
  const k=recorder()
  substation(k,{x:0,z:0,nx:0,nz:1,y:1})
  assert.ok(k.boxes.length>=10)
  assert.ok(k.boxes.some(b=>b.colour===PAINTS.sign)&&k.boxes.some(b=>b.colour===PAINTS.door))
  const body=k.boxes.find(b=>b.colour===PAINTS.silicate||b.colour===PAINTS.brick)
  assert.ok(body&&body.w===SUBSTATION.w&&body.opts.far===0)
  // Its pad and a cabinet's are boxes of their own kinds.
  const pads=padsOf([],[],[],[{x:0,z:0,w:1.1,d:.4,a:.3,kind:'cabinet'},{x:5,z:5,w:4.5,d:3.3,a:0,kind:'substation'}])
  assert.equal(pads.length,2);assert.ok(pads.every(p=>!p.round&&p.dark>0))
})

test('B1279 tags keep off the wall parts: the wall\'s keep is asked with the tag\'s height',()=>{
  const asked=[]
  const walls=[{x0:5000,z0:5000,x1:5060,z1:5000,nx:0,nz:-1,base:0,top:6,kind:'garage',windows:false,piers:null}]
  const world={tags:()=>['tallinn','pohja'],house:()=>false,street:()=>false,marked:()=>false,zebra:()=>false,water:()=>false,deck:()=>false}
  wallSpots(walls,world,{keep:(x,z,w,y,h)=>{asked.push([x,z,w,y,h]);return true}})
  assert.ok(asked.length>0)
  for(const [,,w,y,h] of asked)assert.ok(w>0&&y>0&&h>0)
})
