import {logged} from './helpers/inbox.mjs' // B1832
// B1631 (docs/architecture-review.md step 12): the poker table by the server's rules (server/poker.mjs, POKER_SERVER), the
// chips held per player (server/money.mjs held, unheld), the masked views (plugins/poker/rules.js viewOf) and the page's
// side (plugins/poker/index.js, net.js poker:1).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pokerKeeper,explain,recover,GRACE,STALE} from '../server/poker.mjs'
import {moneyStore,start as startCash} from '../server/money.mjs'
import {sit,start,act,leave,timeout,deal,shuffle,empty,viewOf,validTable,chipsOf,hole,board,HIDDEN,BUY,BB,TURN,LONE,modeOf} from '../public/plugins/poker/rules.js'
import {validState} from '../server/state.mjs'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
// A deck that deals the given hole cards in seat order, then the board, then the rest.
function rig(holes,cards){
  const fixed=[...holes.flatMap(h=>h.split(' '))]
  while(fixed.length<12)fixed.push(null)
  fixed.push(...cards.split(' '))
  const rest=shuffle(()=>0).match(/../g).filter(c=>!fixed.includes(c))
  return fixed.map(c=>c||rest.shift()).concat(rest).join('')
}

test('a view shows the board so far, the own cards and the showdown, every other card is ??',()=>{
  let g=empty();g=sit(g,0,1,100,0);g=sit(g,3,2,100,0)
  g=start(g,rig(['As Ah','Kd Kc'],'2c 7d 9h Js 3s'),0)
  const a=viewOf(g,1),b=viewOf(g,2),x=viewOf(g,99)
  assert.deepEqual(hole(a.h,0),['As','Ah']);assert.deepEqual(hole(a.h,3),[HIDDEN,HIDDEN])
  assert.deepEqual(hole(b.h,3),['Kd','Kc']);assert.deepEqual(hole(b.h,0),[HIDDEN,HIDDEN])
  assert.equal(x.h.deck,HIDDEN.repeat(52))
  for(const v of [a,b,x]){assert.ok(validTable(v,true));assert.equal(validTable(v),false);assert.ok(!v.h.deck.includes('Js'))}
  assert.equal(g.h.deck.length,104,'the server copy keeps its deck')
  g=act(g,0,'call',0,1);g=act(g,3,'call',0,2)
  assert.deepEqual(board(viewOf(g,99).h),['2c','7d','9h'])
  assert.ok(!viewOf(g,99).h.deck.includes('Js'),'the turn card stays hidden')
  while(g.h.st<4)g=act(g,g.h.turn,'call',0,3)
  const end=viewOf(g,99)
  assert.deepEqual([hole(end.h,0),hole(end.h,3)],[['As','Ah'],['Kd','Kc']],'shown at the showdown')
  // A hand won by a fold shows nobody's cards.
  let f=start(g,rig(['2c 3d','4c 2d'],'Ts Jh Qd Kc Ah'),10)
  f=act(f,f.h.turn,'fold',0,11)
  assert.equal(f.h.end.show.length,0)
  assert.deepEqual(hole(viewOf(f,99).h,0),[HIDDEN,HIDDEN])
  // A masked table never passes the room's own check (shadow and off keep the full deck).
  assert.equal(validState('poker',{g:a}),false)
  assert.deepEqual([modeOf('on'),modeOf('off'),modeOf(undefined),modeOf('x')],['on','off','shadow','shadow'])
})

// The keeper on, with a real purse and plain sockets and players.
function rig2(mode='on',env={}){
  const money=moneyStore(':memory:',{},true)
  const peers=new Map(),sent=[],told=[],logs=[]
  const k=pokerKeeper({mode,money,viewers:()=>peers.entries(),send:(s,o)=>sent.push([s.id,o]),tell:(u,st)=>told.push([u,st.cash]),
    online:id=>[...peers.values()].some(q=>q.id===id),rand:()=>.5,host:'h1',diffLog:{hit:(...a)=>{logs.push(a);return true}},...env})
  let n=0
  const join=(uid,cash=startCash,{cap=true,room='poker'}={})=>{
    const p={id:++n,room,name:'P'+n,uid},s={id:n}
    if(!money.has(uid)){money.open(uid,'tab-'+uid.padEnd(8,'x'),0);if(cash!==startCash)money.change(uid,'tab-'+uid.padEnd(8,'x'),1,cash-startCash,0)}
    peers.set(s,p);k.hello(p,cap)
    return {p,s,drop:()=>peers.delete(s)}
  }
  const cash=uid=>money.state(uid,0).cash
  const held=()=>[...money.heldOf('poker','h1').values()].reduce((a,b)=>a+b,0)
  return {money,k,peers,sent,told,logs,join,cash,held,table:()=>k.test().table}
}

