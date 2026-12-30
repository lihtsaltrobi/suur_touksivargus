// B2081: blackjack: the rules (public/blackjack-rules.js), the game on the casino's base (server/casino-blackjack.mjs), the house's edge. The dealer's hidden
// card is in no message before it is turned over; whoever leaves or is late stands; no chip is made or lost, whatever breaks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {cards,SHOE,HIDDEN,total,natural,deal,act,stand,current,canSplit,canDouble,result,backOf,hide,validDeck,wise,sumOf,telling,showing,dealing,BETS,THINK,HURRY} from '../public/blackjack-rules.js'
import {blackjack} from '../server/casino-blackjack.mjs'
import {moneyStore} from '../server/money.mjs'
import {chipStore,STALE} from '../server/casino-chips.mjs'
import {casinoKeeper,ROOM,GRACE} from '../server/casino-tables.mjs'
import {placeOf,places} from '../public/plugins/kasiino/places.js'
import {limits} from '../public/casino-rules.js'
import {round,roundAt,PERIOD} from '../public/plugins/kasiino/blackjack/idle.js'
import {edge,counter,throughGame} from '../dev/casino-blackjack-sim.mjs'

const T0=Date.UTC(2026,11,30,12)
// A chance that repeats (mulberry32).
const chance=(a=7)=>n=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return Math.floor(((t^t>>>14)>>>0)/4294967296*n)}
const list=s=>s.split(' '),one=[{key:1,seat:0,on:'k0',n:10}],never=()=>{throw Error('no card was to be drawn')}
// A round of one player with cards laid out: theirs, dealer's open, theirs, hidden, then what follows.
const play=(deck,...deeds)=>{let r=deal(one,never,list(deck));for(const d of deeds){const a=act(r,1,d,never);assert.ok(a,d);r=a.r}return r}
const ends=r=>r.hands.map(h=>result(r,h))

