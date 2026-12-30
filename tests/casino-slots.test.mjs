// B2082: the machines and the wheel of fortune: what the reels bring and give back (public/slots-rules.js), one request one round whatever is pressed twice or
// breaks, the bonus rounds on the casino's base; the wheel's one free turn a day, its prizes and how it runs (public/fortune-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join as path} from 'node:path'
import {REEL,LINES,themes,seen,resultOf,returnOf,bonusMean,RETURNS,signed,TINS,TRAM,CHOIR,RACE,choices,choose,worth,over,hide,deal,timesOf,deciding,usual,SPIN,LAST,THINK,big} from '../public/slots-rules.js'
import * as F from '../public/fortune-rules.js'
import {goods,validColor,sellFor} from '../public/autod-rules.js'
import {slots} from '../server/casino-slots.mjs'
import {fortune} from '../server/casino-fortune.mjs'
import {moneyStore} from '../server/money.mjs'
import {chipStore,STALE,dayOf} from '../server/casino-chips.mjs'
import {autodStore} from '../server/autod.mjs'
import {casinoKeeper,ROOM,GRACE} from '../server/casino-tables.mjs'
import {places,placeOf} from '../public/plugins/kasiino/places.js'
import {words,limits} from '../public/casino-rules.js'
import {run,throughGame,ways} from '../dev/casino-slots-sim.mjs'

const T0=Date.UTC(2026,11,30,12)
// A chance that repeats (mulberry32).
const chance=(a=7)=>n=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return Math.floor(((t^t>>>14)>>>0)/4294967296*n)}
// A stand of the reels with the bonus, one that wins on a line and nothing else, and one that brings nothing.
const find=(theme,f)=>{for(let a=0;a<REEL;a++)for(let b=0;b<REEL;b++)for(let c=0;c<REEL;c++)if(f(resultOf(theme,[a,b,c])))return [a,b,c]}
const BONUS=themes.map((_,t)=>find(t,q=>q.bonus&&!q.pay)),WIN=themes.map((_,t)=>find(t,q=>!q.bonus&&q.wins.length===1&&q.pay===3)),NONE=themes.map((_,t)=>find(t,q=>!q.bonus&&!q.pay))

test('the reels: 24 pictures, the same count on all three, two bonus pictures never seen together, six named signs',()=>{
  for(const t of themes){
    const count=s=>[...s].sort().join('');assert.equal(new Set(t.reels.map(count)).size,1,t.name);assert.equal(new Set(t.reels).size,3);assert.deepEqual(Object.keys(t.signs).sort(),[...'abcdex'])
    for(const s of t.reels){assert.equal(s.length,REEL);const [i,j]=[s.indexOf('x'),s.lastIndexOf('x')];assert.equal(j-i,12)}
    const pays=[...'abcde'].map(s=>t.pays[s]);assert.ok(pays.every((n,i)=>Number.isInteger(n)&&n>=2&&(!i||n<pays[i-1])),t.name) // a win is always more than the bet
  }
  assert.equal(LINES.length,5);assert.deepEqual(seen(0,0,23),[themes[0].reels[0][23],themes[0].reels[0][0],themes[0].reels[0][1]])
  assert.deepEqual(places.filter(p=>p.kind==='automaat').map(p=>p.name).filter((n,i,l)=>l.indexOf(n)===i).sort(),themes.map(t=>t.name).sort())
})
test('what is written on the machine is what comes back, counted exactly: about 95 %, never said higher than it is',()=>{
  themes.forEach((t,i)=>{const {all,hits,often,bonus}=returnOf(i),said=+RETURNS[i].replace(',','.')/100;assert.ok(all>=said&&all-said<.001,t.name+' '+all);assert.ok(all>.945&&all<.955);assert.ok(hits>.2&&hits<.3);assert.equal(often,1/64);assert.ok(bonus>.15&&bonus<.25);assert.ok(signed(i).includes(RETURNS[i]))})
})
test('no way of deciding in a bonus round is better than another',()=>{
  // The value of a bonus from here on, every chance weighed: the same for every choice there is.
  const value=(t,b)=>{
    const l=choices(t,b);if(!l.length)return worth(t,b)
    const each=(i,n)=>{let s=0;for(let k=0;k<n;k++)s+=value(t,choose(t,b,i,()=>k));return s/n}
    const v=(t===0&&b.run.length||t===3?[l[0]]:l).map(i=>each(i,[3,1,i?2:1,6][t]));for(const q of v)assert.ok(Math.abs(q-v[0])<1e-9,t+' '+v);return v[0]
  }
  assert.ok(Math.abs(value(0,{key:1,run:[]})-bonusMean(0))<1e-9);assert.ok(Math.abs(value(2,{key:1,at:0,end:''})-bonusMean(2))<1e-9);assert.ok(Math.abs(value(3,{key:1,sung:[]})-bonusMean(3))<1e-9)
  TRAM.stops.forEach((n,i)=>{if(i)assert.equal((n+TRAM.late)/2,TRAM.stops[i-1])})
  // The tins are laid out by chance before the first is opened: every tin is as likely in every place.
  const at=TINS.map(()=>0),pick=chance(5);for(let i=0;i<18000;i++)at[deal(1,1,pick,BONUS[1]).bonus.tins.indexOf('x')]++;assert.ok(at.every(n=>Math.abs(n-2000)<220),String(at))
  assert.equal(worth(1,{tins:[5,'x',8],open:[0,1,2]}),26);assert.equal(worth(0,{run:RACE.clean.map(()=>({lane:0,hole:1}))}),2+12+15);assert.equal(worth(3,{sung:[6,6,6,6].map((n,v)=>({v,n}))}),CHOIR.at(-1)[1])
})
test('a simulation agrees, by the rules and through the game itself, however one decides',()=>{
  themes.forEach((t,i)=>{for(const w of Object.values(ways)){const {back,error}=run(i,150000,chance(11+i),w);assert.ok(Math.abs(back-returnOf(i).all)<4*error,t.name+' '+back+' ± '+error)}
    assert.ok(Math.abs(throughGame(i,20000,chance(3+i))-returnOf(i).all)<.1)})
})

