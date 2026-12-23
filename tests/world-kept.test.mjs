// B1199 (M134): what is meant to stay in the world stays: a painted wall is the same for two players, for one who
// comes back to the place, and after the server starts again; its neighbour is as it was. The spray cloud is not kept.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'

test('over the socket: two tags, two players, one leaves and returns, the server restarts',{timeout:40000},async t=>{
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const tmp=mkdtempSync(join(tmpdir(),'touks-world-')),procs=[]
  t.after(async()=>{
    for(const p of procs)if(p.exitCode===null&&p.signalCode===null){const gone=once(p,'exit');p.kill('SIGKILL');await gone}
    rmSync(tmp,{recursive:true,force:true,maxRetries:5})
  })
  const env={...process.env,GRAFFITI_DB:join(tmp,'g.sqlite'),APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',DEBUG:'1'} // DEBUG: a player may jump to another town
  const boot=async()=>{
    const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env});procs.push(server)
    return {server,url:'ws://127.0.0.1:'+await serverPort(server)}
  }
  const open=async(url,name)=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    await box.next(m=>m.id);s.send(JSON.stringify({who:null}));await box.next(m=>m.who)
    const go=(x,z)=>{box.queue.length=0;s.send(JSON.stringify({pos:{room:'city',x,z,y:0,a:0,look:0,name}}))}
    // The walls round where one stands, once they are what is expected.
    const walls=async n=>(await box.next(m=>m.tags&&m.tags.length===n)).tags.map(q=>[q.id,q.text,q.x,q.z,q.color].join()).sort()
    const paint=(x,z,text)=>s.send(JSON.stringify({pos:{room:'city',x,z,y:0,a:0,look:0,name},spray:{x,y:1.35,z:z-1,a:0,text,color:1}}))
    return {s,box,go,walls,paint}
  }
  let {server,url}=await boot()
  const a=await open(url,'Mari'),b=await open(url,'Jüri')
  a.go(100,100);b.go(104,100)
  a.paint(100,100,'esimene');const one=await a.walls(1);assert.deepEqual(await b.walls(1),one)
  b.paint(104,100,'teine');const two=await b.walls(2);assert.ok(two.includes(one[0]),'the first is as it was')
  // Off to another town and back.
  b.go(100000,100000);await b.walls(0);b.go(104,100);assert.deepEqual(await b.walls(2),two)
  a.s.terminate();b.s.terminate()
  {const gone=once(server,'exit');server.kill('SIGKILL');await gone}
  ;({server,url}=await boot())
  const c=await open(url,'Malle');c.go(101,100)
  assert.deepEqual(await c.walls(2),two,'each once, in its place, with its number')
})
