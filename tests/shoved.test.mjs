// B1996: shoved cars bounce off walls, and one player's car driven into by another's (public/shoved-rules.js).
import test,{after,before} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {serverPort} from './helpers/inbox.mjs'
import {course,along,lasts,validCourse,validSlid,legsMost,ram,open,judge,believed,ledger,foreseen,foresight} from '../public/shoved-rules.js'
import {rest,farthest} from '../public/collide-rules.js'
import {hulls} from '../public/thing-rules.js'
import {inside,solid} from '../public/shapes.js'
import {drive} from '../public/physics.js'
import {validCrash} from '../public/accident-rules.js'
import {validState} from '../server/state.mjs'
import {rideKeeper} from '../server/rides.mjs'

const near=(a,b,e,what)=>assert.ok(Math.abs(a-b)<=e,`${what||''} ${a} ~ ${b}`)
const wall=(x,z,w,d,a=0)=>solid(x,z,w,d,6,a)
test('without a wall it slides exactly as before (collide-rules.js rest)',()=>{
  for(const o of [{vx:0,vz:-9,w:0},{vx:4,vz:3,w:2},{vx:0,vz:0,w:3}]){
    const r=rest(o,hulls.Car.size),way=course('Car',5,7,.4,o,[],inside),end=along(way,99)
    assert.equal(way.length,1);near(end.x,5+r.dx,.002);near(end.z,7+r.dz,.002);near(end.a,.4+r.turn,.002);near(lasts(way),Math.max(.15,r.time),.002)
    const now=along(way,0);near(now.vx,o.vx,.05);near(now.vz,o.vz,.05)
  }
})
test('a wall throws it back, and it never stands in it nor speeds up',()=>{
  const walls=[wall(0,-6,20,1)],way=course('Car',0,0,0,{vx:0,vz:-9,w:0},walls,inside),end=along(way,99)
  assert.ok(way.length>=2,'legs '+way.length)
  const touch=way[1][2-1];near(touch,-3.28,.15,'the nose at the wall') // half the wall, the body's length and radius
  assert.ok(end.z>touch+.05,'came back '+(end.z-touch))
  let was=9.01
  for(let t=0;t<lasts(way);t+=.02){
    const q=along(way,t),v=Math.hypot(q.vx,q.vz)
    assert.ok(v<=was+.01,'speed '+v+' after '+was);was=v
    for(const s of [1.27,0,-1.27])assert.ok(!inside(walls[0],q.x-Math.sin(q.a)*s,q.z-Math.cos(q.a)*s,.93),'in the wall at '+t)
  }
})
test('into a corner, along a slanted wall, off its centre: the way always ends, in the open',()=>{
  for(let i=0;i<300;i++){
    const r=k=>((Math.sin(i*12.9898+k*78.233)*43758.5453)%1+1)%1
    const walls=[wall(0,-7,30,1),wall(7,0,1,30),wall(-8,-3,1,6,r(1)*3),{line:[[-20,9],[20,8],[20,14],[-20,14],[-20,9]],minX:-20,maxX:20,minZ:8,maxZ:14,h:6}]
    const type=['Car','Van','Truck'][i%3],o={vx:(r(2)-.5)*28,vz:(r(3)-.5)*28,w:(r(4)-.5)*8}
    if(type==='Truck')walls.splice(2,1)
    const way=course(type,0,0,r(5)*6,o,walls,inside),end=along(way,99)
    assert.ok(way.length<=legsMost);assert.ok(validCourse(way),JSON.stringify(way));assert.ok(validSlid({at:1,way},{x:end.x,z:end.z}))
    assert.ok([end.x,end.z,end.a].every(Number.isFinite));assert.ok(end.x<7&&end.z>-7&&end.z<9,JSON.stringify(end))
  }
})
test('the server takes only a way that hangs together',()=>{
  const way=course('Car',0,0,0,{vx:0,vz:-9,w:0},[wall(0,-6,20,1)],inside)
  assert.ok(validCourse(way))
  for(const bad of [null,[],'x',[[0,0,0,0,0,0,1]],[[0,0,0,99,0,0,1,1]],[[0,0,0,0,0,0,9,1]],[[0,0,0,0,NaN,0,1,1]],[way[0],[50,50,0,1,1,0,1,1]],Array(9).fill([0,0,0,0,0,0,.1,1])])assert.ok(!validCourse(bad),JSON.stringify(bad))
  const end=along(way,99),v={id:'a',type:'Car',x:end.x,z:end.z,a:end.a,wear:1,slid:{at:5,way}}
  assert.ok(validState('city',{'ride:a':v}));assert.ok(!validState('city',{'ride:a':{...v,slid:{at:5,way,more:1}}}));assert.ok(!validState('city',{'ride:a':{...v,x:end.x+60}}))
  const o={id:'c',type:'Car',x:end.x,z:end.z,a:0,at:1,until:9,hard:true,from:[0,0,0],slide:1,shoved:2,way}
  assert.ok(validCrash('crash:c',o));assert.ok(!validCrash('crash:c',{...o,way:[[1]]}))
})
test('the ride rules let anyone near shove a parked car, not carry it off',()=>{
  const keeper=rideKeeper({mode:'on',online:()=>true}),was={id:'a',type:'Car',x:0,z:0,a:0,wear:0},p={id:1,x:3,z:3}
  const way=course('Car',0,0,0,{vx:0,vz:-9,w:0},[],inside),end=along(way,99),v={...was,...{x:end.x,z:end.z,a:end.a},wear:.5,slid:{at:5,way}}
  const ask=(from,to,who=p)=>keeper.judge(who,{'ride:a':from},{'ride:a':to},0).drop
  assert.equal(ask(was,v),false);assert.equal(ask(v,{...v,slid:undefined,owner:1}),false)
  assert.equal(ask(was,v,{id:1,x:300,z:0}),true)
  assert.equal(ask({...was,x:500},v,{id:1,x:480,z:0}),true)
})

