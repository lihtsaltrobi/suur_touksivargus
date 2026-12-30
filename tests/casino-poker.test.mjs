// B2070 (B1631 before it): poker as a game of the casino's tables: the rules of the table, the masked views (pokker/rules.js viewOf), chips and money through
// a hand, side pots, bots, a broken connection, a restart, and the whole over the socket. The base itself: casino-base.test.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moneyStore,start as startCash} from '../server/money.mjs'
import {chipStore,STALE} from '../server/casino-chips.mjs'
import {casinoKeeper,GRACE,ROOM} from '../server/casino-tables.mjs'
import {poker} from '../server/casino-poker.mjs'
import {places,placeOf} from '../public/plugins/kasiino/places.js'
import {sit,start,act,shuffle,empty,viewOf,validTable,hole,board,HIDDEN,BUY,BB,TURN,LONE} from '../public/plugins/kasiino/pokker/rules.js'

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
})

const at=placeOf('pokker-1')
function rig2(env={},free=true){
  const money=moneyStore(':memory:',env,free),chips=chipStore(money),peers=new Map(),sent=[],faults=[]
  const k=casinoKeeper({chips,games:[poker],places,viewers:()=>peers.entries(),send:(s,o)=>sent.push([s.id,o.casino]),random:{rand:()=>.5,pick:()=>0},diffLog:{hit:(...a)=>{faults.push(a);return true}}})
  let n=0,op=0
  const join=(uid,cash=startCash)=>{
    const p={id:++n,uid,name:'P'+n,room:ROOM,x:at.x,z:at.z},s={id:n}
    if(!money.has(uid)){money.open(uid,'tab-'+uid.padEnd(8,'x'),0);if(cash!==startCash)money.adjust(uid,cash-startCash,0)}
    peers.set(s,p);return {p,s,drop:()=>peers.delete(s),op:(o,t)=>k.answer(p,{op:'poker-'+(++op),...o},t)}
  }
  const t=()=>k.table('pokker-1'),wealth=u=>money.state(u,0).cash+chips.me(u,0).chips,held=()=>[...chips.heldOf('pokker-1').values()].reduce((a,b)=>a+b,0)
  return {money,chips,k,sent,faults,join,held,wealth,cash:u=>money.state(u,0).cash,has:u=>chips.me(u,0).chips,g:()=>t().g,seats:()=>t().seats,deck:d=>k.test({at:'pokker-1',deck:d}),all:(...u)=>u.reduce((a,x)=>a+wealth(x),0)+held()}
}