test('on: buy-in and cash-out through the purse, a hand to the showdown, chips held, money conserved',()=>{
  const r=rig2(),{k}=r
  const a=r.join('ua'),b=r.join('ub')
  const total=()=>r.cash('ua')+r.cash('ub')+r.held()
  const before=total()
  assert.deepEqual(k.hello(a.p,true),{on:true})
  assert.deepEqual(k.ask(a.p,{seq:1,sit:true},0),{ack:1,ok:true,seat:0,chips:BUY})
  assert.deepEqual(k.ask(a.p,{seq:2,sit:true},0),{ack:2,ok:false,why:'seated'})
  assert.deepEqual(k.ask(b.p,{seq:1,sit:true},0),{ack:1,ok:true,seat:3,chips:BUY})
  assert.equal(r.cash('ua'),startCash-BUY);assert.equal(r.held(),2*BUY);assert.equal(total(),before)
  assert.deepEqual(r.money.log('ua').map(x=>[x.why,x.d]),[['poker-in',-BUY]])
  assert.ok(r.told.some(([u,c])=>u==='ua'&&c===startCash-BUY),'the purse goes to every tab')
  k.test({deck:rig(['As Ah','Kd Kc'],'2c 7d 9h Js 3s')})
  k.tick(10)
  const g=r.table()
  assert.equal(g.h.n,1);assert.equal(g.h.turn,0)
  // Nobody else's cards reach a socket.
  const views=r.sent.filter(([id,o])=>id===b.s.id&&o.key==='poker').map(([,o])=>o.state.values.g).filter(v=>v.h)
  assert.ok(views.length)
  for(const v of views){assert.deepEqual(hole(v.h,0),[HIDDEN,HIDDEN]);assert.deepEqual(hole(v.h,3),['Kd','Kc']);assert.ok(!v.h.deck.includes('As'))}
  // Out of turn, nonsense, wrong room: refused and nothing moves.
  assert.equal(k.ask(b.p,{seq:2,act:'call'},11).why,'turn')
  assert.equal(k.ask(a.p,{seq:3,act:'steal'},11).why,'bad')
  assert.equal(k.ask(a.p,{seq:4,act:'raise',to:'all'},11).why,'bad')
  assert.equal(k.ask(a.p,{seq:5},11).why,'bad')
  const off=r.join('uc',startCash,{room:'city'})
  assert.equal(k.ask(off.p,{seq:1,sit:true},11).why,'room')
  // A page from before is not answered at all.
  const old=r.join('ud',startCash,{cap:false})
  assert.equal(k.ask(old.p,{seq:1,sit:true},11),null)
  assert.equal(k.hello(old.p,false),null)
  assert.deepEqual(r.table(),g)
  // Preflop: the button calls, the big blind raises, the button calls; then check it down.
  assert.ok(k.ask(a.p,{seq:6,act:'call'},12).ok)
  assert.ok(k.ask(b.p,{seq:3,act:'raise',to:30},13).ok)
  assert.ok(k.ask(a.p,{seq:7,act:'call'},14).ok)
  assert.equal(r.held(),200);assert.equal(total(),before)
  while(r.table().h.st<4){const t=r.table(),p=t.h.turn===0?a.p:b.p;assert.ok(k.ask(p,{seq:100+t.h.st*2+t.h.turn,act:'call'},20).ok)}
  const end=r.table()
  assert.deepEqual(end.h.end.win,{0:60});assert.deepEqual([end.seats[0].s,end.seats[3].s],[130,70])
  assert.equal(total(),before)
  // A cash-out pays the stack behind, as poker-out, uncapped (it is the player's own chips).
  assert.deepEqual(k.ask(a.p,{seq:20,leave:true},30),{ack:20,ok:true,cash:130})
  assert.equal(r.cash('ua'),startCash-BUY+130)
  assert.deepEqual(r.money.log('ua').map(x=>[x.why,x.d]),[['poker-out',130],['poker-in',-BUY]])
  assert.equal(k.ask(a.p,{seq:21,leave:true},31).why,'seated')
  assert.deepEqual([...r.money.heldOf('poker','h1')],[['ub',70]])
  assert.equal(total(),before)
  assert.equal(k.counts.on.audit,0)
  // Pages cannot write the table: any write is refused (and logged).
  assert.equal(k.refuse(b.p),true);assert.equal(k.counts.on.refused.write,1)
  assert.equal(r.logs.at(-1)[1],'poker-refused')
})

