// B1565: countryside life at Lapitalu: the boars' and the fox's nights, the guards and the barn door, a theft from
// another set's bed, talgud, the PÕRIA application paid "kunagi", the stories in Tõuksi Tõde, the server store and the
// handler; the existing farm keeps working.
import test from 'node:test'
import assert from 'node:assert/strict'
import {dayMs,cityEpoch} from '../public/clock.js'
import {night,sinceMorning,boar,fox,guards,freshEv,reviveEv,note,notesMost,rootable,boarChance,roll,boarsAt,root,chase,
  fieldMiddle,chaseReach,foxVisit,closeDoor,doorShut,step,stealable,steal,stealLabel,talgud,work,crewOf,extra,poria,form,
  checkForm,weekOf,apply,due} from '../public/farm-events-rules.js'
import {freshSet,reviveSet,reviveBed,yieldOf,crops,sow,till,ripeAt,status,world,bedAt,sets,fieldX,postAt,bedNear} from '../public/farm-rules.js'
import {dayOf,buy,feed,evening,kinds,yieldOf as eggsOf} from '../public/farm-animals-rules.js'
import {crimes} from '../public/chase.js'
import {record,fresh} from '../public/stats-rules.js'
import {write,sections,stories} from '../public/news-rules.js'
import {farmStore} from '../server/farm.mjs'
import {tradeStore} from '../server/farm-trade.mjs'
import {moneyStore,start} from '../server/money.mjs'
import {farm as handler,farmTick} from '../server/msg/farm.mjs'

const M=n=>n*dayMs/1440
// A moment at hh:mm on game day d (a game day starts at 06:00).
const at=(d,hh,mm=0)=>{const m=d*1440+360+((hh*60+mm-360)%1440+1440)%1440;return cityEpoch+M(m-720)}
const never=()=>.99,always=()=>0
// A held set with potatoes sown at day d 06:00: ripe two days later.
function farmSet(d){
  const s={...freshSet(),who:'uid-a',name:'Mari',seen:at(d,6)}
  for(let k=0;k<3;k++){till(s,k);sow(s,k,'kartul',at(d,6))}
  return s
}

test('B1565 the night: plan at 20:00, boars 22:00 to 05:00, rooting at 02:00, the fox at 03:00',()=>{
  assert.equal(sinceMorning(at(5,6)),0);assert.equal(sinceMorning(at(5,20)),night.plan);assert.equal(sinceMorning(at(5,22)),night.come)
  assert.equal(sinceMorning(at(5,2)),night.raid);assert.equal(sinceMorning(at(5,3)),night.fox);assert.equal(sinceMorning(at(5,5)),night.leave)
  assert.equal(dayOf(at(5,2)),5,'02:00 belongs to the evening before')
})

test('B1565 boars only come for growing potatoes; the fence keeps them out, the scarecrow makes them rarer',()=>{
  const s=farmSet(10),ev=freshEv()
  assert.deepEqual(rootable(s,at(10,7)),[],'just sown: nothing to root')
  assert.deepEqual(rootable(s,at(11,7)),[0,1,2],'kasvab')
  assert.equal(boarChance(s,ev,at(11,7)),boar.chance)
  ev.guard.hirmutis=true;assert.equal(boarChance(s,ev,at(11,7)),boar.chance*boar.scare)
  ev.guard.aed=true;assert.equal(boarChance(s,ev,at(11,7)),0)
  assert.equal(roll(s,ev,11,at(11,20),always,{boar:true}).boar,false,'not even a forced night gets over the fence')
  const carrots={...freshSet(),who:'u'};till(carrots,0);sow(carrots,0,'porgand',at(10,6))
  assert.equal(boarChance(carrots,freshEv(),at(11,7)),0,'carrots are left alone')
  assert.equal(roll(s,freshEv(),11,at(11,20),never).boar,false);assert.equal(roll(s,freshEv(),11,at(11,20),always).boar,true)
})

