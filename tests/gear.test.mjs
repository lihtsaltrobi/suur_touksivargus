import {logged,left} from './helpers/inbox.mjs' // B1832
// B1623 (B917c): gear per identity on the server (server/gear.mjs, server/msg/gear.mjs, public/gear.js, gear-rules.js):
// purchases priced and charged by the server, found packs added by it, the rest reported and checked in shadow mode.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gearStore,gearKeeper,modeOf,keepDays} from '../server/gear.mjs'
import {moneyStore,start} from '../server/money.mjs'
import {gearField} from '../server/msg/gear.mjs'
import {cleanGear,startKit,gearOf,purchase,packed,over,most,mostRounds} from '../public/gear-rules.js'
import {makeGear} from '../public/gear.js'
import {weapons,grenade,drone,arm} from '../public/weapons.js'
import {shopOf} from '../public/shop-rules.js'
import {cityItem} from '../public/pickup-rules.js'

const A='aaaaaaaaaaaa',B='bbbbbbbbbbbb',T='tab-aaaaaaaa',day=864e5
const kit=startKit()
const alma=id=>shopOf('alma').menu.find(i=>i.id===id).price
const player=(uid,name='Mari',id=1)=>{const p={id,name};Object.defineProperty(p,'uid',{value:uid,enumerable:false});return p}
const spy=()=>{const calls=[];return {calls,hit:(...a)=>{calls.push(a);return true}}}

test('the record: clean shapes only, the pistol always owned, rounds only for guns owned, bounds kept',()=>{
  assert.deepEqual(cleanGear(kit),kit)
  assert.deepEqual(cleanGear({...kit,owned:[2,2,1],rounds:[5,6,7,8]}).owned,[0,1,2])
  assert.deepEqual(cleanGear({...kit,owned:[1],rounds:[5,6,7,8]}).rounds,[0,6,0,0]) // rounds[0] is never used, gun 2 not owned
  for(const bad of [null,'x',[],{...kit,owned:'0'},{...kit,owned:[9]},{...kit,ammo:-1},{...kit,ammo:1.5},{...kit,ammo:mostRounds+1},
    {...kit,rounds:[0,0,0]},{...kit,rounds:[0,0,0,'1']},{...kit,grenades:grenade.max+1},{...kit,bombs:drone.max+1},{...kit,armour:101},{...kit,drone:1}])
    assert.equal(cleanGear(bad),null,JSON.stringify(bad))
  // gearOf reads the game's own stats (weapons.js arm), as main.js starts them.
  assert.deepEqual(gearOf(arm({health:100,ammo:90,armour:0})),kit)
})

test('purchase: the game\'s own prices and hand-over, at each counter; nothing for what is not sold or does not fit',()=>{
  let r=purchase(kit,'arms',1)
  assert.equal(r.cost,weapons[1].price);assert.deepEqual([r.gear.owned,r.gear.rounds[1],r.gun],[[0,1],weapons[1].pack,1])
  r=purchase(r.gear,'arms',1) // owned now: its rounds
  assert.equal(r.cost,weapons[1].packPrice);assert.equal(r.gear.rounds[1],weapons[1].pack*2)
  assert.equal(purchase(kit,'arms',0).cost,weapons[0].packPrice);assert.equal(purchase(kit,'arms',0).gear.ammo,90+weapons[0].pack)
  assert.equal(purchase(kit,'rounds',2).why,'Sul pole seda relva') // R never buys a gun
  assert.equal(purchase(kit,'arms','grenade').cost,grenade.price)
  assert.ok(purchase({...kit,grenades:grenade.max},'arms','grenade').why)
  r=purchase(kit,'arms','drone');assert.deepEqual([r.cost,r.gear.drone,r.gear.bombs],[drone.price,true,drone.bombs])
  assert.ok(purchase(kit,'arms','bomb').why) // no drone
  // Alma äri: its own menu prices (cheaper guns, the vests); food there or anywhere else is not gear.
  r=purchase(kit,'alma','automaat');assert.deepEqual([r.cost,r.gun,r.gear.owned],[alma('automaat'),1,[0,1]])
  r=purchase(kit,'alma','raske');assert.deepEqual([r.cost,r.gear.armour],[alma('raske'),100])
  assert.ok(purchase(r.gear,'alma','vest').why) // a full vest is not sold
  assert.ok(purchase(kit,'kribu','kilusai').why);assert.ok(purchase(kit,'alma','nope').why);assert.ok(purchase(kit,'arms',9).why)
  assert.ok(purchase({owned:'x'},'arms',1).why)
})