test('on: side pots with three all-ins, a short purse buys in for what it has',()=>{
  const r=rig2(),{k}=r
  const a=r.join('ua',30),b=r.join('ub',60),c=r.join('uc',startCash),poor=r.join('up',BB-1)
  const total=()=>['ua','ub','uc'].reduce((n,u)=>n+r.cash(u),0)+r.held()
  const before=total()
  assert.equal(k.ask(poor.p,{seq:1,sit:true},0).why,'short')
  assert.equal(k.ask(a.p,{seq:1,sit:true},0).chips,30)
  assert.equal(k.ask(b.p,{seq:1,sit:true},0).chips,60)
  assert.equal(k.ask(c.p,{seq:1,sit:true},0).chips,BUY)
  assert.deepEqual([r.cash('ua'),r.cash('ub'),r.cash('uc')],[0,0,startCash-BUY])
  // Seats 0 (A), 3 (B), 1 (C): order 0, 1, 3, so the holes go A, C, B.
  k.test({deck:rig(['As Ah','Qs Qh','Kd Kc'],'2c 7d 9h Js 3s')})
  k.tick(1)
  assert.ok(k.ask(a.p,{seq:2,act:'raise',to:30},2).ok)
  assert.ok(k.ask(c.p,{seq:2,act:'raise',to:BUY},3).ok)
  assert.ok(k.ask(b.p,{seq:2,act:'call'},4).ok)
  const g=r.table()
  assert.equal(g.h.st,4)
  assert.deepEqual(g.h.end.win,{0:90,3:60,1:40})
  assert.equal(total(),before);assert.equal(k.counts.on.audit,0)
  // Everyone leaves: all money back where it came from, nothing held.
  for(const p of [a.p,b.p,c.p])k.ask(p,{seq:9,leave:true},5)
  assert.deepEqual([r.cash('ua'),r.cash('ub'),r.cash('uc')],[90,60,startCash-BUY+40])
  assert.equal(r.held(),0);assert.equal(total(),before)
})

test('on: a player gone keeps the seat for the grace, a reconnect takes it over, then the stack is cashed out; bots are the house',()=>{
  const r=rig2(),{k}=r
  const a=r.join('ua'),b=r.join('ub')
  const total=()=>r.cash('ua')+r.cash('ub')+r.held()
  const before=total()
  k.ask(a.p,{seq:1,sit:true},0);k.ask(b.p,{seq:1,sit:true},0)
  k.test({deck:rig(['As Ah','Kd Kc'],'2c 7d 9h Js 3s')})
  k.tick(1)
  assert.ok(k.ask(a.p,{seq:2,act:'raise',to:40},2).ok) // A has 40 in the pot
  // A's tab closes; it comes back under a new connection within the grace: the seat and its hand are its own.
  a.drop();k.tick(100)
  const a2=r.join('ua');k.tick(200)
  const g=r.table()
  assert.equal(g.seats[0].id,a2.p.id);assert.equal(g.h.p[0].id,a2.p.id);assert.equal(k.counts.on.moves,1)
  assert.equal(total(),before)
  // B's turn times out: a fold, A wins the blinds.
  k.tick(1+TURN+10)
  assert.equal(r.table().h.end.win[0],50)
  // A goes for good: after the grace its stack comes back to its purse.
  a2.drop();k.tick(TURN+100);k.tick(TURN+100+GRACE+1)
  assert.equal(r.table().seats[0],undefined)
  assert.equal(r.cash('ua'),startCash-BUY+110)
  assert.equal(total(),before)
  // B alone: after LONE ms two bots sit down with the house's chips, and the next deal starts.
  k.tick(TURN+100+GRACE+LONE+10000)
  const t=r.table()
  assert.equal(Object.values(t.seats).filter(s=>typeof s.id==='string').length,2)
  assert.ok(t.h&&t.h.st<4&&t.h.n===2)
  // Bots play on the server's clock; the house's result is counted, no chip goes astray.
  for(let i=0;i<40&&r.table().h.st<4;i++)k.tick(TURN+100+GRACE+LONE+10000+(i+1)*1300)
  assert.equal(k.counts.on.audit,0)
  assert.equal(r.cash('ub')+r.held()+r.cash('ua')-before,k.counts.on.house)
})

