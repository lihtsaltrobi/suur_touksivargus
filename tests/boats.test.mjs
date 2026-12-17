import test from 'node:test'
import assert from 'node:assert/strict'
import {boats,craft,stepBoat,afloat,openSea,onIsland,aegna,landings,landingNear,validBoat,zoomFov} from '../public/boat-rules.js'

const sea=()=>true
const run=(b,input,seconds,water=sea)=>{const seen=[];for(let i=0;i<seconds*60;i++){const e=stepBoat(b,input,1/60,water);if(e)seen.push(e)}return seen}

test('the jaht is faster than the kalapaat, both reach their top speed going north',()=>{
  const k=craft('kala',{x:0,z:-12000,a:0}),j=craft('jaht',{x:0,z:-12000,a:0})
  run(k,{throttle:1},20);run(j,{throttle:1},20)
  assert.ok(Math.abs(k.speed-boats.kala.speed)<.01&&Math.abs(j.speed-boats.jaht.speed)<.01,k.speed+' '+j.speed)
  assert.ok(j.z<k.z&&k.z< -12000,'heading 0 sails north (-z)')
  assert.ok(Math.abs(k.x)<1e-9&&Math.abs(j.x)<1e-9)
})

test('throttle off slows the boat, S backs up slowly, A turns left only while moving',()=>{
  const b=craft('kala',{x:0,z:-12000,a:0})
  run(b,{turn:1},2);assert.equal(b.a,0)
  run(b,{throttle:1},5);run(b,{},10);assert.equal(b.speed,0)
  run(b,{throttle:-1},10);assert.equal(b.speed,-boats.kala.back)
  const c=craft('jaht',{x:0,z:-12000,a:0});run(c,{throttle:1,turn:1},3)
  assert.ok(c.a>0&&c.x<0,'left turn bends toward -x')
})

test('a boat never sails onto land: the bow bounces off, the kalapaat keeps more way',()=>{
  const coast=(x,z)=>z<-100
  const k=craft('kala',{x:0,z:-130,a:Math.PI}),j=craft('jaht',{x:0,z:-130,a:Math.PI})
  const ek=run(k,{throttle:1},10,coast),ej=run(j,{throttle:1},10,coast)
  assert.ok(ek.includes('bump')&&ej.includes('bump'))
  for(const b of [k,j])assert.ok(afloat(b.type,b.x,b.z,b.a,coast),b.type+' stayed afloat at z '+b.z)
  // One hard bump from full speed: the sturdy fishing boat bounces back, the yacht stops dead.
  const a=Object.assign(craft('kala',{x:0,z:-105,a:Math.PI}),{speed:10}),y=Object.assign(craft('jaht',{x:0,z:-106,a:Math.PI}),{speed:10})
  stepBoat(a,{},.5,coast);stepBoat(y,{},.5,coast)
  assert.ok(a.speed<0&&y.speed===0)
})

test('open sea lies north of the coast data and around Aegna, the island itself is dry',()=>{
  assert.equal(openSea(0,-12000),true)
  assert.equal(openSea(0,-9000),false,'the coast data covers this')
  assert.equal(openSea(5000,-12000),false,'Viimsi side')
  assert.equal(onIsland(aegna.x,aegna.z),true)
  assert.equal(openSea(aegna.x,aegna.z),false)
  assert.equal(openSea(aegna.x,aegna.z+1100),true)
  assert.ok(Math.hypot(aegna.x,aegna.z)>14000&&Math.hypot(aegna.x,aegna.z)<17000,'about 15 km north of the office')
})

test('Aegna landings: berth in open water, step-off on dry island, found only near the berth',()=>{
  for(const l of landings.filter(l=>l.id!=='linnahall')){
    assert.ok(afloat('jaht',l.boat.x,l.boat.z,l.boat.a,openSea)&&afloat('kala',l.boat.x,l.boat.z,l.boat.a,openSea),l.id+' berth afloat')
    assert.ok(onIsland(l.step.x,l.step.z),l.id+' step on land')
    assert.equal(landingNear({x:l.boat.x+5,z:l.boat.z}).id,l.id)
  }
  assert.equal(landingNear({x:0,z:-12000}),null)
  // Sailing to the pier from the south ends beside it, never on it.
  const b=craft('jaht',{x:landings[1].boat.x,z:landings[1].boat.z+200,a:0})
  run(b,{throttle:.3},40,openSea)
  assert.ok(afloat('jaht',b.x,b.z,b.a,openSea))
})

test('boat snapshots and binocular zoom',()=>{
  assert.equal(validBoat('jaht'),'jaht');assert.equal(validBoat('kala'),'kala')
  assert.equal(validBoat('toString'),undefined);assert.equal(validBoat(1),undefined)
  assert.equal(zoomFov(60),10)
})
