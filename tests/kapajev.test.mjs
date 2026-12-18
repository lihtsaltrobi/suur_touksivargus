// B1568: Kapajev's chop shop at the Hiinalinn garage rows in Tartu: the box, the cars he takes, the steps and their pay,
// the shared ride as it is taken apart and dropped by the server, and the patrol that may look in.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {floors} from '../public/clearings.js'
import '../public/kapajev-art.js'
import {built} from '../public/kapajev-art.js'
import {inside as within} from '../public/shapes.js'
import {project,inverse} from '../public/projection.js'
import {frame,world,local,rows,road,box,door,middle,spot,owns,worth,takes,inside,parts,plan,price,total,after,fresh,current,done,
  begin,stop,progress,finish,shape,same,hot,patrol,pathMs,patrolAt,starts,looksIn,suspicious} from '../public/kapajev-rules.js'
import {vehicles} from '../public/motion.js'
import {hulls} from '../public/thing-rules.js'
import {validState} from '../server/state.mjs'
import {world as msg} from '../server/msg/world.mjs'

// The five double garage rows of the Tartu data (cities.bin, tile 401,381, OSM buildings 3.2 m high).
const garages=[[[120323.5,114221.7],[120374.9,114304.3],[120361.2,114312.7],[120309.8,114230.1]],[[120297.7,114235],[120352.7,114318.6],[120337.9,114328.1],[120282.9,114244.6]],
  [[120277.3,114250.4],[120329.8,114331.8],[120317.3,114340.1],[120264.2,114258.7]],[[120256.2,114264.6],[120310,114347.1],[120294.6,114356.7],[120240.8,114274.2]],
  [[120233.3,114276.7],[120285.3,114358.2],[120273.3,114365.4],[120221.3,114285]]]
// The road past their north ends (the same tile).
const north=[[120527.4,114224.4],[120394.5,114310.2],[120330,114350.7],[120270.1,114388.9],[120169,114448.8]]
const toLine=(line,x,z)=>Math.min(...line.slice(1).map((b,i)=>{const a=line[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z)}))
const inPoly=(poly,x,z)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
const parkedIn=(type='Car',dv=0,turn=0)=>{const q=world(box.u0+3.6,box.v+dv);return {id:'traffic:7',type,x:q.x,z:q.z,a:frame.a+Math.PI/2+turn,color:0x445566}}

test('B1568 the box stands at the north end of the Tartu garage rows, clear of them, its door to the road',()=>{
  const [lon,lat]=inverse(middle.x,middle.z)
  assert.ok(lat>58.38&&lat<58.39&&lon>26.76&&lon<26.78,'Tartu, Jaamamõisa by Rõõmu tee: '+lat+' '+lon)
  assert.deepEqual(project(inverse(middle.x,middle.z)).map(Math.round),[Math.round(middle.x),Math.round(middle.z)])
  // The frame really runs along the rows: each corner sits where rows says.
  for(const [i,r] of garages.entries())for(const [x,z] of r){const q=local(x,z);assert.ok(q.v>rows[i][0]-1.5&&q.v<rows[i][1]+1.5&&q.u>-4&&q.u<99,JSON.stringify(q))}
  // Its corners and middle are inside no garage row, and it continues the second row.
  for(const [u,v] of [[box.u0-.2,box.v-box.w/2-.2],[box.u0-.2,box.v+box.w/2+.2],[box.u1,box.v-box.w/2-.2],[box.u1,box.v+box.w/2+.2],[(box.u0+box.u1)/2,box.v]]){
    const q=world(u,v);for(const r of garages)assert.ok(!inPoly(r,q.x,q.z))
  }
  assert.ok(box.v-box.w/2>rows[1][0]&&box.v+box.w/2<rows[1][1])
  // The door looks onto the road with a few metres of apron for turning in.
  const d=toLine(north,door.x,door.z);assert.ok(d>3&&d<8,'door to road '+d)
  assert.ok(Math.abs(road.u-box.u1-5.9)<.5)
  assert.ok(owns({x:120300,z:114300})&&!owns({x:120300,z:114600}))
})

