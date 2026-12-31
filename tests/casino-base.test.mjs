// B2070: the casino's base: the chips' accounts (server/casino-chips.mjs), the tables' keeper (casino-tables.mjs), a round against the house
// (casino-house.mjs) with the example game of tests/helpers/coin-game.mjs. What must hold: no chip is made or lost, whatever breaks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {moneyStore,start} from '../server/money.mjs'
import {chipStore,dayOf,STALE,keepDays} from '../server/casino-chips.mjs'
import {casinoKeeper,GRACE,AWAY,ROOM} from '../server/casino-tables.mjs'
import {casinoField} from '../server/msg/casino.mjs'
import {places,placeOf} from '../public/plugins/kasiino/places.js'
import {limits,lossOf,chips as coins,stackOf,pileOf,amounts,words} from '../public/casino-rules.js'
import {validState} from '../server/state.mjs'
import {coin,slot,brave} from './helpers/coin-game.mjs'

const T0=Date.UTC(2026,11,29,12),at=placeOf('rulett-1')
// A server: money, chips, tables and pages as plain objects. toss: what the coin shows next.
function rig({file=':memory:',env={},free=true,host='h1',games=[coin,slot,brave],now=T0}={}){
  const money=moneyStore(file,env,free),chips=chipStore(money,{host}),peers=new Map(),sent=[],toss=[],faults=[]
  const k=casinoKeeper({chips,games,places,viewers:()=>peers.entries(),send:(s,o)=>sent.push([s.id,o.casino]),random:{rand:()=>.5,pick:n=>(toss.shift()??0)%n},diffLog:{hit:(...a)=>{faults.push(a);return true}}})
  k.tick(now)
  let n=host==='h1'?0:100
  const join=(uid,cash=start,place=at)=>{
    const p={id:++n,uid,name:'P'+n,room:ROOM,x:place.x,z:place.z},s={id:n}
    if(!money.has(uid)){money.open(uid,'tab-'+uid.padEnd(8,'x'),now);if(cash!==start)money.adjust(uid,cash-start,now)}
    peers.set(s,p);let i=0
    const me={p,s,uid,drop:()=>peers.delete(s),say:(o,t=now)=>k.answer(p,o,t),op:(o,t=now)=>k.answer(p,{op:'op-'+host+'-'+p.id+'-'+(++i),...o},t),heard:()=>sent.filter(([id])=>id===p.id).map(([,o])=>o)}
    return me
  }
  const cash=uid=>money.state(uid,now).cash,has=uid=>chips.me(uid,now).chips,held=()=>places.reduce((a,p)=>a+[...chips.heldOf(p.id).values()].reduce((x,y)=>x+y,0),0)
  return {money,chips,k,peers,sent,toss,faults,join,cash,has,held,all:(...u)=>u.reduce((a,x)=>a+cash(x)+has(x),0)+held()}
}

test('the chips one sees, the amounts at the cashier, the daily limit and the words',()=>{
  assert.deepEqual(stackOf(1656),[[1000,1],[500,1],[100,1],[25,2],[5,1],[1,1]]);assert.deepEqual(stackOf(0),[])
  for(const n of [1,37,999,123456])assert.equal(stackOf(n).reduce((a,[v,c])=>a+v*c,0),n)
  assert.equal(stackOf(99999,9).reduce((a,[,c])=>a+c,0),9);assert.equal(new Set(coins.map(c=>c.colour)).size,coins.length)
  for(const n of [1,5,100,110,499,2000]){const p=pileOf(n,8);assert.equal(p.reduce((a,b)=>a+b,0),n);assert.ok(p.length>=Math.min(n,8)&&p.length<20,n+' as '+p)}
  assert.deepEqual(amounts(120),[10,20,50,100,120]);assert.deepEqual(amounts(0),[]);assert.equal(amounts(1e6).at(-1),limits.change)
  assert.deepEqual([0,250,1000,1e6].map(lossOf),[200,200,500,1000])
  for(const w of ['day','chips','short','cap','seated','full','turn','min','max','x'])assert.match(words(w,{most:200}),/^\p{Lu}.*\.$/u)
})

