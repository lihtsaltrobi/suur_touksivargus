// B1917: the bag a dead player leaves (public/bag-rules.js, server/bags.mjs, server/msg/bags.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from '../server/ws/wrapper.mjs'
import {bag,cashIn,thingsIn,without,withThings,empty,none,leaves,mayTake,listed} from '../public/bag-rules.js'
import {startKit} from '../public/gear-rules.js'
import {moneyStore,start} from '../server/money.mjs'
import {gearStore,gearKeeper} from '../server/gear.mjs'
import {bagKeeper,recover,STALE} from '../server/bags.mjs'

const rich=g=>({...startKit(),owned:[0,1],ammo:150,rounds:[0,40,0,0],grenades:3,...g})
test('B1917 the cash in a bag: a quarter, never the starting sum or borrowed money, capped, halved by each bag lost',()=>{
  assert.equal(bag.keep,start,'the protected sum is what a new account gets')
  assert.deepEqual([0,250,254,300,1000,1e6].map(c=>cashIn(c)),[0,0,0,50,250,bag.most])
  assert.equal(cashIn(1000,700),50,'a loan is not there to be taken')
  assert.deepEqual([0,1,2,3].map(k=>cashIn(1000,0,k)),[250,125,62,31])
  assert.equal(cashIn(1e6,0,1),bag.most/2)
  assert.equal(cashIn(NaN),0)
})
test('B1917 things: loose rounds and grenades, never a gun or the starting rounds; nothing is made on the way',()=>{
  assert.ok(empty(thingsIn(startKit())),'the basic weapon set stays')
  const g=rich(),t=thingsIn(g)
  assert.deepEqual(t,{rounds:[30,20,0,0],grenades:2,bombs:0})
  const rest=without(g,t)
  assert.deepEqual([rest.ammo,rest.rounds[1],rest.grenades,rest.owned],[120,20,1,[0,1]])
  const r=withThings({...startKit(),grenades:4},t)
  assert.deepEqual(r.got,{rounds:[30,0,0,0],grenades:1,bombs:0})
  assert.deepEqual(r.left,{rounds:[0,20,0,0],grenades:1,bombs:0})
  assert.equal(listed(42,t),'€42, 50 padrunit, 2 granaati')
})
test('B1917 where a bag is left and who may open it',()=>{
  const p={room:'city',x:0,y:0,z:0}
  assert.ok(leaves(p))
  for(const o of [{chill:true},{swimming:true},{room:'arena'},{bus:'1:2'},{heli:[1]},{ride:'Car'}])assert.ok(!leaves({...p,...o}),JSON.stringify(o))
  const b={x:1,y:0,z:0}
  assert.equal(mayTake(p,b,false),'ok');assert.equal(mayTake({...p,chill:true},b,false),'calm');assert.equal(mayTake({...p,chill:true},b,true),'ok')
  assert.equal(mayTake(p,{...b,x:5},false),'far');assert.equal(mayTake(p,{...b,y:9},false),'far')
  assert.equal(mayTake({...p,ride:'Car'},b,false),'foot');assert.equal(mayTake({...p,dead:5},b,false),'down')
})

