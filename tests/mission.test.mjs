// B2011: the missions: the definitions, the kinds of work, the server's word against a page's, joining, being down, the pay.
import test from 'node:test'
import assert from 'node:assert/strict'
import {rmSync} from 'node:fs'
import {dirname} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {world,party,T0} from './mission-world.mjs'
import {missions,missionOf} from '../public/missions.js'
import {M,faults,payFor,nextPart,cpOf,amount} from '../public/mission-rules.js'
import {kinds} from '../public/mission-steps.js'
import {perks,factor,choice,most,TOP,QUIET} from '../public/perk-rules.js'
import {J} from '../public/crew-job-rules.js'
import {harmed,gainOf} from '../server/msg/mission.mjs'
import {healthKeeper} from '../server/health.mjs'
import {leapGuard} from '../server/leap.mjs'
import {P} from '../public/party-rules.js'

const act=(q,o)=>q.ask({mission:{act:{run:q.view.run,step:q.view.step,part:q.view.part,...o}}},400)
// A mission of one or two parts at 0,0, begun by n players whom nobody moves.
const tiny=(n,steps,o={})=>{
  const def={id:'tiny',title:'t',line:'l',start:{x:0,z:0,label:'s'},pay:100,steps:steps.map((s,i)=>({id:'s'+i,text:'t',...Array.isArray(s)?{do:s}:s})),...o}
  const g=world({missionOf:id=>id==='tiny'?def:null}),all=party(g,n,'tiny',def.start);for(const q of all)q.bot=false
  return {g,all,a:all[0],b:all[1],def}
}
const put=(q,x,z)=>Object.assign(q.p,{x,z}),reach={kind:'reach',text:'t',at:{x:20,z:0},r:4}