test('packs, over and most',()=>{
  assert.equal(packed(kit,{kind:'ammo'},0).ammo,90+Math.ceil(weapons[0].pack/2))
  assert.equal(packed({...kit,owned:[0,1],rounds:[0,5,0,0]},{kind:'ammo'},1).rounds[1],5+weapons[1].pack/2) // into the gun in hand
  assert.equal(packed(kit,{kind:'ammo'},1).ammo,90+Math.ceil(weapons[0].pack/2)) // a gun not owned is the pistol
  assert.deepEqual(packed(kit,{kind:'gun2'}).owned,[0,2])
  assert.equal(packed({...kit,armour:80},{kind:'vest'}).armour,100)
  for(const k of ['cash','snack','medkit'])assert.equal(packed(kit,{kind:k,cash:5}),null)
  assert.deepEqual(over(kit,kit),[])
  assert.deepEqual(over({...kit,ammo:10},kit),[]) // spending is always fine
  assert.deepEqual(over({...kit,ammo:91,owned:[0,1],rounds:[0,3,0,0],armour:5,drone:true},kit).map(d=>d.k),['gun','ammo','rounds1','armour','drone'])
  assert.deepEqual(most({...kit,ammo:5,grenades:2},{...kit,owned:[0,3]}),{...kit,owned:[0,3],grenades:2})
})

test('the store: by identity, restart keeps it, out-of-shape rows skipped, forgotten after a year',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-gear-')),path=join(tmp,'g.sqlite')
  try{
    let store=gearStore(path)
    assert.equal(store.load(A,1),null)
    const mine={...kit,owned:[0,2],rounds:[0,0,7,0],armour:50},theirs={...kit,ammo:3}
    assert.equal(store.save([{uid:A,have:mine},{uid:B,have:theirs},{uid:'Mari',have:kit},{uid:'cccccccccccc',have:{owned:'x'}}],10),2)
    store.close();store=gearStore(path)
    assert.deepEqual(store.load(A,20),mine);assert.deepEqual(store.load(B,20),theirs);assert.equal(store.load('cccccccccccc',20),null)
    store.prune(10+keepDays*day+1)
    assert.equal(store.load(A,20),null)
    store.close()
    assert.throws(()=>store.save([{uid:A,have:kit}],30))
  }finally{rmSync(tmp,{recursive:true,force:true,maxRetries:5})}
  assert.equal(modeOf('off'),'off');assert.equal(modeOf(undefined),'shadow');assert.equal(modeOf('enforce'),'shadow') // not built yet
})

test('a purchase: charged at the server price, then kept; refused costs nothing; a failed save is refunded',()=>{
  const money=moneyStore(':memory:',{}),store=gearStore(':memory:'),keeper=gearKeeper(store,{diffLog:spy()})
  money.open(A,T,1);money.open(B,T,1)
  const a=player(A),c={}
  keeper.view(c,A,1)
  keeper.report(c,a,kit,2)
  let r=keeper.buy(c,a,{at:'alma',item:'vest',price:1},3,money) // a price in the request is never read
  assert.deepEqual([r.ok,r.cost,r.state.cash],[true,alma('vest'),start-alma('vest')])
  assert.equal(store.load(A,4).armour,50) // kept at once, before the 30 s round
  r=keeper.buy(c,a,{at:'arms',item:1},5,money) // €300 with €190: refused, nothing changes
  assert.deepEqual([r.ok,r.short],[false,true])
  assert.equal(money.state(A,6).cash,start-alma('vest'));assert.deepEqual(store.load(A,6).owned,[0])
  r=keeper.buy(c,a,{at:'arms',item:'bomb'},7,money)
  assert.equal(r.ok,false);assert.equal(money.state(A,8).cash,start-alma('vest'))
  // Same name, other identity: its own purse and its own gear.
  const b=player(B,'Mari',2),cb={}
  keeper.view(cb,B,9)
  assert.equal(keeper.buy(cb,b,{at:'arms',item:'grenade'},10,money).ok,true)
  assert.deepEqual([store.load(B,11).grenades,store.load(A,11).grenades,store.load(B,11).armour],[1,0,0])
  assert.equal(money.state(B,11).cash,start-grenade.price)
  // The record cannot be kept: no gear, and the money goes back.
  store.close()
  r=keeper.buy(c,a,{at:'arms',item:'grenade'},12,money)
  assert.equal(r.ok,false);assert.equal(r.state.cash,start-alma('vest'));assert.equal(money.state(A,13).cash,start-alma('vest'))
  assert.deepEqual([keeper.counts.buys,keeper.counts.short,keeper.counts.refused,keeper.counts.refunds,keeper.counts.spent],[2,1,1,1,alma('vest')+grenade.price])
})