// A keeper over real stores: v the victim, a and b looters.
function world(cash={v:1000,a:250,b:250},have={}){
  const money=moneyStore(':memory:'),store=gearStore(':memory:'),gear=gearKeeper(store),keep=bagKeeper({money,gear,host:'h1'})
  let id=0
  const who={}
  for(const [k,n] of Object.entries(cash)){
    const uid=k.charCodeAt(0).toString(16).repeat(6);money.open(uid,'tab-'+k.repeat(8),0);money.adjust(uid,n-start,0)
    const p={id:++id,room:'city',x:0,y:0,z:0,name:k.toUpperCase(),uid},c={}
    store.save([{uid,have:have[k]||startKit()}],1);gear.view(c,uid,1);who[k]={p,c,uid}
  }
  const total=()=>Object.values(who).reduce((s,q)=>s+money.state(q.uid,0).cash,0)+[...money.heldOf('bag','h1').values()].reduce((s,n)=>s+n,0)
  return {money,store,gear,keep,...who,total,cash:k=>money.state(who[k].uid,0).cash,kit:k=>gear.of(who[k].c,who[k].uid,5),
    fall:(k,t)=>keep.fall(who[k].p,who[k].c,t),take:(k,b,t)=>keep.take(who[k].p,who[k].c,b.id,t,uid=>Object.values(who).find(q=>q.uid===uid)?.c)}
}
test('B1917 one bag pays one looter once, exactly what the owner lost; the same death twice is one bag',()=>{
  const w=world(undefined,{v:rich()}),all=w.total()
  const {bag:b}=w.fall('v',1000)
  assert.equal(b.n,250);assert.equal(w.cash('v'),750);assert.equal(w.total(),all)
  assert.equal(w.fall('v',1500),null,'told again after a reconnect')
  const r=w.take('a',b,2000)
  assert.deepEqual([r.n,r.own,w.cash('a')],[250,false,500])
  assert.equal(w.take('b',b,2000).error,'gone');assert.equal(w.take('v',b,2000).error,'gone');assert.equal(w.take('a',b,2001).error,'gone')
  assert.equal(w.cash('b'),250);assert.equal(w.total(),all)
  // The looter has no Automaat: those rounds go back to the owner.
  assert.deepEqual(r.things,{rounds:[30,0,0,0],grenades:2,bombs:0})
  assert.deepEqual([w.kit('a').ammo,w.kit('a').grenades],[120,2])
  assert.deepEqual([w.kit('v').ammo,w.kit('v').rounds[1],w.kit('v').grenades],[120,40,1])
})
test('B1917 the owner takes it back whole, which does not count as a loss',()=>{
  const w=world(undefined,{v:rich()}),b=w.fall('v',1000).bag,r=w.take('v',b,9000)
  assert.ok(r.own);assert.equal(w.cash('v'),1000);assert.deepEqual(w.kit('v'),rich())
  assert.equal(w.fall('v',20000).bag.n,250)
})
test('B1917 the same victim again: half each time, whoever takes it; the hour over, whole again',()=>{
  const w=world({v:1e4,a:250,b:250}),all=w.total()
  let t=0;const got=[]
  for(const k of ['a','b','a','b']){t+=20000;const b=w.fall('v',t).bag;got.push(w.take(k,b,t+1).n)}
  assert.deepEqual(got,[300,150,75,37]);assert.equal(w.total(),all)
  assert.equal(w.fall('v',t+3700e3).bag.n,300)
  for(let i=1;i<5;i++)w.fall('v',t+3700e3+i*20000)
  assert.equal(w.keep.size,bag.open)
})
test('B1917 a looter\'s hour is capped; the rest goes back to the owner; a full looter leaves the bag',()=>{
  const w=world({a:250,v:5000,x:5000,y:5000,z:5000}),all=w.total()
  assert.equal(w.take('a',w.fall('v',1).bag,2).n,300);assert.equal(w.take('a',w.fall('x',1).bag,3).n,300)
  const b=w.fall('y',1).bag
  assert.equal(w.take('a',b,4).error,'full');assert.equal(w.keep.size,1)
  assert.equal(w.cash('a'),250+bag.hour);assert.equal(w.total(),all)
  assert.equal(w.take('a',b,bag.life).n??0,0)
})
test('B1917 peaceful: no bag and no looting; a new account and borrowed money bring nothing',()=>{
  const w=world({v:1000,a:250})
  w.v.p.chill=true;assert.equal(w.fall('v',1),null);w.v.p.chill=false
  const b=w.fall('v',20000).bag;w.a.p.chill=true
  assert.equal(w.take('a',b,20001).error,'calm');assert.equal(w.fall('a',1),null)
  w.a.p.chill=false;assert.equal(w.fall('a',20000),null)
})
test('B1917 time over, a stop and a crash give everything back to an owner who has gone',()=>{
  const w=world(undefined,{v:rich()}),b=w.fall('v',1000).bag
  w.gear.leave(w.v.p,1001) // offline from here on
  assert.deepEqual(w.keep.tick(b.until-1),[])
  assert.equal(w.take('a',b,b.until).error,'gone')
  const [back]=w.keep.tick(b.until,()=>null)
  assert.equal(back.n,250);assert.equal(w.cash('v'),1000);assert.deepEqual(w.store.load(w.v.uid,b.until),rich())
  assert.equal(w.money.heldOf('bag','h1').size,0)
  // A stop.
  const c=world();c.fall('v',1000);c.keep.close(2000,()=>null);assert.equal(c.cash('v'),1000);assert.equal(c.keep.size,0)
  // A crash: nobody renews the rows, another server returns them, once.
  const d=world();d.fall('v',1000)
  assert.deepEqual(recover(d.money,1000+STALE),[]);assert.equal(recover(d.money,1001+STALE)[0].chips,250)
  assert.equal(d.cash('v'),1000);assert.deepEqual(recover(d.money,1002+STALE),[])
  assert.ok(none())
})