test('what a hand counts and what is said of it',()=>{
  const n=s=>{const {n,soft}=total(list(s));return n+(soft?' soft':'')}
  assert.deepEqual(['Ah Kd','Ah Ad','Ah Ad 9c','Ah 6d','Ah 6d Tc','Th Qd 2c','5h 5d Ac','Ah ??'].map(n),['21 soft','12 soft','21 soft','17 soft','17','22','21 soft','11 soft'])
  assert.deepEqual([sumOf(list('Ah 6d')),sumOf(list('Ah 6d'),{end:'stand'}),sumOf(list('Ah Kd')),sumOf(list('Ah Kd'),{split:true}),sumOf(list('Th Qd 2c'),{end:'bust'}),sumOf(['9h',HIDDEN])],['7/17','17','Blackjack','21','Üle · 22','9'])
  assert.equal(cards.length,52);assert.equal(new Set(cards).size,52);assert.equal(validDeck(['Ah','1x']),false);assert.equal(natural(list('7h 7d 7c')),false)
})
test('the dealer draws to 17 and stands on every 17; a blackjack pays 3:2 and ends the round at once',()=>{
  assert.deepEqual(play('Th 6d 9c Td 5h','stand').dealer,list('6d Td 5h'));assert.deepEqual(play('Th 6d 9c Ad','stand').dealer,list('6d Ad'),'a soft 17 stands')
  assert.deepEqual(play('Th 2d 9c 2h 2s 2c 3d Ad 5c','stand').dealer.length,7)
  assert.deepEqual(play('Th 6d 6c Td Tc','hit').dealer,list('6d Td'),'nobody is left to beat')
  const bj=play('Ah 9d Kc 7h');assert.equal(current(bj),undefined);assert.deepEqual([ends(bj),bj.dealer.length],[['bj'],2])
  const both=play('Ah Ad Kc Kh');assert.deepEqual(ends(both),['push']);const his=play('Th Ad Kc Kh');assert.deepEqual([current(his),ends(his)],[undefined,['lose']],'the dealer looks at once')
  assert.deepEqual(ends(play('7h Td 7c 9h 7d','hit')),['win'],'21 of three cards is no blackjack');assert.deepEqual([5,10,25,200].map(n=>backOf('bj',n)),[12,25,62,500])
  assert.deepEqual([ends(play('Th 9d 9c Td','stand')),ends(play('Th 9d 7c Td','stand'))],[['push'],['lose']])
})
test('double: one card, any first two; split: once, the same rank, aces get one card each, doubled after it',()=>{
  let r=deal(one,never,list('6h 6d 5c Td Tc 5s')),a=act(r,1,'double',never);assert.deepEqual([a.more,a.r.hands[0].cards.length,a.r.hands[0].double,a.r.dealer.length],[{on:'d0',n:10},3,true,3])
  r=deal(one,never,list('6h 6d 5c Td 2c'));r=act(r,1,'hit',never).r;assert.equal(act(r,1,'double',never),null);assert.equal(act(r,2,'stand',never),null);assert.equal(act(r,1,'split',never),null);assert.equal(act(r,1,'surrender',never),null)
  r=deal(one,never,list('8h 6d 8c Td 3s 8d Tc 9h 5c'));assert.equal(canSplit(r.hands[0]),true);a=act(r,1,'split',never);assert.deepEqual(a.more,{on:'k1',n:10});r=a.r
  assert.deepEqual(r.hands.map(h=>h.cards.join(' ')),['8h 3s','8c 8d']);assert.equal(canSplit(r.hands[1]),false,'once only')
  a=act(r,1,'double',never);assert.deepEqual(a.more,{on:'d0',n:10});r=a.r;assert.equal(current(r),r.hands[1]);r=act(r,1,'stand',never).r;assert.deepEqual([r.dealer.join(' '),ends(r)],['6d Td 9h',['win','win']])
  r=act(deal(one,never,list('Ah 6d Ac Td Ks 5d 4h')),1,'split',never).r;assert.equal(current(r),undefined,'split aces are done');assert.deepEqual([ends(r),r.dealer.join(' ')],[['win','lose'],'6d Td 4h'],'21 and 16 against 20, no blackjack')
  assert.equal(canSplit({cards:list('Kh Td'),end:''}),false);assert.equal(canDouble({cards:list('Kh Td'),end:'stand'}),false)
  r=stand(deal(one,never,list('8h 6d 8c Td 5s')),1,never);assert.equal(r.hands[0].end,'stand');assert.equal(r.dealer.length,3)
  const c=chance(2),five=deal([0,1,2,3,4].map(s=>({key:s+1,seat:s,on:'k0',n:5})),c);assert.deepEqual(five.hands.map(h=>h.seat),[4,3,2,1,0]);assert.ok(dealing(five)<THINK/4&&showing(five)>telling(five))
})
test('every round begins with all six decks: what was dealt before changes nothing, no card comes a seventh time',()=>{
  const asked=[];deal(one,n=>{asked.push(n);return n-1});assert.deepEqual(asked,[SHOE,SHOE-1,SHOE-2,SHOE-3]);const again=[];deal(one,n=>{again.push(n);return 0});assert.deepEqual(again,asked)
  let r=deal(one,()=>0);assert.equal([...r.hands[0].cards,...r.dealer].join(),'2s,2s,2s,2s');for(let i=0;i<4&&current(r);i++)r=act(r,1,'hit',()=>0).r;assert.equal(r.hands[0].cards.filter(c=>c==='2s').length,4);assert.ok(r.hands[0].cards.includes('2h'))
  const seen={};const c=chance(4);for(let i=0;i<26000;i++)for(const k of deal(one,c).dealer.slice(0,1))seen[k]=(seen[k]||0)+1;assert.ok(Object.values(seen).every(n=>Math.abs(n-500)<110)&&Object.keys(seen).length===52)
})
test('the best known play leaves the house about half a percent; counting cards does not change it',()=>{
  const {edge:e,error}=edge(6e5,chance(11));assert.ok(e>.001&&e<.009,'house keeps '+e+' ± '+error)
  const c=counter(3e5,chance(5));assert.ok(c.share>.1);assert.ok(c.high>-.012&&c.high<.022,'when the count is high: '+c.high)
  assert.ok(edge(5e4,chance(8),{play:h=>total(h.cards).n<17?'hit':'stand'}).edge>.03);assert.ok(Math.abs(throughGame(1500,chance(3)))<.06)
  assert.equal(wise({cards:list('8h 8d'),end:''},'Th'),'split');assert.equal(wise({cards:list('Ah 7d'),end:''},'9h'),'hit');assert.equal(wise({cards:list('6h 5d'),end:''},'6h'),'double')
})

