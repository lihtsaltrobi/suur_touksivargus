// B1496: cash and the bank account kept by the server per player identity (server/money.mjs) and the
// browser's purse that shows them (public/purse.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {moneyStore,legacyOf,start,migrateMost,knockoutFee} from '../server/money.mjs'
import {makePurse,wallet,legacy} from '../public/purse.js'
import {banks,before} from '../public/bank-rules.js'
import {memoryStorage} from './helpers/browser.mjs'

const T='tab-aaaaaaaa',U='tab-bbbbbbbb'

test('the purse survives closing the store, and a fresh identity starts with €'+start,()=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-money-')),path=join(tmp,'g.sqlite')
  try{
    let m=moneyStore(path,{})
    assert.equal(m.open('me',T,1).state.cash,start)
    assert.equal(m.change('me',T,1,+40,2).state.cash,start+40)
    assert.equal(m.change('me',T,2,-90,3).state.cash,start-50)
    m.close();m=moneyStore(path,{})
    const r=m.open('me',U,4)
    assert.deepEqual([r.state.cash,r.ack,r.migrated],[start-50,0,0])
    assert.equal(m.ack('me',T),2) // the first tab's place is kept too
    assert.equal(m.open('other',T,5).state.cash,start)
    m.close()
  }finally{rmSync(tmp,{recursive:true,force:true})}
})

test('a debit the cash cannot cover is refused; a knockout takes what there is',()=>{
  const m=moneyStore(':memory:',{})
  m.open('me',T,1)
  const r=m.change('me',T,1,-(start+1),2)
  assert.deepEqual([r.result.ok,r.result.why,r.state.cash,r.ack],[false,'short',start,1])
  assert.equal(m.change('me',T,2,-(start-10),3).state.cash,10)
  const k=m.change('me',T,3,-15,4,{clamp:true})
  assert.deepEqual([k.result.ok,k.result.d,k.state.cash],[true,-10,0])
  for(const [i,bad] of [1.5,NaN,'5',null,2e15].entries())assert.equal(m.change('me',T,4+i,bad,5).result.ok,false)
  m.close()
})

test('B1697 a respawn takes the knockout fee from the starting sum up, below it nothing, and never gives money, once per seq',()=>{
  const m=moneyStore(':memory:',{})
  m.open('me',T,1)
  m.change('me',T,1,+100,2) // €350: well above the starting sum
  const rich=m.respawn('me',T,2,3)
  assert.deepEqual([rich.result.ok,rich.result.d,rich.state.cash],[true,-knockoutFee,start+100-knockoutFee])
  m.change('me',T,3,-(start+100-knockoutFee-5),4) // down to €5
  const poor=m.respawn('me',T,4,5)
  assert.deepEqual([poor.result.d,poor.state.cash],[0,5],'no fee and no fill-up below the starting sum')
  assert.deepEqual([m.respawn('me',T,4,6).again,m.state('me',6).cash],[true,5])
  m.change('me',T,5,-5,7) // broke
  assert.equal(m.respawn('me',T,6,8).state.cash,0)
  m.change('me',T,7,start,9) // exactly the starting sum pays the fee
  assert.equal(m.respawn('me',T,8,10).state.cash,start-knockoutFee)
  assert.equal(m.log('me').filter(r=>r.why==='respawn').length,0,'the log keeps money that came in, and none does')
  m.close()
})

test('two tabs of one identity cannot spend the same money twice, and a resent change counts once',()=>{
  const m=moneyStore(':memory:',{})
  m.open('me',T,1);m.open('me',U,1)
  // Both tabs saw €250 and each buys something for €200.
  const a=m.change('me',T,1,-200,2),b=m.change('me',U,1,-200,2)
  assert.deepEqual([a.result.ok,b.result.ok,b.state.cash],[true,false,50])
  // A reconnect sends tab T's change again: already applied, nothing moves.
  const again=m.change('me',T,1,-200,3)
  assert.deepEqual([again.again,again.state.cash,again.ack],[true,50,1])
  // Sequence numbers are per tab, so a stale or skipped one never reapplies.
  assert.equal(m.change('me',T,0,-10,3),null)
  m.close()
})

test('two stores on one file (a deploy overlap) still never overspend',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-money-')),path=join(tmp,'g.sqlite')
  try{
    const a=moneyStore(path,{}),b=moneyStore(path,{})
    a.open('me',T,1)
    assert.equal(a.change('me',T,1,-200,2).result.ok,true)
    assert.equal(b.change('me',U,1,-200,2).result.ok,false)
    assert.equal(b.state('me',3).cash,50)
    a.close();b.close()
  }finally{rmSync(tmp,{recursive:true,force:true})}
})