test('on: shutdown returns every chip (a running hand is called off); a crashed server\'s rows come back after STALE',()=>{
  const r=rig2(),{k}=r
  const a=r.join('ua'),b=r.join('ub')
  k.ask(a.p,{seq:1,sit:true},0);k.ask(b.p,{seq:1,sit:true},0);k.tick(1)
  k.ask(a.p,{seq:2,act:'raise',to:50},2)
  k.close(3)
  assert.deepEqual([r.cash('ua'),r.cash('ub'),r.held()],[startCash,startCash,0])
  assert.ok(r.money.log('ua').some(x=>x.why==='poker-out'&&x.note==='shutdown'))
  // Another process held chips and stopped renewing them: back at the next round after STALE, never twice; fresh rows stay.
  r.money.held('poker','dead',new Map([['ua',70]]),[{who:'ua',d:-70,why:'poker-in'}],1000)
  r.money.held('poker','live',new Map([['ub',40]]),[{who:'ub',d:-40,why:'poker-in'}],1000+STALE)
  assert.deepEqual(recover(r.money,1000+STALE-1),[])
  const back=recover(r.money,1000+STALE+1)
  assert.deepEqual(back.map(x=>[x.who,x.chips,x.state.cash]),[['ua',70,startCash]])
  assert.deepEqual(recover(r.money,1000+STALE+2),[])
  assert.deepEqual([...r.money.heldOf('poker','live')],[['ub',40]])
  // A buy-in the purse cannot cover changes nothing.
  assert.deepEqual(r.money.held('poker','x',new Map([['ub',9999]]),[{who:'ub',d:-9999,why:'poker-in'}],5),{error:'short',who:'ub'})
  assert.deepEqual([...r.money.heldOf('poker','x')],[])
})