test('shadow mode: a claim over the most is counted and logged, never refused; packs, purchases and tabs raise the most',()=>{
  const store=gearStore(':memory:'),log=spy(),keeper=gearKeeper(store,{diffLog:log}),money=moneyStore(':memory:',{})
  money.open(A,T,1)
  const a=player(A),c={}
  keeper.view(c,A,1)
  // Nothing kept: the first report starts the record; over the start kit (a tab resumed from before) is only noted.
  assert.deepEqual(keeper.report(c,a,{...kit,ammo:120},2),[])
  assert.deepEqual([keeper.counts.seeds,keeper.counts.seedsOver,log.calls[0][1]],[1,1,'gear-seed'])
  assert.deepEqual(keeper.report(c,a,{...kit,ammo:100},3),[]) // spent
  const d=keeper.report(c,a,{...kit,ammo:150,owned:[0,3],rounds:[0,0,0,10]},4)
  assert.deepEqual(d.map(x=>x.k),['gun','ammo','rounds3'])
  const [level,event,fields,key]=log.calls.at(-1)
  assert.deepEqual([level,event,fields.kinds,fields.conn,fields.name,fields.mode,key],['warn','gear-diff','gun,ammo,rounds3',1,'Mari','shadow','gear-diff:gun'])
  assert.equal(fields.over,'gun:3>null ammo:150>100 rounds3:10>0')
  // Taken as claimed all the same (shadow): the record and the next most are the claim.
  assert.equal(keeper.save(5),1);assert.equal(store.load(A,5).ammo,150)
  assert.deepEqual([keeper.counts.diffs,keeper.counts.kinds],[1,{gun:1,ammo:1,rounds3:1}])
  // A pack the server gave and a purchase it charged raise the most: reporting them is no diff.
  keeper.select(c,0)
  keeper.pack(c,a,cityItem('c0,0,1'),6) // a vest
  assert.deepEqual(keeper.report(c,a,{...kit,ammo:150,owned:[0,3],rounds:[0,0,0,10],armour:50},7),[])
  assert.equal(keeper.pack(c,a,{kind:'cash',cash:9},8),null)
  assert.equal(keeper.buy(c,a,{at:'arms',item:'grenade'},9,money).ok,true)
  assert.deepEqual(keeper.report(c,a,{...kit,ammo:150,owned:[0,3],rounds:[0,0,0,10],armour:20,grenades:1},10),[])
  assert.deepEqual(keeper.report(c,a,{...kit,ammo:150,owned:[0,3],rounds:[0,0,0,10],armour:50,grenades:1},11).map(x=>x.k),['armour'])
  // A second tab of the identity starts from what the identity has; both tabs spend on their own without a diff.
  const c2={},a2=player(A,'Mari',2)
  assert.equal(keeper.view(c2,A,12).armour,50)
  assert.deepEqual(keeper.report(c2,a2,{...kit,ammo:140,owned:[0,3],rounds:[0,0,0,10],armour:50,grenades:1},13),[])
  assert.deepEqual(keeper.report(c,a,{...kit,ammo:149,owned:[0,3],rounds:[0,0,0,10],armour:50,grenades:1},14),[])
  // Junk is counted, never kept.
  assert.equal(keeper.report(c,a,{owned:[0],ammo:-5},15),null);assert.equal(keeper.counts.bad,1)
  // The last tab to close writes the record; then the identity is no longer held live.
  assert.equal(keeper.leave(a2,16),1);assert.equal(keeper.leave(a,17),0)
  assert.equal(store.load(A,18).ammo,149)
  assert.equal(keeper.summary(),true);assert.equal(keeper.summary(),false) // one line, only when the counters moved
})