test('buy-in from the pocket or the chips one has, a hand to the showdown, nobody sees another\'s cards, chips and money conserved',()=>{
  const r=rig2(),{k}=r,a=r.join('ua'),b=r.join('ub'),c=r.join('uc'),before=r.all('ua','ub')
  b.op({buy:60},0);assert.deepEqual([a.op({sit:'pokker-1'},0).chips,a.op({sit:'pokker-1'},0).why],[BUY,'seated']);assert.equal(b.op({sit:'pokker-1'},0).seat,3)
  assert.deepEqual([r.cash('ua'),r.cash('ub'),r.has('ub'),r.held()],[startCash-BUY,startCash-BUY,0,2*BUY],'60 chips and 40 euros');assert.equal(r.all('ua','ub'),before)
  r.deck(rig(['As Ah','Kd Kc'],'2c 7d 9h Js 3s'));k.tick(10);const g=r.g();assert.equal(g.h.n,1);assert.equal(g.h.turn,0);assert.equal(g.next,undefined)
  const seen=(x,h)=>r.sent.filter(([id,o])=>id===x.s.id&&o.table?.g.h&&(!h||o.table.g.h.st===h)).map(([,o])=>o.table.g)
  for(const [x,own,cards] of [[b,3,['Kd','Kc']],[c,-1,null]])for(const v of seen(x)){assert.ok(validTable(v,true));assert.deepEqual(hole(v.h,0),[HIDDEN,HIDDEN]);if(own>=0)assert.deepEqual(hole(v.h,3),cards);else assert.deepEqual(hole(v.h,3),[HIDDEN,HIDDEN]);assert.ok(!v.h.deck.includes('As'))}
  assert.ok(seen(c).length,'who looks on sees the table too')
  assert.equal(b.op({ask:{act:'call'}},11).why,'turn');assert.equal(a.op({ask:{act:'steal'}},11).why,'bet');assert.equal(a.op({ask:{act:'raise',to:'all'}},11).why,'bet');assert.equal(a.op({ask:{}},11).why,'bet');assert.equal(c.op({ask:{act:'call'}},11).why,'room');assert.deepEqual(r.g(),g)
  assert.ok(a.op({ask:{act:'call'}},12).ok);assert.ok(b.op({ask:{act:'raise',to:30}},13).ok);assert.ok(a.op({ask:{act:'call'}},14).ok);assert.equal(r.held(),200)
  while(r.g().h.st<4)assert.ok((r.g().h.turn===0?a:b).op({ask:{act:'call'}},20).ok)
  const end=r.g();assert.deepEqual(end.h.end.win,{0:60});assert.deepEqual([end.seats[0].s,end.seats[3].s],[130,70]);assert.equal(r.all('ua','ub'),before)
  assert.deepEqual([a.op({leave:true},30).back,r.has('ua')],[130,130]);assert.equal(a.op({leave:true},31).why,'room');assert.equal(r.held(),70);assert.equal(r.all('ua','ub'),before)
  // Won from another player: told apart, for the cashier's limit; the round is in the book with its deck.
  assert.deepEqual([r.chips.account('ua',0).mates,r.chips.account('ub',0).mates],[30,0]);assert.deepEqual(r.faults,[]);assert.equal(r.k.counts.rounds,1)
})

test('side pots with three all-ins, a short purse buys in for what it has, nobody below the big blind',()=>{
  const r=rig2(),{k}=r,a=r.join('ua',30),b=r.join('ub',60),c=r.join('uc'),poor=r.join('up',BB-1),before=r.all('ua','ub','uc')
  assert.equal(poor.op({sit:'pokker-1'},0).why,'short');assert.deepEqual([a,b,c].map(x=>x.op({sit:'pokker-1'},0).chips),[30,60,BUY])
  r.deck(rig(['As Ah','Qs Qh','Kd Kc'],'2c 7d 9h Js 3s'));k.tick(1) // seats 0 (A), 3 (B), 1 (C): the cards go A, C, B
  assert.ok(a.op({ask:{act:'raise',to:30}},2).ok);assert.ok(c.op({ask:{act:'raise',to:BUY}},3).ok);assert.ok(b.op({ask:{act:'call'}},4).ok)
  assert.equal(r.g().h.st,4);assert.deepEqual(r.g().h.end.win,{0:90,3:60,1:40});assert.equal(r.all('ua','ub','uc'),before)
  for(const x of [a,b,c])x.op({leave:true},5);assert.deepEqual(['ua','ub','uc'].map(r.wealth),[90,60,startCash-BUY+40]);assert.equal(r.held(),0);assert.deepEqual(r.faults,[])
})

