import test from 'node:test'
import assert from 'node:assert/strict'
import {breeds,breedOf,petName,validBirth,validPet,birthday,syncedPet,heel,follow,leash} from '../public/pet-rules.js'
import {petOf} from '../server/state.mjs'

const today=new Date(2026,11,17)

test('cats and dogs have three to five distinct breeds each',()=>{
  for(const k of ['cat','dog']){
    assert.ok(breeds[k].length>=3&&breeds[k].length<=5)
    assert.equal(new Set(breeds[k].map(b=>b.name)).size,breeds[k].length)
    for(const b of breeds[k])assert.ok(Number.isInteger(b.colour)&&b.size>.5&&b.size<1.5&&b.tail>0&&b.ears)
  }
  assert.equal(breedOf('dog',2).name,'Taks');assert.equal(breedOf('dog',9),undefined);assert.equal(breedOf('hare',0),undefined)
})

test('names are cleaned and cut to 16 characters, dates must be real and past',()=>{
  assert.equal(petName('  Muki‮  Mõmmi ​'),'Muki Mõmmi')
  assert.equal([...petName('😺'.repeat(30))].length,16)
  assert.equal(petName(5),'')
  assert.ok(validBirth('2020-02-29',today))
  assert.ok(!validBirth('2021-02-29',today));assert.ok(!validBirth('2027-01-01',today));assert.ok(!validBirth('1970-01-01',today))
  assert.ok(!validBirth('2020-1-1',today));assert.ok(validBirth('2026-12-17',today))
  assert.deepEqual(validPet({k:'dog',b:1,n:' Rex ',d:'2019-05-04',walk:1},today),{k:'dog',b:1,n:'Rex',d:'2019-05-04',walk:true})
  assert.equal(validPet({k:'dog',b:1,n:'',d:'2019-05-04'},today),null)
  assert.equal(validPet({k:'cow',b:0,n:'X',d:'2019-05-04'},today),null)
})

test('birthdays and age in years',()=>{
  assert.deepEqual(birthday('2020-12-17',today),{age:6,today:true})
  assert.deepEqual(birthday('2020-12-18',today),{age:5,today:false})
  assert.deepEqual(birthday('2020-02-29',new Date(2027,1,28)),{age:7,today:true})
  assert.deepEqual(birthday('2026-06-01',today),{age:0,today:false})
})

test('the synced pet is only on foot in the city, near its owner, with a clean name',()=>{
  const q={room:'city',ride:'',x:0,z:0},v={k:'cat',b:0,n:'Miisu​',x:1,z:1,a:.5,s:true,extra:'x'}
  assert.deepEqual(syncedPet(v,q),{k:'cat',b:0,n:'Miisu',x:1,z:1,a:.5,s:1})
  assert.equal(syncedPet(v,{...q,ride:'Car'}),undefined)
  assert.equal(syncedPet(v,{...q,room:'bar'}),undefined)
  assert.equal(syncedPet({...v,x:200},q),undefined)
  assert.equal(syncedPet({...v,b:7},q),undefined)
  assert.equal(syncedPet({...v,a:NaN},q),undefined)
  assert.equal(petOf(v,q,true),undefined)
  assert.equal(petOf(v,q,false).n,'Miisu')
})

test('the pet heels behind and to the right, follows, sits and jumps when left behind',()=>{
  // Facing -z (a=0): behind is +z, right is +x.
  const h=heel({x:0,z:0,a:0})
  assert.ok(h.z>.5&&h.x>.5)
  let pet={x:0,z:-10,a:0}
  const owner={x:0,z:0,a:0,moving:true}
  for(let i=0;i<300;i++)pet={...pet,...follow(pet,owner,1/60)}
  assert.ok(Math.hypot(pet.x-h.x,pet.z-h.z)<.3)
  const s=follow(pet,{...owner,moving:false},1/60)
  assert.ok(s.sit&&!s.moving)
  assert.ok(follow({x:0,z:-(leash+1),a:0},owner,1/60).jump)
  // A wall just ahead holds it on one axis: it slides along x instead.
  const wall=(x,z)=>z>-3.9&&z<-2
  const w=follow({x:-3,z:-4,a:0},owner,.1,wall)
  assert.ok(w.z===-4&&w.x>-3&&w.stuck===false)
  assert.ok(follow({x:0,z:-4,a:0},{x:0,z:0,a:0},.1,wall).stuck)
})