test('B1565 the boars root half of what is left, at most three quarters; the harvest shrinks, never below one',()=>{
  const s=farmSet(10),t=at(12,7)
  const full=yieldOf(s.beds[0],t)
  assert.deepEqual(root(s,at(11,2)),[0,1,2])
  assert.equal(s.beds[0].cut,boar.bite);assert.equal(yieldOf(s.beds[0],t),Math.max(1,Math.round(full*.5)))
  root(s,at(11,2));assert.equal(s.beds[0].cut,boar.most)
  assert.deepEqual(rootable(s,at(11,2)),[],'rooted to the most')
  assert.match(status(s.beds[0],0,t),/sead tuhnisid/)
  // Kept in the database and back.
  assert.deepEqual(reviveBed(JSON.parse(JSON.stringify(s.beds[0])),0),s.beds[0])
  assert.equal(reviveBed({...s.beds[0],cut:2},0).cut,undefined);assert.equal(reviveBed({...s.beds[0],gone:-1},0).gone,undefined)
})

test('B1565 the boars are seen only on their night, until chased off; anyone chases them',()=>{
  const ev=freshEv(),d=20
  ev.plan={day:d,boar:true,fox:false,chased:'',hit:0,took:0}
  assert.ok(!boarsAt(ev,at(d,21)));assert.ok(boarsAt(ev,at(d,22)));assert.ok(boarsAt(ev,at(d,4)));assert.ok(!boarsAt(ev,at(d,5)))
  assert.ok(!boarsAt(ev,at(d+1,23)),'only that night')
  assert.ok(!chase(ev,at(d,21),'Jüri'),'nothing to chase yet')
  assert.ok(chase(ev,at(d,23),'Jüri'));assert.equal(ev.plan.chased,'Jüri');assert.ok(!boarsAt(ev,at(d,23)))
  assert.ok(!chase(ev,at(d,23),'Mari'),'once')
  for(let i=0;i<sets;i++){
    const f=fieldMiddle(i);assert.equal(f.x,fieldX(i))
    assert.ok(Math.hypot(postAt(i).x-f.x,postAt(i).z-f.z)<=chaseReach,'the post is within the chase reach')
  }
})

test('B1565 the night step: a whole night with boars and the fox, a shut door, a night slept through',()=>{
  const s=farmSet(10),ev=freshEv(),d=11
  buy(s.animals,'kana',at(10,7));buy(s.animals,'kana',at(10,7));feed(s.animals,at(10,8))
  // A new set: nothing the first morning; from tonight on.
  assert.deepEqual(step(s,ev,at(d,7),always),[]);assert.equal(ev.plan.day,d-1)
  assert.deepEqual(step(s,ev,at(d,12),always),[])
  assert.deepEqual(step(s,ev,at(d,20),always),[{kind:'plan'}]);assert.ok(ev.plan.boar&&ev.plan.fox)
  assert.deepEqual(step(s,ev,at(d,23),always),[],'they are here, not rooting yet')
  const eggs=hensEggs(s)
  assert.deepEqual(step(s,ev,at(d,2),always),[{kind:'boars',n:3}])
  assert.deepEqual(step(s,ev,at(d,3),always),[{kind:'fox',n:eggs}])
  assert.ok(s.animals.every(a=>a.got===d+1&&a.meals===0),'the morning\'s eggs are gone; the hens are fine')
  assert.equal(s.animals.length,2,'no hen is harmed')
  assert.deepEqual(step(s,ev,at(d,4),always),[],'once a night')
  // The next night the door is shut in the evening: the fox finds it closed.
  assert.ok(!closeDoor(ev,at(d+1,12),evening(at(d+1,12))),'not in the day');assert.ok(closeDoor(ev,at(d+1,21),true));assert.ok(doorShut(ev,at(d+1,23)))
  assert.ok(!closeDoor(ev,at(d+1,22),true),'already shut')
  ev.guard.aed=true
  step(s,ev,at(d+1,20),always)
  assert.equal(ev.plan.boar,false,'fenced')
  assert.deepEqual(step(s,ev,at(d+1,3),always),[{kind:'door'}])
  // A night slept through (the clock jumped past it): settled once in the morning.
  ev.guard.aed=false
  const r=step(s,ev,at(d+3,9),always)
  assert.deepEqual(r.map(e=>e.kind),['plan','boars','fox']);assert.equal(ev.plan.day,d+2)
  assert.deepEqual(step(s,ev,at(d+3,10),always),[])
  // Chased off before 02:00: no rooting.
  const s2=farmSet(10),e2=freshEv();e2.plan={day:d-1,boar:false,fox:false,chased:'',hit:-1,took:-1}
  step(s2,e2,at(d,20),always);chase(e2,at(d,22),'Jüri')
  assert.deepEqual(step(s2,e2,at(d,2),always),[]);assert.equal(s2.beds[0].cut,undefined)
})
const hensEggs=s=>s.animals.reduce((n,a)=>n+eggsOf(a),0)

