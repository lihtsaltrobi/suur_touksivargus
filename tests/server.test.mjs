import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'

test('public server accepts two same-origin players and broadcasts shared positions', {timeout:15000}, async t=>{
  const origin='https://touks.tammeristi.ee'
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{
    ...process.env, GRAFFITI_DB:':memory:', HOST:'127.0.0.1', PORT:'0', OFFLINE:'1', REVISION:'test-revision', PUBLIC_ORIGIN:origin
  }})
  t.after(()=>server.kill())
  const output=String((await once(server.stdout,'data'))[0])
  const url='http://127.0.0.1:'+output.match(/localhost:(\d+)/)[1]
  assert.equal(await (await fetch(url+'/healthz')).text(),'test-revision')
  const html=await (await fetch(url)).text()
  assert.match(html,/Suur Tõuksivargus/)
  assert.match(html,/data-build="test-revision"/)
  assert.match(html,/<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/)
  const icon=await fetch(url+'/favicon.svg')
  assert.equal(icon.headers.get('content-type'),'image/svg+xml')
  assert.match(await icon.text(),/^<svg /)
  assert.ok((await (await fetch(url+'/plugins')).json()).includes('arena'))
  assert.ok((await (await fetch(url+'/tile/0/0')).json()).ways.length)

  const connect=from=>{
    const socket=new WebSocket(url.replace('http:','ws:'),{origin:from})
    t.after(()=>socket.terminate())
    return socket
  }
  const rejected=connect('https://unrelated.invalid')
  assert.match(String((await once(rejected,'error'))[0]),/401/)
  const a=connect(origin), first=JSON.parse((await once(a,'message'))[0])
  const b=connect(origin), second=JSON.parse((await once(b,'message'))[0])
  assert.notEqual(first.id,second.id)
  const until=async(socket,check)=>{
    for(let i=0;i<60;i++){
      const msg=JSON.parse((await once(socket,'message'))[0])
      if(check(msg))return
    }
    assert.fail('Expected multiplayer update')
  }
  a.send(JSON.stringify({pos:{x:10,y:0,z:30,a:0,look:1,room:'city'}}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===10&&p.health===100))
  for(const [health,expected] of [[73,73],[-20,0],[150,100],['bad',100]]){
    a.send(JSON.stringify({pos:{x:health===150?11:12,y:0,z:30,a:0,look:1,room:'city',health}}))
    await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.health===expected&&p.x===(health===150?11:12)))
  }
  a.send(JSON.stringify({toggleChill:true}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.changing>msg.time))
  b.send(JSON.stringify({event:{hit:first.id}}))
  await until(a,msg=>msg.players?.some(p=>p.id===first.id&&!p.changing&&!p.chill))
  // A landed punch cancels the countdown too, and the fighting stance is limited to known values.
  a.send(JSON.stringify({toggleChill:true}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.changing>msg.time))
  b.send(JSON.stringify({event:{strike:{id:first.id,move:'jab'}}}))
  await until(a,msg=>msg.players?.some(p=>p.id===first.id&&!p.changing&&!p.chill))
  for(const [stance,expected] of [[2,2],[7,0],[1,1],['x',0]]){
    a.send(JSON.stringify({pos:{x:12,y:0,z:30,a:0,look:1,room:'city',stance}}))
    await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.stance===expected))
  }
  b.send(JSON.stringify({seq:1,rev:0,change:{crate0:{x:3,y:0,z:5}}}))
  await until(a,msg=>msg.state?.values.crate0?.x===3)
})