// B1790: the emergency services on a call (callout-rules.js, callout.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {graphOf} from '../public/couriers-rules.js'
import {units,enter,offRoad,homeward,missed,unseen,tripOf,paced,placeOf,phaseOf,elapsed,round,pack,unpack,mine,finish,shorter,lengthOf,VIEW,NEAR,work} from '../public/callout-rules.js'
import {drivenTrip,wayOf} from '../public/vehicle-trip.js'
import {specOf,slip,spun} from '../public/drive-rules.js'
import {homeOf} from '../public/depot-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const wall=(x0,z0,x1,z1,h=12)=>({line:[[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]],h,minX:x0,maxX:x1,minZ:z0,maxZ:z1})
const looks=(x,z,a,more)=>({x,y:0,z,a,...more}) // a 0 looks along -z
// A cross of two streets, with a block in each quarter.
const g=graphOf([{line:[[-300,0],[0,0],[300,0]],width:8},{line:[[0,-300],[0,0],[0,300]],width:8}])
const blocks=[wall(10,10,120,120),wall(-120,10,-10,120),wall(10,-120,120,-10),wall(-120,-120,-10,-10)]
const u=units.fire

test('who sees a vehicle: in front in the open yes; behind the back, behind a house or past the haze no',()=>{
  const v=looks(0,0,0)
  assert.equal(missed(v,{x:0,y:0,z:-60,a:0},u,[]),null)
  assert.equal(missed(v,{x:0,y:0,z:60,a:0},u,[]),'back')
  assert.equal(missed(v,{x:0,y:0,z:-60,a:0},u,[wall(-20,-40,20,-30)]),'house')
  assert.equal(missed(v,{x:0,y:0,z:-60,a:0},u,[wall(-20,-40,0,-30)]),null,'half of it shows')
  assert.equal(missed(v,{x:0,y:0,z:-60,a:0},u,[wall(-20,-40,20,-30,1.2)]),null,'over a low wall')
  assert.equal(missed(v,{x:0,y:0,z:-VIEW-20,a:0},u,[]),'far')
  assert.equal(unseen([v,looks(0,100,0)],{x:0,y:0,z:60,a:0},u,[]),null,'another player looks at it')
  assert.equal(unseen([],{x:0,y:0,z:60,a:0},u,[]),'far')
})

test('it comes in unseen, on the side of its home, along the streets',()=>{
  const home=homeOf(['fire',2000,0,'F',[],null,0]),target={x:0,z:3},viewers=[looks(-3,8,Math.PI/2)] // looks west
  const c=enter(g,{unit:u,target,home,viewers,walls:blocks})
  assert.equal(c.from,'street');assert.ok(c.side);assert.ok(c.line[0][0]>30,'from the east '+c.line[0])
  const q=tripOf(c.line,u.v,{half:u.half}).at(0,{})
  assert.ok(unseen(viewers,{...q,y:0},u,blocks));assert.ok(Math.hypot(q.x+3,q.z-8)>=NEAR)
  const end=c.line.at(-1);assert.ok(Math.hypot(end[0]-target.x,end[1]-target.z)<=u.stop+.1)
  // Eyes all round in the open: nothing comes at all.
  const all=[0,1,2,3].map(k=>looks(0,0,k*Math.PI/2))
  assert.equal(enter(g,{unit:u,target,home,viewers:all}),null)
  assert.equal(offRoad({unit:u,target,home,viewers:all}),null)
})

test('out of its own yard when that is near enough, and never a place the chase does not allow',()=>{
  const home=homeOf(['fire',60,12,'F',[[60,12,0]],[60,4],0]),target={x:0,z:0},viewers=[looks(0,5,-Math.PI/2)]
  const c=enter(g,{unit:u,target,home,viewers});assert.equal(c.from,'home');assert.deepEqual(c.line[0].slice(0,2),[60,12])
  const d=enter(g,{unit:u,target,home:{...home,bays:[]},viewers:[looks(0,5,0)],ok:(x,z)=>z>40})
  assert.ok(d.line[0][1]>40)
})

test('off the road where no street serves: the home side, and with a straight way when asked',()=>{
  const o={unit:units.ambulance,target:{x:0,z:0},home:{x:0,z:900},viewers:[looks(0,0,0)]}
  const s=offRoad(o);assert.ok(s.z>45&&Math.abs(s.x)<10)
  const t=offRoad({...o,free:(x,z)=>!(z>20&&z<30&&Math.abs(x)<15)});assert.ok(t&&Math.abs(t.x)>10)
})

test('the way home: into the yard when the streets reach it, else towards it',()=>{
  const from={x:0,z:3},near=homeOf(['police',-150,12,'P',[[-150,12,0]],[-150,4],0]),a=homeward(g,{from,home:near})
  assert.ok(a.bay);assert.deepEqual(a.line.at(-1).slice(0,2),[-150,12]);assert.deepEqual(a.line[0].slice(0,2),[0,3])
  const b=homeward(g,{from,home:{x:-9000,z:0,bays:[],out:null}});assert.ok(!b.bay&&b.line.at(-1)[0]<-250)
  assert.equal(homeward(null,{from,home:near}),null)
})