test('a broken connection keeps the seat and its hand, time runs out as a fold, who leaves in a hand leaves what is in the pot; bots are the house',()=>{
  const r=rig2(),{k}=r,a=r.join('ua'),b=r.join('ub'),before=r.all('ua','ub');a.op({sit:'pokker-1'},0);b.op({sit:'pokker-1'},0);r.deck(rig(['As Ah','Kd Kc'],'2c 7d 9h Js 3s'));k.tick(1)
  assert.ok(a.op({ask:{act:'raise',to:40}},2).ok);a.drop();k.tick(100);const a2=r.join('ua');k.tick(200);assert.equal(r.seats().get(0).id,a2.p.id);assert.equal(r.all('ua','ub'),before)
  k.tick(1+TURN+10);assert.equal(r.g().h.end.win[0],50) // B did not answer in time
  a2.drop();k.tick(TURN+100);k.tick(TURN+100+GRACE+1);assert.equal(r.seats().get(0),undefined);assert.equal(r.wealth('ua'),startCash+10);assert.equal(r.all('ua','ub'),before)
  // B alone: two bots come with the house's chips; what B wins or loses against them is the house's.
  let now=TURN+100+GRACE+LONE+10000;k.tick(now);assert.equal(Object.values(r.g().seats).filter(s=>typeof s.id==='string').length,2);assert.ok(r.g().h.st<4)
  for(let i=0;i<90&&r.g().h.st<4;i++){now+=1300;const g=r.g();if(g.seats[g.h.turn]?.id===r.seats().get(3).key)b.op({ask:{act:'call'}},now);else k.tick(now)}
  assert.equal(r.g().h.st,4);assert.deepEqual(r.faults,[]);assert.equal(r.chips.account('ub',0).mates,0)
  // B stands up in the middle of the next hand: the stack comes along, the bet stays in the pot.
  now+=12000;k.tick(now);if(r.g().h.st<4){const g=r.g(),stack=g.seats[3].s;assert.equal(b.op({leave:true},now).back,stack)}
  for(let i=0;i<60;i++)k.tick(now+=1300);assert.equal(r.held(),0);assert.deepEqual(r.g().seats,{},'the bots do not play on alone');assert.deepEqual(r.faults,[])
})

test('the server stops or dies in a hand: every chip in the stacks and in the pot is back, once',()=>{
  const r=rig2(),{k}=r,a=r.join('ua'),b=r.join('ub');a.op({sit:'pokker-1'},0);b.op({sit:'pokker-1'},0);k.tick(1);a.op({ask:{act:'raise',to:50}},2);k.close(3)
  assert.deepEqual([r.has('ua'),r.has('ub'),r.held()],[BUY,BUY,0]);assert.equal(a.op({sit:'pokker-1'},4000),null,'a server that has closed takes nobody')
  const k2=casinoKeeper({chips:r.chips,games:[poker],places,viewers:()=>[[a.s,a.p],[b.s,b.p]]});for(const [i,p] of [a.p,b.p].entries())k2.answer(p,{op:'teine-'+i,sit:'pokker-1'},4000);k2.tick(4001);assert.equal(r.held(),2*BUY)
  const other=chipStore(r.money,{host:'h9'});other.beat(4001);assert.deepEqual(other.recover(4001),[]);assert.deepEqual(other.recover(4001+STALE+1).map(x=>x.chips),[BUY,BUY]);assert.deepEqual(other.recover(4001+STALE+2),[]);assert.deepEqual([r.has('ua'),r.has('ub')],[BUY,BUY])
  // Chips that a server of the release before had on its own poker table come back into the purse (server.mjs pokerBack).
  r.money.held('poker','old',new Map([['ua',70]]),[{who:'ua',d:-70,why:'poker-in'}],1000);const was=r.cash('ua');assert.deepEqual(r.money.unheld('poker',2000,3000,'poker-out').map(x=>x.chips),[70]);assert.equal(r.cash('ua'),was+70)
})