test('the cashier: money into chips and back, the pocket and the account, each once however often it is asked',()=>{
  const r=rig(),a=r.join('ua')
  assert.deepEqual(a.say({hello:true}).me,{chips:0,left:200,most:200,staked:0})
  const buy={op:'kassa-1',buy:100,from:'cash'},one=a.say(buy)
  assert.deepEqual([one.ok,one.bought,one.me.chips,r.cash('ua')],[true,100,100,150])
  const two=a.say(buy);assert.deepEqual([two.ok,two.again,two.me.chips,r.cash('ua')],[true,true,100,150]) // the answer was lost, the page asked again
  assert.equal(a.op({buy:500}).why,'short');assert.equal(a.op({buy:0}).why,'bet');assert.equal(a.op({buy:1.5}).why,'bet');assert.equal(a.op({buy:'9'}).why,'bet');assert.equal(a.op({buy:limits.change+1}).why,'most')
  assert.equal(a.op({buy:10,from:'bank'}).why,'account');assert.equal(a.op({sell:101}).why,'chips')
  const back=a.op({sell:40});assert.deepEqual([back.ok,back.sold,back.kept,r.cash('ua'),r.has('ua')],[true,40,0,190,60])
  r.money.bank('ua','tab-uaxxxxxx',1,{choose:'lhv'},T0);const bank=r.money.state('ua',T0).bank
  if(bank.bank){r.money.adjust('ua',300,T0,'bank');assert.equal(a.op({buy:50,from:'bank'}).ok,true);assert.equal(r.money.state('ua',T0).bank.balance,250);assert.equal(r.money.state('ua',T0).bank.log.at(-1).k,'casino')}
  assert.deepEqual(r.chips.log('ua').map(l=>l.kind).slice(-2),['sell','buy'])
  assert.equal(r.k.answer({...a.p,room:'city'},{op:'kassa-2',buy:10},T0).why,'room');assert.equal(a.say({op:'x',buy:10}),null);assert.equal(a.say({op:'<script>',buy:10}),null)
  assert.equal(validState('kasiino',{}),true);assert.equal(validState('kasiino',{g:1}),false)
})

test('a round: two sit down, bet, wait, the coin falls, everybody sees the same; the house pays and takes',()=>{
  const r=rig(),{k}=r,a=r.join('ua'),b=r.join('ub'),c=r.join('uc'),all=r.all('ua','ub','uc');for(const x of [a,b,c])x.op({buy:100})
  assert.equal(a.op({ask:{bet:{on:'kull',n:10}}}).why,'room','who does not sit cannot bet')
  assert.deepEqual([a.op({sit:'rulett-1',seat:2}).seat,b.op({sit:'rulett-1',seat:2}).seat],[2,0]);assert.equal(a.op({sit:'rulett-2'}).why,'seated');assert.equal(c.op({sit:'automaat-24'}).why,'room');assert.equal(c.op({sit:'pokker-1'}).why,'room')
  assert.equal(a.op({ask:{bet:{on:'kull',n:20}}}).ok,true);assert.equal(a.op({ask:{bet:{on:'kull',n:5}}}).ok,true);assert.equal(b.op({ask:{bet:{on:'kiri',n:30}}}).ok,true)
  assert.equal(a.op({ask:{bet:{on:'serv',n:5}}}).why,'bet');assert.equal(a.op({ask:{bet:{on:'kull',n:-5}}}).why,'bet');assert.equal(a.op({ask:{bet:{on:'kull',n:limits.bet.rulett.max}}}).why,'max');assert.equal(a.op({ask:{bet:{on:'kiri',n:90}}}).why,'chips')
  assert.deepEqual([r.has('ua'),r.has('ub'),r.held()],[75,70,55]);assert.equal(r.all('ua','ub','uc'),all)
  const views=[a,b,c].map(x=>x.heard().filter(o=>o.table).at(-1).table);assert.deepEqual(views[0],views[2]);assert.deepEqual(views[0].g.bets.map(q=>[q.seat,q.on,q.n]),[[2,'kull',25],[0,'kiri',30]]);assert.equal(views[0].seats[2].id,a.p.id)
  assert.equal(JSON.stringify(views).includes('ua'),false,'no identity leaves the server')
  k.tick(T0+9000);assert.equal(k.table('rulett-1').g.st,'open');r.toss.push(1);k.tick(T0+10000)
  const g=k.table('rulett-1').g;assert.deepEqual([g.st,g.r.up,Object.values(g.won)],['show','kull',[50,0]]);assert.equal(a.op({ask:{bet:{on:'kull',n:5}}},T0+10100).why,'shut')
  assert.deepEqual([r.has('ua'),r.has('ub'),r.held()],[125,70,0]);assert.equal(r.all('ua','ub','uc'),all-5,'25 won, 30 lost')
  k.tick(T0+13000);assert.deepEqual([k.table('rulett-1').g.n,k.table('rulett-1').g.st],[2,'open'])
  // The book: every bet with its round, the round with its chance and who bet what.
  const win=r.chips.log('ua').find(l=>l.kind==='win'),round=r.chips.round(win.round);assert.deepEqual([win.d,win.chips,win.place],[50,125,'rulett-1']);assert.equal(round.data.r.up,'kull');assert.deepEqual(Object.values(round.data.who).sort(),['ua','ub'])
  assert.equal(r.chips.log('ub').find(l=>l.kind==='bet').note,'kiri');assert.deepEqual(r.faults,[])
})