test('B1565 the fox: never without hens, nothing when the door is shut',()=>{
  const s={...freshSet(),who:'u'},ev=freshEv()
  assert.equal(roll(s,ev,3,at(3,20),always).fox,false,'no hens, no fox')
  buy(s.animals,'kana',at(3,7));buy(s.animals,'lehm',at(3,7))
  assert.equal(roll(s,ev,3,at(3,20),always).fox,true);assert.equal(roll(s,ev,3,at(3,20),()=>fox.chance).fox,false)
  ev.door=3;assert.equal(foxVisit(s,ev,3),-1);assert.equal(s.animals[0].got,dayOf(at(3,7)))
  ev.door=2;assert.ok(foxVisit(s,ev,3)>0);assert.equal(s.animals.find(a=>a.k==='lehm').got,dayOf(at(3,7)),'the cow is no business of the fox')
})

test('B1565 a theft takes half of a ripe bed, once; the holder keeps the rest; it is a crime for the standing',()=>{
  const s=farmSet(10),t=at(13,8),q=s.beds[0]
  assert.ok(!stealable(q,at(11,8)),'not ripe')
  const before=yieldOf(q,t)
  assert.ok(stealable(q,t))
  assert.equal(stealLabel(q),'Varasta kartulid')
  const got=steal(s,0,t)
  assert.deepEqual(got,{k:'kartul',crop:'kartulid',n:Math.floor(before/2)})
  assert.equal(yieldOf(q,t),before-got.n);assert.ok(yieldOf(q,t)>=1)
  assert.equal(steal(s,0,t),null,'once a crop');assert.match(status(q,0,t),/osa varastati/)
  assert.equal(steal(s,9,t),null)
  const one={...freshSet()};till(one,0);sow(one,0,'kapsas',at(1,6));one.beds[0].cut=.75
  assert.equal(yieldOf(one.beds[0],at(9,6)),1);assert.equal(steal(one,0,at(9,6)),null,'a crop of one is left alone')
  const book=fresh();assert.equal(record(book,'crime',{crime:crimes.cropTheft}).d,-3);assert.equal(book.score,-3)
})

test('B1565 talgud: two workers within two minutes; the bonus is a quarter, at least one',()=>{
  const log=[]
  work(log,'a','Mari',0);assert.equal(crewOf(log,0).length,1)
  work(log,'a','Mari',1000);assert.equal(crewOf(log,1000).length,1,'one worker is no bee')
  work(log,'b','Jüri',60e3);assert.deepEqual(crewOf(log,60e3).map(r=>r.name),['Mari','Jüri'])
  work(log,'b','Jüri',60e3+talgud.window+1001);assert.deepEqual(crewOf(log,60e3+talgud.window+1001).map(r=>r.who),['b'],'Mari went home')
  assert.equal(extra(1),1);assert.equal(extra(8),2);assert.equal(extra(13),3)
})

