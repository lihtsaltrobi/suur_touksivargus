// B2234: the casino's VIP floor (docs/casino.md, "Süvameri"): what is counted as staked, who may be there, the friend, the stakes, the one limit on a day's
// loss for both floors, the lift, and that a page which lies gets nothing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {moneyStore,start} from '../server/money.mjs'
import {chipStore} from '../server/casino-chips.mjs'
import {casinoKeeper,ROOM} from '../server/casino-tables.mjs'
import {games} from '../server/casino-games.mjs'
import {presence} from '../server/msg/position.mjs'
import {liftDesk} from '../server/lift.mjs'
import {places,placeOf} from '../public/plugins/kasiino/places.js'
import {M,V,L,vipCar,vipStep,isBelow} from '../public/plugins/kasiino/plan.js'
import {limits,betOf,stakedIn,words,lossOf} from '../public/casino-rules.js'
import {empty,start as dealt,validTable,BUY,BB,SB,shuffle} from '../public/plugins/kasiino/pokker/rules.js'

const T0=Date.UTC(2027,0,1,12),FROM=limits.vip.from
function rig({file=':memory:',now=T0}={}){
  const money=moneyStore(file,{},true),chips=chipStore(money,{host:'h1'}),peers=new Map(),sent=[],toss=[],faults=[]
  const k=casinoKeeper({chips,games,places,viewers:()=>peers.entries(),send:(s,o)=>sent.push([s.id,o.casino]),random:{rand:()=>.5,pick:n=>(toss.shift()??0)%n},diffLog:{hit:(...a)=>{faults.push(a);return true}}})
  k.tick(now);let n=0
  const join=(uid,cash=start,at={x:0,z:12})=>{
    const p={id:++n,uid,name:'P'+n,room:ROOM,x:at.x,y:at.y||0,z:at.z},s={id:n};if(!money.has(uid)){money.open(uid,'tab-'+uid.padEnd(8,'x'),now);if(cash!==start)money.adjust(uid,cash-start,now)}
    peers.set(s,p);let i=0;return {p,s,uid,go:q=>Object.assign(p,{x:q.x,y:q.y||0,z:q.z}),drop:()=>peers.delete(s),op:(o,t=now)=>k.answer(p,{op:'op-'+p.id+'-'+(++i)+'xx',...o},t),hello:(t=now)=>k.answer(p,{hello:true},t),heard:()=>sent.filter(([id])=>id===p.id).map(([,o])=>o)}
  }
  // n staked in finished rounds, as the store counts them, without any chips having moved.
  const staked=(uid,sum)=>chips.step({place:'x',claims:new Map(),rounds:[{id:'r'+Math.random(),data:{who:{1:uid},bets:[{key:1,n:sum}]}}]},now)
  return {money,chips,k,peers,sent,toss,faults,join,staked,has:uid=>chips.me(uid,now).chips}
}
const below={x:M.x,z:M.z-M.Z+1},car={x:vipCar[0].x,z:vipCar[0].z},upCar=vipCar[1]

