// B2079: friends in helicopters and boats: seated as in a car (public/seats.js), and the bodies one on foot meets (craft-body-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {layouts,capacity,vehicleOf,craftOf,seatOf,mostSeats,offer,choose,riding,crew,together,passengers,seatPose} from '../public/seats.js'
import {boats} from '../public/boat-rules.js'
import {crafts} from '../public/autod-rules.js'
import {validHeli} from '../public/heli-rules.js'
import {bodiesOf} from '../public/craft-body-rules.js'
import {over,support} from '../public/car-bodies.js'
import {solid} from '../public/shapes.js'

const types=Object.keys(layouts).filter(craftOf)
test('every helicopter and boat has its seats, inside its body, none on another or on the pilot',()=>{
  for(const c of crafts)if(c.kind!=='yacht')assert.equal(craftOf(c.type),c.kind,c.type)
  for(const t of Object.keys(boats))assert.equal(craftOf(t),'boat',t)
  for(const t of types){
    const L=layouts[t],spots=[...L.seats.map(([x,z])=>[x,z]),L.pilot||[0,0]];assert.ok(capacity(t)>=1&&capacity(t)<=mostSeats,t)
    for(let i=0;i<spots.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(spots[i][0]-spots[j][0],spots[i][1]-spots[j][1])>=.5,t+' '+i+' '+j)
    const b=bodiesOf(t)[0];assert.ok(b,t);for(const [x,z] of spots)assert.ok(Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2,t)
  }
})
test('whose vehicle it is: the make in the snapshot, planes and jetpacks take nobody',()=>{
  const heli={s:1,p:0,r:0};assert.equal(vehicleOf({heli}),'kiil');assert.equal(vehicleOf({heli:{...heli,t:'kotkas'}}),'kotkas');assert.equal(vehicleOf({heli:{...heli,t:'Car'}}),'kiil')
  assert.equal(vehicleOf({heli:{...heli,k:1}}),'');assert.equal(vehicleOf({boat:'rib'}),'rib');assert.equal(vehicleOf({ride:'Car',boat:'rib'}),'Car');assert.equal(vehicleOf({}),'')
  assert.deepEqual(validHeli({...heli,t:'saask',x:1}),{...heli,t:'saask'});assert.deepEqual(validHeli({...heli,t:'<b>'}),heli);assert.deepEqual(validHeli({...heli,k:3,t:'saask'}),{...heli,k:3})
  assert.deepEqual(seatOf({seat:{with:3,at:5}}),{with:3,at:5});assert.equal(seatOf({seat:{with:3,at:7}}),null)
  const pilot={id:1,heli},guest={id:2,seat:{with:1,at:1}};assert.equal(crew(pilot,1),1);assert.ok(together(guest,pilot,1))
})
test('a seat is offered beside one that stands or drifts, not beside one that goes, is high up or is full',()=>{
  const heli={s:0,p:0,r:0,t:'saask'},pilot={id:1,room:'city',x:0,y:5,z:0,a:0,heli,rideKey:'abcdefgh12'},me={room:'city',x:3,y:5,z:1}
  assert.deepEqual(offer([pilot],9,me),{with:1,at:1,type:'saask',d:Math.hypot(3,1),key:'abcdefgh12'});assert.equal(offer([pilot],9,me,()=>4),null)
  assert.equal(offer([{...pilot,y:9}],9,me),null);assert.equal(offer([pilot,{id:2,seat:{with:1,at:1}}],9,me),null)
  const boat={id:1,room:'city',x:0,y:0,z:0,a:0,boat:'kaater'}
  assert.equal(offer([boat],9,{room:'city',x:1.2+3,y:1.5,z:3}).type,'kaater','over its side, from a quay');assert.equal(offer([boat],9,{room:'city',x:6,y:0,z:0}),null)
  assert.equal(choose([boat,...[2,3,4,5].map((id,i)=>({id,seat:{with:1,at:i+1}}))],9,1,'kaater'),5)
})
test('riding on: while it is flown; a crash, a landing pilot and a pilot who is gone end it',()=>{
  const heli={s:1,p:0,r:0,t:'kiil5'},now=1e12
  assert.equal(riding({room:'city',heli},'kiil5',now),'');assert.equal(riding({room:'city'},'kiil5',now),'out');assert.equal(riding({room:'city',fall:now-100},'kiil5',now),'crash')
  assert.equal(riding({room:'home',heli},'kiil5',now),'gone');assert.equal(riding({room:'city',boat:'rib'},'rib',now),'')
})
test('getting out: never in the air, always where alight() says; a lost pilot is waited for five seconds, then one is set down',()=>{
  let now=1e12,list=[];const said=[],actors=new Map([[1,{position:{x:10,y:40,z:0},rotation:{y:0}}]]),p={x:0,y:0,z:0,a:0,room:'city'}
  const net={id:9,online:true,now:()=>now,update(){}},high=v=>v.y>10?'Maandumisel saad välja':''
  const s=passengers({p,net,actors,toast:t=>said.push(t),name:()=>'Mari',others:()=>list,blocked:()=>false,reset(){},alight:(t,v)=>({x:v.x+3,y:1,z:v.z}),may:(t,v)=>high(v)})
  const pilot={id:1,room:'city',x:10,y:40,z:0,a:0,heli:{s:1,p:0,r:0,t:'kiil5'}};list=[pilot]
  const sit=()=>{s.board({with:1,at:1,type:'kiil5'});s.update()}
  sit();assert.deepEqual([p.x,p.y],[10.45,40]);assert.ok(s.held());s.leave();assert.ok(p.seat,'not in the air')
  actors.get(1).position.y=2;s.update();assert.equal(s.held(),'');s.leave();assert.equal(p.seat,undefined);assert.deepEqual([p.x,p.y],[13,1])
  sit();actors.get(1).position.y=50;s.update();actors.delete(1);list=[];s.update();now+=4000;s.update();assert.ok(p.seat);now+=1500;s.update();assert.equal(p.seat,undefined);assert.equal(p.y,1,'on the ground, not at 50 m');assert.match(said.at(-1),/läks ära/)
  actors.set(1,{position:{x:10,y:3,z:0},rotation:{y:0}});list=[pilot];sit();list=[{...pilot,heli:undefined,fall:now-50}];s.update();assert.equal(p.seat,undefined);assert.equal(p.fall,now)
})
test('what one on foot meets: the cabin stops him, the tail is over a boat\'s deck he may stand on',()=>{
  const at=(t,y=0)=>bodiesOf(t).map(b=>({...solid(b.x,b.z,b.w,b.d,y+b.top),base:y+b.base,stand:!!b.stand}))
  for(const t of ['kiil','saask','kiil5','kotkas'])assert.ok(over(at(t)[0],0,0,0),t)
  for(const t of Object.keys(boats)){const l=at(t,.35);assert.ok(over(l[0],0,0,0),'swimming, one does not pass through '+t);const s=support(l,0,0,boats[t].sub?l[0].h+.05:.4);assert.ok(Math.abs(s.y-(boats[t].sub?l[0].h:.4))<.01,t)}
})