test('shadow: the pages\' own table writes are checked against the game\'s moves; only the log hears of it',()=>{
  const p1={id:1,name:'A'},p2={id:2,name:'B'}
  const online=()=>true
  let g=empty()
  const step=(p,next,now=0,cash=null)=>{const e=explain(g,next,p,now,online,cash);g=next;return e}
  assert.deepEqual(step(p1,sit(g,0,1,BUY,0),0,250),{kind:'sit'})
  assert.deepEqual(explain(g,sit(g,3,2,BUY,0),p2,0,online,50),{kind:'sit',why:'purse'})
  assert.deepEqual(explain(g,sit(g,3,2,BUY+1,0),p2,0,online,500),{kind:'sit',why:'buyin'})
  assert.deepEqual(step(p2,sit(g,3,2,BUY,0)),{kind:'sit'})
  assert.deepEqual(step(p1,deal(g,5,shuffle()),5),{kind:'deal'})
  assert.deepEqual(explain(g,act(g,0,'call',0,6),p2,6,online),{kind:'call',why:'turn'},'B plays A\'s turn')
  assert.deepEqual(step(p1,act(g,0,'call',0,6),6),{kind:'call'})
  assert.deepEqual(step(p2,act(g,3,'raise',40,7),7),{kind:'raise'})
  // A forged stack, a forged pot: no move explains them.
  const rich=JSON.parse(JSON.stringify(g));rich.seats[0].s+=500
  assert.deepEqual(explain(g,rich,p1,8,online),{kind:'bad',why:'chips'})
  const pot=JSON.parse(JSON.stringify(g));pot.h.p[3].in-=30;pot.seats[0].s+=30
  assert.deepEqual(explain(g,pot,p1,8,online),{kind:'bad',why:'shape'})
  // A timed-out turn may be played by anyone; leaving: one's own seat, or one whose player is gone.
  assert.deepEqual(explain(g,timeout(g,7+TURN),p2,7+TURN,online),{kind:'timeout'})
  assert.deepEqual(explain(g,leave(g,0,8),p2,8,online),{kind:'leave',why:'kick'})
  assert.deepEqual(explain(g,leave(g,0,8),p2,8,()=>false),{kind:'leave'})
  assert.deepEqual(step(p1,leave(g,0,8),8),{kind:'leave'})
  // A seat moved to a reconnected page: allowed when the old connection is gone.
  const moved=JSON.parse(JSON.stringify(g));moved.seats[3].id=7;moved.h.p[3].id=7
  assert.deepEqual(explain(g,moved,{id:7},9,()=>false),{kind:'move'})
  assert.deepEqual(explain(g,moved,{id:7},9,online),{kind:'move',why:'steal'})
  // The keeper in shadow counts and logs; it never refuses.
  const r=rig2('shadow'),{k}=r
  assert.equal(k.refuse(p1),false);assert.equal(k.state(p1),null);assert.equal(k.owns(),false)
  assert.equal(k.ask({...p1,room:'poker',uid:'u'},{seq:1,sit:true},0),null)
  k.observe(p1,empty(),sit(empty(),0,1,BUY,0),0,250)
  k.observe(p1,g,rich,8)
  const seated=sit(empty(),0,1,80,0)
  assert.equal(k.cashOut(p1,80,seated),true)
  assert.equal(k.cashOut(p1,81,seated),false)
  assert.equal(k.cashOut(p2,5,seated),false)
  assert.deepEqual(k.counts.shadow.diffs,{chips:1,cashout:2})
  assert.deepEqual(r.logs.map(l=>l[1]),['poker-diff','poker-diff','poker-diff'])
  assert.ok(k.summary());assert.equal(k.summary(),false)
  k.tick(1);assert.deepEqual(r.sent,[])
})

test('the page asks a server-run table and moves no money itself; net.js says poker:1',()=>{
  const net=read('public/net.js'),page=read('public/plugins/poker/index.js')
  assert.match(net,/arrest:1,poker:1[,}]/)
  assert.match(net,/m\.poker\.on===true\)net\.pokerOn=true/)
  assert.match(page,/if\(server\(\)\)\{\s*if\(mine>=0\)\{cash=g\.seats\[mine\]\.s;w\.net\.send\(\{poker:\{seq:\+\+askSeq,leave:true\}\}\)\}\s*\}else if/)
  assert.match(page,/validTable\(w\.state\.g,on\)/)
  assert.match(page,/if\(!on&&w\.net\.online&&!busy&&now>nextDrive\)drive/)
  // The server reads the poker field before the end of a visit's packet, and the deal is the rules' one.
  const order=read('server.mjs').match(/const fieldOrder=\[([^\]]*)\]/)[1]
  assert.ok(order.indexOf("'poker'")>0&&order.indexOf("'poker'")<order.indexOf("'|'"))
  assert.match(page,/dealNext\(g,now,shuffle\(\)\)/)
})

// Over the socket: a test server (OFFLINE, :memory:).
async function server(t,extra={}){
  const {spawn}=await import('node:child_process')
  const {default:WebSocket}=await import('../server/ws/wrapper.mjs')
  const {inbox,serverPort}=await import('./helpers/inbox.mjs')
  const {once}=await import('node:events')
  const env={...process.env,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',...extra}
  const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env})
  let err=''
  proc.stderr.on('data',d=>{err+=d})
  t.after(async()=>{if(proc.exitCode===null&&proc.signalCode===null){const gone=once(proc,'exit');proc.kill('SIGKILL');await gone}})
  const url='ws://127.0.0.1:'+await serverPort(proc)
  let n=0,tabs=0
  const open=async({cap=1}={})=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate())
    const id=(await box.next(m=>m.id)).id
    const send=o=>s.send(JSON.stringify(o))
    const sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
    send(cap?{who:null,poker:1}:{who:null})
    await box.next(m=>m.who)
    send({money:{hello:{tab:'tab-test'+String(++tabs).padStart(4,'0')}}})
    const cash=(await box.next(m=>m.money?.hello)).money.cash
    send({pos:{room:'poker',x:0,y:0,z:6,a:0,look:0,name:'P'+id,health:100,t:Date.now()}})
    await sync()
    return {s,box,id,send,sync,cash}
  }
  const probe=async(a,o={})=>{a.send({poker:{test:o}});return (await a.box.next(m=>m.pokerTest!==undefined)).pokerTest}
  return {open,probe,get err(){return err}}
}

