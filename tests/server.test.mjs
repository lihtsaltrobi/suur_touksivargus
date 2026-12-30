import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox} from './helpers/inbox.mjs'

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
  assert.ok(html.includes('src="/main.js"'))
  assert.match(html,/<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/)
  const icon=await fetch(url+'/favicon.svg')
  assert.equal(icon.headers.get('content-type'),'image/svg+xml')
  assert.match(await icon.text(),/^<svg /)
  assert.ok((await (await fetch(url+'/plugins')).json()).includes('arena'))
  assert.ok((await (await fetch(url+'/tile/0/0')).json()).ways.length)

  // Detailed streets survive a failed live lookup at both sides of the old
  // Tallinn boundary. An island tile uses the national roads without ferries.
  for(const key of ['-30/20','-30/22','-24/32']){
    const t=await (await fetch(url+'/tile/'+key)).json()
    assert.ok(t.ways.some(w=>w.name==='Instituudi tee')&&t.blocks.length>0,key)
  }
  const island=await (await fetch(url+'/tile/-438/437')).json()
  assert.ok(island.ways.some(w=>w.line.length>1&&w.width>=4))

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
  // Only messages that arrive after the call count, as each check follows a fresh send.
  const boxes=new Map([[a,inbox(a)],[b,inbox(b)]])
  const until=(socket,check)=>{const box=boxes.get(socket);box.queue.length=0;return box.next(check,5000)}
  a.send(JSON.stringify({pos:{x:10,y:0,z:30,a:0,look:1,room:'city'}}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===10&&p.health===100))
  for(const [health,expected] of [[73,73],[-20,0],[150,100],['bad',100]]){
    a.send(JSON.stringify({pos:{x:health===150?11:12,y:0,z:30,a:0,look:1,room:'city',health}}))
    await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.health===expected&&p.x===(health===150?11:12)))
  }
  const profile={model:1,skin:1,hair:2,gear:6,hairColor:4,fit:[5,2,3,9,3,6],bag:1,jewel:3}
  a.send(JSON.stringify({pos:{x:13,y:0,z:30,a:0,look:1,room:'city',profile:{...profile,outfit:99,bag:'x',spam:1}}}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===13&&JSON.stringify(p.profile)===JSON.stringify({...profile,bag:0})))
  a.send(JSON.stringify({toggleChill:true}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.changing>msg.time))
  b.send(JSON.stringify({event:{hit:first.id}}))
  await until(a,msg=>msg.players?.some(p=>p.id===first.id&&!p.changing&&!p.chill))
  // A driver's speed and a passenger's seat reach the others; a malformed seat or one beside a ride is dropped.
  // B1604: the driver's ride key goes along only while driving; a valid key rides in the seat field.
  a.send(JSON.stringify({pos:{x:13,y:0,z:30,a:0,look:1,room:'city',ride:'Car',speed:99,seat:{with:2,at:1},rideKey:'abcd1234efgh'}}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===13&&p.speed===40&&p.seat===undefined&&p.rideKey==='abcd1234efgh'))
  a.send(JSON.stringify({pos:{x:14,y:0,z:30,a:0,look:1,room:'city',speed:3,rideKey:'abcd1234efgh',seat:{with:second.id,at:2,type:'Car',key:'abcd1234efgh',junk:'x'.repeat(200)}}}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===14&&p.speed===undefined&&p.rideKey===undefined&&JSON.stringify(p.seat)===JSON.stringify({with:second.id,at:2,key:'abcd1234efgh'})))
  for(const seat of [{with:'2',at:1},{with:2,at:7},{with:-1,at:1},[2,1],'2:1']){
    a.send(JSON.stringify({pos:{x:15,y:0,z:30,a:0,look:1,room:'city',seat}}))
    await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===15&&p.seat===undefined))
    a.send(JSON.stringify({pos:{x:16,y:0,z:30,a:0,look:1,room:'city'}}))
    await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===16))
  }
  // B2188: how worn a car is reaches the others, for a kind that can be worn only.
  for(const [x,ride,old,want] of [[17,'Laada',1491,1491],[18,'Laada',4096,undefined],[19,'Sport',1491,undefined]]){
    a.send(JSON.stringify({pos:{x,y:0,z:30,a:0,look:1,room:'city',ride,old}}))
    await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===x&&p.ride===ride&&p.old===want))
  }
  a.send(JSON.stringify({pos:{x:16,y:0,z:30,a:0,look:1,room:'city'}}))
  await until(b,msg=>msg.players?.some(p=>p.id===first.id&&p.x===16&&p.old===undefined))
  b.send(JSON.stringify({seq:1,rev:0,change:{crate0:{x:3,y:0,z:5}}}))
  await until(a,msg=>msg.state?.values.crate0?.x===3)
})

