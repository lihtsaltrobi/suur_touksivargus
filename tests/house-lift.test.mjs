// B1968: the shared lift of Toompuiestee 35 (public/lift-rules.js, server/lift.mjs) and the place it stands in
// (public/office-core-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {lifts,times,seats,travel,rideTime,opened,pose,heightOf,choose,liftKeeper,valid} from '../public/lift-rules.js'
import * as C from '../public/office-core-rules.js'
import {level,storey,under,outline} from '../public/office-rules.js'
import {spot} from '../public/venues.js'
import {liftDesk} from '../server/lift.mjs'
import {spawn} from 'node:child_process'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'

const spec=lifts.t35,ys=C.heights(29)
// Runs a keeper on from t to end; n(t) people inside. Calls see(t,state) at every step.
const run=(k,t,end,n=()=>0,see=()=>{})=>{for(;t<=end;t+=100){k.tick(t,n(t));see(t,k.state)}return t}
const openAt=(k,t)=>{const q=pose(spec,k.state,t);return q.open===1?q.at:null}

test('a ride to the 3rd floor takes about five seconds, doors and all, and ends where it was to',()=>{
  assert.ok(rideTime(spec,0,1)>4000&&rideTime(spec,0,1)<5500,rideTime(spec,0,1)+' ms');assert.ok(rideTime(spec,1,2)<6500)
  const s={from:0,to:1,start:1000,shut:null}
  let last=0
  for(let t=1000;t<=opened(spec,s);t+=16){
    const q=pose(spec,s,t),y=heightOf(s,q,ys)
    assert.ok(y>=last-1e-9&&y-last<.12,'it goes evenly');last=y
    if(q.moving){assert.equal(q.open,0,'shut while it goes');assert.equal(q.at,null)}else assert.ok(y===0||y===level,'the doors open only at a floor')
  }
  assert.deepEqual(pose(spec,s,opened(spec,s)),{f:1,open:1,moving:false,speed:0,at:1});assert.equal(travel(spec,1,1),0)
})
test('a call opens the doors where it stands, or brings it; the same call twice is one',()=>{
  const k=liftKeeper(spec)
  assert.equal(pose(spec,k.state,0).open,0,'shut when nobody is about')
  assert.ok(k.call(0,0));assert.ok(!k.call(0,100));assert.equal(openAt(k,700),0)
  assert.ok(k.call(1,800));assert.ok(!k.call(1,900));assert.deepEqual(k.state.calls,[1])
  run(k,900,9000);assert.equal(openAt(k,9000),1);assert.deepEqual(k.state.calls,[])
  for(const bad of [-1,3,1.5,'1',null,NaN])assert.ok(!k.call(bad,9000),String(bad))
})
test('two calls at once are both answered, the nearer on the way first; nobody waits for ever',()=>{
  assert.equal(choose(0,0,[2,1]),1);assert.equal(choose(1,1,[0,2]),2);assert.equal(choose(1,-1,[0,2]),0);assert.equal(choose(2,1,[0,1]),1);assert.equal(choose(1,1,[1]),null)
  const k=liftKeeper(spec),seen=[];k.call(2,0);k.call(1,0)
  run(k,0,40000,()=>0,t=>{const n=openAt(k,t);if(n!==null&&seen.at(-1)!==n)seen.push(n)})
  assert.deepEqual(seen,[1,2])
  // Somebody keeps pressing two of the floors: the third one is still served.
  const b=liftKeeper(spec);b.call(2,0);let when=null
  for(let t=0;t<60000&&when===null;t+=100){b.call(0,t);b.call(1,t);b.tick(t,1);if(openAt(b,t)===2)when=t}
  assert.ok(when!==null&&when<30000,'the roof at '+when)
})
test('nobody is shut in: whatever is pressed, it stands open at a floor soon again, and stays open for whoever is inside',()=>{
  let seed=7;const rnd=n=>(seed=(seed*1103515245+12345)&0x7fffffff)%n
  for(let round=0;round<40;round++){
    const k=liftKeeper(spec);let t=0,free=0
    for(;t<90000;t+=100){
      if(rnd(12)===0&&t<60000)k.call(rnd(3),t);if(rnd(40)===0)k.open(t)
      k.tick(t,1);if(openAt(k,t)!==null)free=t
      assert.ok(t-free<=rideTime(spec,0,2)+300,'shut for '+(t-free)+' ms')
      assert.ok(valid(spec,k.state))
    }
    assert.notEqual(openAt(k,t),null)
  }
})
test('with nobody inside the doors shut after a while; somebody behind shut doors opens them by being there, or by the button',()=>{
  const k=liftKeeper(spec);k.call(0,0);run(k,0,20000);assert.equal(pose(spec,k.state,20000).open,0)
  k.tick(20100,1);assert.equal(openAt(k,20100+times.door),0)
  const b=liftKeeper(spec);b.call(0,0);let t=run(b,0,times.door+times.idle+200);assert.ok(b.state.shut!==null)
  const half=pose(spec,b.state,t).open;assert.ok(half>0&&half<1);assert.ok(b.open(t));assert.ok(Math.abs(pose(spec,b.state,t).open-half)<.01,'from where they were')
  assert.ok(!b.open(t+1000),'open already')
})
test('the server reads who is inside from where they are: one who leaves in mid ride holds nothing up',()=>{
  const d=liftDesk(),at=(u,v,more)=>({room:'city',y:0,...spot([u,v]),...more}),car=at(-8.5,1.6),by=at(-5.7,1.6),far=at(12,1.6)
  assert.ok(!d.press(far,{id:'t35',call:1},0));assert.ok(!d.press({...by,room:'home'},{id:'t35',call:1},0));assert.ok(!d.press({...car,ride:'Bolt'},{id:'t35',call:1},0))
  for(const bad of [{},{id:'x',call:0},{id:'__proto__',call:0},{id:'t35',call:9},{id:'t35',call:'0'},null])assert.ok(!d.press(car,bad,0))
  assert.ok(!d.press(by,{id:'t35',open:true},0),'the button for the doors is inside')
  assert.ok(d.press(by,{id:'t35',call:0},0))
  const state=()=>d.view().t35
  for(let t=0;t<9000;t+=200)d.tick([car],t)
  assert.equal(pose(spec,state(),9000).open,1,'open for the one inside')
  assert.ok(d.press(car,{id:'t35',call:1},9000));let t=9000
  for(;t<11000;t+=200)d.tick([car],t) // and gone, half way up
  assert.ok(pose(spec,state(),t).moving)
  for(;t<30000;t+=200)d.tick([],t)
  assert.deepEqual([pose(spec,state(),t).at,pose(spec,state(),t).open],[1,0])
  assert.ok(d.press(by,{id:'t35',call:0},t));for(const end=t+8000;t<end;t+=200)d.tick([by],t)
  assert.deepEqual([pose(spec,state(),t).at,state().calls],[0,[]])
})
test('the places: the car holds all it says, the stairs lead from the lobby to the office without a gap or a low beam',()=>{
  const {car,well}=C
  assert.ok((car.u1-car.u0)*(car.v1-car.v0)/seats>.9)
  // Under the house, clear of its glass.
  const line=outline(),inside=(u,v)=>line.reduce((odd,[b,c],i)=>{const [p,q]=line.at(i-1);return (q>v)!==(c>v)&&u<(b-p)*(v-q)/(c-q)+p?!odd:odd},false)
  for(const u of [C.core.u0,-7])for(const v of [C.core.v0,C.core.v1])assert.ok(inside(u,v),u+','+v)
  // One walks up lane A and back lane B, three times.
  const near=(well.mid+well.u1)/2,off=(well.mid+well.u0)/2;let y=0,most=0,path=[]
  for(let k=0;k<3;k++){for(let v=3.8;v<=8.2;v+=.05)path.push([near,v]);for(let v=8.2;v>=3.8;v-=.05)path.push([off,v])}
  for(const [u,v] of path){const h=C.stairAt(u,v,y);most=Math.max(most,Math.abs(h-y));assert.ok(C.stairOver(u,v,h)-h>2.1,'head room at '+[u,v,h]);y=h}
  assert.equal(y,level);assert.ok(most<.3)
  for(const [u,v] of path.reverse()){const h=C.stairAt(u,v,y);assert.ok(Math.abs(h-y)<.3);y=h}
  assert.equal(y,0)
})
test('where one is: the car, the stairs, the doors, else nowhere; walls with openings, the lift\'s only while it is there',()=>{
  const top=29,blocked=(list,u,v,y,r=.32)=>list.some(b=>b.h>y+.32&&Math.abs(u-b.u)<b.w/2+r&&Math.abs(v-b.v)<b.d/2+r)
  assert.equal(C.zone(-8.5,1.6,0,top),'car');assert.equal(C.zone(-8.5,1.6,29,top),'car');assert.equal(C.zone(-8.5,6,5,top),'stairs');assert.equal(C.zone(-5.8,1.6,0,top),'door')
  assert.equal(C.zone(-5.8,1.6,level,top),'door');assert.equal(C.zone(-5.8,1.6,29,top),'door');assert.equal(C.zone(-5.8,4,29,top),'');assert.equal(C.zone(-8.5,6,29,top),'','on the roof over the stairs')
  assert.equal(C.zone(0,1.6,0,top),'');assert.equal(C.zone(-13,3,0,top),'','behind the house');assert.equal(C.zone(-5.8,1.6,20,top),'')
  for(const y of [.09,level+.09,top+.09]){
    assert.ok(!blocked(C.walls(y,top,{shut:false}),-7,1.6,y));assert.ok(blocked(C.walls(y,top,{shut:true}),-7,1.6,y))
    assert.ok(blocked(C.walls(y,top,{shut:false}),-7,3.1,y))
    if(y<20)assert.ok(!blocked(C.walls(y,top,{shut:true}),-7,4,y),'the stairs are never shut')
  }
  // No one stands in the shut doors: there is a step to either side that is free.
  for(let u=-7.6;u<-6.43;u+=.05){const to=C.aside(u,1.6);assert.ok(to);assert.equal(C.aside(to.u,1.6),null);assert.ok(!blocked(C.walls(.09,top,{shut:true}),to.u,1.6,.09))}
  assert.equal(C.nearestFloor(8,top),1);assert.equal(C.nearestFloor(5,top),0);assert.ok(level+storey<under*5)
})
test('the panel: the button one looks at, the usual one otherwise; every real floor has one',()=>{
  const look=b=>{const du=-1.2,dv=C.panel.v-b.v-1.6,dy=C.panel.y+b.y-1.6,m=Math.hypot(du,dv,dy);return C.lookedAt(C.panel.u+1.2,1.6,1.6,du/m,dv/m,dy/m)}
  for(const b of C.buttons)assert.equal(look(b),b,b.id)
  assert.equal(C.lookedAt(-8.5,1.6,1.6,1,0,0),null);assert.equal(C.usual(0).id,'3');assert.equal(C.usual(1).id,'0');assert.equal(C.usual(2).id,'0')
  assert.deepEqual(C.buttons.filter(b=>b.to!==undefined).map(b=>b.to).sort(),[0,1,2])
  for(const [i,a] of C.buttons.entries())for(const b of C.buttons.slice(i+1))assert.ok(Math.hypot(a.v-b.v,a.y-b.y)>.2)
  assert.ok(C.isHome(10)&&!C.isHome(100))
})
test('over the socket: one calls, both see the same leg; one leaves in the car and it goes on', {timeout:60000}, async t=>{
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill());const port=await serverPort(server)
  const enter=async(u,v)=>{
    const s=new WebSocket('ws://127.0.0.1:'+port),box=inbox(s),send=o=>s.send(JSON.stringify(o));t.after(()=>s.terminate())
    await box.next(m=>m.id&&m.slot!==undefined);const {houseLift}=await box.next(m=>m.houseLift);assert.ok(valid(spec,houseLift.t35),'whoever joins gets the leg')
    const {x,z}=spot([u,v]);send({pos:{room:'city',x,y:0,z,a:0,look:1,name:'Mari'}});return {s,box,send}
  }
  const a=await enter(-8.5,1.6),b=await enter(-5.7,1.6),far=await enter(30,1.6),leg=async(q,f)=>(await q.box.next(m=>m.houseLift&&f(m.houseLift.t35))).houseLift.t35
  far.send({houseLift:{id:'t35',call:2}}) // from the street: nothing
  a.send({houseLift:{id:'t35',call:1}})
  const one=await leg(a,s=>s.to===1),two=await leg(b,s=>s.to===1);assert.deepEqual(one,two);assert.equal(one.from,0)
  a.s.terminate()
  b.send({houseLift:{id:'t35',call:0}})
  const back=await leg(b,s=>s.from===1&&s.to===0);assert.ok(back.start>=opened(spec,one),'only after it has been upstairs')
})