test('a drive is smooth: from standing, slower where told, to a stop, never backwards',()=>{
  const t=tripOf([[0,0],[60,0],[64,4,.4],[64,60]],15,{rest:true,half:4});let d=-1,far=0,last=null
  for(let s=0;s<=t.seconds+.5;s+=.05){const q=t.at(s,{});assert.ok(q.d>=d-1e-9);assert.ok(q.v<=15.01);if(last)far=Math.max(far,Math.hypot(q.x-last.x,q.z-last.z));d=q.d;last={...q}}
  assert.ok(far<.05*15*1.3,'no jump '+far);assert.ok(Math.abs(t.at(t.seconds,{}).d-t.length)<1e-6);assert.equal(t.at(1e9,{}).v,0)
  assert.ok(Math.abs(t.at(0,{}).a+Math.PI/2)<.01,'faces where it goes') // along +x
})

test('one call by the clock: it comes, works, turns round and drives off; the wire carries it within a decimetre',()=>{
  const line=[[100000.04,115000.06],[100060,115000],[100064,115004,.4],[100064,115060]],flat=pack(line),back=unpack(flat)
  assert.ok(flat.every(Number.isInteger));back.forEach((p,i)=>assert.ok(Math.hypot(p[0]-line[i][0],p[1]-line[i][1])<.08));assert.equal(back[2][2],.4)
  for(const bad of [null,[],[1,2],[1,2,NaN,1,1,1],Array(600).fill(1),'x'])assert.equal(unpack(bad),null)
  const long=Array.from({length:300},(_,i)=>[i*4,Math.sin(i/9)*20]);assert.ok(JSON.stringify({p:pack(long,60),b:pack(long.toReversed(),75)}).length<1800,'under the relay\'s limit')
  const c={t0:100,stay:work.fire,come:drivenTrip(line,15,{type:'Truck'})},s=c.come.seconds
  c.back=drivenTrip(line.toReversed(),11,{type:'Truck',rest:true,from:c.come.at(s)})
  assert.equal(phaseOf(c,100+s-.1),'come');assert.equal(phaseOf(c,100+s+.1),'work');assert.equal(phaseOf(c,100+s+work.fire+.1),'leave')
  const at=t=>placeOf(c,100+t,{}),a=at(s+work.fire-.01),b=at(s+work.fire+.01);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.2&&Math.abs(Math.sin((a.a-b.a)/2))<.02)
  const on=at(s+work.fire+40);assert.ok(on.d>5,'on its way home')
  // B2388: all of it by its wheels: no turning on the spot, no step to the side.
  const k=specOf('Truck');let was=at(0);for(let t=.1;t<s+work.fire+c.back.seconds;t+=.1){const q=at(t);assert.ok(slip(k,was.x,was.z,was.a,q.x,q.z,q.a)<.03&&spun(k,was.x,was.z,was.a,q.x,q.z,q.a)<.02,'at '+t.toFixed(1));was=q}
})

test('B2388: a call stands while something is in its way, and goes on from there; it drives round it',()=>{
  const line=[[0,0],[0,-80]],way=wayOf(line),c={t0:0,stay:3,stops:[],come:drivenTrip(line,13,{type:'Van'}),back:null}
  c.stops.push({at:2,go:0,over:1},{at:8,go:1,over:1.5})
  assert.ok(Math.abs(elapsed(c,2)-2)<1e-9&&Math.abs(elapsed(c,3)-2.5)<1e-9&&Math.abs(elapsed(c,8)-2.5)<1e-9&&Math.abs(elapsed(c,9.5)-3.25)<1e-9&&Math.abs(elapsed(c,11)-4.75)<1e-9)
  let d=-1;for(let t=0;t<14;t+=.05){const q=placeOf(c,t,{});assert.ok(q.d>=d-1e-9&&q.d-d<1.2||d<0);d=q.d}
  const from=c.come.at(1),beside=drivenTrip(unpack(pack(round(way,from.d,from.d+14,-2.6),60)),13,{type:'Van',rest:true,from,back:3})
  let far=0;for(let t=0;t<beside.seconds;t+=.1)far=Math.max(far,-beside.at(t,{}).x);assert.ok(far>2&&far<3,'beside it '+far);assert.ok(Math.abs(beside.at(1e9,{}).x)<.3)
})

test('its pace fits the time a call took before, within bounds; one page of all sends the engine',()=>{
  for(const [m,lo,hi] of [[60,.7,1],[90,.95,1.34],[300,1.3,1.34]]){const v=paced([[0,0],[m,0]],u);assert.ok(v>=u.v*lo&&v<=u.v*hi,m+' '+v)}
  assert.ok(mine(3,0,0,[{id:5,x:1,z:0},{id:2,x:500,z:0}],130));assert.ok(!mine(3,0,0,[{id:2,x:1,z:0}],130))
  assert.deepEqual(shorter([[0,0],[10,0]],4),[[0,0],[6,0]]);assert.equal(lengthOf(finish([[0,0],[50,0]],{x:50,z:0},8)),42)
})

test('nothing runs without a call, and the police no longer appear out of nothing',()=>{
  const c=read('callout.js');assert.ok(c.includes("onFrame(506.4,()=>{\n  if(!calls.length)return"));assert.ok(c.includes('if(!calls.length&&!sirens.size)return []'))
  const s=read('police-play.js');assert.ok(!/arrivalSpot|fromStation/.test(s));assert.ok(s.includes('else patrol=sendPatrol()'));assert.ok(s.includes('mayGo('))
  assert.ok(!/arrivalSpot/.test(read('wounds.js')+read('rescue.js')));assert.ok(read('wounds.js').includes("send('ambulance',p)"))
  assert.ok(read('road-art.js').includes("type==='Van'&&!police&&halted(seed,time)"))
})