test('every definition can be played, and a wrong one is told why',()=>{
  for(const m of Object.values(missions))assert.deepEqual(faults(m),[])
  assert.deepEqual([...new Set(Object.values(missions).flatMap(m=>m.steps.flatMap(s=>s.do.map(d=>d.kind))))].sort(),Object.keys(kinds).sort(),'every kind is in some mission')
  const bad=faults({id:'x!',steps:[{id:'a',text:'t',do:[{kind:'wave',text:'t',at:{x:5,z:0},n:[2,1]},{kind:'carry',text:'t',n:[1,1],items:[{x:1,z:1}]},{kind:'fly'}]}],start:{x:0,z:0,label:'s'},pay:5000})
  for(const k of ['id','title','pay','opponents 5 m','places for six','kind fly'])assert.ok(bad.some(b=>b.includes(k)),k+' in '+bad)
})
test('steps and parts can be left out by what was chosen; numbers go by the players',()=>{
  const d={start:{x:1,z:2},steps:[{cp:{x:5,z:5},do:[{when:c=>c.a==='x'},{}]},{when:c=>c.a==='x',do:[{}]},{do:[{}]}]}
  assert.deepEqual(nextPart(d,0,0,{}),[0,1]);assert.deepEqual(nextPart(d,0,2,{}),[2,0]);assert.deepEqual(nextPart(d,0,2,{a:'x'}),[1,0]);assert.equal(nextPart(d,2,1,{}),null)
  assert.equal(cpOf(d,2).x,5);assert.deepEqual([1,2,6].map(n=>amount([2,.5],n)),[2,2,4]);assert.equal(amount(3,6),3)
})
test('alone, by two and by six it is played to the end, and each is paid once',()=>{
  for(const n of [1,2,6]){
    const g=world(),all=party(g,n),cash=all[0].cash();let foes=0
    assert.ok(g.run(400e3,()=>{foes=Math.max(foes,all[0].view?.s?.hp?.length||0);return !!all[0].view?.result}))
    assert.ok(foes>=1+n&&foes<=2+n,'more of them, not tougher: '+foes)
    for(const q of all){
      assert.equal(q.ends.length,1);assert.deepEqual({...q.ends[0]},{id:'proov',euros:120,done:true,first:true,next:'järgmine kord €60 · täna veel 3 korda',perk:'soup',thing:'proov'});assert.equal(q.cash(),cash+120);assert.deepEqual(q.book.worn,['soup'])
    }
    g.run(M.show+1000);assert.equal(all[0].view,null);assert.equal(all[0].ends.length,1);g.done()
  }
})
test('a page cannot say where it is, skip ahead, act too fast, twice or for a step that is over',()=>{
  const {g,a}=tiny(1,[[{kind:'use',text:'t',verb:'v',secs:3,n:1,spots:Array(1).fill({x:10,z:0})}],[{kind:'wave',text:'t',at:{x:10,z:40},n:2}],[reach]])
  a.ask({mission:{act:{run:'other',step:0,part:0,do:'use',i:0}}},400);assert.equal(a.errors.at(-1),'step')
  a.ask({mission:{act:{run:a.view.run,step:2,part:0,do:'use',i:0}}},400);assert.equal(a.errors.at(-1),'step')
  act(a,{do:'use',i:0});assert.equal(a.errors.at(-1),'far')
  for(const i of [-1,1,1.5,'0','__proto__',null])act(a,{do:'use',i})
  for(const o of [{do:'done'},{do:'constructor'},{help:7},{help:'x'}])act(a,o)
  assert.equal(a.view.step,0)
  put(a,10,0);g.run(500);a.p.ride='Car';act(a,{do:'use',i:0});assert.equal(a.errors.at(-1),'foot');a.p.ride=''
  act(a,{do:'use',i:0});g.run(2000);assert.equal(a.view.step,0,'the server\'s clock');put(a,30,0);g.run(2000);assert.equal(a.view.s.spots[0][2],0,'gone from it, not done')
  put(a,10,0);act(a,{do:'use',i:0});g.run(3500);assert.equal(a.view.step,1)
  const hit=(k='shot',i=0)=>a.ask({mission:{act:{run:a.view.run,step:1,part:0,do:'hit',i,k}}},0)
  hit('nuke');hit('__proto__');hit('blow');assert.equal(a.view.s.hp[0],J.hp,'a blow from 40 m')
  for(let i=0;i<20;i++)hit();assert.equal(a.view.s.hp[0],J.hp-J.kinds.shot.dmg,'twenty at once are one')
  a.p.chill=true;g.now+=1000;hit();assert.equal(a.errors.at(-1),'calm')
  g.done()
})
test('a jump costs the time of the way, and what was carried stays where it was',()=>{
  const {g,a}=tiny(1,[[{kind:'carry',text:'t',name:'n',n:1,items:[{x:2,z:0}],to:{x:7000,z:0,r:5}}]])
  act(a,{do:'take',i:0});assert.equal(a.view.s.items[0][2],1);put(a,7000,0);g.run(1000)
  assert.deepEqual(a.view.s.items[0],[0,0,0,0]);assert.equal(a.view.result,'');act(a,{do:'take',i:0});assert.equal(a.errors.at(-1),'far')
  const c=tiny(1,[[{...reach,at:{x:3500,z:0}}]]);put(c.a,3500,0);c.g.run(20e3);assert.equal(c.a.view.result,'');c.g.run(35e3);assert.equal(c.a.view.result,'won','the time of 3,5 km');c.g.done();g.done()
})
test('two pages of one player are one, and cannot be in two places',()=>{
  const {g,a}=tiny(1,[[{kind:'hold',text:'t',r:5,secs:10,n:2,spots:[{x:0,z:0},{x:20,z:0}]}],[reach]].slice(0,1).map(s=>[{...s[0],spots:[...s[0].spots,...Array(4).fill({x:0,z:9})]}]))
  const two=g.join('M1',{x:20,z:0});two.bot=false;assert.equal(two.party.members.length,1)
  g.run(5000);assert.ok(a.view.s.ms.filter(Boolean).length===1);g.done()
})
test('a thing belongs to who took it; the one who goes leaves it there',()=>{
  const items=Array.from({length:6},(_,i)=>({x:i,z:0})),{g,a,b}=tiny(2,[[{kind:'carry',text:'t',name:'n',n:[1,1],items,to:{x:60,z:0,r:4}}]])
  assert.equal(a.view.s.items.length,2);act(a,{do:'take',i:0});act(b,{do:'take',i:0});assert.equal(b.errors.at(-1),'taken');act(a,{do:'take',i:1});assert.equal(a.view.s.items[1][2],0,'one each')
  put(a,30,3);g.run(1000);a.quit();g.run(250);assert.deepEqual(b.view.s.items[0],[30,3,0,0])
  put(b,30,3);act(b,{do:'take',i:0});put(b,60,0);g.run(500);assert.equal(b.view.s.items[0][3],1)
  put(b,1,0);act(b,{do:'take',i:1});b.die();assert.equal(b.view.s.items[1][2],0);g.done()
})
test('the most voices win, a missing one is not waited for',()=>{
  const opt=['x','y','z'].map(id=>({id,text:id})),{g,all}=tiny(3,[[{kind:'choose',id:'c',text:'t',secs:10,options:opt}],[reach]])
  act(all[0],{do:'choose',i:0});act(all[1],{do:'choose',i:2});g.run(5000);assert.equal(all[0].view.step,0);act(all[2],{do:'choose',i:2});g.run(500);assert.equal(all[0].view.chose.c,'z')
  const c=tiny(2,[[{kind:'choose',id:'c',text:'t',secs:10,options:opt}],[reach]]);act(c.b,{do:'choose',i:1});c.g.run(10500);assert.equal(c.a.view.chose.c,'y');c.g.done();g.done()
})
test('the pursuers follow, hurt who stands, and are shaken off by distance and time',()=>{
  const {g,a}=tiny(1,[[{kind:'escape',text:'t',from:{x:-30,z:0},n:2}]]);assert.equal(a.view.s.foes.length,2)
  g.run(8000);assert.ok(a.shots>0,'caught');a.hp=1e4
  let t=0;g.run(60e3,()=>{t++;a.p.x+=8*.25;return !!a.view?.result});assert.equal(a.view.result,'won');assert.ok(t*.25>8&&t*.25<55,t*.25+' s');g.done()
})
test('down: a mate helps up on the spot in time',()=>{
  const {g,a,b}=tiny(2,[[{...reach,at:{x:100,z:0}}]]);put(a,10,0);put(b,14,0);g.run(500);a.die()
  assert.equal(a.saved,true);assert.ok(b.view.who[0].down);act(b,{help:1});assert.ok(!a.ups.length)
  put(b,11,0);g.run(250);act(b,{help:1});g.run(1000);put(b,20,0);g.run(3000);assert.equal(a.ups.length,0,'went away')
  put(b,11,0);g.run(250);act(b,{help:1});g.run(M.help+500);assert.deepEqual(a.ups,[{hp:M.hp.help}]);assert.equal(a.p.x,10);assert.ok(!a.view.who[0].down)
  a.p.dead=b.view.who[0].down||T0;assert.equal(g.engine.fell(g.w.parties.of(a.p.uid),a.p.uid,a.p,g.now),true,'the old death, not heard of yet, is no new one');assert.ok(!a.view.who[0].down);g.done()
})
test('down: nobody comes and one is back at the checkpoint; the part goes on',()=>{
  const {g,a,b}=tiny(2,[{cp:{x:5,z:5,a:1},do:[{...reach,at:{x:100,z:0}}]}]);put(a,40,0);put(b,60,0);g.run(500);a.die();g.run(M.down-1000);assert.equal(a.ups.length,0)
  g.run(1500);assert.deepEqual(a.ups,[{hp:M.hp.back,x:5,z:5,a:1}]);assert.equal(b.view.try,0);assert.deepEqual(g.w.connOf(a.p).leap.mission.x,5);g.done()
})
test('all down: the step again from its first part, not the mission; alone the same',()=>{
  const wave={kind:'wave',text:'t',at:{x:40,z:0},n:[2,1]}
  for(const n of [1,2]){
    const {g,all,a}=tiny(n,[[{...reach,at:{x:0,z:0}}],{cp:{x:0,z:0},do:[{...reach,at:{x:20,z:0}},wave]}]);g.run(500);assert.equal(a.view.step,1)
    for(const q of all)put(q,20,0);g.run(500);assert.equal(a.view.part,1);act(a,{do:'hit',i:0,k:'shot'})
    for(const q of all)q.die();assert.equal(a.view.step,1);g.run(M.lie+500);assert.equal(a.view.try,1);assert.equal(a.view.part,0);assert.equal(a.view.step,1);for(const q of all){assert.equal(q.ups.length,1);assert.equal(q.p.x,0)};g.done()
  }
})
test('a death elsewhere stays the game\'s own',()=>{
  const {g,a}=tiny(1,[[reach]]);put(a,900,0);g.run(20e3);a.die();assert.equal(a.saved,false)
  const h=world(),b=h.join('x');b.die();assert.equal(b.saved,false);h.done();g.done()
})
test('health: up where the server says, a late word about the old death changes nothing',()=>{
  for(const mode of ['shadow','on']){
    const h=healthKeeper({mode}),p={id:1,uid:'u',room:'city',x:0,y:0,z:0};h.hello(p,true,T0);h.report(p,0,T0+10,T0+10);h.raise(p,50,T0+5000)
    h.report(p,0,T0+10,T0+5050);assert.equal(h.hp(p).dead,0);h.report(p,50,0,T0+5200);assert.equal(h.hp(p).hp,50);h.report(p,0,T0+6000,T0+6000);assert.ok(h.hp(p).dead,'a new one counts')
  }
})
test('joining midway: to the checkpoint, not into a fight, not as a journey, not twice at once',()=>{
  const {g,a,b}=tiny(1,[{cp:{x:0,z:0},do:[{...reach,at:{x:100,z:0}}]},{cp:{x:100,z:0},do:[{kind:'escape',text:'t',from:{x:100,z:40},n:1}]}]),c=g.join('late',{x:5000,z:0});c.bot=false
  c.ask({mission:{join:true}},400);assert.equal(c.errors.at(-1),'none');a.ask({party:{invite:c.p.id}},2000);c.ask({party:{yes:c.asks[0].id}},400);assert.ok(c.view&&!c.view.who.some(q=>q.m===2))
  c.p.stars=2;c.ask({mission:{join:true}},400);assert.equal(c.errors.at(-1),'police');c.p.stars=0;c.p.ride='Car';c.ask({mission:{join:true}},400);assert.equal(c.errors.at(-1),'busy');c.p.ride=''
  c.ask({mission:{join:true}},400);assert.deepEqual(c.ups,[{hp:0,x:0,z:0,a:0}]);g.run(1000);assert.ok(c.view.who[1].in);c.ask({mission:{join:true}},400);assert.equal(c.errors.at(-1),'here')
  // Without having done anything one goes back by walking away, or by leaving.
  c.ups=[];put(c,-600,0);g.run(12e3);assert.deepEqual([c.ups[0]?.x,c.ups[0]?.z],[5000,0]);assert.equal(c.view.who[1].in,false)
  c.ask({mission:{join:true}},400);assert.equal(c.errors.at(-1),'hop')
  put(a,100,0);g.run(12e3);a.hp=1e6;assert.equal(a.view.step,1);g.now+=M.hop;g.run(3000);c.ask({mission:{join:true}},400);assert.equal(c.errors.at(-1),'fight');g.done()
})
test('a dropped connection and a second device come back into it',()=>{
  const {g,a,b}=tiny(2,[[{...reach,at:{x:100,z:0}}]]);b.quit();g.run(60e3)
  const again=g.join('M2',{x:3,z:0},'phone');again.bot=false;assert.equal(again.view.run,a.view.run);assert.ok(again.view.who[1].in);put(again,100,0);g.run(3000);assert.equal(a.view.result,'won')
  assert.equal(again.ends.length,1);assert.equal(a.ends.length,1,'and the other, who was near');g.done()
})
test('pay: whole once, half three times a day, then nothing; half of the steps at least',()=>{
  const q={pay:100,seen:4,of:4,done:0,today:0};assert.deepEqual(payFor(q),{euros:100,done:true,first:true});assert.equal(payFor({...q,done:1}).euros,50);assert.equal(payFor({...q,done:4,today:3}).euros,0)
  assert.deepEqual(payFor({...q,seen:1}),{euros:13,done:false,first:false});assert.deepEqual(payFor({...q,seen:0}),{euros:0,done:false,first:false});assert.equal(payFor({...q,seen:2}).euros,100)
})
test('repeats, day by day, and the perk only once',()=>{
  const {g,a}=tiny(1,[[{...reach,at:{x:3,z:0}}]],{perk:'soup'}),got=[]
  const again=()=>{g.run(M.show+1000);got.push(a.ends.at(-1).euros);a.ask({mission:{start:'tiny'}},400)}
  for(let i=0;i<6;i++)again()
  assert.deepEqual(got,[100,50,50,50,0,0]);assert.equal(a.ends.filter(e=>e.perk).length,1);g.run(1000);g.now+=864e5;a.ask({mission:{start:'tiny'}},400);g.run(500);assert.equal(a.ends.at(-1).euros,50);g.done()
})
test('one run pays one player once, whatever is tried again',()=>{
  const g=world(),a=g.join('a'),m=g.money,b=g.book,def=missionOf('proov'),cash=a.cash()
  assert.equal(m.once('u-a','mission:r1',120,g.now,'mission').n,120);assert.deepEqual(m.once('u-a','mission:r1',120,g.now,'mission'),{n:120,again:true});assert.equal(a.cash(),cash+120)
  // Stopped between the money and the book: the next try writes the book, and pays nothing more.
  const w=b.worth('u-a','r1',def,4,4,g.now);assert.ok(w.first);assert.equal(b.finish('u-a','r1',def,w,false,g.now).perk,'soup');assert.equal(b.finish('u-a','r1',def,w,false,g.now),null);assert.equal(b.worth('u-a','r1',def,4,4,g.now),null);assert.equal(b.times('u-a','proov'),1)
  for(const d of [-5,1.5,NaN,'9'])assert.equal(m.once('u-a','k',d,g.now,'mission'),null)
  // A second server on the same file.
  const h=world({path:g.file,now:g.now});assert.equal(h.money.once('u-a','mission:r1',120,g.now,'mission').again,true);h.close();g.done()
})
test('who is further back plays along and has it done ahead',()=>{
  const {g,a,b}=tiny(2,[[{...reach,at:{x:3,z:0}}]],{needs:['first']});g.run(500);assert.equal(a.ends[0].ahead,true);assert.equal(b.book.done.tiny.ahead,true);g.done()
  const h=world({testState:false,missionOf:()=>({id:'tiny',title:'t',line:'l',start:{x:0,z:0,label:'s'},pay:1,needs:['first'],steps:[{id:'s',text:'t',do:[reach]}]})}),c=h.join('c');c.ask({mission:{start:'tiny'}},400);assert.equal(c.errors.at(-1),'needs','but does not begin it');h.done()
})
test('a restart: the same step at its checkpoint, what was done stays done, no pay twice',()=>{
  const g=world(),[a]=party(g,2);assert.ok(g.run(200e3,()=>a.view.step===2));g.w.parties.saveAll(g.now);const run=a.view.run
  const h=world({path:g.file,now:g.now+20e3}),cp=cpOf(missionOf('proov'),2),x=h.join('M1',cp),y=h.join('M2',cp)
  h.run(500);assert.equal(x.view.run,run);assert.equal(x.view.step,2);assert.equal(x.view.part,a.view.part,'the choice made before is kept');assert.ok(y.view.who.every(q=>q.in))
  assert.ok(h.run(300e3,()=>!!x.view?.result));for(const q of [x,y]){assert.equal(q.ends.length,1);assert.equal(q.ends[0].euros,120)};h.close();g.done()
})
test('left unfinished, one goes on from one\'s own checkpoint later',()=>{
  const g=world(),[a]=party(g,1);assert.ok(g.run(200e3,()=>a.view.step===2));a.ask({mission:{out:true}},400);assert.equal(a.view.result,'left');assert.equal(a.book.kept.proov,2,'B2418: told at once, not after a reload');g.run(M.show+500)
  put(a,missionOf('proov').start.x,missionOf('proov').start.z);a.ask({mission:{start:'proov'}},60e3);assert.equal(a.view.step,2);assert.ok(g.run(300e3,()=>!!a.view?.result));assert.equal(a.ends[0].euros,120);assert.deepEqual(a.book.kept,{});g.done()
})
test('nobody near for long: it stops, unpaid',()=>{
  const {g,a}=tiny(1,[[reach]]);put(a,3000,0);g.run(M.gone+60e3,()=>!!a.view?.result);assert.equal(a.view.result,'gone');assert.equal(a.ends.length,0);g.done()
})
test('only where it begins, only the first of the party, and none of those for trying out on a real server',()=>{
  const g=world({testState:false}),a=g.join('a',missionOf('proov').start);a.ask({mission:{start:'proov'}},400);assert.equal(a.errors.at(-1),'none');assert.equal(a.party,null)
  for(const id of ['toString','__proto__',5,null,{}])a.ask({mission:{start:id}},400);assert.ok(a.errors.every(e=>e==='none'));a.ask({mission:{test:{step:3}}},400);g.done()
  const def={id:'tiny',title:'t',line:'l',start:{x:0,z:0,label:'s'},pay:1,steps:[{id:'s',text:'t',do:[reach]}]},h=world({testState:false,missionOf:()=>def}),[b,c]=party(h,2,null,{x:50,z:0})
  b.ask({mission:{start:'tiny'}},400);assert.equal(b.errors.at(-1),'start');put(c,0,0);c.ask({mission:{start:'tiny'}},400);assert.equal(c.errors.at(-1),'lead');put(b,0,0);b.ask({mission:{start:'tiny'}},400);assert.ok(b.view.run);b.ask({mission:{test:{step:0,clear:true}}},400);h.done()
})
test('perks: small, four at most, one’s own, the largest and not the sum, none between players',()=>{
  for(const [id,q] of Object.entries(perks)){assert.ok(q.by>0&&q.by<=TOP,id);assert.ok(q.name&&q.text&&q.role&&q.what,id)}
  const t={a:{what:'x',by:.1},b:{what:'x',by:.15},c:{what:'y',by:.1},d:{what:'z',by:.1},e:{what:'z',by:.1}},all=Object.keys(t)
  assert.equal(factor(['a','b','c'],'x',0,0,t),1.15);assert.equal(factor(['a','b'],'q',0,0,t),1);assert.equal(factor(['b'],'x',5,10,t),1);assert.equal(most,4)
  assert.equal(choice(all,all,t),null);assert.deepEqual(choice(['a','c'],all,t),['a','c']);for(const l of [['a','a'],['f'],['toString'],'a',null])assert.equal(choice(l,[...all,'f','toString'],t),null);assert.equal(choice(['a'],['b'],t),null)
  const g=world(),a=g.join('a'),b=g.join('b');a.ask({perk:{wear:['soup']}});assert.deepEqual(a.book.worn,[]);assert.equal(gainOf(g.w,a.p,g.now),1)
  g.book.finish('u-a','r',missionOf('proov'),{done:true,first:true,euros:1},false,g.now);assert.equal(gainOf(g.w,a.p,g.now),1.15);a.ask({perk:{wear:[]}});assert.equal(gainOf(g.w,a.p,g.now),1);a.ask({perk:{wear:['soup']}});assert.equal(gainOf(g.w,a.p,g.now),1.15)
  harmed(g.w,b.p,a.p,g.now);assert.equal(gainOf(g.w,a.p,g.now+QUIET-1),1);assert.equal(gainOf(g.w,a.p,g.now+QUIET),1.15);g.done()
})
test('Salme supp: the server lets exactly so much more health come back',()=>{
  const up=gain=>{const h=healthKeeper({mode:'on',gain:()=>gain}),p={id:1,uid:'u',room:'city',x:0,y:0,z:0};h.hello(p,true,T0);h.report(p,40,0,T0);h.blow({id:2,x:0,y:0,z:0,a:0,room:'city'},p,'jab',T0);h.due(T0+2000);const hp=h.hp(p).hp;h.report(p,hp,0,T0+22000);h.report(p,hp+1/3*1.15*1,0,T0+23000);return h.counts.heals}
  assert.ok(up(1.15).regen>=1);let hurt=0;const h=healthKeeper({harmed:()=>hurt++}),a={id:1,room:'city',x:0,y:0,z:0},b={id:2,room:'city',x:1,y:0,z:0};h.shot(a,b,{hit:1,w:1,n:1},T0);assert.equal(hurt,1)
})
test('the jump to a checkpoint is granted once, there only',()=>{
  const l=leapGuard({}),g={},p=(x,z)=>({room:'city',x,y:0,z,ride:''});l.step(g,p(0,0),p(0,0),T0);g.mission={x:5000,z:0,until:T0+15e3}
  assert.equal(l.step(g,p(0,0),p(9000,0),T0+100),'held');assert.equal(l.step(g,p(0,0),p(5000,3),T0+200),'jump');assert.equal(l.counts.mission,1);assert.equal(l.step(g,p(5000,3),p(9000,0),T0+300),'held')
})
test('the tables are new ones only: the release before this one runs on the file',()=>{
  const g=world(),a=g.join('a');g.close();const db=new DatabaseSync(g.file),t=db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name)
  for(const n of ['money_once','mission_done','mission_runs','mission_has','mission_worn','mission_kept','party_saved','party_who'])assert.ok(t.includes(n),n)
  db.close();const h=world({path:g.file});assert.ok(h.join('a').cash()>0);h.close();rmSync(dirname(g.file),{recursive:true,force:true})
})