test('earnings are capped per change and per hour, except on a test server',()=>{
  const m=moneyStore(':memory:',{MONEY_CREDIT_MAX:'100',MONEY_EARN_BURST:'150',MONEY_EARN_PER_HOUR:'3600'})
  m.open('me',T,0)
  assert.equal(m.change('me',T,1,101,0).result.why,'earn')
  assert.equal(m.change('me',T,2,100,0).result.ok,true)
  assert.equal(m.change('me',T,3,100,0).result.why,'earn') // only 50 left in the bucket
  assert.equal(m.change('me',T,4,100,50000).result.ok,true) // refilled at €1 a second
  assert.equal(m.state('me',50000).cash,start+200)
  m.close()
  const free=moneyStore(':memory:',{},true)
  free.open('me',T,0)
  assert.equal(free.change('me',T,1,1e6,0).state.cash,start+1e6)
  free.close()
})

test('the bank runs on the server: at the branch only, with the shared fees, interest kept',()=>{
  const t0=1e12,m=moneyStore(':memory:',{}),kalev=banks.find(b=>b.id==='kalev')
  m.open('me',T,t0)
  const away=()=>false,here=b=>b.id==='kalev'
  assert.equal(m.bank('me',T,1,{choose:'kalev'},t0,away).result.ok,false)
  assert.equal(m.bank('me',T,2,{choose:'kalev'},t0,here).result.ok,true)
  let r=m.bank('me',T,3,{deposit:200},t0,here)
  assert.deepEqual([r.result.ok,r.state.cash,r.state.bank.balance,r.state.bank.bank],[true,50,200,'kalev'])
  assert.equal(m.bank('me',T,4,{withdraw:20},t0,away).result.ok,false)
  r=m.bank('me',T,5,{withdraw:20},t0,here)
  assert.deepEqual([r.state.cash,r.state.bank.balance],[70,200-20-kalev.out[0]])
  // Two hours of interest at 0.5% an hour on €175, read back after a restart of the record.
  assert.equal(m.state('me',t0+2*3600e3).bank.balance,175+1)
  assert.equal(m.bank('me',T,6,{deposit:1e6},t0+2*3600e3,here).result.ok,false)
  m.close()
})

test('an old browser balance moves once, into a new identity only, capped',()=>{
  assert.equal(legacyOf(null),null);assert.equal(legacyOf({cash:-5,balance:'x'}),null)
  assert.deepEqual(legacyOf({cash:300,balance:99999,bank:'veski'}),{cash:0,balance:migrateMost,bank:'veski',cheat:false})
  assert.deepEqual(legacyOf({cash:300,balance:900,bank:'nope'}),{cash:300,balance:900,bank:'',cheat:false})
  const m=moneyStore(':memory:',{})
  const r=m.open('me',T,7,legacyOf({cash:300,balance:900,bank:'toomas'}))
  assert.deepEqual([r.migrated,r.state.cash,r.state.bank.balance,r.state.bank.bank],[1200,start+300,900,'toomas'])
  // A second hello (another tab, another name) brings nothing more.
  const again=m.open('me',U,8,legacyOf({cash:300,balance:900,bank:'toomas'}))
  assert.deepEqual([again.migrated,again.state.cash,again.state.bank.balance],[0,start+300,900])
  // Over the creation limit (B1377) a new identity starts plain.
  const refused=m.open('new',T,9,legacyOf({balance:500,bank:'kalev'}),()=>false)
  assert.deepEqual([refused.migrated,refused.state.cash,refused.state.bank.balance],[0,start,0])
  m.close()
})

test('a robbery moves loot from one purse to another in one step',()=>{
  const m=moneyStore(':memory:',{})
  m.open('rob',T,0);m.open('vic',U,0)
  const r=m.rob('rob','vic',1)
  assert.deepEqual([r.n,r.robber.cash,r.victim.cash],[50,start+50,start-50])
  assert.equal(m.rob('rob','rob',1),null)
  assert.equal(m.wealth('vic',1).cash,start-50)
  m.close()
})