// A page: a socket stand-in that records what it sent; the game's stats as main.js starts them.
function page({resumed=false,cash=250}={}){
  const sent=[],timers=[],stats=arm({health:100,ammo:90,armour:0})
  const g=makeGear({wait:(fn,ms)=>timers.push(fn)})
  const link={up:true,send:o=>sent.push(o),online:()=>link.up}
  g.bind(link,{stats,purse:{ready:true,cash},resumed:()=>resumed})
  return {g,sent,timers,stats,link}
}
const kept={...kit,owned:[0,2],rounds:[0,0,9,0],armour:50,grenades:2}

test('the page: kept gear is taken by a fresh page only; a resumed tab or changed gear keeps its own',()=>{
  let {g,stats,sent}=page()
  g.receive({on:true,have:kept})
  assert.deepEqual(gearOf(stats),kept)
  assert.deepEqual(sent.at(-1),{gear:{have:kept}}) // it reports at once, and then only changes
  g.report();assert.equal(sent.length,1)
  stats.ammo=80;g.report();assert.equal(sent.at(-1).gear.have.ammo,80)
  // A reconnect later changes nothing.
  g.receive({on:true,have:{...kit,armour:10}});assert.equal(stats.armour,50)
  ;({g,stats}=page({resumed:true}))
  g.receive({on:true,have:kept});assert.deepEqual(gearOf(stats),kit)
  ;({g,stats}=page());stats.ammo=89
  g.receive({on:true,have:kept});assert.equal(stats.ammo,89);assert.deepEqual(stats.owned,[0])
  ;({g,stats}=page());g.receive({on:true,have:null});assert.deepEqual(gearOf(stats),kit)
})

test('the page: a purchase waits for the server and hands over only then; refused, local, busy and lost purchases',async()=>{
  let {g,stats,sent,timers,link}=page()
  // Before the server says it keeps gear (offline, GEAR_SERVER=off, an older server): the page's own purchase.
  let local=0
  assert.deepEqual(await g.buy('arms',1,()=>++local),{ok:true,local:true,text:''})
  ;({g,stats,sent,timers,link}=page({cash:1000}))
  g.receive({on:true,have:null})
  const asked=g.buy('alma','automaat',()=>assert.fail('not local'))
  const req=sent.at(-1).gear
  assert.match(req.buy.id,/^[a-z0-9]{16}$/) // B2236: a number of its own
  assert.deepEqual([req.buy.at,req.buy.item,req.have,req.price],['alma','automaat',kit,undefined])
  assert.deepEqual(await g.buy('arms',0,()=>0),{ok:false,text:'Eelmine ost on veel pooleli'})
  assert.deepEqual(stats.owned,[0]) // nothing before the answer
  g.receive({ack:req.seq,ok:true,cost:alma('automaat'),text:'Alma · Automaat'})
  assert.deepEqual(await asked,{ok:true,text:'Alma · Automaat',gun:1})
  assert.deepEqual([stats.owned,stats.rounds[1]],[[0,1],weapons[1].pack])
  const n=sent.length;g.report();assert.equal(sent.length,n) // the purchase is not reported again
  // Refused by the server: nothing handed over.
  const no=g.buy('arms','grenade',()=>0)
  g.receive({ack:sent.at(-1).gear.seq,ok:false,text:'Raha ei jätku · €40'})
  assert.deepEqual(await no,{ok:false,text:'Raha ei jätku · €40'});assert.equal(stats.grenades,0)
  // Short already here: not even asked.
  ;({g,stats,sent}=page({cash:10}));g.receive({on:true,have:null})
  const m=sent.length
  assert.equal((await g.buy('arms',1,()=>0)).ok,false);assert.equal(sent.length,m)
  // No answer in time: lost; the next connection's record is taken as it is (it says whether the purchase went through).
  ;({g,stats,sent,timers,link}=page());g.receive({on:true,have:null})
  const lost=g.buy('arms','grenade',()=>0)
  timers.at(-1)()
  assert.equal((await lost).ok,false)
  g.receive({on:true,have:{...kit,grenades:1}});assert.equal(stats.grenades,1)
  // A reconnect while it waits: lost the same way.
  const cut=g.buy('arms','grenade',()=>0)
  g.receive({on:true,have:{...kit,grenades:2,ammo:70}})
  assert.equal((await cut).ok,false);assert.deepEqual([stats.grenades,stats.ammo],[2,70])
  // A pickup's packet carries the gear and the gun in hand.
  assert.deepEqual(g.wire(1),{have:gearOf(stats),sel:1})
  link.up=false;assert.equal(g.wire(1),undefined)
})