test('B1565 PÕRIA: the absurd form, a payment 1 to 5 game days later, one application per set a week',()=>{
  const ok={kartulid:12,lehm:'Ta ei räägi sellest',eesmark:'Kana psühholoog',ilm:'Märg',juhend:true,allkiri:'Mari Maasikas'}
  assert.equal(checkForm(ok),'')
  assert.ok(form.length>=5&&form.every(f=>f.q))
  for(const bad of [null,{...ok,kartulid:1.5},{...ok,kartulid:-1},{...ok,lehm:'Võib-olla'},{...ok,ilm:''},{...ok,ilm:'42'},{...ok,juhend:false},{...ok,allkiri:'x'.repeat(30)}])
    assert.ok(checkForm(bad),JSON.stringify(bad))
  const sums=new Set(),days=new Set()
  for(let r=0;r<1;r+=.05){
    const ev=freshEv(),a=apply(ev,'uid-a',ok,at(70,9),()=>r)
    assert.ok(a.sum>=poria.min&&a.sum<=poria.max);sums.add(a.sum)
    const d=a.due-dayOf(at(70,9));assert.ok(d>=poria.daysMin&&d<=poria.daysMax);days.add(d)
    assert.match(a.no,/^PÕRIA-\d{4}\/\d+$/)
  }
  assert.deepEqual([...days].sort(),[1,2,3,4,5]);assert.ok(sums.size>5)
  const ev=freshEv(),a=apply(ev,'uid-a',ok,at(70,9),()=>0)
  assert.equal(due(ev,at(70,23)),null);assert.equal(due(ev,at(71,7)),a,'one day later')
  assert.match(apply(ev,'uid-a',ok,at(70,10)).error,/menetluses/)
  a.paid=true
  assert.match(apply(ev,'uid-a',ok,at(70,10)).error,/nädalal/)
  const next=(weekOf(70)+1)*7
  assert.ok(apply(ev,'uid-a',ok,at(next,7)).sum,'a new week, a new application')
  assert.match(apply(freshEv(),'uid-a',{...ok,juhend:false},at(70,9)).error,/Juhend/)
})

test('B1565 the events state is kept with the set, checked field by field',()=>{
  const ev=freshEv();ev.guard.aed=true;ev.door=4;ev.plan={day:4,boar:true,fox:false,chased:'Jüri',hit:2,took:-1}
  apply(ev,'uid-a',{kartulid:1,lehm:'Ei',eesmark:'Kana psühholoog',ilm:'Lumi',juhend:true,allkiri:'Mari'},at(4,9),()=>.5)
  for(let j=0;j<9;j++)note(ev,'teade '+j)
  assert.equal(ev.notes.length,notesMost);assert.equal(ev.notes.at(-1),'teade 8')
  assert.deepEqual(reviveEv(JSON.parse(JSON.stringify(ev))),ev)
  assert.deepEqual(reviveEv(null),freshEv());assert.deepEqual(reviveEv({guard:{aed:'yes'},door:'x',plan:{day:'x'},poria:{sum:-5},notes:[1,'a']}),{...freshEv(),notes:['a']})
  assert.deepEqual(Object.keys(guards),['aed','hirmutis'])
})

test('B1565 every event has a story in Tõuksi Tõde with the names in it',()=>{
  for(const k of ['sead','rebane','vargus','peletus','talgud','poria']){
    assert.ok(stories[k]&&sections[k],k)
    const s=write(k,{by:'Mari',on:'Jüri',n:40})
    assert.ok(s.headline.includes('Mari')||s.body.includes('Mari'),k)
  }
  assert.match(write('poria',{by:'Mari',n:40},1,()=>0).headline,/40 €/)
})

