import test from 'node:test'
import {boards} from '../public/cycle-rules.js'
import assert from 'node:assert/strict'
import {T,person,vehicle,pedestrian} from '../public/art.js'
import {contact} from '../public/motion.js'
import {solid} from '../public/city.js'
import {drive,tumble,vehicles,slide} from '../public/physics.js'
import {masses} from '../public/mass-rules.js'
import {validState} from '../server/state.mjs'

test('all vehicle models can be parked and approach a thin wall without crossing it',()=>{
  for(const ride of Object.keys(vehicles)){
    const state={id:'a',type:ride,x:0,z:0,a:0,wear:0}
    assert.ok(validState('city',{'ride:a':state}))
    assert.equal(validState('city',{'ride:a':{...state,wear:4}}),false)
    const model=vehicle(new T.Group(),ride)
    assert.ok(new T.Box3().setFromObject(model).getSize(new T.Vector3()).z>(boards(ride)?.8:1))
    const p={ride,x:0,y:0,z:0,a:0}
    let hit=0
    const wall=solid(0,-14,10,.03,2)
    for(let i=0;i<(ride==='Dozer'||ride==='Uisapaisa'?200:80)&&!hit;i++)hit=drive(p,1,.075,[wall],[])
    assert.ok(hit>({Dozer:2,Cargo:4,Tractor:4,Hirv:4,Volang:5,Uisapaisa:3,Bus:4,Troll:4}[ride]||6),ride) // B1563: the tractor tops out at 8 m/s; B2130: the old Volgas take half a minute to 100 km/h
    assert.ok(p.z>-14&&p.z< -13.5+vehicles[ride].length+vehicles[ride].r,ride)
    assert.ok(p.speed<=.05&&p.speed>-3,ride+' '+p.speed) // B956: it springs back a little
    p.speed=0;p.shift=0 // B1997: not in the middle of a gear change either
    assert.equal(drive(p,-1,.075,[wall],[]),0)
    assert.ok(p.speed<0)
  }
})
test('vehicles collide with each other and wrecks cannot drive',()=>{
  const p={ride:'Car',x:0,y:0,z:0,a:0,speed:25}
  assert.ok(drive(p,1,.075,[],[{type:'Van',x:0,z:-5,a:0}])>19)
  const z=p.z
  p.wear=3
  drive(p,1,.075,[],[])
  assert.equal(p.z,z)
})
test('fall poses settle near the ground and recover to a standing pose',()=>{
  const actor=person(new T.Group())
  const pose=tumble(),head=new T.Vector3(0,1.8,0)
  actor.updateMatrixWorld(true)
  const standing=actor.userData.joints.body.localToWorld(head.clone())
  const {body}=actor.userData.joints
  pose(actor,.87)
  assert.ok(body.localToWorld(head.clone()).y<.65)
  pose(actor,1.65)
  assert.ok(body.localToWorld(head.clone()).distanceTo(standing)<.001)
})

test('a late spectator sees the same fall, and directed impacts follow the push',()=>{
  const a=person(new T.Group()),b=person(new T.Group())
  const head=m=>m.userData.joints.body.localToWorld(new T.Vector3(0,1.81,0))
  const sides=new Set()
  for(let n=0;n<16;n++){
    const time=1700000000000+1777*n,pose=tumble(time)
    for(let i=0;i<=66;i++){
      pose(a,i/60)
      const {shins,forearms}=a.userData.joints
      for(const shin of shins)for(const z of [-.24,.13])
        assert.ok(shin.localToWorld(new T.Vector3(0,-.49,z)).y>=-1e-6)
      for(const fore of forearms)
        assert.ok(fore.localToWorld(new T.Vector3(0,-.342,-.065)).y>.07)
    }
    tumble(time)(b,1.1)
    assert.ok(head(a).distanceTo(head(b))<1e-6)
    const {x,y,z}=head(a)
    assert.ok(y<.55)
    sides.add(Math.abs(x)>Math.abs(z)?Math.sign(x):2*Math.sign(z))
    tumble(time,true)(b,1.1)
    assert.ok(head(b).z<-.7)
  }
  assert.equal(sides.size,4)
})

