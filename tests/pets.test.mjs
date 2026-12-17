import test from 'node:test'
import assert from 'node:assert/strict'
import {breeds,breedOf,petName,validBirth,validPet,birthday,syncedPet,heel,follow,leash,moods,encounter,facing,moved,storeyGap} from '../public/pet-rules.js'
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
  assert.deepEqual(validPet({k:'dog',b:1,n:' Rex ',d:'2019-05-04',walk:1},today),{k:'dog',b:1,n:'Rex',d:'2019-05-04',m:'seltsiv',walk:true})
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
  assert.deepEqual(syncedPet(v,q),{k:'cat',b:0,n:'Miisu',m:'seltsiv',e:'',x:1,z:1,a:.5,s:1})
  assert.equal(syncedPet(v,{...q,ride:'Car'}),undefined)
  assert.equal(syncedPet(v,{...q,room:'bar'}),undefined)
  assert.equal(syncedPet({...v,x:200},q),undefined)
  assert.equal(syncedPet({...v,b:7},q),undefined)
  assert.equal(syncedPet({...v,a:NaN},q),undefined)
  assert.equal(petOf(v,q,true),undefined)
  assert.equal(petOf(v,q,false).n,'Miisu')
})

test('B1064: the pet keeps the floor it stands on near its owner and comes along a stairwell door',()=>{
  const q={room:'city',ride:'',x:0,y:12,z:0},v={k:'cat',b:0,n:'Miisu',x:1,y:12.02,z:1,a:0}
  assert.equal(syncedPet(v,q).y,12.02)
  assert.equal(syncedPet({...v,y:0},q).y,undefined)
  assert.equal(syncedPet({...v,y:'12'},q).y,undefined)
  assert.ok(!('y' in syncedPet({...v,y:undefined},q)))
  assert.ok(moved(0,12)&&moved(12,.09)&&!moved(0,.3)&&!moved(5,5+storeyGap*.9))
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

test('B856: five personalities, kept with the pet and checked on the wire',()=>{
  assert.deepEqual(Object.keys(moods),['kartlik','seltsiv','manguline','rahulik','kuri'])
  for(const m of Object.values(moods))assert.ok(m.label&&m.idle>0&&['grin','teeth','small','line'].includes(m.mouth))
  const d={k:'dog',b:0,n:'Rex',d:'2019-05-04'}
  assert.equal(validPet(d,today).m,'seltsiv')
  assert.equal(validPet({...d,m:'kuri'},today).m,'kuri')
  assert.equal(validPet({...d,m:'vihane'},today),null)
  const q={room:'city',ride:'',x:0,z:0},v={k:'dog',b:0,n:'Rex',x:1,z:1,a:0,s:0}
  assert.equal(syncedPet({...v,m:'kuri',e:'bark'},q).m,'kuri')
  assert.equal(syncedPet({...v,m:'kuri',e:'bite'},q).e,'')
  assert.equal(syncedPet({...v,m:'vihane'},q),undefined)
  assert.equal(syncedPet({...v,m:'__proto__'},q),undefined)
  assert.equal(syncedPet(v,q).m,'seltsiv')
})

test('B856: how each personality meets a stranger',()=>{
  const owner={x:0,z:0,a:0,moving:false},pet={x:.9,z:.8,a:0},b=[{x:3,z:0}]
  const shy=encounter('kartlik',pet,owner,b)
  assert.equal(shy.act,'hide');assert.ok(shy.goal.x<0,'behind the owner, away from them')
  assert.ok(Math.hypot(shy.goal.x-3,shy.goal.z)>3)
  const pal=encounter('seltsiv',pet,owner,b)
  assert.equal(pal.act,'wag');assert.ok(Math.hypot(pal.goal.x-3,pal.goal.z)<1)
  const mean=encounter('kuri',pet,owner,b,10,-1e9)
  assert.equal(mean.act,'growl');assert.ok(mean.bark&&!mean.goal)
  assert.ok(!encounter('kuri',pet,owner,b,10,9).bark,'waits between barks')
  assert.equal(encounter('kuri',pet,owner,[{x:20,z:0}]).act,'','nobody near')
  assert.equal(encounter('rahulik',pet,owner,b).act,'lie')
  assert.equal(encounter('rahulik',pet,{...owner,moving:true},b).act,'')
  const play=encounter('manguline',pet,owner,[],1)
  assert.equal(play.act,'play');assert.ok(Math.abs(Math.hypot(play.goal.x,play.goal.z)-1.6)<1e-9)
  assert.equal(encounter('manguline',pet,{...owner,moving:true},[]).act,'')
  // Facing -z at heading 0: something straight ahead (-z) needs heading 0.
  assert.ok(Math.abs(facing({x:0,z:0},{x:0,z:-2}))<1e-9)
  // Following towards a goal other than the heel spot.
  let at={x:0,z:0,a:0}
  for(let i=0;i<200;i++)at={...at,...follow(at,owner,1/60,()=>false,{x:-1,z:0})}
  assert.ok(Math.hypot(at.x+1,at.z)<.3)
})