test('B1565 the store: a boar night roots the beds, the holder reads it once; the fox; PÕRIA pays through the purse',()=>{
  let r=0
  const now=at(30,9),money=moneyStore(':memory:',{}),farm=farmStore(':memory:',money,{rand:()=>r})
  money.open('uid-a','tab-aaaaaaaa',now)
  assert.ok(farm.act('uid-a','Mari',{claim:1},now).ok)
  for(let k=0;k<3;k++){farm.act('uid-a','Mari',{till:k},now);farm.act('uid-a','Mari',{sow:k,crop:'kartul'},now)}
  farm.act('uid-a','Mari',{buy:'kana'},now)
  assert.deepEqual(farm.tick(now),[],'the first morning is quiet')
  r=.99;farm.tick(at(30,20));assert.ok(!farm.boarsAt(1,at(30,23)),'no luck tonight')
  farm.tick(at(30,4))
  // A forced boar night (test servers) at the next evening.
  assert.ok(farm.force(1,'boar',at(31,12)));assert.ok(farm.force(1,'fox',at(31,12)))
  farm.tick(at(31,21));assert.ok(farm.boarsAt(1,at(31,23)))
  assert.equal(farm.view('uid-b',at(31,23)).sets[1].ev.plan.boar,true,'everyone sees the boars')
  const out=farm.tick(at(31,3))
  assert.deepEqual(out.map(e=>[e.kind,e.set,e.who,e.name]),[['boars',1,'uid-a','Mari'],['fox',1,'uid-a','Mari']])
  assert.equal(farm.state()[1].beds[0].cut,boar.bite)
  assert.equal(farm.view('uid-b',at(31,4)).notes,undefined,'not someone else\'s notes')
  const v=farm.view('uid-a',at(31,4))
  assert.equal(v.notes.length,2);assert.match(v.notes[0],/Metssead/);assert.match(v.notes[1],/Rebane/)
  assert.equal(farm.view('uid-a',at(31,4)).notes,undefined,'read once')
  // The fence: bought from the purse, once.
  assert.deepEqual(farm.act('uid-a','Mari',{guard:'aed'},at(32,9)).money.cash,start-kinds.kana.price-guards.aed.price)
  assert.match(farm.act('uid-a','Mari',{guard:'aed'},at(32,9)).error,/juba/)
  assert.equal(farm.act('uid-a','Mari',{guard:'kuul'},at(32,9)).error,'?')
  // The barn door in the evening: the fox finds it shut.
  assert.match(farm.act('uid-a','Mari',{home:true},at(32,12)).error,/ei saa/,'not in the day')
  farm.act('uid-a','Mari',{feed:true},at(32,12))
  assert.ok(farm.act('uid-a','Mari',{home:true},at(32,21)).ok,'only the door: the fed hen went in by herself');assert.ok(farm.doorShut(1,at(32,22)))
  assert.match(farm.act('uid-a','Mari',{home:true},at(32,22)).error,/ei saa/,'shut already')
  farm.force(1,'fox',at(32,21));farm.tick(at(32,21))
  assert.deepEqual(farm.tick(at(32,3)).map(e=>e.kind),['door'])
  // PÕRIA: filed, paid "kunagi" (r=0: the next game day) by the tick through money.earn.
  r=0
  const ok={kartulid:3,lehm:'Jah',eesmark:'Traktori talverehvid',ilm:'Tuisk',juhend:true,allkiri:'Mari'}
  assert.match(farm.act('uid-a','Mari',{poria:{...ok,juhend:false}},at(33,9)).error,/Juhend/)
  assert.match(farm.act('uid-a','Mari',{poria:ok},at(33,9)).poria.no,/^PÕRIA-/)
  assert.ok(farm.act('uid-a','Mari',{poria:ok},at(33,10)).error)
  const cash=money.state('uid-a',at(33,10)).cash
  assert.deepEqual(farm.tick(at(33,23)).filter(e=>e.kind==='poria'),[],'not yet')
  const paid=farm.tick(at(34,7)).find(e=>e.kind==='poria')
  assert.equal(paid.n,poria.min);assert.equal(paid.money.cash,cash+poria.min);assert.equal(money.state('uid-a',at(34,7)).cash,cash+poria.min)
  assert.ok(!farm.tick(at(34,8)).some(e=>e.kind==='poria'),'once')
  assert.match(farm.view('uid-a',at(34,8)).notes.at(-1),/PÕRIA kandis/)
  assert.equal(farm.view('uid-a',at(34,8)).sets[1].ev.poria.paid,true);assert.equal(farm.view('uid-b',at(34,8)).sets[1].ev.poria,undefined,'only the holder sees it')
})