test('steering, coasting, braking and reverse depend on wheel speed',()=>{
  const car={ride:'Car',x:0,y:0,z:0,a:0}
  drive(car,0,.075,[],[],{steer:1})
  assert.equal(car.a,0)
  car.speed=9
  drive(car,0,.075,[],[],{steer:1})
  assert.ok(car.a>0&&car.speed>8&&car.speed<9)
  const speed=car.speed
  drive(car,0,.075,[],[],{brake:true})
  assert.ok(speed-car.speed>.6)
  car.speed=-4
  const heading=car.a
  drive(car,-1,.075,[],[],{steer:1})
  assert.ok(car.a<heading)
})

test('a motorbike banks smoothly into its turn, then straightens',()=>{
  for(const steer of [-1,1]){
    const p={ride:'Moto',x:0,y:0,z:0,a:0,speed:0}
    const step=k=>drive(p,0,.02,[],[],{steer:k})
    step(steer)
    assert.equal(p.lean,0)
    p.speed=12
    step(steer)
    assert.ok(steer*p.lean>0&&Math.abs(p.lean)<.15)
    for(let i=0;i<30;i++)step(steer)
    assert.ok(steer*p.a>0&&steer*p.lean>.6&&Math.abs(p.lean)<.69)
    for(let i=0;i<75;i++)step(0)
    assert.ok(Math.abs(p.lean)<.002)
  }
})

test('pedestrian contact accounts for speed, side, height and travel direction',()=>{
  const car={ride:'Car',x:0,y:0,z:0,a:0,speed:14}
  const target={x:0,y:0,z:-2.3}
  assert.equal(contact(car,target).strength,14)
  assert.ok(contact(car,{...target,x:.7}).angle<0)
  assert.ok(contact(car,{...target,x:.7}).strength<14)
  assert.equal(contact(car,{...target,y:4}),undefined)
  assert.equal(contact(car,{...target,z:2}),undefined)
  assert.equal(contact({...car,speed:-4},{...target,z:2}).strength,4)
  const pushed=slide({...target},0,3,[solid(0,-3.3,4,.1,2)])
  assert.ok(pushed.z> -3&&pushed.z<target.z)
})

test('a pedestrian swings opposite legs, and a fall recovers without breaking its walk',()=>{
  const npc=pedestrian(new T.Group(),2)
  const {legs,arms}=npc.userData.joints
  npc.userData.animate(.14,true)
  assert.ok(legs[0].rotation.x*legs[1].rotation.x<0)
  assert.ok(legs[0].rotation.x*arms[0].rotation.x<0)
  const pose=tumble()
  pose(npc,1.65)
  assert.ok(legs[0].quaternion.angleTo(new T.Quaternion())<1e-5)
})
test('a car at walking pace nudges a pedestrian along instead of stopping',()=>{
  const car={ride:'Car',x:0,y:0,z:0,a:0,speed:2}
  let hits=0
  drive(car,0,.05,[],[],{walkers:[{id:'walker',x:0,y:0,z:-1.5}],onContact(){hits++}})
  assert.equal(hits,1)
  assert.ok(car.speed>1.5,'the car stopped at '+car.speed)
})

// B2451, rob: "the car brakes when there is something in the way".
test('a car that only brushes past somebody, or past a parked car, keeps its speed',()=>{
  const past=(person,cars=[])=>{const p={x:0,y:0,z:0,a:0,speed:14,ride:'Car'};let least=14;for(let i=0;i<40;i++){drive(p,0,1/60,[],cars,{walkers:person&&i<20?[person]:[]});least=Math.min(least,p.speed)}return least}
  const free=past(null),r=vehicles.Car.r
  assert.ok(past({x:r+.3,y:0,z:-4,id:1})>free-.4,'a shoulder')
  const kg=vehicles.Car.mass,one={x:0,y:0,z:0,a:0,speed:14,ride:'Car'}
  drive(one,0,1/60,[],[],{walkers:[{x:0,y:0,z:-vehicles.Car.length-.5,id:1}]})
  assert.ok(Math.abs(one.speed-14*kg/(kg+masses.person.kg))<.3,'by weight: '+one.speed)
  for(const gap of [.02,.2])assert.ok(past(null,[{type:'Car',x:2*r+gap,z:-8,a:0}])>free-.01,'gap '+gap)
  const slow={x:0,y:0,z:0,a:0,speed:2.8,ride:'Car'};drive(slow,0,1/60,[],[],{walkers:[{x:0,y:0,z:-vehicles.Car.length-.5,id:1}]})
  assert.ok(slow.speed<=2.5,'whoever stands before a crawling car still holds it back')
})