test('over the socket (POKER_SERVER=on): seats, a hand to the showdown, a forged write refused, no card leaked, money conserved',{timeout:30000},async t=>{
  const r=await server(t,{POKER_SERVER:'on'})
  const a=await r.open(),b=await r.open()
  assert.deepEqual((await a.box.next(m=>m.poker?.on)).poker,{on:true})
  const before=a.cash+b.cash
  await r.probe(a,{deck:rig(['As Ah','Kd Kc'],'2c 7d 9h Js 3s')})
  a.send({poker:{seq:1,sit:true}})
  assert.deepEqual((await a.box.next(m=>m.poker?.ack===1)).poker,{ack:1,ok:true,seat:0,chips:BUY})
  assert.equal((await a.box.next(m=>m.money&&!m.money.hello)).money.cash,a.cash-BUY)
  b.send({poker:{seq:1,sit:true}})
  assert.equal((await b.box.next(m=>m.poker?.ack===1)).poker.seat,3)
  // The dealer deals within a tick; B's view has its own cards only.
  const dealt=(await b.box.next(m=>m.key==='poker'&&m.state?.values?.g?.h)).state.values.g
  assert.deepEqual(hole(dealt.h,3),['Kd','Kc']);assert.deepEqual(hole(dealt.h,0),[HIDDEN,HIDDEN])
  // A forged table write (B gives itself A's stack) is refused and changes nothing.
  const forged=JSON.parse(JSON.stringify(dealt));forged.seats[3].s+=500
  b.send({change:{g:forged},rev:0,seq:5})
  const back=(await b.box.next(m=>m.retry===5)).state.values.g
  assert.equal(back.seats[3].s,dealt.seats[3].s)
  // Out of turn: refused.
  b.send({poker:{seq:2,act:'raise',to:50}})
  assert.equal((await b.box.next(m=>m.poker?.ack===2)).poker.why,'turn')
  // Check it down to the showdown.
  let seq=10
  for(;;){
    const g=(await r.probe(a)).table
    if(g.h.st===4)break
    const p=g.h.turn===0?a:b
    p.send({poker:{seq:++seq,act:'call'}})
    assert.equal((await p.box.next(m=>m.poker?.ack===seq)).poker.ok,true)
  }
  const shown=(await b.box.next(m=>m.key==='poker'&&m.state?.values?.g?.h?.st===4)).state.values.g
  assert.deepEqual(hole(shown.h,0),['As','Ah'])
  // No view B got before the showdown held A's cards.
  for(const m of b.box.queue.filter(m=>m.key==='poker'&&m.state?.values?.g?.h?.st<4))assert.deepEqual(hole(m.state.values.g.h,0),[HIDDEN,HIDDEN])
  // Both cash out: purses together as before (the pot only moved between them).
  a.send({poker:{seq:50,leave:true}});b.send({poker:{seq:50,leave:true}})
  const ca=(await a.box.next(m=>m.poker?.ack===50)).poker.cash,cb=(await b.box.next(m=>m.poker?.ack===50)).poker.cash
  assert.equal(ca+cb,2*BUY);assert.equal(ca,BUY+BB)
  await a.sync();await b.sync()
  const purse=async x=>{x.send({money:{seq:1,d:-1,why:'game'}});return (await x.box.next(m=>m.money?.result?.seq===1)).money.cash+1}
  assert.equal(await purse(a)+await purse(b),before)
  const n=(await r.probe(a)).counts
  assert.deepEqual([n.on.sits,n.on.deals,n.on.refused.write,n.on.refused.turn,n.on.audit,n.on.paidOut,n.on.boughtIn],[2,1,1,1,0,2*BUY,2*BUY])
  // A page from before (no poker:1): never told on, its sit (a table write) refused, nothing paid.
  const old=await r.open({cap:0})
  old.send({change:{g:sit(empty(),1,old.id,BUY,0)},rev:0,seq:1})
  await old.box.next(m=>m.retry===1)
  assert.equal(old.box.queue.filter(m=>m.poker).length,0)
})