// ---- On the base, with the keeper of the tables.
function rig({file=':memory:',host='h1',now=T0,kind='automaat-1',cars=null}={}){
  const money=moneyStore(file,{},true),chips=chipStore(money,{host}),peers=new Map(),sent=[],toss=[],at=placeOf(kind)
  const k=casinoKeeper({chips,games:[slots,fortune],places,cars,viewers:()=>peers.entries(),send:(s,o)=>sent.push([s.id,o.casino]),random:{rand:()=>.5,pick:n=>(toss.shift()??0)%n}});k.tick(now)
  let n=host==='h1'?0:50
  const join=(uid,place=at)=>{const p={id:++n,uid,name:'P'+n,room:ROOM,x:place.x,z:place.z},s={id:n};if(!money.has(uid))money.open(uid,'tab-'+uid.padEnd(8,'x'),now);peers.set(s,p);let i=0
    const op=(o,t=now)=>k.answer(p,{op:'op-'+host+p.id+'-'+(++i),...o},t);return {p,s,op,ask:(o,t)=>op({ask:o},t),say:(o,t=now)=>k.answer(p,o,t),spin:(n,t,more={})=>op({ask:{bet:{on:'s',n},for:k.table(place.id).g.n+(k.table(place.id).g.st==='show'?1:0),...more}},t),heard:()=>sent.filter(([id])=>id===p.id).map(([,o])=>o)}}
  return {k,money,chips,toss,join,peers,sent,g:()=>k.table(kind).g,has:u=>chips.me(u,now).chips}
}
const theme=placeOf('automaat-1').theme
test('a round is one step: the bet, the reels, the payment; the machine knows its own theme',()=>{
  const r=rig(),a=r.join('ua');a.op({buy:200});assert.equal(a.op({sit:'automaat-1'}).ok,true)
  r.toss.push(...WIN[theme]);assert.equal(a.spin(10).ok,true);assert.deepEqual([r.g().st,r.g().r.theme,r.g().r.stops,r.has('ua')],['show',theme,WIN[theme],220]);assert.equal(r.g().won[r.g().bets[0].key],30)
  r.toss.push(...NONE[theme]);assert.equal(a.spin(10,T0+SPIN).ok,true);assert.equal(r.has('ua'),210);assert.deepEqual(r.g().last,[NONE[theme]])
  for(const [bet,why] of [[{on:'s',n:51},'max'],[{on:'s',n:.5},'bet'],[{on:'t',n:5},'bet'],[{on:'s',n:-5},'bet']])assert.equal(a.ask({bet},T0+3*SPIN).why,why)
  assert.equal(r.has('ua'),210);assert.equal(limits.bet.automaat.max,50);assert.ok(big(5,125)&&!big(5,100)&&!big(1,60))
})
test('pressed twice, sent twice, two pages, a broken line: never two rounds and never none',()=>{
  const r=rig(),a=r.join('ua');a.op({buy:200});a.op({sit:'automaat-1'});r.toss.push(...NONE[theme],...WIN[theme])
  const same={op:'keeruta-01',ask:{bet:{on:'s',n:10},for:1}};a.say(same);const again=a.say(same);assert.equal(again.again,true);assert.equal(r.has('ua'),190)
  // Another press of the same moment has a name of its own, but is meant for the round that was just played; the next round waits for the reels.
  assert.equal(a.say({op:'keeruta-02',ask:{bet:{on:'s',n:10},for:1}}).why,'again');assert.equal(a.say({op:'keeruta-03',ask:{bet:{on:'s',n:10},for:2}}).why,'soon');assert.equal(a.say({op:'keeruta-04',ask:{bet:{on:'s',n:10}}},T0+SPIN-1).why,'soon');assert.equal(r.has('ua'),190)
  // A second page of the same player does not play this machine, nor another one.
  const b=r.join('ua');assert.equal(b.op({ask:{bet:{on:'s',n:10}}},T0+SPIN).why,'room');assert.equal(b.op({sit:'automaat-2'}).why,'seated');assert.equal(r.has('ua'),190)
  // The answer is lost with the line: the page is back under a new connection, asks again and hears of the round it had.
  a.say({op:'keeruta-05',ask:{bet:{on:'s',n:10},for:2}},T0+SPIN);r.peers.delete(a.s);r.peers.delete(b.s);const c=r.join('ua');c.say({hello:true,was:[a.p.id]});const back=c.say({op:'keeruta-05',ask:{bet:{on:'s',n:10},for:2}},T0+SPIN+3000);assert.deepEqual([back.ok,back.again,r.has('ua')],[true,true,190-10+30])
  for(const w of ['again','soon','spun','busy'])assert.notEqual(words(w),words('nonsense'))
})
test('the bonus is played by turns: a step pressed twice counts once, shut tins are shut, who is late or gone still gets the prize',()=>{
  for(const i of [0,1,2,3]){
    const at=places.find(p=>p.theme===i),r=rig({kind:at.id}),a=r.join('ua');a.op({buy:100});a.op({sit:at.id});r.toss.push(...BONUS[i]);a.spin(10)
    assert.equal(r.g().st,'play',at.id);assert.equal(r.has('ua'),90);assert.equal(a.spin(10,T0+SPIN).why,'shut')
    if(i===1){const heard=a.heard().filter(m=>m.table?.g.st==='play').at(-1).table.g.r.bonus;assert.deepEqual(heard.tins,Array(9).fill(null));assert.ok(r.g().r.bonus.tins.includes('x'))}
    const first=usual(i,r.g().r.bonus);assert.equal(a.ask({act:{i:first,k:0}}).ok,true);if(i!==2){assert.equal(a.ask({act:{i:first,k:0}}).why,'again');assert.equal(a.ask({act:{i:99,k:1}}).why,'bet')}
    if(i===1){const seen=a.heard().filter(m=>m.table?.g.st==='play').at(-1).table.g.r.bonus;assert.equal(seen.tins.filter(v=>v!==null).length,1)}
    // The line breaks: the usual choice is made for the player, and what it wins comes.
    r.peers.delete(a.s);for(let t=T0+1000;r.g().st==='play'&&t<T0+10*THINK;t+=1000)r.k.tick(t);const g=r.g();if(g.r)assert.equal(deciding(g.r),null)
    const log=r.chips.log('ua').find(l=>l.kind==='win');assert.ok(log.d>0,at.id);assert.equal(r.has('ua'),90+log.d);assert.deepEqual([r.chips.heldOf(at.id).size,r.k.counts.faults],[0,0])
  }
})
test('a server that is killed in the middle of a bonus gives the bet back, once; a finished round stays as it was',()=>{
  const dir=mkdtempSync(path(tmpdir(),'automaat-')),file=path(dir,'m.sqlite'),open=[]
  try{
    const on=o=>{const r=rig({file,...o});open.push(r);return r}
    const r=on({}),a=r.join('ua');a.op({buy:100});a.op({sit:'automaat-1'});r.toss.push(...WIN[theme]);a.spin(10);assert.equal(r.has('ua'),120);r.toss.push(...BONUS[theme]);a.spin(10,T0+SPIN);assert.equal(r.g().st,'play');assert.equal(r.has('ua'),110)
    const later=T0+STALE*4,q=on({host:'h2',now:later});assert.equal(q.chips.me('ua',later).chips,120);const z=on({host:'h3',now:later+STALE*4});assert.equal(z.chips.me('ua',later).chips,120)
  }finally{for(const r of open)r.money.close();rmSync(dir,{recursive:true,force:true})}
})
test('any amount of rounds makes and loses no chip',()=>{
  const r=rig(),a=r.join('ua'),pick=chance(21);a.op({buy:200});a.op({sit:'automaat-1'});let now=T0,sum=200,n=0
  for(let i=0;i<900&&r.has('ua')>=1;i++){r.toss.push(...[0,0,0].map(()=>pick(REEL)),...Array.from({length:9},()=>pick(6)));if(!a.spin(1,now).ok)break;while(r.g().st==='play'){const b=r.g().r.bonus,l=choices(theme,b);a.ask({act:{i:l[pick(l.length)],k:b.run?.length??b.open?.length??b.sung?.length??b.at}},now)}
    r.toss.length=0;sum+=timesOf(r.g().r)-1;n++;now+=SPIN+LAST;assert.equal(r.has('ua'),sum)}
  assert.ok(n>200);assert.equal(r.k.counts.faults,0)
})