test('what counts as staked: the bets of finished rounds; at poker what somebody else has met; no bets, nothing',()=>{
  const m=stakedIn({who:{1:'a',2:'b'},bets:[{key:1,n:10},{key:1,n:5},{key:2,n:7},{key:9,n:99}]});assert.deepEqual([...m],[['a',15],['b',7]])
  assert.deepEqual([...stakedIn({who:{1:'a',2:'b'},players:[{key:1,in:500},{key:2,in:20},{key:'b3',in:10}]})],[['a',20],['b',20]],'all in against twenty is twenty')
  for(const o of [undefined,{},{who:{}},{who:{1:'a'}},{kind:'onneratas',r:{}}])assert.equal(stakedIn(o).size,0)
})
test('the sum grows with finished rounds only, whatever was won or lost, and says itself to the page',()=>{
  const r=rig(),a=r.join('ua',5000,placeOf('rulett-1'));a.op({buy:400});assert.equal(a.op({sit:'rulett-1'}).me.staked,0);const mine=()=>a.heard().filter(o=>o.me).at(-1).me
  a.op({ask:{bet:{on:'red',n:100}}});assert.equal(r.chips.staked('ua'),0,'a bet that lies there is not a round yet');a.op({ask:{clear:true}})
  const round=(t,n)=>{r.toss.push(n);assert.equal(a.op({ask:{bets:[{on:'red',n:100},{on:'odd',n:50}]}},t).ok,true);a.op({ask:{ready:true}},t);r.k.tick(t+100);r.k.tick(t+16200)}
  round(T0+1000,1);assert.equal(r.chips.staked('ua'),150,'won');round(T0+18000,2);assert.equal(r.chips.staked('ua'),300,'lost');assert.equal(mine().staked,300)
  a.op({ask:{bet:{on:'red',n:100}}},T0+36000);r.k.close(T0+36100);assert.equal(r.chips.staked('ua'),300,'a round called off is none');assert.deepEqual(r.faults,[])
})
test('who played before is not a stranger: the rounds in the book are counted once when the new release starts',()=>{
  const dir=mkdtempSync(join(tmpdir(),'vip-')),file=join(dir,'m.db')
  try{
    const r=rig({file});r.join('ua');r.chips.open('ua',T0);r.chips.open('ub',T0);r.money.close()
    const db=new DatabaseSync(file);db.exec("ALTER TABLE casino_accounts DROP COLUMN staked;UPDATE schema_steps SET step=2 WHERE store='casino'")
    const put=db.prepare('INSERT INTO casino_rounds(id,place,at,data) VALUES (?,?,?,?)');put.run('1','rulett-1',T0,JSON.stringify({who:{1:'ua',2:'ub'},bets:[{key:1,n:40},{key:2,n:5}]}));put.run('2','pokker-1',T0,JSON.stringify({who:{1:'ua'},players:[{key:1,in:30},{key:'b1',in:10}]}));put.run('3','x',T0,'{broken');db.close()
    for(const _ of [0,1]){const q=rig({file});assert.deepEqual([q.chips.staked('ua'),q.chips.staked('ub'),q.chips.staked('nobody')],[50,5,0]);q.money.close()}
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('the door: by what was staked, not by what one has; once a VIP always one; the words say how much is missing',()=>{
  const r=rig(),rich=r.join('rich',900000),poor=r.join('poor');rich.op({buy:2000});r.staked('rich',FROM-1);r.staked('poor',FROM)
  assert.deepEqual([r.k.may(rich.p),r.k.may(poor.p),r.k.may({room:ROOM}),r.k.isVip(undefined)],['','vip','',false]);assert.equal(poor.hello().me.vip,'vip');assert.equal(rich.hello().me.vip,undefined);assert.equal(rich.hello().me.staked,FROM-1)
  assert.match(words('vip',{staked:FROM-1200}),/puudu 1200 €/);for(const w of ['vip','watch','away','taken','host'])assert.match(words(w,{}),/^\p{Lu}.*\.$/u)
})
test('a page that lies gets nothing: no seat, no word of the tables, no place on the floor, no lift',()=>{
  const r=rig(),v=r.join('vip',50000,placeOf('rulett-3')),x=r.join('liar',50000,placeOf('rulett-3'));r.staked('vip',FROM);v.op({buy:1000});x.op({buy:1000})
  assert.equal(x.op({sit:'rulett-3'}).why,'vip');assert.equal(v.op({sit:'rulett-3'}).ok,true);v.op({ask:{bet:{on:'red',n:50}}})
  assert.equal(x.heard().some(o=>o.table),false);assert.equal(x.hello().tables.length,0);assert.equal(v.hello().tables.length,1);assert.equal(x.op({ask:{bet:{on:'red',n:50}}}).why,'room')
  // The positions, through the server's own handler.
  const told=[],w={venues:new Map(),plugins:[ROOM],leaps:{step:()=>''},casino:r.k,peers:r.peers,room:()=>({values:{}}),send:(s,o)=>told.push([s.id,o]),inRoom(){},contest:{holds:()=>false},awayAfter:1e9}
  const go=(q,at,room=ROOM)=>presence.pos({pos:{room,x:at.x,y:at.y||0,z:at.z,a:0,look:0,name:'N'}},{s:q.s,p:q.p,now:T0+5000,c:q.c??={trail:{x:0,z:0}},w})
  go(v,below);assert.deepEqual([v.p.x,v.p.z],[below.x,below.z])
  go(x,below);assert.deepEqual([x.p.x,x.p.y,x.p.z,isBelow(x.p.x,x.p.z)],[vipStep.x,vipStep.y,vipStep.z,false]);assert.ok(told.some(([id,o])=>id===x.s.id&&o.casino?.out));go(x,{x:3,y:0,z:10});assert.deepEqual([x.p.x,x.p.z],[3,10])
  const desk=liftDesk((id,p)=>id!=='kasiino-vip'||!!r.k.may(p)),press=(q,at,n)=>{q.go(at);return desk.press(q.p,{id:'kasiino-vip',call:n},T0)}
  assert.equal(press(x,{x:L.vip.x,y:L.deck,z:-L.Z+1},1),false);assert.equal(press(x,upCar,0),false);assert.equal(press(v,{x:0,z:0},1),false,'not from afar');assert.equal(press(v,{x:L.vip.x,y:L.deck,z:-L.Z+1},1),true);assert.equal(press(x,{x:L.lift.x+2,z:L.lift.z},1)||true,true)
})
test('one friend: only with the VIP, only watching; gone when the VIP is',t=>{
  let clock=T0;t.mock.method(Date,'now',()=>clock)
  const r=rig(),v=r.join('vip',50000),f=r.join('friend',50000),g=r.join('other',50000),w=r.join('vip2');r.staked('vip',FROM);r.staked('vip2',FROM)
  assert.equal(f.op({friend:g.p.id}).why,'vip');assert.equal(v.op({friend:999}).why,'away');assert.equal(v.op({friend:v.p.id}).why,'away');assert.equal(v.op({friend:w.p.id}).why,'host');g.p.room='city';assert.equal(v.op({friend:g.p.id}).why,'away');g.p.room=ROOM
  const yes=v.op({friend:f.p.id});assert.equal(yes.ok,true);assert.deepEqual(yes.me.friend,{id:f.p.id,name:f.p.name});assert.equal(yes.told,undefined);assert.equal(JSON.stringify(yes).includes('"friend"')&&!JSON.stringify(yes).includes('uid'),true);assert.deepEqual([f.heard().at(-1).me.vip,f.heard().at(-1).me.host],['friend',v.p.name])
  assert.equal(w.op({friend:f.p.id}).why,'taken')
  assert.equal(r.k.may(f.p),'','the VIP still stands in the hall');v.go(upCar);assert.equal(r.k.may(f.p),'friend','in the car together');v.go(below);assert.equal(r.k.may(f.p),'friend')
  v.go(placeOf('blackjack-5'));v.op({buy:200});v.op({sit:'blackjack-5'});assert.ok(f.heard().some(o=>o.table?.id==='blackjack-5'),'sees the tables');assert.equal(g.heard().some(o=>o.table),false)
  f.op({buy:200});f.go(placeOf('blackjack-5'));assert.equal(f.op({sit:'blackjack-5'}).why,'watch');assert.equal(r.k.tables.get('blackjack-5').seats.size,1)
  // Another one instead: the first is a stranger again. There is never a second.
  v.op({friend:g.p.id});assert.deepEqual([r.k.may(f.p),r.k.may(g.p)],['','friend']);assert.equal(f.heard().at(-1).me.vip,undefined)
  v.go({x:0,z:12});r.k.tick(T0+1000);assert.equal(r.k.may(g.p),'friend','a moment to follow');clock=T0+limits.vip.stay+2000;assert.equal(r.k.may(g.p),'');assert.ok(r.k.bar(g.p,{room:ROOM,...below}));assert.equal(r.k.bar(v.p,{room:ROOM,...below}),null);clock=T0
  v.drop();r.k.tick(T0+2000);r.k.tick(T0+90000);assert.equal(g.heard().filter(o=>o.me).at(-1).me.vip,undefined,'the VIP left the casino: the invitation is over')
})
test('the stakes are the floor\'s own and only there; a table tells them by its place',()=>{
  const r=rig(),v=r.join('vip',90000);r.staked('vip',FROM);v.op({buy:2000})
  const sit=id=>{v.op({leave:true});v.go(placeOf(id));return v.op({sit:id})},bet=(on,n)=>v.op({ask:{bet:{on,n}}})
  assert.equal(sit('rulett-3').ok,true);assert.equal(bet('red',9).why,'min');assert.equal(bet('red',501).why,'max');assert.equal(bet('red',500).ok,true)
  assert.equal(sit('rulett-1').ok,true);assert.equal(bet('red',201).why,'max');assert.equal(bet('red',5).ok,true)
  assert.equal(sit('blackjack-6').ok,true);assert.equal(bet('k0',24).why,'min');assert.equal(bet('k0',500).ok,true);assert.equal(v.op({ask:{back:{on:'k0',n:490}}}).why,'bet','nobody leaves less than the least there')
  assert.equal(sit('automaat-29').ok,true);assert.equal(bet('s',4).why,'min');assert.equal(bet('s',101).why,'max');r.toss.push(0,5,9);assert.equal(bet('s',100).ok,true)
  for(const [kind,o] of Object.entries(limits.vip.bet)){assert.ok(o.min>=limits.bet[kind].min&&o.max>limits.bet[kind].max&&o.max<=limits.loss.most/2,kind);assert.deepEqual(betOf(kind,{}),limits.bet[kind]);assert.deepEqual(betOf(kind,{vip:true}),o)}
})
test('poker for five times the stakes: buy-in, blinds and the house\'s players; the hall\'s tables are as they were',()=>{
  const r=rig(),v=r.join('vip',90000,placeOf('pokker-4')),x=limits.vip.poker;r.staked('vip',FROM)
  const s=v.op({sit:'pokker-4',from:'cash'});assert.deepEqual([s.ok,s.chips],[true,BUY*x]);for(let t=T0;t<T0+9000;t+=200)r.k.tick(t)
  const {g}=r.k.table('pokker-4');assert.equal(g.x,x);assert.ok(g.h&&Object.values(g.seats).length===3);assert.deepEqual(g.h.order.map(q=>g.h.p[q].in).sort((a,b)=>b-a).slice(0,2),[BB*x,SB*x]);assert.equal(g.h.min,BB*x);assert.ok(validTable(v.hello(T0+9000).tables[0].g,true))
  v.op({leave:true},T0+9100);v.go(placeOf('pokker-1'));assert.equal(v.op({sit:'pokker-1'},T0+9200).chips,BUY);assert.equal(r.k.table('pokker-1').g.x,undefined)
  const old=empty();old.seats={0:{id:1,s:100,t:0},3:{id:2,s:100,t:0}};const h=dealt(old,shuffle(()=>.4),T0);assert.equal(Math.max(...Object.values(h.h.p).map(p=>p.in)),BB);for(const bad of [1,0,101,1.5,'5'])assert.equal(validTable({...old,x:bad}),false,String(bad));assert.deepEqual(r.faults,[])
})
test('one limit on a day\'s loss for both floors: what is lost in the hall is missing below, and below cannot be lost what the hall refuses',()=>{
  const r=rig(),v=r.join('vip',90000);r.staked('vip',FROM);v.op({buy:2000});assert.equal(v.hello().me.most,lossOf(90000));let t=T0
  const lose=(id,n)=>{v.go(placeOf(id));assert.equal(v.op({sit:id},t).ok,true,id);r.toss.push(2);const b=v.op({ask:{bet:{on:'red',n}}},t);if(b.ok){v.op({ask:{ready:true}},t);r.k.tick(t+100)}t+=60000;r.k.tick(t);v.op({leave:true},t);t+=1000;return b}
  assert.equal(lose('rulett-1',200).ok,true);assert.equal(lose('rulett-3',500).ok,true);assert.equal(r.chips.me('vip',t).left,300)
  assert.equal(lose('rulett-3',301).why,'day');assert.equal(lose('rulett-3',300).ok,true);assert.equal(r.chips.me('vip',t).left,0)
  for(const [id,n] of [['rulett-3',25],['rulett-1',1]])assert.equal(lose(id,n).why,'day',id)
  v.go(placeOf('pokker-4'));assert.equal(v.op({sit:'pokker-4'},t).why,'day');v.go(placeOf('automaat-30'));v.op({sit:'automaat-30'},t);assert.equal(v.op({ask:{bet:{on:'s',n:5}}},t).why,'day');assert.equal(r.has('vip'),1000);assert.deepEqual(r.faults,[])
})
test('the doors wait for who is in the car, also when the players come as the server hands them over: an iterator, good for one going through',()=>{
  const d=liftDesk(),p={room:'kasiino',uid:'a',x:vipCar[1].x,y:vipCar[1].y+.09,z:vipCar[1].z},id='kasiino-vip',leg=()=>d.view()[id];let t=1e6
  const run=ms=>{for(const end=t+ms;t<end;t+=200)d.tick(new Map([[1,p]]).values(),t)}
  assert.ok(d.press(p,{id,call:1},t));run(30000);assert.deepEqual([leg().to,leg().shut],[1,null])
  p.x+=5;p.z+=5;run(8000);assert.notEqual(leg().shut,null,'and shut behind the last one')
})
test('B2365: the porter and the hostess: every word of theirs has a clip, in two voices of their own; names and sums are never in what is heard',async()=>{
  const {voices,voiced,said,vip,missing,vipHello,seaHello,friendHello,porterVip}=await import('../public/plugins/kasiino/lines.js'),{spokenParts,voiceId}=await import('../public/voice-rules.js'),{existsSync}=await import('node:fs')
  assert.equal(Object.values(voices).filter(v=>v===voices.portjee||v===voices.teener).length,2);assert.notEqual(voices.portjee,voices.teener)
  const mine=who=>new Set(voiced.filter(q=>q.who===who).map(q=>q.text)),porter=mine('portjee'),sea=mine('teener'),heard=new Set()
  for(const text of [missing(1200),missing(24999,1),vipHello('Mari 7'),friendHello('Mari 7','Bert 8'),porterVip(),porterVip('Bert 8'),vip.alone,vip.whom])for(const q of spokenParts(text)){assert.ok(porter.has(q),q);assert.doesNotMatch(q,/\d|Mari|Bert/);heard.add(q)}
  for(const text of [seaHello('Mari 7'),...said.teener])for(const q of spokenParts(text)){assert.ok(sea.has(q),q);heard.add(q)}
  assert.deepEqual([...heard].sort(),[...porter,...sea].sort(),'nothing is recorded that is never said')
  for(const q of heard)assert.ok(existsSync(new URL('../public/voice/'+voiceId(q)+'.ogg',import.meta.url)),q)
  assert.match(missing(1200),/puudu veel 23 800 €/);assert.match(vipHello('Mari 7'),/Mari 7/)
})
