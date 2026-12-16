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
  const profile={model:1,skin:1,hair:2,gear:6,hairColor:4,outfit:1,bag:1,jewel:3}
  a.send(JSON.stringify({pos:{x:13,y:0,z:30,a:0,look:1,room:'city',profile:{...profile,outfit:99,bag:'x',spam:1}}}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===13&&JSON.stringify(p.profile)===JSON.stringify({...profile,outfit:0,bag:0})))
  a.send(JSON.stringify({toggleChill:true}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.changing>msg.time))
  b.send(JSON.stringify({event:{hit:first.id}}))
  await until(a,msg=>msg.players?.some(p=>p.id===first.id&&!p.changing&&!p.chill))
  // A driver's speed and a passenger's seat reach the others; a malformed seat or one beside a ride is dropped.
  a.send(JSON.stringify({pos:{x:13,y:0,z:30,a:0,look:1,room:'city',ride:'Car',speed:99,seat:{with:2,at:1}}}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===13&&p.speed===40&&p.seat===undefined))
  a.send(JSON.stringify({pos:{x:14,y:0,z:30,a:0,look:1,room:'city',speed:3,seat:{with:second.id,at:2,type:'Car',junk:'x'.repeat(200)}}}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===14&&p.speed===undefined&&JSON.stringify(p.seat)===JSON.stringify({with:second.id,at:2})))
  for(const seat of [{with:'2',at:1},{with:2,at:4},{with:-1,at:1},[2,1],'2:1']){
    a.send(JSON.stringify({pos:{x:15,y:0,z:30,a:0,look:1,room:'city',seat}}))
    await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===15&&p.seat===undefined))
    a.send(JSON.stringify({pos:{x:16,y:0,z:30,a:0,look:1,room:'city'}}))
    await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===16))
  }
  b.send(JSON.stringify({seq:1,rev:0,change:{crate0:{x:3,y:0,z:5}}}))
  await until(a,msg=>msg.state?.values.crate0?.x===3)
})
test('phone messages reach only the addressed player, cleaned and rate limited', {timeout:15000}, async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const port=String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const join=async()=>{
    const socket=new WebSocket('ws://127.0.0.1:'+port),seen=[]
    t.after(()=>socket.terminate())
    const hello=JSON.parse((await once(socket,'message'))[0])
    socket.on('message',raw=>{const m=JSON.parse(raw);if(m.dm||m.dmFail!=null)seen.push(m)})
    return {socket,id:hello.id,seen}
  }
  const a=await join(),b=await join(),c=await join()
  a.socket.send(JSON.stringify({pos:{x:0,y:0,z:0,a:0,look:0,room:'city',name:'Ann'}}))
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  await wait(100)
  a.socket.send(JSON.stringify({dm:{to:b.id,text:' hello‮\n  there '}}))
  a.socket.send(JSON.stringify({dm:{to:b.id,text:'too soon'}}))
  await wait(600)
  a.socket.send(JSON.stringify({dm:{to:b.id,text:'x'.repeat(500)}}))
  await wait(600)
  a.socket.send(JSON.stringify({dm:{to:999,text:'nobody'}}))
  await wait(600)
  // Rejected messages do not start the cooldown, so they need no pause.
  for(const bad of [{to:a.id,text:'self'},{to:b.id,text:'  '},{to:String(b.id),text:'string id'},{to:b.id,text:{x:1}}])a.socket.send(JSON.stringify({dm:bad}))
  await wait(300)
  assert.deepEqual(b.seen,[{dm:{from:a.id,name:'Ann',text:'hello there'}},{dm:{from:a.id,name:'Ann',text:'x'.repeat(200)}}])
  assert.deepEqual(a.seen,[{dmFail:999}])
  assert.deepEqual(c.seen,[])
})
