// B1368: the server-issued player identity that votes, plots, events and the Prangli house use.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {identities,validUid,whoOf,byOf} from '../server/identity.mjs'

test('a token opens its own identity, across a restart; anything else gets a new one', () => {
  const tmp=mkdtempSync(join(tmpdir(),'touks-ids-')),path=join(tmp,'g.sqlite')
  try{
    let ids=identities(path)
    const me=ids.claim(null,1)
    assert.ok(validUid(me.id)&&me.token.length===32)
    assert.deepEqual(ids.claim(me.token,2),{id:me.id})
    // B1428: the generated token may already end in x.
    const other=me.token.endsWith('x')?'y':'x'
    for(const bad of [me.token.slice(0,-1)+other,other.repeat(32),me.id,{},42])assert.notEqual(ids.claim(bad,3).id,me.id)
    ids.close();ids=identities(path)
    assert.deepEqual(ids.claim(me.token,4),{id:me.id})
    ids.close()
  }finally{rmSync(tmp,{recursive:true,force:true})}
  assert.equal(whoOf({uid:'abcdefghijkl'}),'id:abcdefghijkl');assert.equal(whoOf({name:'Mari'}),'')
  assert.equal(whoOf({uid:'id:x'}),'');assert.equal(byOf('id:abcdefghijkl'),'abcdefghijkl');assert.equal(byOf('mari'),undefined)
})

test('over the socket: names change nothing, the token is the voter, owner and organiser',{timeout:20000},async t=>{
  const {spawn}=await import('node:child_process'),{once}=await import('node:events')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {phaseOf}=await import('../public/election-rules.js'),{plots}=await import('../public/build-rules.js')
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),env:{...process.env,GRAFFITI_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const url='ws://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const wait=async check=>{for(let i=0;i<300;i++){const r=check();if(r)return r;await new Promise(r=>setTimeout(r,10))}assert.fail('timed out')}
  const pause=ms=>new Promise(r=>setTimeout(r,ms))
  const join=async token=>{
    const s=new WebSocket(url),got=[]
    t.after(()=>s.terminate())
    s.on('message',d=>got.push(JSON.parse(d)))
    await once(s,'open')
    const c={s,got,send:o=>s.send(JSON.stringify(o)),last:k=>got.findLast(o=>o[k])?.[k]}
    c.send({who:token})
    c.me=(await wait(()=>got.find(o=>o.who))).who
    return c
  }
  const pos=(name,x=10,z=30)=>({pos:{room:'city',x,y:0,z,a:0,look:1,name}})
  // The election clock moves to the coming Sunday's voting (test servers only).
  let sun=Date.now();while(phaseOf(sun).phase!=='voting')sun+=3600e3
  const a=await join(null)
  assert.ok(a.me.token&&a.me.id)
  a.send({election:{test:{at:sun}}})
  const votes=async(c,n)=>{c.send({ping:n});await wait(()=>c.got.some(o=>o.pong===n));return c.got.filter(o=>o.election?.error==='Already voted').length}
  for(const [i,name] of ['Mari','Mari2','Mari3'].entries()){
    a.send({...pos(name),election:{vote:'kass'}});await pause(250)
    assert.equal(await votes(a,i+1),i,'one connection, three names: one vote')
  }
  // Reconnecting with the same token is the same identity, under any name.
  a.s.close()
  const a2=await join(a.me.token)
  assert.deepEqual(a2.me,{id:a.me.id})
  a2.send({...pos('Mari4'),election:{vote:'ratas'}})
  await wait(()=>a2.last('election')?.error==='Already voted')
  // A forged or other token is someone new, who votes once.
  const b=await join('x'.repeat(32))
  assert.notEqual(b.me.id,a.me.id)
  b.send({...pos('Mari'),election:{vote:'ratas'}})
  await wait(()=>b.got.some(o=>o.election?.me?.voted==='ratas'))
  b.send({election:{test:'tally'}})
  const rows=(await wait(()=>b.got.findLast(o=>o.election?.last?.rows)?.election)).last.rows
  assert.deepEqual([rows.find(r=>r.id==='kass').votes,rows.find(r=>r.id==='ratas').votes],[1,1])
  // Events: Mari's name on another identity cannot cancel; the organiser can, under another name.
  const ok={type:'piknik',place:'toompark',title:'Piknik',text:'',at:Date.now()+3600e3,len:60}
  a2.send({gather:{create:ok}})
  const ev=(await wait(()=>a2.got.find(o=>o.events?.made))).events
  assert.equal(ev.list[0].by,a.me.id)
  await pause(350);b.send({...pos('Mari4'),gather:{cancel:ev.made}})
  await wait(()=>b.last('events')?.error==='Only the organiser can cancel')
  await pause(350);a2.send({...pos('Someone'),gather:{cancel:ev.made}})
  await wait(()=>a2.got.some(o=>o.events?.list?.[0]?.cancelled))
  // Plots: the builder's identity alone builds there.
  const q=plots[0]
  a2.send({...pos('Mari',q.x,q.z),build:{claim:q.id}})
  await wait(()=>a2.got.some(o=>o.builds?.list?.[0]?.by===a.me.id))
  await pause(250);b.send({...pos('Mari',q.x,q.z),build:{step:{plot:q.id,stage:1}}})
  await wait(()=>b.last('builds')?.error==='Not your plot')
  // The identity stays off the shared player list.
  assert.ok(!JSON.stringify(b.got.findLast(o=>o.players)).includes(a.me.id))
})