test('B1390: only published assets of this exact build are immutable', {timeout:15000}, async t=>{
  const rev='a'.repeat(40)
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{
    ...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',REVISION:rev
  }})
  t.after(()=>server.kill())
  const output=String((await once(server.stdout,'data'))[0])
  const url='http://127.0.0.1:'+output.match(/localhost:(\d+)/)[1],base=url+'/build/'+rev+'/'
  const page=await fetch(url)
  assert.equal(page.headers.get('cache-control'),'no-cache')
  const html=await page.text()
  for(const name of ['main.js','updates.js','style.css','phone.css'])
    assert.ok(html.includes('"/build/'+rev+'/'+name+'"'),name)
  for(const name of ['main.js','plugins/arena/index.js','style.css','vendor/dmsans.ttf','slopes-data.js','models/sportcar.glb','models/hatch.glb','models/car.glb','models/saloon.glb','models/wagon.glb','models/estate.glb','models/suv.glb','models/crossover.glb','models/coupe.glb']){ // B1619: models too
    const asset=await fetch(base+name),plain=await fetch(url+'/'+name)
    assert.equal(asset.status,200,name)
    assert.match(asset.headers.get('cache-control'),/immutable/)
    assert.equal(plain.headers.get('cache-control'),'no-cache')
    assert.equal(asset.headers.get('content-type'),plain.headers.get('content-type'))
    assert.deepEqual(await asset.arrayBuffer(),await plain.arrayBuffer())
  }
  for(const path of [base+'missing.js',base+'index.html',base.replace(rev,'b'.repeat(40))+'main.js']){
    const response=await fetch(path)
    assert.equal(response.status,404)
    assert.doesNotMatch(response.headers.get('cache-control')||'',/immutable/)
  }
  const health=await fetch(url+'/healthz')
  assert.equal(health.headers.get('cache-control'),'no-store')
  assert.equal(await health.text(),rev)
})
test('B1987: the page names its cover picture by its whole address, and the picture is there', {timeout:15000}, async t=>{
  const origin='https://game.example'
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{
    ...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',PUBLIC_ORIGIN:origin
  }})
  t.after(()=>server.kill())
  const url='http://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1],html=await (await fetch(url)).text()
  for(const name of ['property="og:image"','name="twitter:image"'])assert.ok(html.includes(`<meta ${name} content="${origin}/cover.jpg">`),name)
  assert.ok(!html.includes('__ORIGIN__'))
  const picture=await fetch(url+'/cover.jpg'),b=Buffer.from(await picture.arrayBuffer())
  assert.equal(picture.headers.get('content-type'),'image/jpeg')
  assert.ok(b.length<300*1024,b.length+' bytes')
  let i=2;while(b[i+1]!==0xc0&&b[i+1]!==0xc2)i+=2+b.readUInt16BE(i+2) // the frame's header has its size
  assert.deepEqual([b.readUInt16BE(i+7),b.readUInt16BE(i+5)],[1200,630])
})
test('B983: phone messages go to identities, wait for offline contacts and stay with the token', {timeout:15000}, async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const port=String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const join=async(name,token=null)=>{
    const socket=new WebSocket('ws://127.0.0.1:'+port),seen=[],raw=[]
    t.after(()=>socket.terminate())
    await once(socket,'message')
    socket.on('message',r=>{raw.push(String(r));const m=JSON.parse(r);if(m.dm||m.dmFail!=null||m.phone)seen.push(m)})
    socket.send(JSON.stringify({phone:{hello:{token,name}}}))
    while(!seen.length)await wait(20)
    const me=seen.shift().phone
    return {socket,me:me.me,threads:me.threads,seen,raw,send:o=>socket.send(JSON.stringify(o))}
  }
  const a=await join('Ann'),b=await join('Bob'),c=await join('Cid')
  a.send({dm:{to:b.me.id,text:' hello‮\n  there '}})
  a.send({dm:{to:b.me.id,text:'too soon'}})
  await wait(600)
  a.send({dm:{to:b.me.id,text:'x'.repeat(500)}})
  await wait(600)
  a.send({dm:{to:'nobodyatall1',text:'nobody'}})
  await wait(600)
  for(const bad of [{to:a.me.id,text:'self'},{to:b.me.id,text:'  '},{to:7,text:'number'},{to:b.me.id,text:{x:1}}])a.send({dm:bad})
  await wait(300)
  assert.deepEqual(b.seen.map(m=>[m.dm.with,m.dm.name,m.dm.text,m.dm.me]),[[a.me.id,'Ann','hello there',undefined],[a.me.id,'Ann','x'.repeat(200),undefined]])
  assert.deepEqual(a.seen.map(m=>m.dmFail??m.dm.text),['hello there','x'.repeat(200),'nobodyatall1'])
  assert.deepEqual(c.seen,[])
  // Bob leaves; Ann can still write. Bob's token brings everything back; his name alone does not.
  b.socket.close();await wait(300)
  a.send({dm:{to:b.me.id,text:'while away'}});await wait(300)
  const back=await join('Bob',b.me.token),fake=await join('Bob')
  assert.equal(back.me.id,b.me.id);assert.equal(back.me.token,undefined)
  assert.deepEqual(back.threads.map(r=>[r.with,r.unread,r.items.map(m=>m.text)]),[[a.me.id,3,['hello there','x'.repeat(200),'while away']]])
  assert.notEqual(fake.me.id,b.me.id);assert.deepEqual(fake.threads,[])
  fake.send({phone:{del:back.threads[0].items[0].id}});await wait(100)
  // No socket ever sees another identity's token.
  await wait(200)
  for(const x of [a,c,fake])assert.ok(!x.raw.some(r=>r.includes(b.me.token)))
  const again=await join('Bob',b.me.token)
  assert.equal(again.threads[0].items.length,3)
})