test('B1917 over the wire: one bag for all, late ones too; two looters at once, a reconnect, the owner first, peace, expiry',{timeout:40000},async t=>{
  const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',TEST_CLOCK:'1'}})
  t.after(()=>server.kill())
  const url='ws://127.0.0.1:'+String((await once(server.stdout,'data'))[0]).match(/localhost:(\d+)/)[1]
  const sleep=ms=>new Promise(r=>setTimeout(r,ms))
  const join=async(name,o={})=>{
    const s=new WebSocket(url),got=[];t.after(()=>s.terminate())
    s.on('message',m=>got.push(JSON.parse(m)));await once(s,'open')
    const q={s,got,name,send:o=>s.send(JSON.stringify(o)),at:{x:10,y:0,z:30,a:0,look:0,room:'city',name},
      pos:(more={})=>q.send({pos:{...q.at,...more}}),
      wait:async(f,what='')=>{for(let i=0;i<500;i++){const m=got.find(f);if(m)return m;await sleep(10)};assert.fail(name+': no message '+what)},
      bags:k=>got.filter(m=>m.bag?.[k]!==undefined).map(m=>m.bag[k])}
    await q.wait(m=>m.id);q.pos()
    q.send({who:o.token||null,playerRows:0,...o.old?{}:{bag:1}})
    const me=await q.wait(m=>m.who,'who');q.token=me.who.token||o.token
    q.send({money:{hello:{tab:'tab-'+name.padEnd(8,'x')+(o.tab||''),legacy:o.cash?{cash:o.cash-250,balance:0,bank:''}:undefined}}})
    await q.wait(m=>m.money?.hello,'purse')
    q.cash=()=>got.filter(m=>m.money).at(-1).money.cash
    return q
  }
  const v=await join('Vic',{cash:2250}),a=await join('Ann'),b=await join('Bob'),old=await join('Old',{old:true})
  const start=v.cash()+a.cash()+b.cash()
  assert.equal(v.cash(),2250)
  v.pos({dead:Date.now(),health:0})
  const {add}=(await a.wait(m=>m.bag?.add,'the bag')).bag
  assert.deepEqual([add.x,add.z,add.name,add.mine],[10,30,'Vic',undefined])
  assert.equal((await v.wait(m=>m.bag?.add)).bag.add.mine,true);assert.equal((await v.wait(m=>m.bag?.left)).bag.left.n,300)
  const late=await join('Late');assert.equal((await late.wait(m=>m.bag?.list)).bag.list[0].id,add.id)
  // Both at once, one of them twice.
  a.send({bag:{take:add.id}});b.send({bag:{take:add.id}});a.send({bag:{take:add.id}})
  await v.wait(m=>m.bag?.lost,'the loss');await late.wait(m=>m.bag?.gone);await sleep(200)
  assert.equal(a.bags('got').length+b.bags('got').length,1);assert.equal(v.cash()+a.cash()+b.cash(),start);assert.equal(v.cash(),1950)
  assert.equal(old.got.filter(m=>m.bag).length,0,'an older page hears nothing')
  // The victim goes and comes back dead with the same death: no second bag. Later it dies again: half as much; the owner is first.
  v.s.terminate();await sleep(100)
  const v2=await join('Vic',{token:v.token,tab:'2'});v2.pos({dead:Date.now(),health:0});await sleep(200)
  assert.equal(v2.bags('add').length,0);assert.equal(v2.cash(),1950)
  v2.pos();v2.send({bag:{test:'rest'}});await sleep(100);v2.pos({dead:Date.now(),health:0})
  assert.equal((await v2.wait(m=>m.bag?.left)).bag.left.n,150)
  const own=(await v2.wait(m=>m.bag?.add)).bag.add
  v2.pos();v2.send({bag:{take:own.id}})
  assert.equal((await v2.wait(m=>m.bag?.got)).bag.got.own,true);await sleep(100);assert.equal(v2.cash(),1950)
  // Too far, and somebody peaceful.
  a.at.x=40;a.pos();b.send({toggleChill:true});await sleep(5300)
  v2.pos();v2.send({bag:{test:'rest'}});await sleep(100);v2.pos({dead:Date.now(),health:0})
  const third=(await v2.wait(m=>m.bag?.add&&m.bag.add.id!==own.id)).bag.add
  a.send({bag:{take:third.id}});b.send({bag:{take:third.id}})
  assert.equal((await a.wait(m=>m.bag?.error==='far')).bag.id,third.id);assert.equal((await b.wait(m=>m.bag?.error==='calm')).bag.id,third.id)
  // Nobody took it.
  late.send({bag:{test:'old'}})
  assert.equal((await v2.wait(m=>m.bag?.home)).bag.home.n,150);assert.equal((await a.wait(m=>m.bag?.gone===third.id)).bag.how,'old')
  await sleep(100);assert.equal(v2.cash(),1950)
  // Peaceful from here on: no bag.
  b.pos({dead:Date.now(),health:0});await sleep(200);assert.equal(b.bags('left').length,0)
})