test('over the socket: shadow (the default) lets the pages write and logs a forged stack; off is as before',{timeout:30000},async t=>{
  const r=await server(t)
  const a=await r.open()
  assert.equal(a.box.queue.filter(m=>m.poker).length,0)
  let g=sit(empty(),0,a.id,BUY,0)
  a.send({change:{g},rev:0,seq:1})
  await a.box.next(m=>m.key==='poker'&&m.seq===1)
  const rich=JSON.parse(JSON.stringify(g));rich.seats[0].s=5000
  a.send({change:{g:rich},rev:1,seq:2})
  await a.box.next(m=>m.key==='poker'&&m.seq===2) // let through: shadow changes nothing
  a.send({money:{seq:1,d:5000,why:'poker'}});await a.sync()
  const n=(await r.probe(a)).counts
  assert.deepEqual([n.mode,n.shadow.writes,n.shadow.kinds.sit,JSON.stringify(n.shadow.diffs)],['shadow',2,1,'{"chips":1}'])
  assert.equal(n.shadow.cashouts,1,'5000 is the forged stack: the cash-out matches it')
  await logged(()=>r.err,/"event":"poker-diff".*"why":"chips".*"mode":"shadow"/) // B1832: the line may come later than 100 ms
  const off=await server(t,{POKER_SERVER:'off'})
  const x=await off.open()
  assert.equal(x.box.queue.filter(m=>m.poker).length,0)
  assert.equal(await off.probe(x),null)
  x.send({change:{g:sit(empty(),0,x.id,BUY,0)},rev:0,seq:1})
  await x.box.next(m=>m.key==='poker'&&m.seq===1)
})

// B1633: winnings from the house's bots are an earning under the caps; a player's own chips and other players' are not.
test('on: what a player won from the bots above its buy-in is a capped poker earning; the rest is forfeited, never made',()=>{
  // A purse with tight earning caps: 3 euros at once, no refill.
  const money=moneyStore(':memory:',{MONEY_EARN_BURST:'3',MONEY_EARN_PER_HOUR:'0'})
  const peers=new Map(),logs=[]
  const k=pokerKeeper({mode:'on',money,viewers:()=>peers.entries(),online:id=>[...peers.values()].some(q=>q.id===id),
    rand:()=>.5,host:'h2',diffLog:{hit:(...a)=>{logs.push(a);return true}}})
  let n=0
  const join=uid=>{const p={id:++n,room:'poker',name:'P'+n,uid},s={id:n};money.open(uid,'tab-'+uid.padEnd(8,'x'),0);peers.set(s,p);k.hello(p,true);return p}
  const cash=uid=>money.state(uid,0).cash,held=()=>[...money.heldOf('poker','h2').values()].reduce((a,b)=>a+b,0)
  const a=join('ua')
  assert.ok(k.ask(a,{seq:1,sit:true},0).ok)
  // Alone: two bots sit after LONE ms with the house's chips. A holds the nuts and calls every street: it cannot lose.
  k.test({deck:rig(['As Ah','2d 3h','4s 5h'],'Ac Ad 8c 7d 9h')})
  let now=LONE+10
  k.tick(now)
  assert.equal(k.test().table.h.n,1)
  for(let i=0;i<200&&k.test().table.h.st<4;i++){
    const g=k.test().table
    now+=1300
    if(g.h.turn===0)assert.ok(k.ask(a,{seq:10+i,act:'call'},now).ok);else k.tick(now)
  }
  const g=k.test().table,won=g.seats[0].s-BUY
  assert.ok(won>=5,'A won at least a blind from the bots')
  // A cashes out: its buy-in back as poker-out, the winnings as a 'poker' earning the caps cut to 3, the rest kept by the house.
  const r=k.ask(a,{seq:99,leave:true},now+1)
  assert.deepEqual(r,{ack:99,ok:true,cash:BUY+3,lost:won-3})
  assert.equal(cash('ua'),startCash+3)
  assert.deepEqual(money.log('ua').map(x=>[x.why,x.d,x.ok,x.note]),[['poker',won-3,0,'earn'],['poker',3,1,'leave'],['poker-out',BUY,1,'leave'],['poker-in',-BUY,1,null]])
  assert.deepEqual([k.counts.on.capped,k.counts.on.forfeit,k.counts.on.audit],[3,won-3,0])
  assert.equal(held(),0)
  assert.equal(logs.filter(l=>l[1]==='poker-forfeit').length,1)
})