test('B1568 the tile builds the box once, with walls a car stops at and room for a van inside',()=>{
  const t={x:120300,z:114300,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>58}
  const before=built
  for(const f of floors)f(t)
  assert.equal(built,before+1)
  assert.equal(t.keep.length,1)
  assert.ok(t.covers.length===1&&t.solids.length>=5)
  // The middle of the box and the door are open; the back wall and the sides are not.
  const walls=t.solids.filter(s=>s.h>58+2)
  assert.ok(!walls.some(s=>within(s,middle.x,middle.z,.3)))
  assert.ok(!t.solids.some(s=>within(s,door.x,door.z,.3)))
  for(const [u,v] of [[box.u0-.1,box.v],[box.u0+3,box.v+box.w/2+.1],[box.u0+3,box.v-box.w/2-.1]]){const q=world(u,v);assert.ok(walls.some(s=>within(s,q.x,q.z,.05)),u+','+v)}
  const van=hulls.Van.size;assert.ok(van[0]+.8<box.w&&van[1]+1.5<box.u1-box.u0)
  const t2={x:120300,z:114600,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>58}
  for(const f of floors)f(t2)
  assert.equal(built,before+1)
})

test('B1568 he takes any car standing in the box, not lorries, bikes, patrol cars or one outside',()=>{
  for(const type of Object.keys(worth))assert.ok(Object.hasOwn(vehicles,type)&&vehicles[type].mass,type)
  for(const type of ['Car','Estate','Wagon','Van','Sport'])assert.ok(takes({type}))
  for(const type of ['Truck','Rig','Bolt','Bike','Moto','Quad','Dozer','Bus'])assert.ok(!takes({type}),type)
  assert.ok(!takes({type:'Car',police:true})&&!takes({type:'Car',mupo:true})&&!takes({type:'Car',sank:5})&&!takes(null))
  assert.ok(inside(parkedIn()))
  assert.ok(inside(parkedIn('Car',0,Math.PI)),'reversed in')
  assert.ok(!inside(parkedIn('Car',0,Math.PI/2)),'across')
  assert.ok(!inside(parkedIn('Car',1.5)),'against the wall')
  const out=world(box.u1+3,box.v);assert.ok(!inside({x:out.x,z:out.z,a:frame.a+Math.PI/2}),'on the apron')
  assert.ok(!inside({x:NaN,z:0,a:0}))
})

test('B1568 the steps: four wheels, the doors, two seats, the engine last; a car pays some hundreds, worn ones less',()=>{
  const car=plan('Car').map(s=>s.part)
  assert.deepEqual(car,['wheel','wheel','wheel','wheel','door','door','door','door','seat','seat','engine'])
  assert.equal(plan('Coupe').filter(s=>s.part==='door').length,2)
  assert.equal(plan('Van').filter(s=>s.part==='door').length,3)
  assert.deepEqual(plan('Truck'),[])
  assert.equal(total('Car'),12*4+16*4+8*2+70)
  assert.ok(total('Car')>150&&total('Car')<300)
  assert.ok(total('Coupe')>total('Car')&&total('Wagon')<total('Car'))
  assert.ok(total('Car',3)<total('Car',1)&&total('Car',1)<total('Car'))
  assert.ok(price('wheel','Wagon',3)>=1)
  for(const k of Object.keys(parts))assert.ok(parts[k].ms>=1500&&parts[k].ms<=6000)
})

test('B1568 a step runs its time while worked, pays once, and stops when left',()=>{
  const v=parkedIn('Car')
  let job=fresh({...v,wear:1},1000)
  assert.equal(current(job).part,'wheel');assert.equal(progress(job,5000),0)
  assert.deepEqual(finish(job,99999),{job,pay:0,step:null})
  job=begin(job,2000)
  assert.equal(begin(job,3000).since,2000)
  assert.ok(Math.abs(progress(job,3100)-.5)<1e-9)
  assert.equal(finish(job,3000).pay,0)
  const r=finish(job,4200)
  assert.equal(r.pay,price('wheel','Car',1));assert.equal(r.job.step,1);assert.equal(r.job.since,0);assert.equal(r.job.paid,r.pay)
  assert.equal(finish(r.job,9999).pay,0,'paid once')
  assert.equal(stop(begin(r.job,5000)).since,0)
  // Through to the end: the sum is the total.
  job=fresh(v);let t=0,paid=0
  while(!done(job)){job=begin(job,t);t+=10e3;const f=finish(job,t);paid+=f.pay;job=f.job}
  assert.equal(paid,total('Car'));assert.equal(job.paid,paid);assert.equal(current(job),null)
  assert.equal(begin(job,t),job)
  assert.ok(hot(1)&&!hot(0))
})

