// B1147: vehicle collisions by mass (collide-rules.js): who slows, who is shoved and spun, and who is dented how much.
import test from 'node:test'
import assert from 'node:assert/strict'
import {collide,body,own,rest,meet,bounce,farthest,spinCap} from '../public/collide-rules.js'
import {crashWear} from '../public/crash.js'
import {firm} from '../public/thing-rules.js'
import {drive} from '../public/physics.js'
import {validCrash} from '../public/accident-rules.js'

const kmh=50,v=kmh/3.6
const momentum=(r)=>[r.A.kg*r.hit.a.vx+r.B.kg*r.hit.b.vx,r.A.kg*r.hit.a.vz+r.B.kg*r.hit.b.vz]
const before=(r)=>[r.A.kg*r.A.vx+r.B.kg*r.B.vx,r.A.kg*r.A.vz+r.B.kg*r.B.vz]
const row=(r)=>({a:+r.a.kmh.toFixed(1),b:+r.b.kmh.toFixed(1),blowA:+r.a.blow.toFixed(1),blowB:+r.b.blow.toFixed(1)})

test('momentum is kept and no energy is made, in every pair and every way of meeting',()=>{
  for(const how of ['head','side','parked'])for(const [x,y] of [['bus','Car'],['Car','Car'],['Car','Bolt'],['Bolt','Van'],['Truck','SUV'],['Moto','Car']]){
    const r=meet(x,y,kmh,how),[px,pz]=before(r),[qx,qz]=momentum(r)
    assert.ok(Math.abs(px-qx)<1e-6*r.A.kg*v&&Math.abs(pz-qz)<1e-6*r.A.kg*v,how+' '+x+' '+y)
    const e0=r.A.kg*(r.A.vx**2+r.A.vz**2)+r.B.kg*(r.B.vx**2+r.B.vz**2)
    const e1=r.A.kg*(r.hit.a.vx**2+r.hit.a.vz**2)+r.B.kg*(r.hit.b.vx**2+r.hit.b.vz**2)+r.A.inertia*r.hit.a.w**2+r.B.inertia*r.hit.b.w**2
    assert.ok(e1<=e0*1.001,'energy '+how+' '+x+' '+y)
    assert.ok(Math.abs(r.hit.a.w)<=spinCap&&Math.abs(r.hit.b.w)<=spinCap)
  }
})

test('head-on at 50 km/h: a bus hardly slows on a car, two equal cars share it, a scooter bounces off a van',()=>{
  const bus=meet('bus','Car',kmh,'head'),cars=meet('Car','Car',kmh,'head'),scooter=meet('Car','Bolt',kmh,'head'),van=meet('Bolt','Van',kmh,'head')
  console.log('head-on 50 km/h, after (km/h) and blow (m/s):',JSON.stringify({bus:row(bus),cars:row(cars),scooter:row(scooter),van:row(van)}))
  // The bus goes on forward at over 35 km/h; the car is thrown back the way it came.
  assert.ok(bus.a.speed*3.6>35&&bus.b.speed<0,'the car goes backwards, with the bus')
  assert.ok(bus.b.blow>8*bus.a.blow,'the car takes the blow')
  // Equal cars: equal and opposite, both nearly stopped, each dented by half the closing speed.
  assert.ok(Math.abs(cars.a.blow-cars.b.blow)<1e-9&&Math.abs(cars.a.kmh-cars.b.kmh)<1e-9)
  assert.ok(Math.abs(cars.a.blow-v)<.05*v,'each feels its own 50 km/h: '+cars.a.blow)
  assert.ok(cars.a.kmh<15)
  // The scooter (with its rider) is thrown back, the car hardly feels it.
  assert.ok(scooter.b.speed<-5&&scooter.a.speed*3.6>40&&scooter.a.blow<2)
  assert.ok(van.a.speed<0&&van.b.speed*3.6>40&&van.a.blow>10*van.b.blow,'the scooter bounces off the van')
})

test('from the side at 50 km/h: the one hit is pushed sideways and turned round its centre',()=>{
  const bus=meet('bus','Car',kmh,'side'),cars=meet('Car','Car',kmh,'side'),scooter=meet('Car','Bolt',kmh,'side'),van=meet('Bolt','Van',kmh,'side')
  console.log('side 50 km/h, after (km/h) and blow (m/s):',JSON.stringify({bus:row(bus),cars:row(cars),scooter:row(scooter),van:row(van)}))
  for(const r of [bus,cars,scooter]){
    assert.ok(Math.abs(r.b.side)>Math.abs(r.b.speed)*5,'sideways, not along its nose')
    assert.ok(Math.abs(r.b.spin)>.5&&Math.abs(r.b.rest.turn)>.3,'turned: '+r.b.spin)
    assert.ok(Math.abs(r.a.spin)<1e-9,'the striker, hit square on its nose, does not turn')
  }
  // The heavier the striker, the harder the shove and the less it slows.
  assert.ok(bus.b.kmh>cars.b.kmh&&bus.a.kmh>cars.a.kmh)
  assert.ok(bus.b.rest.far>cars.b.rest.far&&cars.b.rest.far>1)
  // A scooter into the flank of a van: it stops and the van hardly moves.
  assert.ok(van.a.kmh<10&&van.b.kmh<5&&van.b.blow<1)
  // A side hit hurts the struck one less than head-on: only the speed into it counts and it moves away.
  assert.ok(cars.b.blow<meet('Car','Car',kmh,'head').b.blow)
})