test('leaving: open bets go home, closed ones stay and what they win still comes; seats are free again',()=>{
  const r=rig(),{k}=r,a=r.join('ua'),b=r.join('ub'),all=r.all('ua','ub');for(const x of [a,b])x.op({buy:100})
  for(const x of [a,b]){Object.assign(x.p,{x:placeOf('blackjack-1').x,z:placeOf('blackjack-1').z});assert.equal(x.op({sit:'blackjack-1'}).ok,true)}
  a.op({ask:{bet:{on:'kull',n:20}}});assert.deepEqual([a.op({leave:true}).back,r.has('ua'),r.held()],[20,100,0]);assert.equal(k.table('blackjack-1').g.until,0)
  a.op({sit:'blackjack-1'});a.op({ask:{bet:{on:'kull',n:20}}});b.op({ask:{bet:{on:'kull',n:10}}});r.toss.push(1);k.tick(T0+10000)
  const g=()=>k.table('blackjack-1').g;assert.equal(g().st,'play');assert.equal(a.heard().filter(o=>o.table).at(-1).table.g.r.secret,undefined,'a page sees only what the game shows')
  assert.equal(b.op({ask:{act:'stop'}},T0+10001).why,'turn');assert.equal(a.op({ask:{act:'fly'}},T0+10001).why,'bet')
  a.op({leave:true},T0+10002);assert.equal(r.held(),30);assert.equal(k.table('blackjack-1').seats.size,1) // it is a's turn, a is gone: the clock goes on at once
  k.tick(T0+10200);assert.equal(g().r.go.length,1);r.toss.push(1);assert.equal(b.op({ask:{act:'double'}},T0+10300).ok,true)
  assert.equal(g().st,'show');assert.equal(r.has('ua'),120,'the one who left has won all the same');assert.equal(r.has('ub'),100-10-5+4*15);assert.equal(r.all('ua','ub'),all+20+45)
  // Who does not decide in time: the game's own way (idle).
  k.tick(T0+14000);b.op({ask:{bet:{on:'kiri',n:10}}},T0+14000);k.tick(T0+24000);assert.equal(g().st,'play');k.tick(T0+31000);assert.equal(g().st,'play');k.tick(T0+32000);assert.equal(g().st,'show')
  assert.deepEqual(r.faults,[])
})

test('a machine pays at once; ready closes the bets; the same request twice is one bet',()=>{
  const r=rig(),m=placeOf('automaat-3'),a=r.join('ua',start,m);a.op({buy:50});assert.equal(a.op({sit:'automaat-3'}).ok,true)
  r.toss.push(1);assert.equal(a.op({ask:{bet:{on:'kull',n:10}}}).ok,true);assert.equal(r.has('ua'),60)
  const same={op:'kaks-korda',ask:{bet:{on:'kull',n:10}}};r.toss.push(0,1,1);a.say(same);const again=a.say(same);assert.equal(again.again,true);assert.equal(r.has('ua'),50);assert.equal(r.k.table('automaat-3').g.n,2)
  assert.equal(a.op({ask:{bet:{on:'kull',n:51}}}).why,'max')
  const q=rig(),b=q.join('ub'),c=q.join('uc');for(const x of [b,c]){x.op({buy:50});x.op({sit:'rulett-1'});x.op({ask:{bet:{on:'kull',n:10}}})}
  b.op({ask:{ready:true}});assert.equal(q.k.table('rulett-1').g.st,'open');c.op({ask:{ready:true}});assert.equal(q.k.table('rulett-1').g.st,'show')
})

test('the line broke without a word: the page that names its old connection has its seat at once, nobody else and no other page',()=>{
  const r=rig(),{k}=r,a=r.join('ua'),seat=()=>k.table('rulett-1').seats.get(3).id;a.op({buy:100});a.op({sit:'rulett-1',seat:3})
  const other=r.join('ub'),tab=r.join('ua'),back=r.join('ua');k.tick(T0+300);assert.equal(seat(),a.p.id)
  other.say({hello:true,was:[a.p.id]});tab.say({hello:true});for(const was of [a.p.id,'x',null,{},Array(7).fill(a.p.id)])tab.say({hello:true,was});assert.equal(seat(),a.p.id)
  assert.equal(back.say({hello:true,was:[999,a.p.id]}).tables[0].seats[3].id,back.p.id)
  a.drop();k.tick(T0+400);assert.equal(seat(),back.p.id);assert.equal(back.op({ask:{bet:{on:'kull',n:5}}},T0+500).ok,true);assert.equal(r.has('ua')+r.held(),100)
})

