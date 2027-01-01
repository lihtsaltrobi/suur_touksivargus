// B1409, B2155: the shopping centres one walks through (mall-rules.js, malls.js), each by the same rules: every unit, stair,
// lift and door is reached on foot, nobody falls or gets stuck, and a floor costs what it may.
import {test as run} from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {fakeCanvas} from './helpers/canvas.mjs'
import '../public/art.js' // before there is a document: the figures' model is not loaded then
import {malls} from '../public/malls.js'
import {plan,yOf,levelOf,numberAt,floorAt,linkAt,along,rise,open,onFloor,within,roomAt,inLift,doorAt,rails,reach,spotIn,strollAt,directory,plain,DEPTH,HOP,RAIL,TALL} from '../public/mall-rules.js'
import {layout} from '../public/shop-room-rules.js'
import {inside} from '../public/shapes.js'
import {validBench,heading} from '../public/bench-rules.js'

// What each centre has: its floors, its street doors, how many shops at least, its data file.
const has={
  'keskus-viru':{floors:[-1,0,1,2,3],doors:['estonia','laikmaa','laikmaa-all','narva','tammsaare'],shops:150,file:'viru'},
  'keskus-ylemiste':{floors:[0,1],doors:['ida','laane','louna','pohja'],shops:150,file:'ulemiste'},
  'keskus-kristiine':{floors:[0,1],doors:['endla','tulika'],shops:100,file:'kristiine'},
  'keskus-solaris':{floors:[-2,-1,0,1,2,3,4],doors:['estonia-pst','kagu','vabaduse'],shops:75,file:'solaris'},
  'keskus-nautica':{floors:[0,1],doors:['ahtri','sadam'],shops:45,file:'nautica'},
  'keskus-magistrali':{floors:[-1,0,1],doors:['mag-all','mag-laas','mag-louna'],shops:50,file:'magistrali'},
  'keskus-rocca':{floors:[1,2],doors:['rocca-ida','rocca-laas','rocca-pea'],shops:120,file:'rocca'},
  'keskus-t1':{floors:[1,2,3,4],doors:['t1-ida','t1-laas','t1-louna','t1-pea'],shops:150,file:'t1'},
}
run('no two doors of the centres have one id',()=>{const ids=malls.flatMap(m=>m.doors.map(d=>d.id));assert.equal(new Set(ids).size,ids.length)})
for(const data of malls){
const test=(name,f)=>run(data.name+': '+name,f),own=has[data.id]
const m=plan(data),start=d=>({n:d.level,x:d.inside.x,z:d.inside.z}),all=reach(m,start(m.doors[0]))
const ends=k=>{const {l}=along(k,...k.foot),dx=(k.top[0]-k.foot[0])/l,dz=(k.top[1]-k.foot[1])/l;return {l,dx,dz}}

test('it has its floors with shops, its street doors and the ways between the floors',()=>{
  assert.deepEqual(m.levels.map(l=>l.n),own.floors)
  assert.deepEqual(m.doors.map(d=>d.id).sort(),own.doors)
  for(let i=1;i<m.levels.length;i++){
    const up=m.links.filter(k=>k.from===m.levels[i-1].n&&k.to===m.levels[i].n)
    assert.ok(up.some(k=>k.way===1)&&up.some(k=>k.way===-1),'an escalator each way to '+m.levels[i].n)
  }
  assert.ok(m.levels.flatMap(l=>l.rooms).length>=3)
  assert.ok(m.levels.flatMap(l=>l.units).filter(u=>u.name).length>own.shops)
  assert.ok(statSync(new URL('../public/'+own.file+'-mall-data.js',import.meta.url)).size<16000,'the data stays small')
})
test('every shop front, till, mirror, bench, door, stair and the lift is reached on foot from the first door',()=>{
  for(const l of m.levels){
    const g=all.get(l.n)
    for(const u of l.units){
      if(u.name)assert.ok(g.near(u.x+u.nx*.9,u.z+u.nz*.9,.6),l.n+' '+u.name)
      if(u.kind!=='room')continue
      const y=layout(u.shop,u.size)
      for(const b of [y.till,y.mirror])if(b){const q=spotIn(u,b);assert.ok(g.near(q.x,q.z,.7),u.name);assert.equal(roomAt(l,q.x,q.z),u)}
    }
    for(const t of l.things||[])assert.ok(open(l,t.x,t.z)&&g.near(t.x,t.z,1.9),l.n+' '+t.t+' '+t.x+','+t.z)
    assert.ok(g.has(m.lift.x,m.lift.z)&&g.near(m.lift.x+2.4,m.lift.z,.3),'the lift on '+l.n)
    // Nothing walkable is cut off (a spot or two in a corner behind the racks of a slanting shop is no place to be shut in).
    const cut=[];for(let i=0;i<g.free.length;i++)if(g.free[i]&&!g.seen[i])cut.push([g.x0+i%g.w*.3,g.z0+Math.floor(i/g.w)*.3].map(v=>v.toFixed(1)).join())
    assert.ok(cut.length<3,'closed off on '+l.n+': '+cut.slice(0,9).join(' '))
  }
  for(const k of m.links){const {dx,dz}=ends(k);assert.ok(all.get(k.from).near(k.foot[0]-dx*.6,k.foot[1]-dz*.6,.4)&&all.get(k.to).near(k.top[0]+dx*.6,k.top[1]+dz*.6,.4))}
})
test('from every door each floor and every other door is reached by the escalators alone, and by the lift alone',()=>{
  for(const d of m.doors)for(const how of [{lift:false,stairs:false},{lift:true,stairs:false}]){
    const links=how.lift?[]:m.links,g=reach({...m,links},start(d),{...how,step:.4})
    for(const l of m.levels)assert.ok(g.get(l.n).near(m.lift.x+2.4,m.lift.z,.5),d.id+' to '+l.n)
    for(const o of m.doors)assert.ok(g.get(o.level).near(o.inside.x,o.inside.z,.5),d.id+' to '+o.id)
  }
})
test('shop units keep to their own ground: none over another, over the walkable floor or narrower than a front',()=>{
  // A room's walls and a shallow unit's corners from its front to its back.
  const quad=u=>u.kind==='room'?[[-u.size.half,7.6],[u.size.half,7.6],[u.size.half,u.size.back],[-u.size.half,u.size.back]].map(([x,z])=>{const q=u.f.world(x,z);return [q.x,q.z]}):
    [[-u.w/2,-.05],[u.w/2,-.05],[u.w/2-u.t1,-DEPTH],[-u.w/2+u.t0,-DEPTH]].map(([x,z])=>[u.x+x*u.nz+z*u.nx,u.z-x*u.nx+z*u.nz])
  for(const l of m.levels){
    const shops=l.units.filter(u=>!plain.includes(u.kind)&&u.kind!=='door'),quads=shops.map(quad)
    shops.forEach((u,i)=>{
      const [a,b,c,d]=quads[i]
      assert.ok(u.w>=2.4&&u.w<=30,l.n+' '+u.name+' '+u.w)
      let over=0,floor=0,n=0
      for(let s=.06;s<1;s+=.11)for(let t=.08;t<1;t+=.14){
        const x=(a[0]*(1-s)+b[0]*s)*(1-t)+(d[0]*(1-s)+c[0]*s)*t,z=(a[1]*(1-s)+b[1]*s)*(1-t)+(d[1]*(1-s)+c[1]*s)*t;n++
        if(open(l,x,z))floor++
        if(quads.some((q,j)=>j!==i&&within(q,x,z)))over++
      }
      assert.equal(floor,0,l.n+' '+u.name+' on the floor');assert.ok(over<=n*.02,l.n+' '+u.name+' over a neighbour '+over+'/'+n)
    })
  }
})
test('the floor under one: that of the level everywhere, a slope on the stairs, never a hole',()=>{
  for(const l of m.levels){
    const g=all.get(l.n),y=yOf(m,l.n)
    assert.equal(numberAt(m,y+.09),l.n);assert.equal(numberAt(m,y+HOP),l.n)
    for(let k=0;k<g.seen.length;k+=3)if(g.seen[k]){
      const x=g.x0+k%g.w*.3,z=g.z0+Math.floor(k/g.w)*.3
      if(!linkAt(m,x,z,y+.09))assert.equal(floorAt(m,x,z,y+.09),y)
    }
  }
  // Out in the walls, over the wells or far below there is a floor too.
  for(const [x,z,y] of [[500,500,3],[9,3,14],[9,3,30],[0,0,-40]])assert.ok(Number.isFinite(floorAt(m,x,z,y))&&floorAt(m,x,z,y)>=0)
  for(const k of m.links){
    const {l,dx,dz}=ends(k),y0=yOf(m,k.from);let y=y0
    for(let s=0;s<=1;s+=.02){
      const x=k.foot[0]+dx*s*l,z=k.foot[1]+dz*s*l,f=floorAt(m,x,z,y+.09)
      assert.ok(f>=y-1e-9&&f-y<.3,'no step on the way up');assert.equal(linkAt(m,x,z,y+.09)===null,false);y=f
      // And down again from above.
      assert.ok(Math.abs(floorAt(m,x,z,f+.09)-f)<1e-9)
    }
    assert.ok(Math.abs(y-yOf(m,k.to))<1e-9);assert.equal(rise(m,0),0);assert.equal(rise(m,1),m.h)
    assert.ok(m.h/l<.62,'no steeper than an escalator')
  }
})
test('a well is railed all round but where a stair comes up, and the stairs have sides',()=>{
  for(const l of m.levels)for(const v of l.voids||[]){
    const list=rails(m,l,v),around=2*(v[2]-v[0]+v[3]-v[1]),railed=list.reduce((s,e)=>s+Math.hypot(e[2]-e[0],e[3]-e[1]),0)
    const edge=(p,k)=>p[0]>=v[0]-.06&&p[0]<=v[2]+.06&&p[1]>=v[1]-.06&&p[1]<=v[3]+.06&&(Math.abs(p[0]-v[0])<.06||Math.abs(p[0]-v[2])<.06||Math.abs(p[1]-v[1])<.06||Math.abs(p[1]-v[3])<.06)?k.w:0
    const gaps=m.links.reduce((s,k)=>s+(k.to===l.n?edge(k.top,k):k.from===l.n?edge(k.foot,k):0),0)
    assert.ok(Math.abs(railed+gaps-around)<.3,l.n+' '+railed+'+'+gaps+' of '+around)
  }
  assert.ok(RAIL>HOP,'no jump goes over a railing')
  for(const k of m.links)for(const n of [k.from,k.to]){
    const {l,dx,dz}=ends(k)
    for(const s of [.2,.5,.8])for(const side of [-1,1]){
      const c=side*(k.w/2+.09),x=k.foot[0]+dx*s*l-dz*c,z=k.foot[1]+dz*s*l+dx*c,b=levelOf(m,n).solids.find(b=>b.roofAt&&inside(b,x,z,0))
      assert.ok(b&&b.roofAt(x,z)>=yOf(m,k.from)+rise(m,s)+RAIL-.01)
    }
  }
})
test('the lift stops at each floor, open towards the hall only, and holds nobody in a wall',()=>{
  const {x,z,w}=m.lift
  for(const l of m.levels){
    assert.ok(open(l,x,z)&&inLift(m,x,z));assert.ok(!l.solids.some(b=>inside(b,x,z,.32)))
    assert.ok(!l.solids.some(b=>inside(b,x+w/2,z,.32)),'its door on '+l.n)
    for(const [u,v] of [[-w/2,0],[0,m.lift.d/2],[0,-m.lift.d/2]])assert.ok(l.solids.some(b=>inside(b,x+u,z+v,0)))
    assert.equal(linkAt(m,x,z,yOf(m,l.n)+.09),null)
  }
})
test('one goes out by walking into a door and comes in clear of it',()=>{
  for(const d of m.doors){
    assert.equal(doorAt(m,d.level,d.x+d.nx*.7,d.z+d.nz*.7)?.id,d.id)
    assert.equal(doorAt(m,d.level,d.inside.x,d.inside.z),null)
    const a=d.inside.a;assert.ok(-Math.sin(a)*d.nx-Math.cos(a)*d.nz>.99,'looks into the hall')
    assert.ok(!levelOf(m,d.level).solids.some(b=>inside(b,d.inside.x,d.inside.z,.35)))
    for(const l of m.levels)if(l.n!==d.level)assert.notEqual(doorAt(m,l.n,d.x+d.nx*.7,d.z+d.nz*.7)?.id,d.id)
    assert.ok(all.get(d.level).near(d.x+d.nx*.7,d.z+d.nz*.7,.3))
  }
})
test('shoppers walk without a jump, alike for everybody, on free floor and clear of the walls',()=>{
  for(const l of m.levels){
    const g=all.get(l.n);assert.ok(l.walks.length)
    for(const walk of l.walks)for(const seed of [2,5]){
      let was=null
      for(let t=0;t<260;t+=.25){
        const o=strollAt(walk,t,seed,{})
        assert.deepEqual(strollAt(walk,t,seed,{}),o)
        assert.ok(g.near(o.x,o.z,.45),l.n+' walk '+l.walks.indexOf(walk)+' '+o.x.toFixed(1)+','+o.z.toFixed(1))
        if(was)assert.ok(Math.hypot(o.x-was.x,o.z-was.z)<.45,'a jump at '+t)
        was=o
      }
    }
  }
})
test('shops have names of their own, made up, and a sign lists those of each floor',async()=>{
  const names=m.levels.flatMap(l=>l.units).filter(u=>u.name).map(u=>u.name)
  assert.equal(new Set(names).size,names.length)
  assert.deepEqual(plan(data).levels.map(l=>l.units.map(u=>u.name)),m.levels.map(l=>l.units.map(u=>u.name)))
  const {shopWords,mallWords}=await import('../public/parody-names.js'),nouns=new Set([...Object.values(shopWords.nouns),...Object.values(mallWords)].flat())
  for(const n of names)assert.ok(shopWords.stems.some(s=>n.startsWith(s+' ')&&nouns.has(n.slice(s.length+1))),n)
  for(const l of m.levels){const d=directory(l,11);assert.ok(d.length>=Math.min(6,l.units.filter(u=>u.name).length)&&d.length<=11);assert.ok(l.things.some(t=>t.t==='board'),'a sign on '+l.n)}
  for(const l of m.levels)for(const t of l.things)if(t.t==='bench')assert.ok(validBench(heading((t.a||0)+Math.PI)))
})
test('the server takes the centre as a room, so that others see one there',async()=>{
  const {readFileSync}=await import('node:fs'),text=readFileSync(new URL('../server/msg/position.mjs',import.meta.url),'utf8')
  assert.match(text,/malls\.js/);assert.match(text,/\.\.\.shopRooms,\.\.\.malls\]\.includes\(r\)/);assert.ok(own)
})
test('a floor is some thirty meshes and its goods stay within the triangles of the brief',async t=>{
  globalThis.document=fakeCanvas()
  t.after(()=>{delete globalThis.document})
  const {T}=await import('../public/art.js'),{want}=await import('../public/furniture-model.js'),{build}=await import('../public/mall-art.js')
  assert.ok(await want())
  for(const l of m.levels){
    const root=new T.Group();let out
    for(const s of build(m,l,root))out=s
    // What is drawn from the worst place on it: the floor itself and the stretches near enough (mall.js show).
    const cost=g=>{let meshes=0,tris=0;g.traverse(o=>{if(!o.isMesh)return;meshes++;tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);assert.equal(o.castShadow,false)});return [meshes,tris]}
    const base=cost(out.base),parts=out.parts.map(q=>[q,...cost(q.g)]);let meshes=0,tris=0
    for(const walk of l.walks)for(const [x,z] of walk){
      let a=base[0],b=base[1]
      for(const [q,n,k] of parts)if(q.room?Math.hypot(q.room.x-x,q.room.z-z)<22:q.units.some(u=>Math.hypot(u.x-x,u.z-z)<46)){a+=n;b+=k}
      meshes=Math.max(meshes,a);tris=Math.max(tris,b)
    }
    assert.equal(out.g.parent,root)
    assert.ok(meshes<=60,l.n+' '+meshes+' meshes');assert.ok(tris<260000,l.n+' '+Math.round(tris)+' triangles')
    t.diagnostic(l.n+': '+meshes+' meshes, '+Math.round(tris)+' triangles from the worst place')
  }
})
}