test('the bounce and the slide keep cars on the ground: a little rebound, a short slide, never across the town',()=>{
  const r=meet('Car','Car',kmh,'parked')
  // Rear into a standing car of the same weight: the striker keeps (1-e)/2, the other gets (1+e)/2 of the speed.
  assert.ok(Math.abs(r.a.speed-v*(1-bounce)/2)<1e-6&&Math.abs(r.b.speed-v*(1+bounce)/2)<1e-6)
  assert.ok(r.b.rest.far>2&&r.b.rest.far<8,'slides '+r.b.rest.far)
  const bus=meet('Tank','Car',120,'head')
  assert.ok(bus.b.rest.far<=farthest+1e-9&&bus.b.rest.time<3)
  // Standing still, nothing happens; moving apart, nothing either.
  const A=body('Car',{speed:0}),B=body('Car',{z:-4.5})
  assert.equal(collide(A,B,0,-2.25,0,1).j,0)
  const away=body('Car',{speed:-5})
  assert.equal(collide(away,B,0,-2.25,0,1).j,0)
  assert.deepEqual(rest({vx:0,vz:0,w:0}),{dx:0,dz:0,far:0,turn:0,time:0,angle:Math.atan2(-0,-0)})
})

test('each is dented by its own blow: the bus keeps its paint, the car is nearly wrecked',()=>{
  const bus=meet('bus','Car',kmh,'head'),cars=meet('Car','Car',kmh,'head')
  assert.ok(crashWear(0,bus.a.blow)===0,'the bus only scuffed')
  assert.ok(crashWear(0,bus.b.blow,firm('Car'))>2.5,'the car nearly a wreck')
  assert.ok(crashWear(0,cars.a.blow)>.5&&crashWear(0,cars.a.blow)===crashWear(0,cars.b.blow))
})

test('drive(): a car shoves a parked one when the game lets it (shove), and stops on it like a wall when not',()=>{
  const p={ride:'Car',x:0,y:0,z:0,a:0,speed:v},seen=[]
  const parked={type:'Car',x:0,z:-6,a:0}
  let felt=0
  for(let i=0;i<30&&!seen.length;i++)felt=Math.max(felt,drive(p,0,1/60,[],[parked],{shove:(ride,hit)=>{seen.push({ride,hit});return true}}))
  assert.equal(seen.length,1)
  assert.equal(seen[0].ride,parked)
  const {hit}=seen[0]
  assert.ok(hit.b.vz<-v*.5,'the parked one goes on ahead: '+hit.b.vz)
  assert.ok(p.speed>v*.3&&p.speed<v*.5,'the car keeps some of its speed: '+p.speed)
  assert.ok(Math.abs(felt-hit.a.blow)<1e-9&&felt<v*.6)
  // A lorry into the same car keeps most of its speed and feels little.
  const q={ride:'Truck',x:0,y:0,z:0,a:0,speed:v};let blow=0
  for(let i=0;i<30&&!blow;i++)blow=drive(q,0,1/60,[],[{type:'Car',x:0,z:-8,a:0}],{shove:()=>true})
  assert.ok(q.speed>v*.8&&blow<3,'lorry '+q.speed+' '+blow)
  // Without shove (tests, other callers): as before, it stands like a wall.
  const r={ride:'Car',x:0,y:0,z:0,a:0,speed:v}
  for(let i=0;i<30&&r.speed>0;i++)drive(r,0,1/60,[],[{type:'Car',x:0,z:-6,a:0}])
  assert.ok(r.speed<=0&&r.speed>-2,'B956: it stops, or springs back a little: '+r.speed)
})

test('drive(): a lorry shoves a parked car too, it does not knock it away like a scooter',()=>{
  const q={ride:'Truck',x:0,y:0,z:0,a:0,speed:v},seen=[]
  for(let i=0;i<30&&!seen.length;i++)drive(q,0,1/60,[],[{type:'Car',x:0,z:-8,a:0}],{shove:(ride,hit)=>{seen.push(hit);return true},bump:()=>{seen.push('bump');return true}})
  assert.equal(seen.length,1);assert.notEqual(seen[0],'bump')
})

test('the room state keeps where a shoved car of the traffic slid from, and no farther than a slide goes',()=>{
  const o={id:'1,2,3',type:'Car',x:10,z:5,a:1,at:1000,until:61000,hard:false,by:1}
  assert.ok(validCrash('crash:1,2,3',o))
  assert.ok(validCrash('crash:1,2,3',{...o,from:[6,5,.5],slide:1.2,shoved:1000}))
  assert.ok(!validCrash('crash:1,2,3',{...o,from:[60,5,.5],slide:1.2,shoved:1000}))
  assert.ok(!validCrash('crash:1,2,3',{...o,from:[6,5],slide:1.2,shoved:1000}))
  assert.ok(!validCrash('crash:1,2,3',{...o,from:[6,5,0],slide:9,shoved:1000}))
})
