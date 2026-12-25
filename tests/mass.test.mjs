// B1546: one table of weight and strength, and one crash rule, for vehicles, the things of the street and people.
import test from 'node:test'
import assert from 'node:assert/strict'
import {masses,massOf,weight,impact} from '../public/mass-rules.js'
import {things,hulls,firm} from '../public/thing-rules.js'
import {vehicles,drive} from '../public/physics.js'
import {crashWear,scrape} from '../public/crash.js'
import {threshold} from '../public/crash-rules.js'

const kmh=n=>n/3.6,copy=o=>({...o})
const cars=Object.keys(vehicles).filter(type=>vehicles[type].mass)
const light=['Skate','Bolt','Bike','Solo','Cargo']

test('one table: every vehicle, every thing of the street and people, a two-wheeler weighs as before with its rider',()=>{
  for(const kind of [...Object.keys(vehicles),...Object.keys(things),...Object.keys(hulls),'person','bus','tram','trafficLight','bollard','fence','tree','wall','house']){
    const m=masses[kind]
    assert.ok(m&&m.kg>0&&m.strength>=0&&m.hard>0&&m.hard<=1&&typeof m.fixed==='boolean',kind)
  }
  for(const type of cars)assert.equal(weight(type),vehicles[type].mass,type)
  assert.deepEqual(Object.fromEntries(['Cargo','Quad','Bolt','Bike','Skate','Solo','Moto'].map(t=>[t,weight(t)])),
    {Cargo:125,Quad:370,Bolt:95,Bike:90,Skate:78,Solo:88,Moto:290})
  assert.equal(weight('Bolt',false),20);assert.equal(weight('Car',false),1300)
  assert.equal(firm('Car'),1)
  assert.equal(massOf('a house of the town'),masses.wall)
})
test('a lamp post hurts a car, a kick scooter in front of it does not',()=>{
  const post=copy(impact(weight('Car'),kmh(50),'lamp'))
  assert.equal(post.gives,'stops');assert.equal(post.after,0);assert.ok(crashWear(0,post.blow)>.5,'dented: '+post.blow)
  for(const kind of light){
    const o=copy(impact(weight('Car'),kmh(50),kind,weight(kind,false)))
    assert.equal(o.gives,'knocked',kind);assert.equal(crashWear(0,o.blow),0,kind)
    assert.ok(o.after>kmh(50)*.95&&o.away>o.after,kind+' flies off ahead')
  }
  // Ridden, too, by somebody else: the rider is thrown off, the car hardly feels it.
  for(const kind of [...light,'Moto','person']){
    const o=copy(impact(weight('Car'),kmh(50),kind,weight(kind)))
    assert.equal(o.gives,'knocked',kind);assert.ok(o.blow<scrape,kind)
  }
})
test('the faster, the worse: a post dents a car more with the speed, and breaks only at high speed',()=>{
  let last=0,broke=null
  for(let v=4;v<=40;v+=2){
    const o=copy(impact(weight('Car'),v,'lamp'))
    assert.ok(o.blow>last,v+': '+o.blow);last=o.blow
    if(o.gives==='breaks'&&broke===null)broke=v
    if(o.gives==='breaks')assert.ok(o.after>0&&o.after<v&&crashWear(0,o.blow)>.9,'broken and still dented at '+v)
  }
  assert.ok(broke>kmh(55)&&broke<kmh(80),'a lamp post gives way at '+broke*3.6+' km/h')
  // A sign gives way sooner, and still dents the car at town speed.
  const sign=copy(impact(weight('Car'),kmh(50),'sign'))
  assert.equal(sign.gives,'breaks');assert.ok(crashWear(0,sign.blow)>.2&&sign.blow<kmh(50))
  // A lorry is heavier: the post gives way under it sooner and hurts it less.
  assert.equal(impact(weight('Truck'),kmh(50),'lamp').gives,'breaks')
  assert.ok(crashWear(0,impact(weight('Truck'),kmh(50),'lamp').blow,firm('Truck'))<crashWear(0,post().blow))
  function post(){return impact(weight('Car'),kmh(50),'lamp')}
})
test('light free things are knocked out of the way, what is as heavy stops one like a wall',()=>{
  for(const type of cars)for(const kind of light){
    const o=copy(impact(weight(type),Math.min(kmh(70),vehicles[type].speed),kind,weight(kind,false))) // B1884: the moped car never does 70
    assert.equal(o.gives,'knocked',type+' '+kind);assert.ok(o.blow<1)
  }
  // Car against car stays as it was: all of the speed into it.
  const car=copy(impact(weight('Car'),25,'Van'));assert.deepEqual([car.gives,car.blow,car.after],['stops',25,0])
  assert.equal(impact(weight('Car'),25,'Car').gives,'stops')
  // A scooter does not push another scooter's rider away; the bulldozer pushes a car.
  assert.equal(impact(weight('Bolt'),9,'Bolt',weight('Bolt')).gives,'stops')
  assert.equal(impact(weight('Dozer'),3,'Car').gives,'knocked')
})
test('walls, houses and trees stop everything, at any speed',()=>{
  for(const kind of ['wall','house','tree','not in the table'])for(const type of [...cars,'Bolt','Moto'])for(const v of [1,10,40]){
    const o=copy(impact(weight(type),v,kind))
    assert.deepEqual([o.gives,o.blow,o.after],['stops',v,0],kind+' '+type+' '+v)
  }
})
test('B1536 stays: a scooter crashes against a post, a fast motorbike breaks it and the rider still goes down',()=>{
  const bolt=copy(impact(weight('Bolt'),9,'lamp'));assert.equal(bolt.gives,'stops');assert.ok(bolt.blow>threshold)
  const moto=copy(impact(weight('Moto'),45,'lamp'));assert.equal(moto.gives,'breaks');assert.ok(moto.blow>threshold*5)
  // A wooden bench stops a scooter; a skateboard left lying does not stop a motorbike.
  assert.equal(impact(weight('Bolt'),9,'bench').gives,'stops')
  assert.equal(impact(weight('Moto'),20,'Skate',weight('Skate',false)).gives,'knocked');assert.ok(impact(weight('Moto'),20,'Skate',weight('Skate',false)).blow<threshold)
})
test('blows weaken a thing: a lamp post that has taken shots gives way sooner',()=>{
  assert.equal(impact(weight('Car'),kmh(50),'lamp',undefined,1).gives,'stops')
  assert.equal(impact(weight('Car'),kmh(50),'lamp',undefined,.4).gives,'breaks')
})
test('driving: a car passes a parked scooter that flies off, and stops against a parked van',()=>{
  const go=(type,bump)=>{
    // rides.js leaves out what it has knocked away until it has landed.
    const p={ride:'Car',x:0,y:0,z:0,a:0,speed:14},seen=[],nearby=[{type,x:0,z:-8,a:0}]
    let worst=0
    for(let i=0;i<60&&p.z>-14;i++)worst=Math.max(worst,drive(p,0,1/60,[],nearby,{bump:(v,o)=>{seen.push(v.type,o.gives);if(bump)nearby.length=0;return bump}}))
    return {p,worst,seen}
  }
  const bolt=go('Bolt',true)
  assert.deepEqual(bolt.seen,['Bolt','knocked']);assert.ok(bolt.worst<scrape&&crashWear(0,bolt.worst)===0)
  assert.ok(bolt.p.z<-12&&bolt.p.speed>12.5,'hardly slower: '+bolt.p.speed)
  // One that cannot be moved from here (a car in the traffic) stops the car as before.
  const held=go('Bolt',false);assert.ok(held.worst>13&&Math.abs(held.p.speed)<2)
  const van=go('Van',true);assert.deepEqual(van.seen,[]);assert.ok(van.worst>13&&Math.abs(van.p.speed)<2) // B956: a little rebound
})

test('B1648: a car that drives into a bollard bends it over and keeps going, hardly dented even fast', () => {
  for(const kmh of [30,50,90]){
    const o=impact(1300,kmh/3.6,'bollard')
    assert.equal(o.gives,'breaks',kmh);if(kmh>30)assert.ok(o.after>kmh/3.6*.8,kmh);assert.ok(crashWear(0,o.blow)<.6,kmh)
  }
})