test('B1568 the shared ride shows the steps done and goes once the engine is out',()=>{
  const v={...parkedIn('Estate'),wear:.4,tyres:2}
  let job=fresh(v)
  assert.ok(same(shape(v,job),v))
  const wheel=after(v,{part:'wheel',i:3});assert.equal(wheel.tyres,2|8)
  assert.equal(after(v,{part:'door',i:0}).wear,.7)
  assert.equal(after({...v,wear:2.35},{part:'door',i:0}).wear,2.4)
  assert.equal(after(v,{part:'engine',i:0}),null)
  job={...job,step:6}
  const s=shape(v,job)
  assert.equal(s.tyres,15);assert.equal(s.wear,1);assert.equal(s.id,v.id)
  // Sent twice, or from a car that already shows it, it changes nothing more.
  assert.ok(same(shape(s,job),s))
  assert.ok(validState('city',{['ride:'+v.id]:s}))
  assert.equal(shape(v,{...job,step:plan('Estate').length}),null)
  assert.ok(same(null,undefined)&&!same(null,v))
})

test('B1568 the server drops a city ride set to null and nothing else',()=>{
  const ride={id:'traffic:7',type:'Car',x:1,z:2,a:0},state={rev:0,values:{'ride:traffic:7':ride,'ride:b':{...ride,id:'b'},crate0:{x:0,y:1,z:0}}}
  const out=[],w={room:()=>state,inRoom:(room,m)=>out.push(m),send:(s,m)=>out.push(m)}
  const p={room:'city'},c={credits:10}
  msg.change({change:{'ride:traffic:7':null},rev:0,seq:1},{s:1,p,id:1,c,w,now:0})
  assert.equal(state.rev,1);assert.deepEqual(Object.keys(state.values).sort(),['crate0','ride:b'])
  // A null crate, or a ride from an old revision, is refused as before.
  msg.change({change:{crate0:null},rev:1,seq:2},{s:1,p,id:1,c,w,now:0})
  assert.equal(state.rev,1);assert.ok(out.at(-1).retry===2)
  msg.change({change:{'ride:b':null},rev:0,seq:3},{s:1,p,id:1,c,w,now:0})
  assert.equal(state.rev,1);assert.ok(state.values['ride:b'])
  // Dropping one that is not there is harmless.
  msg.change({change:{'ride:x':null},rev:1,seq:4},{s:1,p,id:1,c,w,now:0})
  assert.equal(state.rev,2);assert.ok(!('ride:x' in state.values))
})

test('B1568 the patrol drives the road past the door now and then, and sees in only while near it',()=>{
  assert.equal(patrolAt(-1),null);assert.equal(patrolAt(pathMs+1),null)
  const a=patrolAt(0),b=patrolAt(1000)
  assert.ok(Math.abs(Math.hypot(b.x-a.x,b.z-a.z)-patrol.speed)<.01)
  // Nose ahead: a car's front is -z of its group, turned by a.
  const ahead={x:-Math.sin(a.a),z:-Math.cos(a.a)},d=Math.hypot(b.x-a.x,b.z-a.z)
  assert.ok(Math.abs(ahead.x-(b.x-a.x)/d)<1e-3&&Math.abs(ahead.z-(b.z-a.z)/d)<1e-3)
  for(let t=0;t<=pathMs;t+=500)assert.ok(toLine(north,patrolAt(t).x,patrolAt(t).z)<3,t+" ms off the road")
  const by=(box.v-patrol.from)/patrol.speed*1000
  assert.ok(looksIn(patrolAt(by))&&!looksIn(patrolAt(0))&&!looksIn(patrolAt(pathMs)))
  assert.ok(by>8000,'time to put the tools down after the warning: '+by)
  assert.ok(suspicious(patrolAt(by),true)&&!suspicious(patrolAt(by),false)&&!suspicious(null,true))
  assert.ok(starts(true,100e3,0,.01)&&!starts(false,100e3,0,0)&&!starts(true,100e3,80e3,0)&&!starts(true,100e3,0,.5))
})