const A={ride:'Car',x:0,y:0,z:0,a:0,speed:14},B={ride:'Car',x:0,y:0,z:-4.3,a:0,speed:0},told={x:0,z:-4.3,a:0,cx:0,cz:-2.2,nx:0,nz:1}
test('the server works the blow out itself',()=>{
  const hit=judge(A,B,told);assert.ok(!hit.why);near(hit.dx,0,.01);assert.ok(hit.dz<-6&&hit.dz>-10,hit.dz);near(hit.back[1],-hit.dz,.05,'two equal cars')
  const heavy=judge({...A,ride:'Rig'},B,{...told,cz:-2.4});assert.ok(Math.hypot(heavy.dx,heavy.dz)<=ram.most+.01)
  for(const [a,q,t,why] of [[A,B,null,'nothing'],[A,B,{...told,cx:NaN},'no number'],[A,B,{...told,nz:9},'no unit normal'],[A,B,{...told,nz:-1},'from behind the other'],
    [A,{...B,z:-60},told,'the other is elsewhere'],[{...A,z:40},B,told,'he is elsewhere'],[{...A,y:9},B,told,'on a bridge'],[{...A,speed:0},B,told,'standing'],[{...A,speed:-9},B,told,'driving away'],
    [{...A,chill:true},B,told,'at peace'],[A,{...B,chill:true},told,'peace'],[A,{...B,away:true},told,'away'],[A,{...B,ride:''},told,'on foot'],[A,{...B,ride:'Bolt'},told,'a scooter'],[A,{...B,ride:'toString'},told,'no such car']])
    assert.ok(judge(a,q,t).why,why)
  assert.ok(open(A,B))
})
test('a car whose snapshot jumped right into this one is met too, once, and not when it has given way',()=>{
  const q=()=>({type:'Car',ride:'Car',id:2,x:0,y:0,z:-2,a:Math.PI,speed:10}),p={ride:'Car',x:0,y:0,z:0,a:0,speed:12};let n=0
  drive(p,0,1/60,[],[q()],{shove(){n++;return true}});assert.equal(n,1);assert.ok(p.speed<0,'thrown back '+p.speed)
  const free={ride:'Car',x:0,y:0,z:0,a:0,speed:12};drive(free,0,1/60,[],[{...q(),z:-3}],{shove:()=>false});assert.ok(free.z<-.15,'not held inside it')
  const off={ride:'Car',x:0,y:0,z:0,a:Math.PI,speed:12};drive(off,0,1/60,[],[{...q(),speed:0}],{shove(){n++;return true}});assert.equal(n,1,'driving out of it')
})
test('a page cannot name a speed it did not drive',()=>{
  assert.ok(believed(40,{x:0,z:0,t:0},{x:0,z:0},600)<=4);near(believed(14,{x:0,z:0,t:0},{x:8.4,z:0},600),14,.01);assert.ok(believed(-40,null,{x:0,z:0},9)===-8)
})
test('each blow once, and nobody is pushed about without end',()=>{
  const l=ledger();assert.equal(l.may(1,2,1000),'ok');l.give(1,2,7,1000)
  assert.equal(l.may(1,2,1300),'soon');assert.equal(l.may(2,1,1300),'soon','the other page found it too');assert.equal(l.may(3,2,1300),'ok')
  let given=7,t=1000
  while(l.may(1,2,t+=600)==='ok'){l.give(1,2,7,t);given+=7}
  assert.ok(given>=ram.budget&&given<ram.budget+7);assert.equal(l.may(1,2,t),'enough');assert.equal(l.may(3,2,t),'ok','someone else may still')
  l.give(3,2,12,t);assert.equal(l.may(4,2,t+600),'enough','but not all of them together')
  assert.equal(l.may(1,2,t+ram.window+600),'ok');assert.equal(l.size,0,'forgotten')
})
test('the other car is drawn ahead until its snapshots come, without a jump',()=>{
  let was=0
  for(let t=0;t<1.2;t+=1/60){const d=foreseen(t,8);assert.ok(d>=0&&Math.abs(d-was)<8/60+.05,t+' '+d);was=d}
  assert.equal(foreseen(foresight.gone,8),0);assert.equal(foreseen(0,8),0)
})

