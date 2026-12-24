import test from 'node:test'
import assert from 'node:assert/strict'
import {choices,plain} from '../public/actions.js'

const codes=state=>choices(state).map(r=>r.code)
const action={key:'E',label:'Sõida'}
test('E follows one local prompt, also when the old shortcut was F, T or X',()=>{
  for(const key of ['E','T','F','X'])assert.deepEqual(codes({action:{key,label:'Test'}}),['local'])
  assert.deepEqual(codes({action,ride:'Car'}),['local'])
  assert.deepEqual(codes({action,snack:true,parcel:'Võta pakk'}),['local','KeyF','KeyJ'])
  assert.deepEqual(codes({snack:true}),['KeyF'])
  // B1972: food in hand puts no list between the player and whoever stands there.
  assert.deepEqual(plain(choices({action,snack:true})).map(r=>r.code),['local'])
  assert.equal(plain(choices({action,snack:true,parcel:'Võta pakk'})).length,3)
})
test('taxi and workshop preserve an explicit exit and never silently buy a turbo',()=>{
  assert.deepEqual(codes({action,ride:'Car',taxi:true}),['local','KeyL'])
  const rows=choices({action:{key:'U'},ride:'Car',taxi:true,fare:'look'})
  assert.deepEqual(rows.map(r=>r.code),['exit','local','KeyL'])
  assert.match(rows[1].label,/75/)
  assert.match(rows[2].label,/Lõpeta/)
})
test('bus and coach offer only the actions available in the current seat',()=>{
  const bus={kind:1,body:1,next:1,r:{stops:[0,1],names:['A','B']},dest:1,wait:2}
  assert.deepEqual(codes({bus,action}),['KeyK','KeyT','KeyG','local'])
  assert.equal(choices({bus,action})[0].label,'Kiirkeri · B')
  assert.equal(choices({bus,action}).at(-1).label,'Välju siin')
  bus.kind=bus.body=8;bus.wait=0;bus.off=true
  assert.ok(codes({bus,action}).includes('KeyC'))
  assert.equal(choices({bus,action}).at(-1).label,'Jää peale')
  assert.deepEqual(codes({bus,standing:true,action:{label:'Istu'}}),['local'])
  assert.deepEqual(codes({bus,standing:true,action:{label:'Võta kohv · tasuta',sole:true}}),['local']) // B1408
  bus.next=2
  assert.deepEqual(codes({bus,action,standing:true}),['KeyG','local'])
})
test('street menu reflects courier, pet and rescue state',()=>{
  const idle=codes({parcel:null})
  assert.ok(idle.includes('KeyJ')&&idle.includes('KeyM')&&idle.includes('KeyO')&&!idle.includes('Digit7'))
  const active=codes({parcel:false,pet:'Lõpeta jalutuskäik',air:true})
  for(const key of ['cancel','Digit7','KeyY'])assert.ok(active.includes(key))
  assert.ok(!active.includes('KeyJ'))
})
