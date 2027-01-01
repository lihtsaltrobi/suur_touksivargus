// B2136: the rules by which a walker steps on the road (step-out-rules.js) and by which cars let each other by and keep out of each other
// (spacing.js, overtake.js, lane-path.js); step-out.test.mjs runs them all together.
import test from 'node:test'
import assert from 'node:assert/strict'
import {looks,decide,fresh,leave,lag,evade,ASKED,BLOCKED,STUCK} from '../public/step-out-rules.js'
import {clearance,sidestep,patience,roomAt,swings,MOST} from '../public/spacing.js'
import {sideFree} from '../public/overtake.js'
import {sampler} from '../public/traffic.js'
import {note,carry} from '../public/traffic-turns.js'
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
test('B2385 a walker does not walk into the side of a car that creeps over its way, nor wait where a lorry comes round over the kerb',()=>{
  // Along x at 1.4 m/s, at x 0 now.
  const way=sampler([[-20,0],[20,0]],1.4),u=20/1.4,all=()=>true,none=()=>false;way.at(u)
  const does=(near,at=0,fits=all,st=fresh(),oz=0)=>{const side=evade(st,near,0,0,oz,way,u,0,oz,1,0,at,fits);return {side,wait:st.wait,haste:st.haste,back:st.back}},goes={side:0,wait:false,haste:false,back:false}
  assert.deepEqual(does([]),goes);assert.deepEqual(does([car(2.5,-9,Math.PI,0)]),goes,'one that stands is for looks() to see')
  assert.deepEqual(does([car(2.5,8,Math.PI,2)]),goes,'it drives away')
  assert.ok(does([car(2.5,-3,Math.PI,1)]).wait,'a creeping car comes over its way');assert.ok(does([car(2.5,-3,Math.PI,1)],2).wait,'out on the road too')
  assert.deepEqual(does([car(2.5,-3,Math.PI,1,{y:6})]),goes,'on the bridge above')
  // One heads straight for it: aside where there is room, else back, or on.
  const at=car(0,-6,Math.PI,3),away=does([at]);assert.ok(away.side||away.back||away.haste,JSON.stringify(away));assert.equal(does([at],0,none).side,0);assert.ok(does([at],0,none).back||does([at],0,none).haste)
  // Held at the kerb for the green one it does not step out, but aside or back.
  const held=does([at],1);assert.ok((held.side||held.back)&&!held.haste)
  // It stays aside till the lorry is by.
  const st=fresh(),lorry=car(-4,-2.6,EAST,3,{half:4.1,bend:{on:true,x1:0,z1:-1.9,x2:2.2,z2:-.9}}),aside=does([lorry],0,all,st)
  assert.ok(aside.side,JSON.stringify(aside));assert.equal(does([lorry],0,all,st,aside.side).side,aside.side);assert.equal(does([car(20,0,EAST,3)],0,all,st,aside.side).side,0)
  // Stepping back is seen in its clock, and made up for.
  const b=fresh();b.back=true;assert.ok(lag(b,.1,true)>.1)
})
test('B2385 a long body turns at a walking pace where somebody stands, and no car begins its trip on one who walks there',()=>{
  const p={x:0,y:0,z:0},turn={on:true,x1:0,z1:-4,x2:2,z2:-5.5},straight={on:true,x1:0,z1:-5,x2:0,z2:-7.5},man={x:-2.5,y:0,z:3}
  assert.ok(swings(p,0,4.1,[man],turn));assert.ok(!swings(p,0,4.1,[man],straight));assert.ok(!swings(p,0,4.1,[{...man,z:14}],turn));assert.ok(!swings(p,0,4.1,[car(-2.5,3,0,3)],turn));assert.ok(!swings(p,0,4.1,[{...man,y:6}],turn))
  assert.ok(!roomAt([{x:702,y:0,z:700}],700,700,50));assert.ok(roomAt([{x:706,y:0,z:700}],700,700,60))
})
test('B2385 who has turned back goes on the way it faces, not on into the road',()=>{
  const actor={position:{x:0,y:0,z:0},rotation:{y:-Math.PI/2}},o={actor,till:.2};note(o,0);actor.position.x=.8;note(o,.2)
  // At .3 it turned; at .4 it is asked, a step back from there, and faces west.
  actor.position.x=1;actor.rotation.y=Math.PI/2;o.till=.9;note(o,.4);carry(o,.1);assert.ok(actor.position.x<1,String(actor.position.x))
})
test('two cars whose ways cross do not wait for each other, and one that has stood for long goes on',()=>{
  const a={x:0,y:0,z:5},b={x:-5.5,y:0,z:0}
  const forA=clearance(a,0,false,[car(b.x,b.z,EAST,5,{seat:2})],false,1,{on:false,seat:1},5),forB=clearance(b,EAST,false,[car(a.x,a.z,0,5,{seat:1})],false,1,{on:false,seat:2},5)
  assert.ok((forA===Infinity)!==(forB===Infinity),forA+' '+forB)
  const p=patience(5);for(let t=0;t<MOST+5.5;t+=.5)p.stand(t,.5,0)
  assert.equal(p.pushing(MOST+6),2)
  assert.ok(clearance({x:0,y:0,z:0},0,false,[car(0,-5.3,0,0)],2)<.3,'never through the queue ahead')
  const red=patience(5);for(let t=0;t<MOST+5.5;t+=.5)red.stand(t,.5,0,true)
  assert.notEqual(red.pushing(MOST+6),2,'a red light is no knot')
})
test('B2337 one stops further off for a lorry that swings its trailer through the junction',()=>{
  const bend=tows=>({seat:2,on:true,tows,x1:1,z1:0,x2:1,z2:0}),room=tows=>clearance({x:0,y:0,z:12},0,false,[car(-7,0,EAST,5,{seat:2,bend:bend(tows)})],false,1,{on:false,seat:1},5)
  assert.ok(room(false)<Infinity);assert.ok(Math.abs(room(false)-room(true)-3)<.01,room(false)+' '+room(true))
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
test('B2337 of two cars in the very same place one goes and the other waits',()=>{
  // As two stood by Haabersti for 12 minutes: 1.5 mm apart in the same bend.
  const a={x:-4979.356538,z:1795.473047,bend:{seat:55,on:true,x1:-4977.036103,z1:1794.550672,x2:-4974.151055,z2:1795.580574}},b={x:-4979.355926,z:1795.471747,bend:{seat:126,on:true,x1:-4977.038362,z1:1794.541549,x2:-4974.212287,z2:1795.546191}}
  const yaw=q=>Math.atan2(-(q.bend.x1-q.x),-(q.bend.z1-q.z)),see=(me,other)=>clearance({...me,y:0},yaw(me),false,[car(other.x,other.z,yaw(other),0,{seat:other.bend.seat,bend:other.bend})],false,1,me.bend,0)
  // The one that may go gets further off, never the other in turn: they overtook each other by millimetres and stood.
  for(const seats of [[55,126],[126,55]]){
    const two=[structuredClone(a),structuredClone(b)];two.forEach((q,i)=>q.bend.seat=seats[i]);let went=null
    for(let k=0;k<100;k++){
      const free=[see(...two)>.15,see(two[1],two[0])>.15];assert.equal(free.filter(Boolean).length,1,k+' '+free)
      const i=free.indexOf(true),q=two[i],w=yaw(q);assert.equal(i,went??=i,'step '+k);q.x-=Math.sin(w)*.01;q.z-=Math.cos(w)*.01
    }
  }
})
test('B2337 a car makes room for a player who stands over the middle of the road, not for one who drives or a wreck',()=>{
  const me={x:0,y:0,z:0},other=more=>[{x:-1.4,y:0,z:-6,a:Math.PI,ride:'Rig',speed:0,...more}]
  assert.ok(Math.abs(sidestep(me,0,other())-.75)<1e-9);assert.equal(sidestep(me,0,other({speed:8})),0);assert.equal(sidestep(me,0,other({speed:undefined,hard:true})),0);assert.equal(sidestep(me,0,other({ride:''})),0)
})