test('B1565 the store: theft by another, talgud on two players\' work',()=>{
  const now=at(40,9),money=moneyStore(':memory:',{}),farm=farmStore(':memory:',money)
  farm.act('uid-a','Mari',{claim:0},now);farm.act('uid-a','Mari',{till:0},now);farm.act('uid-a','Mari',{sow:0,crop:'kartul'},now)
  const t=at(43,9)
  assert.match(farm.act('uid-a','Mari',{steal:[0,0]},t).error,/sinu enda/)
  assert.match(farm.act('uid-b','Jüri',{steal:[2,0]},t).error,/vaba/)
  assert.match(farm.act('uid-b','Jüri',{steal:[0,1]},t).error,/pole midagi/)
  const r=farm.act('uid-b','Jüri',{steal:[0,0]},t)
  assert.ok(r.stole.n>=1);assert.equal(r.owner,'uid-a');assert.equal(r.ownerName,'Mari')
  assert.match(farm.act('uid-c','Ants',{steal:[0,0]},t).error,/pole midagi/,'once a crop')
  assert.match(farm.view('uid-a',t).notes[0],/Jüri varastas/)
  const got=farm.act('uid-a','Mari',{harvest:0},t).got
  assert.ok(got.n>=1&&got.n<=crops.kartul.full-r.stole.n)
  // Talgud: Mari and Jüri both work here within two minutes.
  farm.act('uid-b','Jüri',{claim:1},t)
  const a=farm.act('uid-a','Mari',{till:0},t)
  assert.ok(!a.on,'one worker')
  const b=farm.act('uid-b','Jüri',{till:0},t+60e3)
  assert.ok(b.on);assert.deepEqual(b.talgud,['Mari','Jüri'])
  const c=farm.act('uid-a','Mari',{bale:0},t+70e3)
  assert.equal(c.hay,2,'a bale and one more');assert.ok(c.on);assert.equal(c.talgud,undefined,'announced once')
  farm.act('uid-a','Mari',{sow:0,crop:'kartul'},t+80e3)
  const h=farm.act('uid-b','Jüri',{sow:0,crop:'kartul'},t+90e3)
  assert.ok(h.on)
  // Alone again three minutes later: no bonus.
  assert.ok(!farm.act('uid-a','Mari',{bale:1},t+90e3+talgud.window+1).on)
})