// ---- The wheel of fortune.
const spot=placeOf('onneratas-1')
test('the wheel: sixteen equal parts, the odds on the sign are those of the wheel, worth about sixteen euros a day',()=>{
  assert.equal(F.parts.length,F.PARTS);assert.equal(F.odds.reduce((s,[,n])=>s+n,0),256)
  let sum=0;const count={};for(let a=0;a<16;a++)for(let b=0;b<16;b++){const {prize,stops}=F.turn(()=>0,{},[a,b]),k=prize.n||prize.kind;count[k]=(count[k]||0)+1;assert.equal(stops.length,F.parts[a]===F.GOLD?2:1);sum+=F.turn(()=>0,{hat:true,car:true},[a,b]).prize.n}
  assert.deepEqual(count,{5:102,10:68,15:34,25:17,50:17,hat:17,car:1});assert.equal(sum/256,F.mean);assert.ok(F.mean>10&&F.mean<20)
  assert.ok(goods(F.CAR.type).price===F.CAR.price&&validColor(F.CAR.color,F.CAR.type));assert.equal(F.CARWORTH,sellFor(F.CAR));assert.deepEqual(F.turn(()=>0,{hat:true},[8]),{stops:[8],prize:{kind:'chips',n:F.HATWORTH},for:'hat'})
})
test('one free turn a day: not by another page, another name of the request, a later clock of the page, a new server; a new day is Tallinn\'s',()=>{
  const dir=mkdtempSync(path(tmpdir(),'ratas-')),file=path(dir,'m.sqlite'),open=[]
  try{
    const on=o=>{const r=rig({file,kind:spot.id,...o});open.push(r);return r},r=on({}),a=r.join('ua');assert.deepEqual(a.say({hello:true}).wheel,{free:true,hat:false,car:false})
    assert.equal(a.op({sit:spot.id}).wheel.free,true);r.toss.push(4);const same={op:'ratas-0001',ask:{spin:.7}},one=a.say(same);assert.deepEqual([one.ok,one.wheel.free,r.has('ua')],[true,false,10]);assert.equal(a.say(same).again,true);assert.equal(r.has('ua'),10)
    const end=T0+F.lasts(r.g());assert.equal(a.ask({spin:.5}).why,'busy');assert.equal(a.ask({spin:.5},end).why,'spun');assert.equal(r.has('ua'),10)
    a.op({leave:true});const b=r.join('ua');b.op({sit:spot.id});assert.equal(b.ask({spin:1,now:end+864e5,day:'2030-01-01'},end).why,'spun');b.op({leave:true});r.k.tick(end);assert.equal(r.g().n,1,'the wheel stays as it stopped')
    // Another player has a turn of their own.
    const c=r.join('ub');c.op({sit:spot.id});r.toss.push(1);assert.equal(c.ask({spin:.2},end).ok,true);assert.equal(r.has('ub'),5)
    const q=on({host:'h2',now:T0+STALE*4}),d=q.join('ua');d.op({sit:spot.id});assert.equal(d.ask({spin:.5},T0+STALE*4).why,'spun')
    // Midnight in Tallinn is 22:00 in London in winter.
    const night=Date.UTC(2026,11,30,22);assert.notEqual(dayOf(night),dayOf(night-1));assert.equal(d.ask({spin:.5},night-1).why,'spun');assert.equal(d.ask({spin:.5},night).ok,true)
    assert.equal(q.k.counts.faults+r.k.counts.faults,0)
  }finally{for(const r of open)r.money.close();rmSync(dir,{recursive:true,force:true})}
})
test('the prizes: a hat once and then its worth in chips, a car among the player\'s own once, chips booked as the wheel\'s and no loss won back',()=>{
  const dir=mkdtempSync(path(tmpdir(),'ratas-')),file=path(dir,'m.sqlite'),money=moneyStore(file,{},true),own=autodStore(file,money);let fail=true
  try{
    const cars={room:u=>!own.list(u).some(c=>c.type===F.CAR.type),give:(u,id,now)=>{if(fail)throw Error('busy');return own.give(u,F.CAR.type,F.CAR.color,now,id)}}
    const r=rig({file,kind:spot.id,cars}),a=r.join('ua');a.op({sit:spot.id});const day=864e5,spin=(i,...t)=>{r.toss.push(...t);return a.ask({spin:.5},T0+i*day)}
    let q=spin(0,8);assert.deepEqual([q.ok,q.wheel.hat,r.g().r.prize.kind,r.has('ua')],[true,true,'hat',0]);assert.equal(r.chips.hat('ua'),true)
    spin(1,8);assert.deepEqual([r.g().r.prize,r.g().r.for,r.has('ua')],[{kind:'chips',n:25},'hat',25]);assert.equal(r.chips.account('ua',T0+day).lost,0,'a present is no loss won back')
    // The car: the garage does not answer at first, the next hello brings it, and only once.
    q=spin(2,0,0);assert.deepEqual([r.g().r.stops,r.g().r.prize.kind,own.list('ua').length],[[0,0],'car',0]);fail=false;a.say({hello:true},T0+2*day);a.say({hello:true},T0+2*day);assert.deepEqual(own.list('ua').map(c=>[c.type,c.price]),[[F.CAR.type,F.CAR.price]])
    assert.equal(own.give('ua',F.CAR.type,F.CAR.color,T0,'car-'+dayOf(T0+2*day)+'-ua').id,own.list('ua')[0].id);spin(3,0,0);assert.deepEqual([r.g().r.for,r.has('ua')],['car',25+F.CARWORTH])
    const today=r.money.books.rows(dayOf(T0+3*day));assert.ok(today.some(x=>x.why==='casino-wheel'&&x.up===F.CARWORTH));assert.equal(r.money.books.audit().off,0);r.money.close()
  }finally{money.close();own.close();rmSync(dir,{recursive:true,force:true})}
})
test('the wheel runs with the clock from where it stood to the part the server drew, slower and slower, the same for all; a push never moves the result',()=>{
  const pick=chance(4);let from=null
  for(let n=1;n<60;n++){
    const power=n%11/10,stops=F.turn(pick).stops,g={n,at:T0,power,from,r:{stops}},end=T0+F.lasts(g);let was=F.angleAt(g,T0),speed=9
    if(from)assert.ok(Math.abs(was-F.restAngle(from.part,from.n,from.i))<1e-9)
    for(let t=T0+20;t<=end+40;t+=20){const a=F.angleAt(g,t);assert.ok(a<=was+1e-9&&was-a<.5);if(stops.length<2){assert.ok(was-a<=speed+1e-6);speed=was-a}was=a}
    assert.equal(F.partAt(F.angleAt(g,end+5)),stops.at(-1));assert.equal(F.partAt(F.angleAt(g,T0+F.runs(power)+10)),stops[0])
    // Never at the edge of a part: the pointer rests well inside.
    const w=Math.PI*2/16,off=Math.abs(((F.angleAt(g,end)/w)%1+1.5)%1-.5);assert.ok(off<.3,String(off));from={part:stops.at(-1),n,i:stops.length-1}
  }
  assert.ok(F.runs(1)>F.runs(0));assert.deepEqual([F.powerOf('x'),F.powerOf(9),F.powerOf(-1)],[.5,1,0])
})
test('a player who leaves the wheel or a machine is forgotten in good time',()=>{
  const r=rig(),a=r.join('ua');a.op({buy:50});a.op({sit:'automaat-1'});r.peers.delete(a.s);r.k.tick(T0+100);r.k.tick(T0+GRACE+200);assert.equal(r.k.table('automaat-1').seats.size,0)
})