test('the connection breaks: the seat waits and is taken over by the same player; who walks out or stays away is stood up',()=>{
  const r=rig(),{k}=r,a=r.join('ua');a.op({buy:100});a.op({sit:'rulett-1',seat:3});a.op({ask:{bet:{on:'kull',n:20}}});a.drop()
  k.tick(T0+100);k.tick(T0+5000);assert.equal(k.table('rulett-1').seats.size,1)
  const again=r.join('ua');k.tick(T0+5200);assert.equal(k.table('rulett-1').seats.get(3).id,again.p.id);assert.equal(again.op({ask:{bet:{on:'kull',n:5}}},T0+5300).ok,true)
  assert.equal(again.say({hello:true}).tables[0].seats[3].id,again.p.id)
  // Gone for good: the round is played to its end and pays, then the seat is free and the table clean.
  again.drop();r.toss.push(1);k.tick(T0+6000);k.tick(T0+10000);assert.equal(r.has('ua'),125);k.tick(T0+6000+GRACE+100);assert.equal(k.table('rulett-1').seats.size,0)
  const b=r.join('ub');b.op({buy:50},T0+40000);b.op({sit:'rulett-1'},T0+40000);b.p.room='city';k.tick(T0+41000);k.tick(T0+41000+AWAY+1);assert.equal(k.table('rulett-1').seats.size,0);assert.equal(r.held(),0)
})

