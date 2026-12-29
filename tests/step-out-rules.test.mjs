// B2136: the rules by which a walker steps on the road (step-out-rules.js) and by which cars let each other by and keep out of each other
// (spacing.js, overtake.js, lane-path.js); step-out.test.mjs runs them all together.
import test from 'node:test'
import assert from 'node:assert/strict'
import {looks,decide,fresh,leave,lag,ASKED,BLOCKED,STUCK} from '../public/step-out-rules.js'
import {clearance,sidestep,patience,roomAt,MOST} from '../public/spacing.js'
import {sideFree} from '../public/overtake.js'
import {lanePath} from '../public/lane-path.js'
import {zebraAt} from '../public/crossings-rules.js'

const EAST=-Math.PI/2,WEST=Math.PI/2
const car=(x,z,a,v,more)=>({x,y:0,z,a,v,ride:true,flow:true,queued:false,rests:false,bend:null,half:2.25,seat:1,...more})
// A walker south of a road along x, about to go north over it: 7 m in 5 s.
const over=(...cars)=>({...looks(cars,0,0,4,0,-1,1.4,0,-1,5.3,1.4)})

test('one at the kerb goes when nobody comes, lets a car by that could not stop, and one that could until it has asked',()=>{
  const none=over();assert.equal(none.hard,Infinity);assert.equal(none.soft,Infinity)
  assert.ok(over(car(-12,1.7,EAST,10)).hard<Infinity,'too close to stop')
  const far=over(car(-28,1.7,EAST,10));assert.equal(far.hard,Infinity);assert.ok(far.soft<Infinity,'it can still stop')
  assert.equal(over(car(-28,1.7,WEST,10)).soft,Infinity,'it drives away');assert.equal(over(car(-28,1.7,EAST,10,{y:6})).soft,Infinity,'on the bridge above')
  assert.ok(over(car(-28,1.7,EAST,10,{hard:true})).hard<Infinity,'a bus does not stop for anybody')
  const st=fresh()
  assert.ok(!decide(st,0,1,false,4,none).wait);leave(st)
  assert.ok(decide(st,0,1,false,4,far).wait&&!st.asks);assert.ok(decide(st,4.1,1,false,4,far).wait&&st.asks,'asks, and the car gets to see it')
  assert.ok(!decide(st,4+ASKED+.1,1,false,4,far).wait,'then it goes')
  assert.ok(decide(st,4+ASKED+.1,1,false,4,over(car(-12,1.7,EAST,10))).wait,'but never before one that cannot stop')
  leave(st);assert.ok(decide(st,0,1,true,4,far).asks,'at a zebra it asks at once')
})
test('out on the road it stops before a lane, hurries out of one, and nothing holds it for good',()=>{
  const st=fresh(),look=o=>({hard:Infinity,soft:Infinity,block:Infinity,within:false,...o})
  assert.ok(decide(st,0,2,false,4,look({hard:.5})).wait);assert.ok(!decide(st,0,2,false,4,look({hard:2})).wait)
  const out=decide(st,0,2,false,4,look({hard:0,within:true}));assert.ok(out.haste&&!out.wait)
  assert.ok(decide(st,10,2,false,4,look({block:.2})).wait);assert.ok(!decide(st,10.1+STUCK,2,false,4,look({block:.2})).wait)
  leave(st);decide(st,0,1,false,4,look({block:1}));assert.ok(decide(st,BLOCKED-1,1,false,4,look({block:1})).wait);assert.ok(!decide(st,BLOCKED+1,1,false,4,look({block:1})).wait)
  // What it waited is made up for again.
  const l=fresh();l.wait=true;let held=0;for(let i=0;i<60;i++)held+=lag(l,.1,true)
  assert.ok(Math.abs(held-6)<1e-9);l.wait=false;for(let i=0;i<600;i++)held+=lag(l,.1,true)
  assert.ok(Math.abs(held)<1e-9)
})
test('two cars whose ways cross do not wait for each other, and one that has stood for long goes on',()=>{
  const a={x:0,y:0,z:5},b={x:-5.5,y:0,z:0}
  const forA=clearance(a,0,false,[car(b.x,b.z,EAST,5,{seat:2})],false,1,{on:false,seat:1},5),forB=clearance(b,EAST,false,[car(a.x,a.z,0,5,{seat:1})],false,1,{on:false,seat:2},5)
  assert.ok((forA===Infinity)!==(forB===Infinity),forA+' '+forB)
  const p=patience(5);for(let t=0;t<MOST+5.5;t+=.5)p.stand(t,.5,0)
  assert.equal(p.pushing(MOST+6),2)
  assert.ok(clearance({x:0,y:0,z:0},0,false,[car(0,-5.3,0,0)],2)<.3,'never through the queue ahead')
})
test('the stop line of the street it turns out of, and the queue there, hold nobody in the bend',()=>{
  const me={x:0,y:0,z:0},line={x:0,y:0,z:-12,stop:2.6}
  assert.ok(clearance(me,0,false,[line])<Infinity);assert.ok(clearance(me,0,false,[{...line,hx:0,hz:-1}])<Infinity);assert.equal(clearance(me,0,false,[{...line,hx:1,hz:0}]),Infinity)
  const bend={on:true,x1:1.5,z1:-4.5,x2:6,z2:-6,seat:9},queue=car(-.5,-12.5,Math.PI,0,{queued:true})
  assert.notEqual(sidestep(me,0,[queue]),0);assert.equal(sidestep(me,0,[queue],bend),0)
})
test('a car starts its trip only where there is room, and one after the other',()=>{
  assert.ok(!roomAt([car(503,500,0,0)],500,500,10));assert.ok(roomAt([car(520,500,0,0)],500,500,10))
  assert.ok(!roomAt([],502,500,10.1),'another began there just now');assert.ok(roomAt([],502,500,12))
})
test('no car moves aside onto somebody, and a walker knows a zebra when it stands at one',()=>{
  const me={speed:3,seat:1},at={x:0,y:0,z:0}
  assert.ok(sideFree(me,at,0,2.25,[],1));assert.ok(!sideFree(me,at,0,2.25,[{x:2.2,y:0,z:0}],1));assert.ok(sideFree(me,at,0,2.25,[{x:-2.2,y:0,z:0}],1))
  const zebra=[{x:0,z:0,dx:1,dz:0,half:2,hw:3.5}]
  assert.ok(zebraAt(zebra,0,4.5));assert.ok(!zebraAt(zebra,6,0));assert.ok(!zebraAt([],0,0))
})
test('where two carriageways meet in one street the lanes of both ways stay apart',()=>{
  const lane=l=>l.oneway?-1.3:2.6,mid=[0,0],leg=(from,to,oneway)=>({from,to,oneway,len:Math.hypot(to[0]-from[0],to[1]-from[1])})
  // The two one-way lines run together in the middle of the street west of x 0.
  const out=lanePath([leg([-60,0],mid,false),leg(mid,[60,9],true)],lane),back=lanePath([leg([60,-9],mid,true),leg(mid,[-60,0],false)],lane)
  const at=(way,x)=>{for(let k=1;k<way.length;k++){const [a,b]=[way[k-1],way[k]];if((a[0]-x)*(b[0]-x)<=0&&a[0]!==b[0])return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}}
  for(let x=-30;x<=0;x+=5)assert.ok(at(out,x)-at(back,x)>2,x+': '+(at(out,x)-at(back,x)))
})