let server,port
before(async()=>{
  server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  port=await serverPort(server)
})
after(()=>server.kill())
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
test('on the server: the one who was hit hears it once, the other gets a word when it was refused',async()=>{
  const join=async()=>{const s=new WebSocket('ws://127.0.0.1:'+port),got=[];s.on('message',d=>got.push(JSON.parse(d)));await once(s,'open');const o={s,rams:()=>got.filter(m=>m.contact?.ram).map(m=>m.contact.ram),send:m=>s.send(JSON.stringify(m))}
    for(let i=0;i<200&&!got.some(m=>m.id&&m.slot!==undefined);i++)await sleep(10);o.id=got.find(m=>m.id&&m.slot!==undefined).id;return o}
  const a=await join(),b=await join(),X=400,Z=400,pos=(z,speed,o={})=>({room:'city',x:X,y:5,z,a:0,look:1,name:'Tester',ride:'Car',speed,...o})
  const hit=z=>({id:b.id,ram:{x:X,z:z-4.3,a:0,cx:X,cz:z-2.2,nx:0,nz:1}})
  b.send({pos:pos(Z-4.3,0)})
  for(let i=20;i>=0;i--){a.send({pos:pos(Z+i*.84,14)});await sleep(60)}
  a.send({pos:pos(Z,14),contact:hit(Z)});await sleep(150)
  assert.equal(b.rams().length,1);assert.equal(a.rams().length,0);const {by,dz}=b.rams()[0];assert.equal(by,a.id);assert.ok(dz<-5&&dz>-12.1,dz)
  a.send({pos:pos(Z,14),contact:hit(Z)});b.send({pos:pos(Z-4.3,0),contact:{id:a.id,ram:{x:X,z:Z,a:0,cx:X,cz:Z-2.2,nx:0,nz:-1}}});await sleep(150)
  assert.equal(b.rams().length,1,'the same blow again');assert.equal(a.rams().filter(r=>!r.no).length,0,'nor from the other side')
  await sleep(450)
  for(const bad of [{id:b.id,ram:{}},{id:b.id,ram:{...hit(Z).ram,x:X+90}},{id:b.id,ram:'x'}])a.send({pos:pos(Z,14),contact:bad})
  a.send({pos:pos(Z,14),contact:{id:999999,ram:hit(Z).ram}});await sleep(150)
  assert.equal(b.rams().length,1);assert.deepEqual(a.rams().map(r=>r.no),['shape','elsewhere','shape'])
  a.s.terminate();b.s.terminate()
})