// ---- On the base, with the keeper of the tables.
function rig({file=':memory:',host='h1',now=T0,pick=null}={}){
  const money=moneyStore(file,{},true),chips=chipStore(money,{host}),peers=new Map(),sent=[],faults=[]
  const k=casinoKeeper({chips,games:[blackjack],places,viewers:()=>peers.entries(),send:(s,o)=>sent.push([s.id,JSON.stringify(o.casino)]),random:{rand:()=>.5,pick:pick||chance(1)},diffLog:{hit:(...a)=>{faults.push(a);return true}}});k.tick(now)
  const at=placeOf('blackjack-1');let n=host==='h1'?0:50
  const join=(uid,sit=true)=>{
    const p={id:++n,uid,name:'P'+n,room:ROOM,x:at.x,z:at.z},s={id:n};if(!money.has(uid))money.open(uid,'tab-'+uid.padEnd(8,'x'),now);peers.set(s,p);let i=0
    const say=(o,t=now)=>{const a=k.answer(p,{op:'op-'+host+p.id+'-'+(++i),...o},t);sent.push([p.id,JSON.stringify(a)]);return a}
    const me={p,s,uid,say,ask:(ask,t=now)=>say({ask},t),drop:()=>peers.delete(s),heard:()=>sent.filter(([id])=>id===p.id).map(([,o])=>JSON.parse(o)),table:()=>me.heard().filter(o=>o.table).at(-1).table}
    if(sit){say({buy:200});assert.equal(say({sit:'blackjack-1'}).ok,true)}
    return me
  }
  const held=()=>[...chips.heldOf(at.id).values()].reduce((x,y)=>x+y,0)
  return {k,money,chips,join,peers,sent,faults,held,g:()=>k.table('blackjack-1').g,has:u=>chips.me(u,now).chips,deck:s=>k.test({at:'blackjack-1',deck:list(s)}),all:(...u)=>u.reduce((a,x)=>a+chips.me(x,now).chips,0)+held()}
}
const bet=n=>({bet:{on:'k0',n}})