test('B1565 the handler: a thief at the bed, the loot counted and in the paper, the boars chased off, the nights told',()=>{
  const now=at(50,9),money=moneyStore(':memory:',{}),farm=farmStore(':memory:',money,{rand:()=>.99}),trade=tradeStore(':memory:',money),sent=[],told=[]
  const me={money:{tab:'tab-aaaaaaaa'}},other={money:{tab:'tab-bbbbbbbb'}}
  money.open('uid-a',me.money.tab,now);money.open('uid-b',other.money.tab,now)
  const pa={id:1,uid:'uid-a',name:'Mari',room:'city',...world(0,5)},pb={id:2,uid:'uid-b',name:'Jüri',room:'city',...world(0,5)}
  const peers=new Map([[me,pa],[other,pb]])
  const w={farm,money,trade,peers,send:(s,m)=>sent.push([s,m]),testClock:true,news:(k,o)=>told.push([k,o])}
  const ca={},cb={}
  const to=(s,f)=>sent.filter(([q,m])=>q===s&&m.farm?.[f]!==undefined).map(([,m])=>m.farm[f])
  let n=now
  const go=(s,p,c,o)=>{n+=300;handler.farm({farm:o},{s,p,now:n,c,w})}
  go(me,pa,ca,{claim:0});go(me,pa,ca,{till:0});go(me,pa,ca,{sow:0,crop:'kartul'});go(me,pa,ca,{skip:3*1440})
  // Jüri steals: only standing at the bed.
  go(other,pb,cb,{steal:[0,0]})
  assert.match(to(other,'error').at(-1),/lähemale/)
  Object.assign(pb,{...world(bedAt(0,0).x,bedAt(0,0).z)})
  go(other,pb,cb,{steal:[0,0]})
  const stole=to(other,'stole').at(-1)
  assert.equal(stole.crop,'kartulid');assert.equal(stole.from,'Mari')
  assert.deepEqual(trade.have('uid-b'),{kartulid:stole.n},'the loot counts as his farm produce (it can be sold)')
  assert.deepEqual(told.at(-1),['vargus',{key:'uid-b',by:'Jüri',on:'Mari'}])
  assert.match(to(me,'notes').at(-1)[0],/Jüri varastas/,'Mari hears of it')
  assert.ok(!to(other,'notes').length)
  go(other,pb,cb,{steal:'x'});go(other,pb,cb,{steal:[9,0]});assert.equal(to(other,'stole').length,1)
  // A forced boar night; Jüri chases them off from the bed; the story names him.
  go(other,pb,cb,{test:{night:'boar'}});assert.equal(to(other,'forced').at(-1),false,'Jüri has no set')
  go(me,pa,ca,{test:{night:'boar'}});assert.equal(to(me,'forced').at(-1),true,'the ripe bed is still something to root')
  const clock=farm.view('uid-a',n).at,mins=((clock-cityEpoch)/M(1)+720)%1440
  go(me,pa,ca,{skip:((22*60+30-mins)%1440+1440)%1440}) // to 22:30: the plan is made and the boars are there
  assert.ok(farm.boarsAt(0,n));assert.equal(to(other,'sets').at(-1)[0].ev.plan.boar,true)
  Object.assign(pb,world(fieldX(3),0))
  go(other,pb,cb,{chase:0});assert.match(to(other,'error').at(-1),/kaugel/)
  go(other,pb,cb,{chase:0,shot:true});assert.equal(to(other,'chased').at(-1),0,'a shot reaches further')
  assert.deepEqual(told.at(-1),['peletus',{key:'uid-b',by:'Jüri',on:'Mari'}])
  assert.ok(!farm.boarsAt(0,n))
  go(other,pb,cb,{chase:0});assert.match(to(other,'error').at(-1),/metssigu|kaugel/)
  // The night passes: no rooting after the chase; the tick tells nothing.
  told.length=0;go(me,pa,ca,{skip:5*60});farmTick(w,n)
  assert.equal(farm.state()[0].beds[0].cut,undefined);assert.ok(!told.some(([k])=>k==='sead'))
  // The next night is forced and not chased: the paper and Mari hear of it.
  go(me,pa,ca,{test:{night:'boar'}});go(me,pa,ca,{skip:23*60}) // 03:30 to 02:30 the next night
  assert.ok(told.some(([k,o])=>k==='sead'&&o.by==='Mari'&&o.key==='uid-a'))
  assert.match(to(me,'notes').at(-1).join(' '),/Metssead/)
  // A real server: no forcing.
  w.testClock=false;const before=to(me,'forced').length;go(me,pa,ca,{test:{night:'boar'}});assert.equal(to(me,'forced').length,before)
})

test('B1565 talgud in the handler: announced to the city and in the paper',()=>{
  const now=at(60,9),money=moneyStore(':memory:',{}),farm=farmStore(':memory:',money),sent=[],told=[]
  const me={},other={},third={}
  const pa={id:1,uid:'uid-a',name:'Mari',room:'city',...world(0,5)},pb={id:2,uid:'uid-b',name:'Jüri',room:'city',...world(0,5)},pc={id:3,uid:'uid-c',name:'Ants',room:'city',x:0,z:0}
  const w={farm,money,peers:new Map([[me,pa],[other,pb],[third,pc]]),send:(s,m)=>sent.push([s,m]),news:(k,o)=>told.push([k,o])}
  let n=now
  const go=(s,p,o)=>{n+=300;handler.farm({farm:o},{s,p,now:n,c:s,w})}
  go(me,pa,{claim:0});go(other,pb,{claim:1});go(me,pa,{till:0});go(other,pb,{till:0})
  assert.deepEqual(sent.filter(([s,m])=>s===third&&m.farm?.talgud).map(([,m])=>m.farm.talgud),[['Mari','Jüri']])
  assert.deepEqual(told,[['talgud',{key:'uid-b',by:'Mari',on:'Jüri'}]])
})

test('B1565 the existing farm is unchanged: the beds and herd of a set without events revive as before',()=>{
  assert.deepEqual(reviveSet({who:'u',beds:[{k:'kartul',sown:1,wm:0,from:1,wet:1}]}).beds[0],{k:'kartul',sown:1,wm:0,from:1,wet:1})
  assert.deepEqual(reviveSet(null),freshSet())
  assert.deepEqual(bedNear(fieldMiddle(2)),[2,1],'the boars root in the middle of the set\'s field beds')
})
