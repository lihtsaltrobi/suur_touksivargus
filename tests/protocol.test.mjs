// B1621: the socket protocol version (public/protocol.js): the server refuses a known older tab with bye:'update',
// lets tabs from before B1621 in, and says its own number in the first message and the who reply.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {PROTOCOL,admits,asked,verdict,mayReload,GUARD} from '../public/protocol.js'

test('admits: no number or a bad one is a tab from before B1621; a known older number is refused', ()=>{
  for(const t of [null,'','abc','-1','1.5'])assert.equal(admits(t,3),true,String(t))
  for(const t of [null,'','abc'])assert.equal(admits(t,3,false),false,String(t)) // once LEGACY is switched off
  assert.equal(admits('2',3),false)
  assert.equal(admits('0',3),false)
  assert.equal(admits('3',3),true)
  assert.equal(admits('4',3),true) // a newer tab during a deploy: it leaves by itself
  assert.equal(asked('/?proto=7'),'7')
  assert.equal(asked('/?x=1&proto=2'),'2')
  assert.equal(asked('/'),null)
  assert.equal(asked(undefined),null)
})

test('verdict and the reload guard', ()=>{
  assert.equal(verdict(PROTOCOL),'ok')
  assert.equal(verdict(PROTOCOL+1),'reload')
  assert.equal(verdict(undefined,1),'wait') // a server from before B1621 says nothing: older than this page
  assert.equal(verdict(0,1),'wait')
  assert.equal(verdict('2',1),'wait')
  const now=1e6
  assert.equal(mayReload(null,2,now),true)
  assert.equal(mayReload({to:2,at:now-1000},2,now),false) // came back still old: no second reload
  assert.equal(mayReload({to:2,at:now-GUARD},2,now),true)
  assert.equal(mayReload({to:2,at:now-1000},3,now),true) // a newer server again
  assert.equal(mayReload({to:2,at:now+5000},2,now),true) // a clock that jumped back does not lock it for good
  assert.equal(mayReload('junk',2,now),true)
})

test('the page sends its number and hands an outdated tab to updates.js', ()=>{
  const net=readFileSync(new URL('../public/net.js',import.meta.url),'utf8')
  assert.ok(net.includes("'/?proto='+PROTOCOL"))
  assert.ok(net.includes("new CustomEvent('touks-outdated'"))
  const updates=readFileSync(new URL('../public/updates.js',import.meta.url),'utf8')
  assert.ok(updates.includes("addEventListener('touks-outdated'")&&updates.includes('mayReload(')&&updates.includes('await beforeReload()'))
})

test('server: who carries proto, an older proto gets bye update, no proto still plays', {timeout:15000}, async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{
    ...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'
  }})
  t.after(()=>server.kill())
  const url='ws://127.0.0.1:'+await serverPort(server)
  const open=path=>{const s=new WebSocket(url+path);t.after(()=>s.terminate());return {s,box:inbox(s)}}

  // A tab from before B1621: no number, still let in, and its who reply now says the server's protocol.
  const legacy=open('/')
  const hello=await legacy.box.next(m=>m.id)
  assert.equal(hello.proto,PROTOCOL)
  legacy.s.send(JSON.stringify({who:null,playerRows:1}))
  const who=await legacy.box.next(m=>m.who)
  assert.ok(who.who.id)
  assert.equal(who.proto,PROTOCOL)

  // The same release: let in as usual.
  const same=open('/?proto='+PROTOCOL)
  assert.equal((await same.box.next(m=>m.id)).proto,PROTOCOL)

  // A known older number: told before anything else, then closed; it never gets an id.
  const old=open('/?proto='+(PROTOCOL-1))
  const closed=once(old.s,'close')
  const bye=await old.box.next()
  assert.deepEqual(bye,{bye:'update',proto:PROTOCOL})
  const [code,reason]=await closed
  assert.equal(code,4426)
  assert.equal(String(reason),'update')
  assert.equal(old.box.queue.length,0)

  // The refused socket held no place: the others still play.
  legacy.s.send(JSON.stringify({pos:{x:5,y:0,z:5,a:0,look:0,room:'city'}}))
  await same.box.next(m=>m.players?.some(p=>p.id===hello.id&&p.x===5))
})
