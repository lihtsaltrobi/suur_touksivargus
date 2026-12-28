import {wheelSpots} from '../public/tyres.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle} from '../public/art.js'
import {vehicles,controls,offRoad,roadPitch} from '../public/motion.js'
import {enclosed} from '../public/physics.js'
import {profiles} from '../public/sound.js'
import {bodywork} from '../public/traffic.js'
import {cars} from '../public/car-types.js'

test('front and rear axles agree on slopes in either direction and at a crest',()=>{
  const hill=(x,z)=>-z/5
  for(const type of Object.keys(vehicles)){
    const pitch=a=>roadPitch(type,0,0,a,hill)
    assert.ok(Math.abs(pitch(0)-Math.atan(.2))<1e-8)
    assert.ok(Math.abs(pitch(Math.PI)+Math.atan(.2))<1e-8)
    assert.ok(Math.abs(pitch(Math.PI/2))<1e-8)
    assert.equal(roadPitch(type,0,0,0,(x,z)=>-Math.abs(z)),0)
    assert.equal(roadPitch(type,0,0,0,()=>NaN),0)
  }
})
import {validState} from '../server/state.mjs'

function topSpeed(ride,surface=1){
  const p={ride,speed:0}
  for(let i=0;i<2400;i++)controls(p,1,0,false,1/60,0,surface)
  return p.speed
}
test('every car reaches 120 km/h and the sports car is the fastest vehicle (B954, B1450)',()=>{
  for(const type of ['Car','Estate','SUV','Van'])assert.ok(topSpeed(type)*3.6>=119,type+' '+topSpeed(type)*3.6)
  assert.ok(topSpeed('Sport')>topSpeed('Car')*1.4)
  for(const type in vehicles)if(type!=='Sport')assert.ok(vehicles.Sport.speed>vehicles[type].speed)
})
test('the SUV keeps more of its speed off the road than the car',()=>{
  const grass=type=>topSpeed(type,vehicles[type].offRoad||offRoad)
  assert.ok(grass('SUV')>grass('Car'))
  assert.ok(topSpeed('SUV')<topSpeed('Car')*1.03) // B2126: on the road the real ones are equal, 205 km/h
})
test('every vehicle has a sound, and only two-wheelers are open',()=>{
  for(const type in vehicles){
    assert.ok(profiles[type],type)
    assert.equal(enclosed(type),!['Bolt','Moto','Bike','Cargo','Skate','Solo','Quad'].includes(type))
  }
  assert.equal(enclosed(''),false)
  assert.equal(enclosed('toString'),false)
})
test('traffic mixes body styles the same way for everyone, the wedge rarely and the Põrsas now and then (B1459)',()=>{
  const count={}
  for(let x=-10;x<10;x++)for(let z=-10;z<10;z++)for(let seed=0;seed<18;seed++){
    const id=[x*300,z*300,seed].join(','),car=bodywork(id)
    assert.deepEqual(car,bodywork(id))
    count[car.type]=(count[car.type]||0)+1
  }
  const share=type=>(count[type]||0)/7200
  assert.ok(share('Sport')+share('Fantoom')>0&&share('Sport')+share('Fantoom')<1/150&&share('Crossover')>.01) // B1884: the wedge is one of two exotics now; its places round the start went to the tall Põrsas
  assert.ok(share('Coupe')+share('Crossover')>.08&&share('Coupe')+share('Crossover')<.25)
  assert.ok(share('Car')+share('Estate')+share('Aukude')+share('Pemm')>.65) // B1884: the big saloon took places of the SUV, the estate and the plain car; the long estate stands for the ordinary one here
  for(const type of ['Pemm','Aukude','Car'])assert.ok(share(type)>.12,type)
})
test('downtown Tallinn has more premium cars and Rapla has more estates',()=>{
  function sample(x,z){
    let premium=0,estates=0
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(let n=0;n<18;n++){
      const {type}=bodywork([x+i*300,z+j*300,n].join(','))
      if(['Sport','Coupe','Crossover','SUV'].includes(type))premium++
      if(type==='Estate')estates++
    }
    return {premium,estates}
  }
  const tallinn=sample(600,0),rapla=sample(6000,49500)
  assert.ok(tallinn.premium>rapla.premium*2)
  assert.ok(rapla.estates>tallinn.estates*3)
})
test('the server accepts the new types and nothing else',()=>{
  const ride=type=>({'ride:a':{id:'a',type,x:0,z:0,a:0}})
  for(const type of ['Sport','Coupe','Crossover','SUV','Estate','Pemm','Laada','Aiksamm','Aukude','Toidujota','Tosla','Hiiluks','Fantoom'])assert.ok(validState('city',ride(type)))
  assert.ok(validState('city',{'ride:a':{...ride('Sport')['ride:a'],color:0xe01f26}}))
  assert.equal(validState('city',{'ride:a':{...ride('Sport')['ride:a'],color:'red'}}),false)
  // A stolen taxi or patrol car stays one for everybody (B1005, B1020).
  for(const mark of ['taxi','police'])for(const [value,ok] of [[true,true],[undefined,true],['x',false],[false,false]])assert.equal(validState('city',{'ride:a':{...ride('Sport')['ride:a'],[mark]:value}}),ok)
  // B1572: a Tank is a real type now, so a made-up hovercraft stands for the unknown one.
  for(const type of ['Hõljuk','toString',undefined])assert.equal(validState('city',ride(type)),false)
})
test('endless paints from other players do not pile up models in memory',()=>{
  const scene=new T.Group(),shapes=new Set()
  for(let color=0;color<400;color++)vehicle(scene,['Car','Sport'][color%2],color)
  scene.traverse(o=>{if(o.isMesh)shapes.add(o.geometry)})
  assert.ok(shapes.size>50&&shapes.size<=50+cars.reduce((n,c)=>n+(c.paints?.length||0),0),String(shapes.size))
})

test('B1038: patrol cars are the police estate, one in three a van, and both ride like their plain kin',async()=>{
  const {patrolType}=await import('../public/patrol.js'),{bodies}=await import('../public/art.js')
  const police=Array.from({length:240},(_,i)=>i).filter(seed=>seed%8===5),vans=police.filter(seed=>patrolType(seed)==='Van')
  assert.equal(vans.length*3,police.length)
  for(const seed of police)assert.ok(wheelSpots[patrolType(seed)])
  assert.ok(bodies.Patrol&&bodies.PatrolVan)
})