test('a restart in the middle of a round: stopped or killed, every bet comes back once',()=>{
  const dir=mkdtempSync(join(tmpdir(),'kasiino-')),file=join(dir,'m.db')
  try{
    const r=rig({file}),a=r.join('ua'),b=r.join('ub'),all=r.all('ua','ub');for(const x of [a,b]){x.op({buy:100});x.op({sit:'rulett-1'});x.op({ask:{bet:{on:'kull',n:40}}})}
    assert.equal(r.held(),80);r.k.close(T0+2000);assert.equal(r.held(),0);assert.equal(r.all('ua','ub'),all);assert.deepEqual([r.has('ua'),r.chips.log('ua')[0].kind,r.chips.log('ua')[0].note],[100,'back','restart'])
    assert.equal(r.chips.me('ua',T0).left,200,'a round called off is no loss')
    // Killed: nobody closes. The next server finds the rows; the first look is too early, then all comes back, and only once.
    const old=rig({file,host:'h2',now:T0+5000}),c=old.join('ua'),d=old.join('ub');for(const x of [c,d]){x.op({sit:'rulett-1'});assert.equal(x.op({ask:{bet:{on:'kiri',n:30}}},T0+5000).ok,true)}
    const next=rig({file,host:'h3',now:T0+6000}),e=next.join('ua');assert.equal(e.say({hello:true},T0+6000).me.chips,70)
    next.k.tick(T0+10000);assert.equal(next.has('ua'),70);next.k.tick(T0+5000+STALE+4000);assert.deepEqual([next.has('ua'),next.has('ub')],[100,100]);assert.equal(e.heard().find(o=>o.back).back,30)
    // The killed one was only asleep and wakes: its round is void, it pays nothing, and its table begins anew.
    old.toss.push(0);old.k.tick(T0+5000+STALE+4100);assert.equal(old.k.table('rulett-1').seats.size,0);assert.equal(next.all('ua','ub'),all);next.k.tick(T0+5000+STALE*3);assert.equal(next.all('ua','ub'),all)
    // A request answered before the restart is not done again after it.
    assert.equal(e.say({op:'op-h2-101-2',ask:{bet:{on:'kiri',n:30}}},T0+90000).again,true)
    for(const q of [r,old,next])q.money.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('nothing half done: a refused or broken step changes neither money nor chips; a table that cannot go on gives everything back',()=>{
  const bad={...coin,tick(){throw Error('broken')}},wrong={...slot,ask:(g,o)=>{const s=slot.ask(g,o);return s.moves?{...s,house:0}:s}},r=rig({games:[bad,wrong]}),a=r.join('ua'),all=r.all('ua')
  a.op({buy:100});a.op({sit:'rulett-1'});a.op({ask:{bet:{on:'kull',n:40}}});for(let i=1;i<6;i++)r.k.tick(T0+i*200)
  assert.equal(r.held(),0);assert.equal(r.all('ua'),all);assert.equal(r.k.table('rulett-1').seats.size,0);assert.equal(r.faults.length,5);assert.equal(a.heard().find(o=>o.back).back,40)
  const m=placeOf('automaat-1');Object.assign(a.p,{x:m.x,z:m.z});a.op({sit:'automaat-1'});r.toss.push(1);assert.throws(()=>a.op({ask:{bet:{on:'kull',n:10}}}),/do not add up/);assert.equal(r.all('ua'),all)
})

test('the daily limit: what one loses in a day ends there, kindly; the next day begins anew',()=>{
  const r=rig(),a=r.join('ua',400,placeOf('automaat-1')),lose=t=>{r.toss.push(0);return a.op({ask:{bet:{on:'kull',n:50}}},t)}
  assert.equal(a.say({hello:true}).me.most,200);a.op({buy:300});a.op({sit:'automaat-1'});for(let i=0;i<4;i++)assert.equal(lose(T0+i).ok,true)
  const no=lose(T0+9);assert.deepEqual([no.ok,no.why,no.me.left,r.has('ua')],[false,'day',0,100]);assert.equal(a.op({buy:10}).why,'day');assert.equal(a.op({sell:100}).ok,true,'out is always open')
  const next=T0+864e5;assert.notEqual(dayOf(T0),dayOf(next));a.op({buy:100},next);assert.equal(lose(next).ok,true)
  // Won back is no loss: 200 may be lost net.
  assert.equal(r.chips.me('ua',next).left,150)
})

test('out of the casino: one\'s own money at once, what was won under its caps, the rest stays chips',()=>{
  const r=rig({free:false,env:{MONEY_EARN_BURST:'100000',MONEY_EARN_PER_HOUR:'0',MONEY_CREDIT_MAX:'100000'}}),{chips}=r;r.join('ua',5000);r.join('ub',5000)
  const op=(()=>{let i=0;return ()=>'handle-'+(++i)})(),move=(who,d,mates=0)=>chips.step({place:'rulett-1',claims:new Map(),moves:[{who,d,kind:'win'}],mates:mates?[{who,d:mates}]:[]},T0)
  chips.buy('ua',op(),500,'cash',T0);move('ua',400,400);move('ua',2500) // 500 own, 400 from friends, 2500 from the house
  let x=chips.sell('ua',op(),2000,'cash',T0);assert.deepEqual([x.sold,x.kept],[2000,0]) // 500 own + 1500 won
  x=chips.sell('ua',op(),1400,'cash',T0);assert.deepEqual([x.sold,x.kept],[800,600]) // 500 of the house's hour, 300 of the friends'
  assert.equal(r.has('ua'),600);assert.equal(chips.sell('ua',op(),600,'cash',T0).why,'cap');assert.equal(r.cash('ua'),5000-500+2800)
  assert.equal(chips.sell('ua',op(),600,'cash',T0+1800e3).sold,600,'half an hour later half of the caps is free again')
  // Money lost and won back the same day is still one's own; the next day it is not.
  chips.buy('ub',op(),300,'cash',T0);move('ub',-300);move('ub',300);assert.equal(chips.account('ub',T0).own,300);move('ub',-300);const t=T0+864e5;chips.open('ub',t);assert.equal(chips.account('ub',t).own,0)
})

test('the socket\'s field: answers with the name of the request, says nothing to a page without an identity; the book is kept for its days',()=>{
  const r=rig(),a=r.join('ua'),out=[],w={casino:r.k,send:(s,o)=>out.push(o.casino)},c={credits:9};casinoField.casino({casino:{op:'sokli-1',buy:30}},{s:a.s,p:a.p,now:T0,c,w})
  assert.deepEqual([out[0].ack,out[0].ok,out[0].me.chips],['sokli-1',true,30]);casinoField.casino({casino:{op:'sokli-2',buy:30}},{s:a.s,p:{...a.p,uid:undefined},now:T0,c,w});casinoField.casino({casino:7},{s:a.s,p:a.p,now:T0,c,w});assert.equal(out.length,1)
  r.chips.prune(T0+(keepDays-1)*864e5);assert.equal(r.chips.log('ua').length,1);r.chips.prune(T0+(keepDays+1)*864e5);assert.equal(r.chips.log('ua').length,0);assert.equal(r.has('ua'),30)
})