test('the message handler: who comes first, a purchase needs the purse hello, the tabs hear the new cash',()=>{
  const money=moneyStore(':memory:',{}),keeper=gearKeeper(gearStore(':memory:'),{diffLog:spy()}),out=[]
  money.open(A,T,1)
  const t1={money:{tab:T}},t2={money:{tab:'tab-bbbbbbbb'}},p=player(A)
  const w={gear:keeper,money,peers:new Map([[t1,p],[t2,player(A,'Mari',2)]]),send:(s,m)=>out.push([s,m])}
  const run=(m,s=t1,q=p,now=10)=>gearField.gear(m,{s,p:q,now,c:s.c??={credits:100},w})
  run({gear:{seq:1,have:kit,buy:{at:'arms',item:'grenade'}}},t1,{id:3,name:'x'}) // no identity yet
  assert.deepEqual([out.length,out[0][1].gear.ok,out[0][1].gear.wait],[1,false,true]) // B2236: always answered
  run({gear:{seq:1,have:kit,buy:{at:'arms',item:'grenade'}}},t1,Object.assign(player(A),{stale:1}))
  assert.deepEqual(out.at(-1)[1].gear,{ack:1,ok:false,text:'Mängid praegu teises seadmes'})
  run({gear:{seq:1,have:kit,buy:{at:'arms',item:'grenade'}}},{c:{credits:100}}) // no purse hello on this socket
  assert.deepEqual(out.at(-1)[1].gear,{ack:1,ok:false,wait:true,text:'Rahakott pole veel valmis'})
  out.length=0
  run({gear:{seq:2,have:kit,buy:{at:'arms',item:'grenade'}}})
  const ack=out.find(([,m])=>m.gear)[1].gear
  assert.deepEqual(ack,{ack:2,ok:true,text:'Granaat',cost:grenade.price})
  assert.deepEqual(out.filter(([,m])=>m.money).map(([s,m])=>[s===t1?1:2,m.money.cash]),[[1,start-grenade.price],[2,start-grenade.price]])
  // Without the store (GEAR_SERVER=off) nothing answers.
  out.length=0;gearField.gear({gear:{seq:3,have:kit,buy:{at:'arms',item:'grenade'}}},{s:t1,p,now:20,c:{credits:100},w:{...w,gear:null}})
  assert.equal(out.length,0)
})