test('on: winnings from another player stay a plain return, even when no earning is allowed at all',()=>{
  const money=moneyStore(':memory:',{MONEY_EARN_BURST:'0',MONEY_EARN_PER_HOUR:'0'}) // no earning at all
  const peers=new Map()
  const k=pokerKeeper({mode:'on',money,viewers:()=>peers.entries(),online:id=>[...peers.values()].some(q=>q.id===id),rand:()=>.5,host:'h3',diffLog:{hit:()=>true}})
  let n=0
  const join=uid=>{const p={id:++n,room:'poker',name:'P'+n,uid},s={id:n};money.open(uid,'tab-'+uid.padEnd(8,'x'),0);peers.set(s,p);k.hello(p,true);return p}
  const cash=uid=>money.state(uid,0).cash
  const a=join('ua'),b=join('ub')
  k.ask(a,{seq:1,sit:true},0);k.ask(b,{seq:1,sit:true},0)
  k.test({deck:rig(['As Ah','Kd Kc'],'2c 7d 9h Js 3s')})
  k.tick(1)
  assert.ok(k.ask(a,{seq:2,act:'raise',to:40},2).ok)
  assert.ok(k.ask(b,{seq:2,act:'call'},3).ok)
  for(let i=0;k.test().table.h.st<4;i++){const g=k.test().table;assert.ok(k.ask(g.h.turn===0?a:b,{seq:10+i,act:'call'},4+i).ok)}
  // A won 40 from B: all of it comes back, though no earning is allowed at all.
  assert.deepEqual(k.ask(a,{seq:50,leave:true},100),{ack:50,ok:true,cash:BUY+40})
  assert.deepEqual(k.ask(b,{seq:50,leave:true},100),{ack:50,ok:true,cash:BUY-40})
  assert.deepEqual([cash('ua'),cash('ub')],[startCash+40,startCash-40])
  assert.ok(!money.log('ua').some(x=>x.why==='poker'))
  assert.deepEqual([k.counts.on.capped,k.counts.on.forfeit,k.counts.on.audit],[0,0,0])
})

test('the server\'s own earnings keep their reason\'s caps (money.earn), and held() pays an earn move only within them',()=>{
  const m=moneyStore(':memory:',{})
  m.open('x','tab-xxxxxxxx',0)
  assert.equal(m.earn('x',31,1,'duel'),null,'over one duel prize')
  assert.ok(m.earn('x',30,1,'duel'))
  let got=30
  for(let i=0;i<40;i++)if(m.earn('x',30,2,'duel'))got+=30
  assert.equal(got,600,'an hour of duels at most')
  assert.ok(m.earn('x',30,2,'race'),'another kind still pays')
  // A held() earn move cut to what the caps allow; a debit as an earning is malformed.
  const t=moneyStore(':memory:',{MONEY_EARN_BURST:'7',MONEY_EARN_PER_HOUR:'0'})
  t.open('y','tab-yyyyyyyy',0)
  const r=t.held('poker','h',new Map(),[{who:'y',d:5,why:'poker-out'},{who:'y',d:10,why:'poker',earn:true}],1)
  assert.deepEqual([r.states.get('y').cash,r.lost.get('y')],[startCash+12,3])
  assert.equal(t.held('poker','h',null,[{who:'y',d:-5,why:'poker',earn:true}],2).error,'bad')
  m.close();t.close()
})
