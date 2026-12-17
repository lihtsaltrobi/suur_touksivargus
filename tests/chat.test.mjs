import test from 'node:test'
import assert from 'node:assert/strict'
import {chatText,chatLimiter,chatPlace,chatMessage} from '../server/chat.mjs'

test('B1051: chat text is trimmed, cleaned of control and format characters and cut to 200',()=>{
  assert.equal(chatText('  tere\n\tkõik \u0000 ‮wasd​ '),'tere kõik wasd')
  assert.equal(chatText('<b>x</b>'),'<b>x</b>') // the client draws it as text
  assert.equal([...chatText('ä'.repeat(500))].length,200)
  for(const bad of [undefined,null,5,{},['x'],'   ','\u0007'])assert.equal(chatText(bad),'')
})

test('B1051: five messages in ten seconds, refusals do not count',()=>{
  const allow=chatLimiter()
  for(let i=0;i<5;i++)assert.equal(allow(i*100),true)
  assert.equal(allow(600),false)
  assert.equal(allow(9999),false)
  assert.equal(allow(10000),true) // the first one has left the window
  assert.equal(allow(10001),false)
})

test('B1051: the name comes from the server session, the text alone from the client',()=>{
  const p={id:7,name:'Kask',room:'city'},allow=chatLimiter(2)
  assert.deepEqual(chatMessage(p,{name:'Admin',text:'x'},1,allow),null) // not a string: dropped
  assert.deepEqual(chatMessage(p,' hei ',1,allow),{by:7,name:'Kask',text:'hei',at:1})
  assert.equal(chatMessage({...p,name:''},'hei',2,allow),null) // not joined yet
  assert.ok(chatMessage(p,'b',2,allow))
  assert.match(chatMessage(p,'c',3,allow).error,/oota/)
  assert.equal(chatMessage(p,'  ',3,()=>assert.fail('blank costs nothing')),null)
})

test('B1051: chat reaches the same room; every flat is its own place',()=>{
  assert.equal(chatPlace({id:1,room:'city'}),chatPlace({id:2,room:'city'}))
  assert.notEqual(chatPlace({id:1,room:'city'}),chatPlace({id:2,room:'poker'}))
  assert.notEqual(chatPlace({id:1,room:'home'}),chatPlace({id:2,room:'home'}))
})