// B2236: the page and the server's own handler, with a connection that can lose what goes either way.
function shop(cash=250){
  const store=gearStore(':memory:'),money=moneyStore(':memory:',{}),notes=[],timers=[],stats=arm({health:100,ammo:90,armour:0})
  money.open(A,T,1)
  let keeper=gearKeeper(store,{diffLog:spy()}),s=null,p=null,down=false,deaf=false
  const g=makeGear({wait:fn=>timers.push(fn)}),purse={ready:true,cash}
  const w={money,peers:new Map(),get gear(){return keeper},send:(t,m)=>{if(t===s&&!deaf&&m.gear)g.receive(m.gear)}}
  const link={online:()=>!down,send:m=>{if(s)gearField.gear(m,{s,p,now:10,c:s.c,w})}}
  g.bind(link,{stats,purse,notice:t=>notes.push(t)})
  const me={g,stats,notes,timers,purse,store,
    spent:()=>money.open(A,T,20).state.cash,
    join(){s={money:{tab:T},c:{credits:1e3}};p=player(A);down=deaf=false;w.peers=new Map([[s,p]])
      const have=keeper.view(s.c,A,10);w.send(s,{gear:{on:true,have,bought:keeper.bought(A)}})},
    cut(){if(p)keeper.leave(p,11);s=null;down=true},
    restart(){me.cut();keeper=gearKeeper(store,{diffLog:spy()})},
    deaf(){deaf=true}}
  return me
}
test('B2236: a purchase cut off by a lost connection is made exactly once, and the page says how it went',async()=>{
  // The answer is lost: it went through, also over a server restart.
  for(const how of ['cut','restart']){
    const a=shop();a.join();const before=a.spent();a.deaf()
    const r=a.g.buy('arms','grenade',()=>assert.fail('not local'))
    assert.equal(a.stats.grenades,0);a[how]();a.join()
    assert.deepEqual(await r,{ok:true,text:'Granaat'});assert.equal(a.stats.grenades,1)
    assert.equal(before-a.spent(),grenade.price);assert.equal(a.store.load(A,12).grenades,1)
    a.g.report();a.cut();a.join();assert.equal(a.stats.grenades,1);assert.deepEqual(a.notes,[])
  }
  // The request itself is lost: asked again after the reconnect, once the purse is ready.
  const b=shop();b.join();const before=b.spent();b.cut()
  b.g.buy('arms','grenade',()=>0) // offline: the page's own
  b.join();let link=b.g.buy('arms','grenade',()=>0);assert.equal((await link).ok,true)
  assert.equal(before-b.spent(),grenade.price)
  // Out of patience while the answer is lost: told when it is known, and not charged again.
  const c=shop();c.join();const had=c.spent();c.deaf()
  const late=c.g.buy('arms','grenade',()=>0);c.timers.at(-1)()
  assert.deepEqual(await late,{ok:false,text:'Pood ei vastanud · ütlen, kui selgub, kas ost läks läbi'})
  c.g.report();c.cut();c.join()
  assert.deepEqual(c.notes,['Ost läks siiski läbi · Granaat']);assert.equal(c.stats.grenades,1);assert.equal(had-c.spent(),grenade.price)
})
test('B2236: asked too early it waits and asks again; never made, it says so and costs nothing',async()=>{
  const {g,stats,sent,timers,link}=page(),notes=[],purse={ready:true,cash:250}
  g.bind(link,{purse,notice:t=>notes.push(t)});g.receive({on:true,have:null,bought:''})
  const r=g.buy('arms','grenade',()=>0),q=sent.at(-1).gear
  g.receive({ack:q.seq,ok:false,wait:true,text:'Ühendus alles käib'})
  purse.ready=false;let n=sent.length;g.report();assert.equal(sent.length,n)
  purse.ready=true;g.report();assert.deepEqual(sent.at(-1).gear,q)
  // Cut off, and the server does not know it: asked again with the same number.
  link.up=false;timers.at(-1)();link.up=true
  n=sent.length;g.receive({on:true,have:kit,bought:'something-else'});assert.equal(sent.length,n+1);assert.deepEqual(sent.at(-1).gear,q)
  g.receive({ack:q.seq,ok:true,text:'Granaat'});assert.equal((await r).ok,true);assert.equal(stats.grenades,1)
  // Given up on, then found never made.
  const no=g.buy('arms','grenade',()=>0);timers.at(-1)();assert.equal((await no).ok,false)
  g.receive({on:true,have:kit,bought:q.buy.id});assert.deepEqual(notes,['Ost jäi tegemata · raha on alles']);assert.equal(stats.grenades,1)
})

// Over the socket, with real servers.
async function rig(t,extra={}){
  const {spawn}=await import('node:child_process')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const {once}=await import('node:events')
  const tmp=mkdtempSync(join(tmpdir(),'touks-gear-')),procs=[]
  // The servers go first: Windows cannot remove a database file a running server holds open.
  t.after(async()=>{
    for(const p of procs)if(p.exitCode===null&&p.signalCode===null){const gone=once(p,'exit');p.kill('SIGKILL');await gone}
    rmSync(tmp,{recursive:true,force:true,maxRetries:5})
  })
  const env={...process.env,GRAFFITI_DB:join(tmp,'g.sqlite'),APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',...extra}
  let err=''
  const boot=async()=>{
    const server=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env})
    server.stderr.on('data',d=>{err+=d})
    procs.push(server)
    return {server,url:'ws://127.0.0.1:'+await serverPort(server)}
  }
  const stop=async server=>{const gone=once(server,'exit');server.kill('SIGKILL');await gone}
  const open=async(url,token,tab='tab-'+Math.random().toString(36).slice(2,10))=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    const id=(await box.next(m=>m.id)).id
    s.send(JSON.stringify({who:token}))
    const who=(await box.next(m=>m.who)).who
    let n=0
    const send=o=>s.send(JSON.stringify(o))
    const sync=async()=>{send({ping:++n});await box.next(m=>m.pong===n)}
    send({money:{hello:{tab}}})
    const cash=(await box.next(m=>m.money?.hello)).money.cash
    return {s,box,id,who,cash,send,sync}
  }
  return {boot,stop,open,get err(){return err}}
}