// Over the socket: a test server (OFFLINE, :memory:).
async function server(t,extra={}){
  const {spawn}=await import('node:child_process'),{default:WebSocket}=await import('../server/ws/wrapper.mjs'),{inbox,serverPort}=await import('./helpers/inbox.mjs'),{once}=await import('node:events')
  const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('..',import.meta.url),windowsHide:true,env:{...process.env,DEBUG:'1',GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:',HOST:'127.0.0.1',PORT:'0',OFFLINE:'1',...extra}})
  t.after(async()=>{if(proc.exitCode===null&&proc.signalCode===null){const gone=once(proc,'exit');proc.kill('SIGKILL');await gone}})
  const url='ws://127.0.0.1:'+await serverPort(proc);let n=0,tabs=0,ops=0
  const open=async()=>{
    const s=new WebSocket(url),box=inbox(s);t.after(()=>s.terminate());const id=(await box.next(m=>m.id)).id,send=o=>s.send(JSON.stringify(o)),sync=async()=>{const k=++n;send({ping:k});await box.next(m=>m.pong===k)}
    send({who:null});await box.next(m=>m.who);send({money:{hello:{tab:'tab-test'+String(++tabs).padStart(4,'0')}}});const cash=(await box.next(m=>m.money?.hello)).money.cash
    send({pos:{room:'kasiino',x:at.x,y:0,z:at.z+1.8,a:0,look:0,name:'P'+id,health:100,t:Date.now()}});await sync()
    return {s,box,id,send,sync,cash,op:async o=>{const op='sokkel-'+(++ops);send({casino:{op,...o}});return (await box.next(m=>m.casino?.ack===op)).casino}}
  }
  return {open}
}

test('over the socket: hello, the cashier, seats, a hand to the showdown, no card leaked, the room\'s state cannot be written, money conserved',{timeout:30000},async t=>{
  const r=await server(t),a=await r.open(),b=await r.open()
  a.send({casino:{hello:true}});const hi=(await a.box.next(m=>m.casino?.games)).casino;assert.deepEqual([hi.me.chips,hi.games],[0,['pokker','rulett','blackjack','automaat','onneratas']])
  const kassa=await a.op({buy:50});assert.equal(kassa.me.chips,50);assert.equal((await a.box.next(m=>m.money&&!m.money.hello)).money.cash,a.cash-50)
  a.send({casino:{test:{at:'pokker-1',deck:rig(['As Ah','Kd Kc'],'2c 7d 9h Js 3s')}}});await a.box.next(m=>m.casinoTest)
  assert.equal((await a.op({sit:'pokker-1'})).seat,0);assert.equal((await b.op({sit:'pokker-1'})).seat,3)
  const dealt=(await b.box.next(m=>m.casino?.table?.g.h)).casino.table;assert.deepEqual(hole(dealt.g.h,3),['Kd','Kc']);assert.deepEqual(hole(dealt.g.h,0),[HIDDEN,HIDDEN]);assert.equal(dealt.seats[0].id,a.id)
  b.send({change:{g:dealt.g},rev:0,seq:5});await b.sync();assert.equal(b.box.queue.some(m=>m.key==='kasiino'&&m.state?.values?.g),false)
  assert.equal((await b.op({ask:{act:'raise',to:50}})).why,'turn')
  for(let i=0;i<20;i++){const last=[...b.box.queue].reverse().find(m=>m.casino?.table?.g.h)?.casino.table||dealt;if(last.g.h.st===4)break;assert.equal((await (last.g.h.turn===0?a:b).op({ask:{act:'call'}})).ok,true);await b.sync()}
  const shown=(await b.box.next(m=>m.casino?.table?.g.h?.st===4)).casino.table;assert.deepEqual(hole(shown.g.h,0),['As','Ah'])
  for(const m of b.box.queue.filter(m=>m.casino?.table?.g.h?.st<4))assert.deepEqual(hole(m.casino.table.g.h,0),[HIDDEN,HIDDEN])
  assert.equal((await a.op({leave:true})).back,BUY+BB);assert.equal((await b.op({leave:true})).back,BUY-BB)
  assert.equal((await a.op({sell:BUY+BB})).sold,BUY+BB);assert.equal((await b.op({sell:BUY-BB})).sold,BUY-BB)
  const purse=async x=>{x.send({money:{seq:1,d:-1,why:'game'}});return (await x.box.next(m=>m.money?.result?.seq===1)).money.cash+1};assert.equal(await purse(a)+await purse(b),a.cash+b.cash)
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
