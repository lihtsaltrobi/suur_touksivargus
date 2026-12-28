// B1809: out of a moving car: the car rolls on, the player falls, slides and is hurt by the speed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {vehicles} from '../public/motion.js'
import {jump,jumps,closed,jumpHurt,slideOf,going,slideWay,lieSide,door,slideTo,reach,validBail,spill,pack,rollOf,left} from '../public/rollaway-rules.js'
import {passengers,riding,seatOf} from '../public/seats.js'
import {park,presence} from '../server/msg/position.mjs'
import {hits} from '../server/msg/hits.mjs'
import {tumble,drive} from '../public/physics.js'
import {T,person} from '../public/art.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),ms=kmh=>kmh/3.6,open=()=>true
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,a+' is not '+b)

test('a jump is only out of a closed vehicle and above 15 km/h, either way',()=>{
  assert.ok(!jumps('Car',ms(14.9))&&jumps('Car',ms(15.1))&&jumps('Car',-ms(20))&&!jumps('Car',0))
  for(const type of ['Van','Truck','Rig','Tank','SUV'])assert.ok(jumps(type,8),type)
  // What one sits on has its own falls; anything unknown is no vehicle.
  for(const type of ['Moto','Bolt','Bike','Skate','Quad','ski','','constructor',undefined,null])assert.ok(!jumps(type,20)&&!closed(type),String(type))
})
test('health lost by speed: next to nothing when slow, much above 80 km/h, all at 130',()=>{
  const at=k=>jumpHurt(ms(k))
  assert.equal(at(10),0);assert.equal(at(15),0);assert.ok(at(20)<=1)
  assert.ok(at(30)>=2&&at(30)<=6);assert.ok(at(50)>=10&&at(50)<=20);assert.ok(at(80)>=35&&at(80)<=45);assert.ok(at(100)>=55&&at(100)<100)
  assert.equal(at(130),100);assert.equal(at(250),100);assert.equal(at(-50),at(50))
  for(let k=0;k<200;k++)assert.ok(at(k+1)>=at(k))
})
test('the slide starts at the speed of the car and is over before one gets up',()=>{
  for(const k of [16,30,50,100,200]){const s=slideOf(ms(k));near(2*s.distance/s.duration,ms(k),1e-9);assert.ok(s.duration<=1.2)}
})
test('the way a car goes over the ground, forward, backward and sliding',()=>{
  near(going({a:.7,speed:10}).way,.7);near(going({a:0,speed:-10}).speed,10);near(Math.abs(going({a:0,speed:-10}).way),Math.PI)
  // side grows towards an increasing heading: to the left, as physics.js drive() moves it
  const p={ride:'Car',x:0,y:0,z:0,a:0,speed:10,side:3},g=going(p);drive(p,0,1/120,[],[])
  assert.ok(Math.abs(Math.atan2(-p.x,-p.z)-g.way)<.02)
})
test('one leaves by the own door, by the other where a wall is near, and behind between two walls',()=>{
  const v={x:0,y:0,z:0,a:0},o={dir:-1,off:1.55,back:2.8,edge:1.2}
  let d=door(v,o,open);near(d.x,-1.55);assert.equal(d.dir,-1)
  d=door(v,o,x=>x>-1.4);near(d.x,1.55);assert.equal(d.dir,1)
  d=door(v,o,x=>Math.abs(x)<1.1);assert.equal(d.dir,0);near(d.z,2.8);near(d.x,0)
  // A thin fence between the car and the spot counts too.
  assert.equal(door(v,o,x=>Math.abs(x+1.4)>.1).dir,1)
  // Turned: heading 90° looks along -x, the left is +z.
  d=door({...v,a:Math.PI/2},o,open);near(d.z,1.55);near(d.x,0)
})
test('the slide goes a little away from the car and the body lies out from it, also in reverse',()=>{
  assert.ok(slideWay(0,0,-1)>0&&slideWay(0,0,1)<0) // a larger heading is further left
  assert.equal(lieSide(0,0,-1),-1);assert.equal(lieSide(Math.PI,0,-1),1)
  const a=slideWay(Math.PI,0,-1);assert.ok(-Math.sin(a)<0,'still to the left, away from the car')
})
test('the slide ends before a wall ahead; with a wall beside the body lies along the way',()=>{
  const q={x:0,z:0}
  let s=slideTo(q,0,8,-1,open);near(s.distance,8,.16);assert.equal(s.side,-1)
  s=slideTo(q,0,8,-1,(x,z)=>z>-4);assert.ok(s.distance>3&&s.distance<4);assert.equal(s.side,-1)
  s=slideTo(q,0,8,-1,x=>x>-1);near(s.distance,8,.16);assert.equal(s.side,0)
  s=slideTo(q,0,8,0,(x,z)=>z>-4);assert.ok(s.distance<=4-reach.beside+.2)
  assert.equal(slideTo(q,0,8,-1,()=>false).distance,0)
})
test('the fall on the wire, and the body: down on the ground across its way, whole turns, standing again',()=>{
  assert.ok(validBail([14,-1])&&validBail([0,0]))
  for(const b of [null,[],[1],[1,2],['1',0],[NaN,0],[-1,0],[500,1],{0:1,1:1,length:2}])assert.ok(!validBail(b)&&spill(b)===undefined)
  assert.deepEqual([4,8,20].map(v=>spill([v,1]).rolls),[0,1,2]);assert.equal(spill([20,0]).rolls,0)
  for(let n=0;n<12;n++)for(const side of [-1,1]){
    const m=person(new T.Group()),pose=tumble(1.7e12+n*997,true,spill([20,side])),head=()=>{m.updateMatrixWorld(true);return m.userData.joints.body.localToWorld(new T.Vector3(0,1.8,0))}
    let low=9,high=0
    for(let t=0;t<1.1;t+=1/30){pose(m,t);const h=head();low=Math.min(low,h.y);if(t>.5)high=Math.max(high,h.y);assert.ok(Number.isFinite(h.x+h.y+h.z))}
    assert.ok(low>-.25,'head not in the ground: '+low);assert.ok(high<1.1,'down after half a second: '+high)
    pose(m,1.1);const h=head();assert.ok(h.x*side>.4&&Math.abs(h.x)>Math.abs(h.z),'the head lies out to its side')
    pose(m,1.65);near(m.rotation.x,0,1e-6);near(m.position.y,0,1e-6);near(m.position.z,0,1e-6);near(head().y,1.62,.02)
  }
})
const c={id:'traffic:1',ride:'Car',x:10.123,y:.09,z:5,a:1.23456,speed:12,wear:.5,color:0x336699,crush:[.5,0,0,0],glass:0,lamps:0,tyres:0,police:true}
test('the server takes only the car the player drove, going on from where it was',()=>{
  const r=pack(c),p={id:7,x:8,z:5},entry={id:'traffic:1',type:'Car',owner:7}
  assert.deepEqual(rollOf(r,p,entry),{...r})
  assert.equal(rollOf(r,p,{...entry,owner:8}),undefined);assert.equal(rollOf(r,p,undefined),undefined);assert.equal(rollOf(r,p,{...entry,type:'Van'}),undefined)
  assert.equal(rollOf({...r,x:500},p,entry),undefined,'it starts beside its player')
  // It may be far from the player later, but not hop.
  assert.equal(rollOf({...r,x:215},p,entry,{...r,x:210},.06).x,215)
  assert.equal(rollOf({...r,x:400},p,entry,{...r,x:210},.06).x,210)
  for(const bad of [null,1,'x',{},{...r,x:NaN},{...r,type:'Moto'},{...r,type:'constructor'},{...r,id:5},{...r,v:Infinity}])assert.equal(rollOf(bad,p,entry),undefined)
  const odd=rollOf({...r,v:900,wear:99,color:'red',crush:'x',glass:-1,lamps:{},taxi:1,junk:'y'.repeat(999)},p,entry)
  assert.ok(odd.v<=vehicles.Car.speed*1.6&&odd.wear===3&&!('color' in odd)&&!('crush' in odd)&&!('taxi' in odd)&&!('junk' in odd))
})
test('with its player gone the car stands for everybody where it was last',()=>{
  const roll=pack(c),state={rev:4,values:{'ride:traffic:1':{id:'traffic:1',type:'Car',x:0,z:0,a:0,owner:7,turbo:true}}},sent=[]
  const w={room:()=>state,inRoom:(k,o)=>sent.push(o)},p={id:7,roll}
  park(w,p)
  const v=state.values['ride:traffic:1'];assert.deepEqual([v.x,v.z,v.owner,v.turbo,v.wear],[roll.x,roll.z,undefined,true,.5]);assert.ok(!('v' in v)&&!('y' in v))
  assert.equal(state.rev,5);assert.equal(sent.length,1);assert.equal(p.roll,undefined)
  park(w,p);assert.equal(state.rev,5)
  // Already left by its page, or somebody else's by now: untouched.
  assert.equal(left({'ride:traffic:1':{x:1}},roll),false);assert.equal(left({},roll),false)
})
test('a rolling car knocks a player down as a driven one does; without one the page has nothing to hit with',()=>{
  const p={id:1,room:'city',x:300,y:0,z:0,a:0,ride:'',roll:{...pack(c),x:0,y:0,z:0,a:0,v:12}},q={id:2,room:'city',x:0,y:0,z:-1.5,ride:''},out=[]
  const ctx={p,now:1e6,c:{nextContact:0},w:{leaps:{calm:()=>false},peers:new Map([[1,p],[2,q]]),all:o=>out.push(o)}}
  hits.contact({pos:{speed:0},contact:{id:2,roll:true}},ctx);assert.ok(out[0]?.contact.strength>8)
  p.roll=undefined;ctx.c.nextContact=0;hits.contact({pos:{speed:20},contact:{id:2,roll:true}},ctx);assert.equal(out.length,1)
})
test('without its driver a car rolls to rest by itself, straight on',()=>{
  const p={...c,x:0,y:0,z:0,a:0,wear:0,speed:14,side:0,yaw:0}
  let t=0;while(Math.hypot(p.speed,p.side)>.12&&t<60){drive(p,0,1/60,[],[],{steer:0,brake:false,grade:0,surface:1,hold:1});t+=1/60}
  assert.ok(t>8&&t<40,'stops after '+t);assert.ok(-p.z>50&&-p.z<200&&Math.abs(p.x)<1)
})
test('passengers ride on in it until it stands, whatever its driver does',()=>{
  const roll={type:'Car',wear:0,v:9},d={id:1,room:'city',ride:'',fall:1000,roll}
  assert.equal(riding(d,'Car',1100),'');assert.equal(riding({...d,ride:'Van'},'Car',1100,true),'')
  assert.equal(riding({...d,ride:'Car',roll:undefined},'Car',1100,true),'out','not into the next car')
  assert.equal(riding({...d,roll:{...roll,wear:3}},'Car',1100),'wreck');assert.equal(riding({...d,roll:undefined},'Car',1100),'crash')
  assert.deepEqual(seatOf({seat:{with:1,at:1,roll:true}}),{with:1,at:1,roll:true});assert.deepEqual(seatOf({seat:{with:1,at:1,roll:5}}),{with:1,at:1})
  const at=(x,z)=>({position:{x,y:0,z},rotation:{y:0}}),driver={id:1,room:'city',ride:'Car',speed:12,rideKey:'abcdefgh1234'}
  let list=[driver],leapt=null;const p={room:'city',x:0,y:0,z:0,a:0},rolled=at(50,0)
  const s=passengers({p,net:{id:2,online:true,now:()=>5000,update(){}},others:()=>list,actors:new Map([[1,at(0,0)]]),blocked:()=>false,toast(){},name:()=>'Jüri',reset(){},rolled:()=>rolled,
    jump:(v,seat)=>{if(v.speed<5)return false;leapt={v,seat};p.seat=undefined;return true}})
  s.board({with:1,at:1,type:'Car',key:'abcdefgh1234'});s.update();assert.ok(p.seat&&p.x<1)
  list=[{...driver,ride:'',speed:undefined,roll}];s.update();assert.ok(p.seat.roll&&p.x>49)
  s.leave();assert.equal(leapt.v.speed,9);assert.ok(!p.seat)
  // Those who stay get out beside it once it stands: the player has no ride key any more then.
  s.board({with:1,at:1,type:'Car',key:'abcdefgh1234'});s.update();list=[{id:1,room:'city',ride:''}];s.update();assert.ok(!p.seat&&p.x>50)
  // At a crawl it is the ordinary way out.
  list=[{...driver,speed:1}];s.board({with:1,at:1,type:'Car',key:'abcdefgh1234'});s.update();leapt=null;s.leave();assert.ok(!leapt&&!p.seat)
})
test('only the player\'s own wish is a jump; police, a knockout and the collector still set the car down',()=>{
  assert.match(read('public/keys.js'),/getOut\(\);return true/);assert.match(read('public/actions.js'),/return getOut\(\)/)
  for(const f of ['police-play.js','wounds.js','inkasso.js','weapons-play.js'])assert.doesNotMatch(read('public/'+f),/getOut/)
  assert.ok(presence.pos)
})
