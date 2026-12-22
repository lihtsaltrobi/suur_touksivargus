// B1377: new phone IDs and flats are capped per connection and per address; a refusal writes no row,
// and reopening an existing ID or flat is not a creation.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import WebSocket from '../server/ws/wrapper.mjs'
import {inbox,serverPort} from './helpers/inbox.mjs'
import {createLimit} from '../server/create-limit.mjs'

const req=(peer,xff)=>({socket:{remoteAddress:peer},headers:xff?{'x-forwarded-for':xff}:{}})

test('defaults: 4 a connection, 20 an address then 20 an hour; loopback free unless the env sets a cap',()=>{
  const l=createLimit({}),r=req('203.0.113.1')
  const a=l.conn(r)
  for(let i=0;i<4;i++)assert.ok(a.may(i))
  assert.ok(!a.may(5),'per connection')
  for(let i=0;i<4;i++){const c=l.conn(r);for(let j=0;j<4;j++)assert.ok(c.may(10),'conn '+i)}
  assert.ok(!l.conn(r).may(10),'per address: 20 spent')
  assert.ok(l.conn(req('10.0.0.1','198.51.100.2')).may(10),'another client behind the proxy')
  assert.ok(l.conn(r).may(10+180000),'one more after 3 minutes')
  const local=l.conn(req('127.0.0.1'))
  for(let i=0;i<50;i++)assert.ok(local.may(i))
  const set=createLimit({CREATE_PER_CONN:'1'}).conn(req('127.0.0.1'))
  assert.ok(set.may(0));assert.ok(!set.may(1))
  l.sweep(1e12);assert.equal(l.size(),0)
})

test('server: past the caps no phone ID or flat is stored, and a reload with its token is free',{timeout:50000},async t=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-create-'))
  const flatsDb=join(tmp,'flats.sqlite'),idsDb=join(tmp,'ids.sqlite')
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,
    env:{...process.env,APARTMENT_DB:flatsDb,GRAFFITI_DB:idsDb,HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',CREATE_PER_CONN:'2',CREATE_BURST:'3',CREATES_PER_HOUR:'0'}})
  const sockets=[]
  t.after(()=>{for(const s of sockets)s.terminate();server.kill('SIGKILL');rmSync(tmp,{recursive:true,force:true})})
  const port=await serverPort(server)
  const dial=async xff=>{
    const s=new WebSocket('ws://127.0.0.1:'+port,xff?{headers:{'X-Forwarded-For':xff}}:{});sockets.push(s)
    const box=inbox(s);await box.next()
    const ask=async(msg,key)=>{s.send(JSON.stringify(msg));return (await box.next(m=>m[key]))[key]}
    return {ask}
  }
  const rows=(db,table)=>{const d=new DatabaseSync(db);try{return d.prepare(`SELECT count(*) AS n FROM ${table}`).get().n}finally{d.close()}}
  const pos={room:'home',x:0,y:0,z:3.5,a:0,look:0,name:'Mari'}
  const buy=(c,k)=>c.ask({pos,apartment:{open:k.repeat(32),buy:true}},'apartment')
  const hello=(c,token=null,name='Mari')=>c.ask({phone:{hello:{token,name}}},'phone')

  // Per connection: a phone ID and a flat, then the third creation is refused.
  const a=await dial('198.51.100.1')
  const me=(await hello(a)).me
  assert.ok(me.token)
  assert.ok((await buy(a,'A')).layout)
  assert.match((await buy(a,'B')).error,/Too many new flats/)
  assert.deepEqual([rows(flatsDb,'apartments'),rows(idsDb,'phone_ids')],[1,1],'the refusal wrote nothing')
  assert.ok((await buy(a,'A')).layout,'the flat it owns still opens')

  // A reload with the token and key reopens both without spending anything.
  const b=await dial('198.51.100.1')
  assert.equal((await hello(b,me.token)).me.id,me.id)
  assert.ok((await buy(b,'A')).layout)
  // The address has 1 creation left (burst 3, no refill): one new ID, then the next socket is refused.
  assert.ok((await hello(await dial('198.51.100.1'),null,'Jaan')).me.token)
  const c=await dial('198.51.100.1')
  assert.match((await hello(c,null,'Kati')).error,/Too many new phone numbers/)
  assert.match((await buy(c,'C')).error,/Too many new flats/)
  assert.deepEqual([rows(flatsDb,'apartments'),rows(idsDb,'phone_ids')],[1,2],'refusals wrote nothing')
  assert.ok((await buy(await dial('198.51.100.1'),'A')).layout,'existing flats keep working')

  // Another address has its own allowance.
  assert.ok((await buy(await dial('198.51.100.9'),'D')).layout)
  assert.equal(rows(flatsDb,'apartments'),2)
  server.kill();await once(server,'exit')
})