test('a round of two at the table: bets, turns from the right, double and split paid for, the result the same for all',()=>{
  const r=rig(),a=r.join('ua'),b=r.join('ub'),c=r.join('uc',false),t=T0;assert.deepEqual([...r.k.table('blackjack-1').seats.keys()],[0,1])
  assert.equal(a.ask(bet(limits.bet.blackjack.min-1)).why,'min');assert.equal(a.ask({bet:{on:'d0',n:10}}).why,'bet');assert.equal(a.ask({bet:{on:'k1',n:10}}).why,'bet');assert.equal(a.ask(bet(limits.bet.blackjack.max+1)).why,'max')
  a.ask(bet(10));a.ask(bet(10));b.ask(bet(20));assert.deepEqual([r.has('ua'),r.has('ub')],[180,180])
  // b sits at the players' right: first. b: 8 8, a: 6 5; the dealer 6 and T.
  r.deck('8h 6s 6d 8c 5s Td 3s Tc Th 9h 4d Kc');a.ask({ready:true});assert.equal(r.g().st,'open');b.ask({ready:true});assert.equal(r.g().st,'play');assert.equal(r.g().deck,undefined)
  assert.equal(a.ask({act:'hit'}).why,'turn');assert.equal(b.ask({act:'fold'}).why,'bet');assert.equal(b.ask({act:{}}).why,'bet');assert.equal(c.ask({act:'hit'}).why,'room')
  assert.equal(b.ask({act:'split'}).ok,true);assert.equal(r.has('ub'),160);assert.equal(b.ask({act:'double'}).ok,true);assert.equal(r.has('ub'),140);assert.equal(b.ask({act:'stand'}).ok,true)
  assert.equal(a.ask({act:'double'}).ok,true);const g=r.g();assert.equal(g.st,'show');assert.equal(g.until,t+showing(g.r))
  assert.ok(total(g.r.dealer).n>=17);const due=g.r.hands.map(h=>[h.key,backOf(result(g.r,h),h.n*(h.double?2:1))]);for(const [u,key] of [['ua',1],['ub',2]])assert.equal(r.has(u),(u==='ua'?160:140)+due.filter(d=>d[0]===key).reduce((s,d)=>s+d[1],0))
  const said=[a,b,c].map(x=>x.table().g);assert.deepEqual(said[0],said[1]);assert.deepEqual(said[0],said[2]);r.k.tick(g.until);assert.deepEqual([r.g().st,r.g().n],['open',2]);assert.equal(r.held(),0);assert.deepEqual(r.faults,[])
})
test('who cannot pay for it does not double; the cards stay as they were',()=>{
  const r=rig(),a=r.join('ua');a.ask(bet(110));r.deck('6h 6s 5d Td Tc 9c');a.ask({ready:true});const was=JSON.stringify(r.g())
  assert.equal(a.ask({act:'double'}).why,'chips');assert.equal(JSON.stringify(r.g()),was);assert.equal(r.has('ua'),90);assert.equal(a.ask({act:'hit'}).ok,true)
})
test('the hidden card: every message of two games that differ only in it is the same till it is turned',()=>{
  // The dealer has 9 and a hidden card: 7 in one game, K in the other. Three players, one who only looks on, one who comes in the middle, one who leaves.
  const game=hidden=>{
    const r=rig(),a=r.join('ua'),b=r.join('ub'),c=r.join('uc'),look=r.join('ud',false);for(const x of [a,b,c])x.ask(bet(10))
    r.deck('5h 4d 8h 9s 6c 7d 8d '+hidden+' 3h 3c 4s 6h 2h 9c 5c 2d 2s');for(const x of [a,b,c])x.ask({ready:true});assert.equal(r.g().r.dealer[1],hidden)
    c.ask({act:'hit'},T0+500);c.ask({act:'double'},T0+600);look.say({hello:true},T0+700);const late=r.join('ue',false);late.say({hello:true},T0+800);c.ask({act:'stand'},T0+900);b.say({leave:true},T0+1000);r.k.tick(T0+1200)
    a.ask({act:'split'},T0+1300);a.ask({act:'nothing'},T0+1350);a.drop();const back=r.join('ua',false);back.say({hello:true,was:[a.p.id]},T0+1400);a.drop();r.k.tick(T0+1500)
    assert.equal(r.g().st,'play');const before=r.sent.map(m=>m.join(' '));for(let i=0;i<4&&r.g().st==='play';i++)back.ask({act:'stand'},T0+1600+i);assert.equal(r.g().st,'show')
    const after=r.sent.slice(before.length).map(m=>m.join(' ')).join();return {before,after,r}
  }
  const one=game('7h'),two=game('Kd');assert.ok(one.before.length>30);assert.deepEqual(one.before,two.before)
  for(const m of one.before)for(const [,d] of m.matchAll(/"dealer":(\[[^\]]*\])/g))assert.equal(JSON.parse(d)[1],HIDDEN)
  assert.ok(one.before.some(m=>m.includes('"dealer"')));assert.ok(one.after.includes('"dealer":["9s","7h"'));assert.ok(two.after.includes('"dealer":["9s","Kd"'));assert.equal(one.before.join().includes('"deck"'),false)
  assert.deepEqual(hide({hands:[],dealer:list('9s 7h'),deck:['Ah']}),{hands:[],dealer:['9s',HIDDEN]})
})
test('too late: the hand stands; gone: it stands at once and what it wins still comes',()=>{
  const r=rig(),a=r.join('ua'),b=r.join('ub'),all=r.all('ua','ub');a.ask(bet(10));b.ask(bet(20));r.deck('Th Ts 6d 9c 8s Td 9h');r.k.tick(T0+BETS-1);assert.equal(r.g().st,'open');r.k.tick(T0+BETS);assert.equal(r.g().st,'play')
  r.k.tick(T0+BETS+THINK-1);assert.equal(current(r.g().r).key,2);r.k.tick(T0+BETS+THINK);assert.equal(current(r.g().r).key,1);assert.equal(b.ask({act:'hit'},T0+BETS+THINK+1).why,'turn')
  a.say({leave:true},T0+BETS+THINK+10);assert.equal(r.held(),30);r.k.tick(T0+BETS+THINK+200);assert.equal(r.g().st,'show');assert.deepEqual([r.has('ua'),r.has('ub'),r.held()],[210,220,0]);assert.equal(r.all('ua','ub'),all+30)
  // A split hand: each half has its time, the bets of both are paid.
  const q=rig(),c=q.join('uc');c.ask(bet(10));q.deck('8h 6d 8c Td 2s Tc Kh');c.ask({ready:true});c.ask({act:'split'});c.drop();q.k.tick(T0+100);q.k.tick(T0+100+THINK);assert.equal(q.g().st,'play');q.k.tick(T0+100+GRACE+THINK);assert.equal(q.g().st,'show');assert.equal(q.has('uc'),220);assert.deepEqual([...r.faults,...q.faults],[])
})
test('before the cards the bet goes home; the hurry; a lost line keeps the seat and the hand',()=>{
  const r=rig(),a=r.join('ua'),b=r.join('ub');a.ask(bet(25));assert.equal(a.say({leave:true}).back,25);assert.equal(r.has('ua'),200);a.say({sit:'blackjack-1'})
  a.ask(bet(25));a.ask({back:{on:'k0',n:5}});assert.equal(r.has('ua'),180);a.ask({ready:true},T0+100);assert.equal(r.g().until,T0+100+HURRY);r.deck('Th 6d 8c Td 5h');r.k.tick(T0+100+HURRY);assert.equal(r.g().st,'play')
  a.drop();const back=r.join('ua',false);r.k.tick(T0+7000);assert.equal(back.ask({act:'stand'},T0+7100).ok,true);assert.equal(r.g().st,'show');assert.equal(b.p.id,2)
})
test('the server stops or is killed in the middle of a hand: every stake, the doubled and split ones too, comes back once',()=>{
  const dir=mkdtempSync(join(tmpdir(),'blackjack-')),file=join(dir,'m.sqlite')
  try{
    const start=r=>{const a=r.join('ua');a.ask(bet(20));r.deck('8h 6d 8c Td 3s 2d Tc');a.ask({ready:true});a.ask({act:'split'});a.ask({act:'double'});assert.equal(r.g().st,'play');assert.equal(r.held(),60)}
    const r=rig({file});start(r);assert.equal(r.has('ua'),140);r.k.close(T0+1000);assert.deepEqual([r.has('ua'),r.held()],[200,0])
    const now=T0+60000,q=rig({file,host:'h2',now}),b=q.join('ua',false);assert.equal(b.say({sit:'blackjack-1'},now).ok,true);b.ask(bet(20),now);q.deck('8h 6d 8c Td 3s 2d Tc');b.ask({ready:true},now);b.ask({act:'split'},now);assert.equal(q.held(),40)
    const later=now+STALE+4000,n=rig({file,host:'h3',now:later});assert.deepEqual([n.has('ua'),n.held()],[200,0]);n.k.tick(later+STALE*2);assert.equal(n.has('ua'),200)
    q.k.tick(later+100);assert.equal(q.g().st,'open','the one that only slept begins anew and pays nothing');assert.equal(n.has('ua'),200)
    for(const x of [r,q,n])x.money.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('hundreds of rounds of five by chance, who come and go: the chips always add up',()=>{
  let n=0;const c=chance(21)
  for(let e=0;e<30;e++){
    const r=rig({pick:chance(100+e)}),ps=['ua','ub','uc','ud','ue'].map(u=>r.join(u)),table=r.k.table('blackjack-1'),sits=p=>[...table.seats.values()].find(s=>s.uid===p.uid);let now=T0
    for(let i=0;i<30;i++){
      for(const p of ps){if(!sits(p))p.say({sit:'blackjack-1'},now);if(c(6))p.ask(bet(5+c(4)*5),now)}
      now+=BETS;r.k.tick(now)
      for(let j=0;j<60&&r.g().st==='play';j++){
        const h=current(r.g().r),p=ps.find(p=>sits(p)?.key===h.key);now+=50
        if(!p||!c(30)){now+=THINK;r.k.tick(now)}else if(!c(20))p.say({leave:true},now);else p.ask({act:['hit','stand','double','split'][c(4)]},now)
      }
      assert.notEqual(r.g().st,'play');if(r.g().st==='show'){n++;assert.equal(r.held(),0);now=r.g().until;r.k.tick(now)}
    }
    assert.deepEqual(r.faults,[]);r.money.close()
  }
  assert.ok(n>300,'rounds played: '+n)
})
test('a table without players: the guests play the same rounds for everybody, by the rules, and are done before the next',()=>{
  for(let i=1;i<5;i++)for(let k=roundAt(i,T0),e=k+60;k<e;k++){
    const steps=round(i,k),start=k*PERIOD+i*15700;assert.deepEqual(steps,round(i,k));assert.equal(roundAt(i,start),k);assert.equal(roundAt(i,start+PERIOD),k+1)
    assert.ok(steps[0].at>=start&&steps.at(-1).at<start+PERIOD,'ends in time: '+(steps.at(-1).at-start));assert.ok(steps.every((s,j)=>!j||s.at>=steps[j-1].at))
    const over=steps.at(-2).g;assert.equal(over.st,'show');assert.ok(natural(over.r.dealer)||over.r.hands.every(h=>h.end!=='stand')||total(over.r.dealer).n>16);for(const s of steps)if(s.g.st==='play')assert.equal(s.g.r.dealer[1],HIDDEN)
  }
})
