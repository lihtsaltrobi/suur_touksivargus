// B1384: the light things of the street give way to a car.
import test from 'node:test'
import assert from 'node:assert/strict'
import {things,thing,stand,keep,clear,restore,same,weight,energy,lean,hurt,onward,flight,pose} from '../public/thing-rules.js'
import {post} from '../public/props-rules.js'
import {vehicles,drive} from '../public/physics.js'

const road=(q,speed,throttle=0,type='Car')=>{
  const p={ride:type,x:0,y:0,z:0,a:0,speed},walls=[...q.solids]
  const knock=(thing,v,angle)=>{
    const kg=weight(type,vehicles[type])
    if(hurt(thing,energy(kg,v)+lean(vehicles[type].power)/60)>0)return
    thing.angle=angle;clear(thing);return type==='Bolt'||type==='Moto'?undefined:onward(kg,v,thing.kind)
  }
  let worst=0,frames=0
  while(frames++<240&&p.z>-12)worst=Math.max(worst,drive(p,throttle,1/60,walls.filter(b=>q.list.includes(b)),[],{knock}))
  return {p,worst,frames}
}
const lamp=()=>{const t={props:[],things:[]},q=stand(t,thing('lamp',0,0,-6),[],post(0,-6,.12,5.5));q.list=t.props;return q}

test('a car at town speed drives on through a lamp post and is not damaged',()=>{
  const q=lamp(),{p,worst}=road(q,14)
  assert.equal(q.list.length,0);assert.equal(worst,0)
  assert.ok(p.z<-12);assert.ok(p.speed>10&&p.speed<14,'a little slower: '+p.speed)
})
test('a car that has stopped against a post pushes it over in about a second',()=>{
  const q=lamp(),{p}=road(q,0,1)
  assert.equal(q.list.length,0);assert.ok(p.z<-6)
})
test('a scooter does not break a lamp post, a wall without a thing stops the car',()=>{
  const q=lamp();road(q,9,0,'Bolt');assert.equal(q.list.length,1)
  const wall={solids:[post(0,-6,.3,9)],list:null};wall.list=wall.solids
  const {p,worst}=road(wall,14);assert.ok(worst>6);assert.ok(p.z>-6)
})
test('every thing has a weight and breaks under a car at 30 km/h',()=>{
  for(const [kind,q] of Object.entries(things)){
    assert.ok(q.kg>0&&q.holds>0&&q.name,kind)
    assert.ok(energy(vehicles.Car.mass,30/3.6)>q.holds,kind)
    assert.ok(onward(1300,14,kind)>8,kind)
  }
})
test('what hangs on a thing goes and comes back with it',()=>{
  const t={props:[],things:[]},lamps=[[9,9,9]],q=stand(t,thing('lamp',5,0,5),[],post(5,5,.1,5))
  keep(q,lamps,[5,5,6]);hurt(q,4)
  clear(q);assert.deepEqual([t.props.length,lamps.length,t.props.version],[0,1,1])
  restore(q);restore(q);assert.deepEqual([t.props.length,lamps.length,q.left],[1,2,undefined])
  assert.ok(same(q,'lamp',5.4,5.2)&&!same(q,'bin',5,5)&&!same(q,'lamp',8,5))
})
test('a piece flies forward, stays above the ground and comes to rest lying down',()=>{
  for(const speed of [1,4,9,14,33])for(const [kg,high,lie,tall] of [[90,2.8,.2,true],[30,.5,.3,true],[8,.6,.05,false]]){
    const f=flight({kg,speed,high,lie,tall,luck:.4})
    let last=0
    assert.ok(Math.abs(pose(f,0).up-high)<1e-9&&pose(f,0).go===0&&pose(f,0).turn===0)
    for(let t=0;t<=f.time+.1;t+=.02){const {go,up}=pose(f,t);assert.ok(go>=last-1e-9&&up>0&&Number.isFinite(go));last=go}
    const end=pose(f,f.time),halves=end.turn/Math.PI
    assert.ok(Math.abs(end.up-lie)<1e-6)
    assert.ok(Math.abs(halves*2%2)===(tall?1:0),'lies flat: '+halves)
    if(speed===14)assert.ok(last>8,'out of the way')
  }
})