test('the browser purse: writes in one task add up, the server ack settles them, a refusal drops out',async()=>{
  const sent=[],notes=[]
  let online=true
  const p=makePurse({tab:'tab-test0001'}),stats=wallet({},p)
  p.bind({send:o=>sent.push(o),online:()=>online},{notice:t=>notes.push(t)})
  assert.equal(stats.money,start)
  // Offline before the hello: the change is shown and kept.
  stats.money-=30
  await null
  assert.equal(stats.money,start-30)
  p.hello()
  assert.deepEqual(sent.shift(),{money:{hello:{tab:'tab-test0001',legacy:undefined}}})
  p.receive({cash:500,rev:3,ack:0,hello:true,bank:{bank:'kalev',balance:40}})
  assert.deepEqual(sent.shift(),{money:{seq:1,d:-30,why:'game',clamp:undefined}})
  assert.equal(stats.money,470)
  p.receive({cash:470,rev:4,ack:1})
  assert.equal(stats.money,470);assert.equal(p.pending,0);assert.equal(p.account().balance,40)
  // The gun counter's trick: a huge purse for a moment, then the price. Only the net change goes out.
  const purse=stats.money;stats.money=1e9;stats.money-=10;stats.money=purse-25
  await null
  assert.deepEqual(sent.shift(),{money:{seq:2,d:-25,why:'game',clamp:undefined}})
  // Another tab spent first: the server refuses, the view falls back to its cash.
  p.receive({cash:100,rev:5,ack:0})
  assert.equal(stats.money,75)
  p.receive({cash:100,rev:5,ack:2,result:{seq:2,ok:false,why:'short'}})
  assert.deepEqual([stats.money,notes.length],[100,1])
  // An older state never overwrites a newer one.
  p.receive({cash:5,rev:4,ack:2})
  assert.equal(stats.money,100)
  // A lost connection: the change waits and is sent again after the next hello.
  online=false
  p.take(15,'knockout')
  assert.equal(sent.length,0)
  online=true;p.hello();sent.shift()
  p.receive({cash:100,rev:5,ack:2,hello:true})
  assert.deepEqual(sent.shift(),{money:{seq:3,d:-15,why:'knockout',clamp:true}})
  // A bank operation resolves with the server's answer.
  const done=p.bank({deposit:50})
  assert.deepEqual(sent.shift(),{money:{seq:4,bank:{deposit:50}}})
  p.receive({cash:35,rev:7,ack:4,result:{seq:4,ok:true,text:'Kontole €50'},bank:{bank:'kalev',balance:90}})
  assert.deepEqual(await done,{ok:true,text:'Kontole €50'})
  assert.equal(stats.money,35)
})

test('what a browser kept before B1496: all names\' accounts and a resumed tab\'s cash',()=>{
  const store=memoryStorage({pank:JSON.stringify({Mari:{bank:'veski',balance:300},Jaan:{bank:'kalev',balance:700,cheat:true},Bad:{balance:-1}})})
  assert.deepEqual(legacy(store,'Mari'),{cash:0,balance:1000,bank:'veski',cheat:true})
  assert.deepEqual(legacy(store,'Uus'),{cash:0,balance:1000,bank:'kalev',cheat:true})
  assert.equal(legacy(memoryStorage(),'Mari'),null)
  assert.ok(before.cap>=migrateMost) // the carried balance never exceeds what earns interest
})

test('over the socket: two tabs of one identity share the purse, one of two debits goes through, a new visit keeps it',{timeout:20000},async t=>{
  const {spawn}=await import('node:child_process')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1'}})
  t.after(()=>server.kill())
  const url='ws://127.0.0.1:'+await serverPort(server)
  const open=async(token,tab)=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    await box.next(m=>m.id)
    s.send(JSON.stringify({who:token}))
    const who=(await box.next(m=>m.who)).who
    s.send(JSON.stringify({money:{hello:{tab,legacy:{balance:400,bank:'kalev'}}}}))
    const hello=(await box.next(m=>m.money?.hello)).money
    return {s,box,who,hello,send:o=>s.send(JSON.stringify({money:o})),close:()=>s.terminate()}
  }
  const a=await open(null,T)
  assert.deepEqual([a.hello.cash,a.hello.bank.balance,a.hello.migrated],[start,400,400])
  const b=await open(a.who.token,U)
  assert.deepEqual([b.hello.cash,b.hello.bank.balance,b.hello.migrated],[start,400,0])
  a.send({seq:1,d:-200,why:'shop'});b.send({seq:1,d:-200,why:'shop'})
  const ra=(await a.box.next(m=>m.money?.result)).money,rb=(await b.box.next(m=>m.money?.result)).money
  assert.deepEqual([ra.result.ok,rb.result.ok].sort(),[false,true])
  assert.equal(rb.cash,50)
  // The tab that spent tells the other one.
  const spender=ra.result.ok?b:a
  assert.equal((await spender.box.next(m=>m.money&&!m.money.result&&!m.money.hello)).money.cash,50)
  a.close();b.close()
  const c=await open(a.who.token,'tab-cccccccc')
  assert.deepEqual([c.hello.cash,c.hello.bank.balance],[50,400])
})