test('over the socket: bought gear is charged once at the server price and is there after a tab close and a restart',{timeout:30000},async t=>{
  const r=await rig(t)
  let {server,url}=await r.boot()
  const a=await r.open(url,null)
  assert.equal(a.cash,start)
  assert.deepEqual((await a.box.next(m=>m.gear)).gear,{on:true,have:null,bought:''})
  // A price in the request is never read: the vest costs its menu price.
  a.send({gear:{seq:1,have:kit,buy:{at:'alma',item:'vest',price:0}}})
  let ack=(await a.box.next(m=>m.gear?.ack===1)).gear
  assert.deepEqual([ack.ok,ack.cost],[true,alma('vest')])
  assert.equal((await a.box.next(m=>m.money&&!m.money.hello)).money.cash,start-alma('vest'))
  a.send({gear:{seq:2,have:{...kit,armour:50},buy:{at:'arms',item:1}}}) // €300: short
  ack=(await a.box.next(m=>m.gear?.ack===2)).gear
  assert.equal(ack.ok,false)
  a.send({gear:{seq:3,have:{...kit,armour:50},buy:{at:'arms',item:'grenade'}}})
  assert.equal((await a.box.next(m=>m.gear?.ack===3)).gear.ok,true)
  // Then the page spends: ten shots and some of the vest.
  a.send({gear:{have:{...kit,ammo:80,armour:30,grenades:1}}})
  await a.sync()
  const other=await r.open(url,null)
  a.s.terminate();await left(other.box,[a.id]) // written as the socket closes
  await r.stop(server)
  ;({server,url}=await r.boot())
  const b=await r.open(url,a.who.token)
  assert.equal(b.cash,start-alma('vest')-grenade.price) // charged once each
  assert.deepEqual((await b.box.next(m=>m.gear)).gear,{on:true,have:{...kit,ammo:80,armour:30,grenades:1},bought:''})
  // Another identity, same name, has none of it.
  const c=await r.open(url,null)
  assert.deepEqual((await c.box.next(m=>m.gear)).gear,{on:true,have:null,bought:''})
})

test('over the socket: a found pack is added by the server, claims over it are counted, never refused',{timeout:30000},async t=>{
  const r=await rig(t,{GRAFFITI_DB:':memory:'}) // a test server: its counters can be asked for
  const {url}=await r.boot()
  const a=await r.open(url,null)
  await a.box.next(m=>m.gear)
  const counts=async()=>{a.send({gear:{test:'counts'}});return (await a.box.next(m=>m.gear?.counts)).gear.counts}
  a.send({gear:{have:kit}})
  const vest=cityItem('c0,0,1')
  assert.equal(vest.kind,'vest')
  a.send({pos:{room:'city',x:vest.x,y:0,z:vest.z,a:0,look:0,name:'Mari'}})
  await a.sync()
  a.send({pos:{room:'city',x:vest.x,y:0,z:vest.z,a:0,look:0,name:'Mari'},gear:{have:kit,sel:0},pickup:{take:vest.id}})
  assert.equal((await a.box.next(m=>m.pickup?.taken===vest.id)).pickup.item.kind,'vest')
  let n=await counts()
  assert.deepEqual([n.seeds,n.packs,n.diffs],[1,1,0])
  a.send({gear:{have:{...kit,armour:50}}}) // the vest the server gave: fine
  n=await counts();assert.equal(n.diffs,0)
  a.send({gear:{have:{...kit,armour:50,ammo:500,owned:[0,1],rounds:[0,99,0,0]}}}) // more than it ever got
  n=await counts()
  assert.deepEqual([n.diffs,n.kinds],[1,{gun:1,ammo:1,rounds1:1}])
  await logged(()=>r.err,/"event":"gear-diff".*"kinds":"gun,ammo,rounds1"/) // B1832: the line may come later than 100 ms
})

test('GEAR_SERVER=off: nothing is sent, taken or charged; pages buy their gear themselves as before',{timeout:20000},async t=>{
  const r=await rig(t,{GRAFFITI_DB:':memory:',GEAR_SERVER:'off'})
  const {url}=await r.boot()
  const a=await r.open(url,null)
  a.send({gear:{seq:1,have:kit,buy:{at:'arms',item:'grenade'}}})
  await a.sync()
  assert.equal(a.box.queue.some(m=>m.gear),false)
  a.send({money:{hello:{tab:'tab-zzzzzzzz'}}})
  assert.equal((await a.box.next(m=>m.money?.hello)).money.cash,start)
})
