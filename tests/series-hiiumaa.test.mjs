// B2394: „Valetuli“, the story of Hiiumaa: its kinds of work and its missions played by the server's own words.
import {wake,apart} from '../public/mission-wake.js'
import {cellar,clear,doors,doorAt,roomAt,roomOf,flee,place as cellarPlace,steps as roomSteps} from '../public/mission-cellar.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {world,party} from './mission-world.mjs'
import {missionOf} from '../public/missions.js'
import {pick} from '../dev/mission-bot.mjs'
import {alongWay,claimOf,beam,L,sail,steersBy,coastAt,aground,fromBay} from '../public/mission-isle.js'
import {lineOf,onLine} from '../public/mission-firm.js'
import {lineOf as said} from '../public/scene-rules.js'
import {mask,meant,sheets,pickOf} from '../public/mission-mask.js'
import {flock,flood,odd,sheepAt,washAt,W,F,BACK,backAt} from '../public/mission-flock.js'
import {gap} from '../public/crew-job-common.js'
import {rist,beds} from '../public/mission-rist.js'
import {lights,markOf,ofShore,stands} from '../public/mission-lights.js'
import {salvage,B,toSea,ofSea,floats,crest,until,swellOf,roundStones} from '../public/mission-sea.js'

const road=[[0,0],[0,-400],[300,-400],[300,-1500]]
const q=(who,ok,n)=>({who,ok,text:n+(ok?' on tõsi':' on vale'),end:n+' sai läbi'})
const quiz=(o={})=>({kind:'doubt',text:'t',ride:'Hiiluks',riders:['a','b'],way:road,to:{x:300,z:-1490,r:10},most:2,reach:900,claims:[{m:350,pool:[q('a',true,1),q('a',false,11)]},{m:800,pool:[q('b',false,2)]},{m:1300,pool:[q('b',true,3)]}],...o})
const tiny=(n,d)=>{const def={id:'tiny',title:'t',line:'l',side:'x',start:{x:0,z:0,label:'s'},pay:100,folk:{a:{name:'A'},b:{name:'B'}},steps:[{id:'s',text:'t',do:[d]}]},g=world({missionOf:id=>id==='tiny'?def:null}),all=party(g,n,'tiny',def.start);return {g,all,a:all[0],d}}

test('how far along the road one is, also beside it; nowhere near is no answer',()=>{
  assert.equal(alongWay(road,{x:5,z:-100}),100);assert.equal(alongWay(road,{x:100,z:-395},400),500);assert.equal(alongWay(road,{x:-400,z:-100}),null)
  assert.equal(lineOf(road).l,1800);assert.equal(onLine(road,700,{}).x,300)
})
test('what one believes is counted when the place is passed, not before',()=>{
  const {g,a}=tiny(1,quiz());a.bot=false;a.p.ride='Hiiluks';a.p.speed=16
  const to=z=>{for(let k=0;k<400&&a.p.z>z;k++){a.p.z-=4;g.run(250)}}
  to(-100);assert.equal(a.view.s.open,false,'too far away');to(-200);assert.equal(a.view.s.open,true);assert.ok(a.view.talk.some(t=>String(t.n).startsWith('claims:0')))
  const d=a.view,ok=claimOf(quiz(),a.view.s).ok,say=i=>a.ask({mission:{act:{run:d.run,step:0,part:0,do:'say',i,k:0}}},100)
  say(ok?1:0);say(ok?0:1);for(const i of [2,'0',null])say(i);assert.equal(a.view.s.good,0,'not told yet')
  to(-364);assert.deepEqual([a.view.s.good,a.view.s.bad,a.view.s.was.right],[1,0,true],'the last word counts');assert.ok(a.view.talk.some(t=>String(t.n).endsWith(':end')))
  say(0);assert.equal(a.view.s.good,1,'over is over');g.done()
})
test('the most voices win, the driver decides between equals; to say nothing is wrong too',()=>{
  const {g,all}=tiny(2,quiz());for(const q of all){q.bot=false;q.p.ride='Hiiluks';q.p.speed=14}all[1].p.ride='';all[1].p.seat={id:1}
  for(let k=0;k<55;k++){for(const q of all)q.p.z-=4;g.run(250)}
  const s=all[0].view.s,ok=claimOf(quiz(),s).ok;assert.ok(s.open)
  all[1].ask({mission:{act:{run:all[0].view.run,step:0,part:0,do:'say',i:ok?1:0,k:0}}},100);all[0].ask({mission:{act:{run:all[0].view.run,step:0,part:0,do:'say',i:ok?0:1,k:0}}},100)
  for(let k=0;k<45;k++){for(const q of all)q.p.z-=4;g.run(250)}assert.equal(all[0].view.s.good,1);g.done()
})
test('wrong too often: it goes on from there, a little milder, and the claims passed do not come back',()=>{
  const {g,a}=tiny(1,quiz());pick.doubt=true
  try{assert.ok(g.run(200e3,()=>a.view?.try===1&&!!a.view.s&&!a.view.again));assert.equal(a.view.s.k,2);assert.equal(a.view.s.most,3);assert.ok(a.p.z<-500||a.p.x>100,'the truck stays where it is')}finally{delete pick.doubt}
  assert.ok(g.run(200e3,()=>a.view?.result==='won'));g.done()
})
test('every line of a claim is found by its number',()=>{const def={steps:[{do:[quiz()]}]};assert.equal(said(def,{i:0,k:0,n:'claims:1:0'}).text,'2 on vale');assert.equal(said(def,{i:0,k:0,n:'claims:1:0:end'}).text,'2 sai läbi');assert.equal(said(def,{i:0,k:0,n:'claims:9:0'}),null)})

for(const [name,n,tee] of [['alone, by the road',1,'ei'],['alone, by the short cut',1,'usun'],['by three',3,'ei'],['by six',6,'usun']])test('„Hiidlase eksam“ '+name,()=>{
  pick.tee=tee;const g=world({pace:0});g.pace=4.7;const all=party(g,n,'eksam'),seen=new Set(),t=g.now;for(const q of all)q.hurt=false
  try{
    assert.ok(g.run(30*60e3,()=>{const v=all[0].view;if(v)seen.add(missionOf('eksam').steps[v.step].id);return !!v?.result}),'stuck at '+[...seen]+' '+JSON.stringify(all[0].view?.s))
    assert.equal(all[0].view.result,'won');assert.equal(seen.has('raba'),tee==='usun');assert.equal(all[0].view.chose.tee,tee)
    const min=(g.now-t)/60e3;if(process.env.SAY)console.log('eksam',name,min.toFixed(1)+' min');assert.ok(min>5&&min<16,min)
  }finally{delete pick.tee;g.done()}
})

const sea=missionOf('tuli').steps.find(s=>s.id==='vale').do[0],here={m:1,x:sea.lamp.x,z:sea.lamp.z,y:88,near:true,up:true,room:'city'}
test('a ship follows the light ahead of it, slowly; without one it goes its own way, and a false one draws it in',()=>{
  const run=(aim,fire,secs=20)=>{const o={u:-400,v:420,h:Math.PI/2};for(let t=0;t<secs;t+=.25)sail(o,aim&&{u:o.u+aim[0],v:o.v+aim[1]},fire,.25);return o}
  assert.ok(run([90,90]).v>run(null).v+60);assert.ok(run([90,-90]).v<run(null).v-60);assert.ok(run(null,[-40,5]).v<run(null).v-60)
  assert.ok(run([90,60],[-40,5]).v<run([90,60]).v-20,'the false light pulls also at who follows the true one')
  const o={u:0,v:0,h:0,w:0};sail(o,{u:100,v:0},null,.25);assert.ok(Math.abs(o.h)<.05,'a ship has weight')
  assert.equal(steersBy({u:0,v:0,h:0},{u:0,v:-200},null),0,'behind it nobody sees the light');assert.equal(steersBy({u:0,v:0,h:0},{u:0,v:500},[1,1]),2,'too far')
})
test('the lamp is taken at the top only, turns no faster than it can, and is let go of by who climbs down',()=>{
  const s=beam.begin(sea,{now:0});assert.equal(beam.act(s,sea,{...here,y:61},{do:'take'},0),'far');assert.equal(beam.act(s,sea,here,{do:'take'},0),'ok');assert.equal(beam.act(s,sea,{...here,m:2},{do:'take'},0),'taken')
  const was={...s.aim};beam.act(s,sea,here,{do:'aim',i:600,k:400},500);assert.ok(Math.hypot(s.aim.u-was.u,s.aim.v-was.v)<=L.fast*.5+1);beam.act(s,sea,{...here,m:2},{do:'aim',i:0,k:0},900);for(const i of [NaN,'1',null])beam.act(s,sea,here,{do:'aim',i,k:0},900);assert.ok(Number.isFinite(s.aim.u)&&s.aim.u<was.u+L.fast)
  beam.tick(s,sea,[{...here,y:70}],1000,.25);assert.equal(s.by,0)
})
test('the light on the false one chases it off; on the shore it is put out by hand; two can part and come back',()=>{
  const s=beam.begin(sea,{now:0}),two={...here,m:2,x:sea.foot.x,z:sea.foot.z,y:60};beam.act(s,sea,here,{do:'take'},0)
  const f=s.at;s.aim={u:sea.fire[f][0],v:sea.fire[f][1]};let t=100;for(;t<2500&&s.out<=t;t+=250)beam.tick(s,sea,[here],t,.25);assert.ok(s.out>t&&s.at!==f)
  assert.equal(beam.act(s,sea,two,{do:'down'},t),'none','alone nobody leaves the lamp');beam.tick(s,sea,[here,two],t,.25);assert.equal(beam.act(s,sea,two,{do:'down'},t),'ok')
  assert.deepEqual(beam.tick(s,sea,[here,two],t,.25).bring,[{m:2,to:sea.shore}]);const now=s.out+1,p=fromBay(sea,...sea.fire[s.at]);assert.equal(beam.act(s,sea,{...two,...sea.lamp},{do:'douse'},now),'far')
  assert.equal(beam.act(s,sea,{...two,...p},{do:'douse'},now),'ok');assert.ok(s.out>=now+L.doused);assert.equal(beam.act(s,sea,{...two,...p},{do:'up'},now),'ok')
})
test('every place of the false light is on dry land within reach, and every ship begins in deep water',()=>{
  for(const [u,v] of sea.fire)assert.ok(v<coastAt(sea,u)-4,u+' '+v);for(const [u,v] of L.start)assert.equal(aground(sea,{u,v}),false)
  for(const [u,v] of sea.way)assert.equal(aground(sea,{u,v}),false,'the safe way '+u)
})
for(const n of [1,2,6])test('„Tuli vales kohas“ by '+n,()=>{
  const g=world();g.pace=4.7;const all=party(g,n,null,missionOf('tuli').start)
  try{
    all[0].ask({mission:{start:'tuli'}},400);assert.ok(all[0].view,JSON.stringify(all[0].errors))
    const seen=new Set(),t=g.now;let down=0,out=0
    assert.ok(g.run(30*60e3,()=>{const v=all[0].view;if(v)seen.add(missionOf('tuli').steps[v.step].id+'/'+v.try);if(v?.s?.away)down++;out=Math.max(out,v?.s?.out||0);return !!v?.result}),'stuck at '+[...seen]+' '+JSON.stringify(all[0].view?.s))
    const min=(g.now-t)/60e3;if(process.env.SAY)console.log('tuli',n,min.toFixed(1)+' min',[...seen].join(' '));assert.equal(all[0].view.result,'won');assert.ok(min>5&&min<16,min);assert.equal(down>0,n>1,'somebody was on the shore')
  }finally{g.done()}
})
test('a lamp held wrong: the ship runs aground, and it begins again with that ship, milder',()=>{
  const g=world(),[a]=party(g,1,null,missionOf('tuli').start);a.ask({mission:{start:'tuli'}},400);pick.beam='wrong'
  try{assert.ok(g.run(600e3,()=>a.view?.try===2&&!a.view.again&&!!a.view.s));assert.ok(a.view.s.ease>0);assert.ok(a.view.s.by,'the lamp stays in the hand')}finally{delete pick.beam}
  assert.ok(g.run(900e3,()=>a.view?.result==='won'));g.done()
})

const first=missionOf('kaup').steps.find(s=>s.id==='paku').do[0],crates=missionOf('kaup').steps.find(s=>s.id==='kastid').do[0]
test('at sea: a place goes to metres along and out and back; the crest comes in from the sea',()=>{
  const q=ofSea(crates,30,70),[u,v]=toSea(crates,q.x,q.z);assert.ok(Math.abs(u-30)<.01&&Math.abs(v-70)<.01)
  const now=5e6,ms=until(60,now);assert.ok(ms>=0&&ms<=B.period&&crest(60,now+ms)>.99);assert.ok(until(50,now+ms)>until(60,now+ms),'nearer to the sand it is later')
  assert.ok(swellOf(crates,0,60,now+ms)>.8);assert.equal(swellOf(crates,0,60,now+ms+B.period/2),0)
  for(const [a,b] of [[[-46,20],[-46,90]],[[24,30],[24,100]]]){const [x,y]=roundStones(a,b,crates.stones);assert.ok(Math.abs(x-a[0])>6,'round the stone');assert.ok(y>a[1])}
})
test('the hook holds only on the wave, only from a boat, and one crate at a time; a stone shakes it loose',()=>{
  const s=salvage.begin(crates,{players:1,now:0}),near=(i,t)=>{const [u,v]=floats(s.c[i],i,t);return {m:1,...ofSea(crates,u+2,v),boat:'rib',up:true,near:true,room:'city'}}
  let t=60e3;t+=until(s.c[0][3],t);assert.equal(salvage.act(s,crates,{...near(0,t),boat:undefined},{do:'hook',i:0},t),'foot')
  assert.equal(salvage.act(s,crates,near(0,t+3300),{do:'hook',i:0},t+3300),'none','in the trough');assert.equal(salvage.act(s,crates,near(0,t),{do:'hook',i:0},t),'ok');assert.equal(salvage.act(s,crates,near(1,t),{do:'hook',i:1},t),'none')
  const [x,y]=crates.stones[1],on={...near(0,t),...ofSea(crates,x+5,y)};salvage.tick(s,{...crates,rivals:0},[on],t,.25,{});assert.equal(s.c[0][0],0);assert.ok(s.hit[1]>t)
  const [u,v]=floats(s.c[0],0,t);assert.ok(Math.hypot(u-x,v-y)>crates.stones[1][2]+5,'not on the stone')
})
test('a fast boat close by shakes their crate loose; who leaves the boat lets go',()=>{
  const s=salvage.begin(crates,{players:1,now:0}),said=[];s.c[2][0]=-1;Object.assign(s.riv[0],{u:-60,v:80,wait:0});let t=1e3
  const at=(u,v)=>({m:1,...ofSea(crates,u,v),boat:'rib',up:true,room:'city'}),env={quip:k=>said.push(k)}
  salvage.tick(s,crates,[at(-70,84)],t,.25,env);salvage.tick(s,crates,[at(-67,84)],t+=250,.25,env);assert.equal(s.c[2][0],0);assert.ok(said.includes('wake'))
  s.c[1][0]=1;salvage.tick(s,crates,[{...at(0,40),boat:undefined}],t+=250,.25,env);assert.equal(s.c[1][0],0)
})
for(const n of [1,3,6])test('„Uppunud kaup“ by '+n,()=>{
  const g=world();g.pace=4.7;const all=party(g,n,null,missionOf('kaup').start),t=g.now,seen=new Set();for(const q of all)q.hurt=false
  try{
    all[0].ask({mission:{start:'kaup'}},400);assert.ok(all[0].view,JSON.stringify(all[0].errors));let last='',log=[]
    assert.ok(g.run(30*60e3,()=>{const v=all[0].view;if(v){const k=missionOf('kaup').steps[v.step].id+'/'+v.try;if(k!==last){last=k;log.push(k+' '+((g.now-t)/60e3).toFixed(1))}if(v.s?.kand)log.kand=v.s.kand}return !!v?.result}),'stuck '+log+JSON.stringify(all[0].view?.s))
    const min=(g.now-t)/60e3;if(process.env.SAY)console.log('kaup',n,min.toFixed(1)+' min',log.join(', '),'kand',log.kand);assert.equal(all[0].view.result,'won');assert.ok(min>4&&min<16,min)
  }finally{g.done()}
})
test('whoever hooks beside the wave loses the crates to Kand, and the next try is milder',()=>{
  const g=world(),[a]=party(g,1,null,missionOf('kaup').start);a.ask({mission:{start:'kaup'}},400)
  try{a.ask({mission:{test:{step:2}}},500);a.ask({mission:{test:{free:true}}},100);pick.salvage='late';assert.ok(g.run(14*60e3,()=>!!a.view?.again),JSON.stringify(a.view));assert.match(a.view.why,/Kand/);assert.ok(g.run(20e3,()=>a.view.try===1&&!a.view.again&&a.view.s.c.length>0))}finally{delete pick.salvage;g.done()}
})

const herd=missionOf('lambad').steps.find(s=>s.id==='kari').do[0],tide=missionOf('lambad').steps.find(s=>s.id==='vesi').do[0]
test('a sheep among sheep is nobody; two legs, alone or restless are seen',()=>{
  assert.equal(odd({v:0,far:2,going:false}),0);assert.equal(odd({v:2.2,far:2,going:true}),0,'it goes when they go');assert.ok(odd({v:2.2,far:2,going:false})>0);assert.ok(odd({v:0,far:12,going:false})>.5);assert.ok(odd({v:6,far:2,going:true})>1)
  for(const now of [0,5e6,9e7])for(let i=0;i<herd.n;i++)assert.ok(gap(sheepAt({x:0,z:0},i,now),{x:0,z:0})<7)
})
test('the ram goes to hay, and the flock after him; otherwise where he likes',()=>{
  const s=flock.begin(herd,{players:1,now:0}),me={m:1,x:herd.herd.x+3,z:herd.herd.z,y:0,near:true,up:true,room:'city'};let t=0
  assert.equal(flock.act(s,herd,me,{do:'hay',i:me.x+9,k:me.z},t,{}),'ok');assert.equal(flock.act(s,herd,me,{do:'hay'},t,{}),'none','one at a time');assert.equal(flock.act(s,herd,me,{do:'hay',i:1,k:1},t+1e5,{}),'none')
  for(;t<8e3;t+=250)flock.tick(s,herd,[me],t,.25,{});assert.ok(gap(s.ram,{x:me.x+9,z:me.z})<2.5);assert.ok(gap(s.mid,s.ram)<5);for(;t<60e3;t+=250)flock.tick(s,herd,[me],t,.25,{});assert.ok(gap(s.ram,{x:me.x+9,z:me.z})>4)
})
test('a wash is announced, runs and goes; the sea behind is slower than a runner',()=>{
  const w=tide.washes[0];let on=0;for(let t=0;t<W.period;t+=100)if(washAt(w,t).on)on+=100;assert.ok(Math.abs(on-W.on)<=100);assert.ok(tide.speed<6.5)
  for(const w of tide.washes)assert.ok(w.m+w.w/2+10<lineOf(tide.line).l)
})
for(const n of [1,3,6])test('„Lambanahas“ by '+n,()=>{
  const g=world();const all=party(g,n,null,missionOf('lambad').start),t=g.now,log=[];for(const q of all)q.hurt=false
  try{
    all[0].ask({mission:{start:'lambad'}},400);assert.ok(all[0].view,JSON.stringify(all[0].errors));let last='',caught=0,wet=0
    assert.ok(g.run(30*60e3,()=>{const v=all[0].view;if(v){const k=missionOf('lambad').steps[v.step].id+'/'+v.try;if(k!==last){last=k;log.push(k+' '+((g.now-t)/60e3).toFixed(1))}caught=Math.max(caught,v.s?.caught||0);wet=Math.max(wet,v.s?.wet||0)}return !!v?.result}),'stuck '+log+JSON.stringify(all[0].view?.s)+JSON.stringify([...all[0].cast]))
    const min=(g.now-t)/60e3;if(process.env.SAY)console.log('lambad',n,min.toFixed(1)+' min',log.join(', '),'caught',caught,'wet',wet);assert.equal(all[0].view.result,'won');assert.ok(min>4&&min<16,min)
  }finally{g.done()}
})
for(const [step,k,why] of [[1,{flock:'run'},/Kolm korda/],[2,{flood:'blind'},/Meri/]])test('lost: '+Object.values(k),()=>{
  const g=world(),[a]=party(g,1,null,missionOf('lambad').start);g.pace=4.7;a.ask({mission:{start:'lambad'}},400)
  try{a.ask({mission:{test:{step}}},500);a.ask({mission:{test:{free:true}}},100);const cp=missionOf('lambad').steps[step].cp;Object.assign(a.p,{x:cp.x,z:cp.z});Object.assign(pick,k);if(step===2)g.pace=5
    assert.ok(g.run(12*60e3,()=>!!a.view?.again),JSON.stringify(a.view?.s));assert.match(a.view.why,why);assert.ok(g.run(20e3,()=>a.view.try===1&&!a.view.again&&!!a.view.s))}finally{for(const i in k)delete pick[i];g.done()}
})

const dinner=missionOf('linad').steps.find(s=>s.id==='laud').do[0],park=missionOf('linad').steps.find(s=>s.id==='park').do[0]
test('another two in every game; what the lantern shows is told, never who it is',()=>{
  const all=new Set();for(let i=0;i<400;i++){const l=pickOf(12,2,i*7919);assert.equal(new Set(l).size,2);for(const k of l)all.add(k)}assert.equal(all.size,12)
  const s=mask.begin(dinner,{now:5e6}),i=s.two[0],g=dinner.guests[i],me={m:1,x:g.x,z:g.z,near:true,up:true,room:'city'},said=[],env={line:n=>said.push(n),quip:n=>said.push(n)}
  assert.ok(!JSON.stringify(mask.view(s)).includes('two'));assert.equal(mask.act(s,dinner,me,{do:'lift',i},0),'none','first the tale');assert.equal(mask.act(s,dinner,me,{do:'blame',i},0),'none')
  assert.equal(mask.act(s,dinner,me,{do:'talk',i},0),'ok');mask.tick(s,dinner,[me],0,.25,env);assert.equal(mask.act(s,dinner,me,{do:'lift',i},100),'taken');assert.equal(mask.act(s,dinner,me,{do:'lift',i},9e3),'ok');mask.tick(s,dinner,[me],9e3,.25,env)
  assert.deepEqual(said,['guests:'+i+':tale','guests:'+i+':slips']);mask.act(s,dinner,me,{do:'blame',i},2e4);mask.tick(s,dinner,[me],2e4,.25,env);assert.equal(s.out[i],2);assert.equal(s.bad,0)
  for(const g of dinner.guests)for(const k of ['tale','fits','slips'])assert.ok(g[k].text.length<=110,g[k].text)
})
test('a sheet under a light hangs still, and goes when nobody looks; it takes two pulls',()=>{
  const s=sheets.begin(park,{now:0}),r=s.r[0],me={m:1,x:r.x,z:r.z+10,a:0,near:true,up:true,room:'city'};let t=0
  for(;t<8e3;t+=250)sheets.tick(s,park,[me],t,.25,{});assert.ok(gap(r,park.from[0])<.01);assert.ok(gap(s.r[1],park.from[1])>3)
  me.x=r.x;me.z=r.z+2;assert.equal(sheets.act(s,park,me,{do:'pull',i:0},t,{}),'ok');assert.equal(sheets.act(s,park,me,{do:'pull',i:0},t,{}),'none');for(let n=0;n<60&&r.to;n++)sheets.tick(s,park,[me],t+=250,.25,{})
  assert.ok(!r.to);Object.assign(me,{x:r.x,z:r.z+2});assert.equal(sheets.act(s,park,me,{do:'pull',i:0},t,{}),'ok');assert.ok(r.held)
})
for(const n of [1,3,6])test('„Õhtusöök“ by '+n,()=>{
  const g=world(),all=party(g,n,null,missionOf('linad').start),t=g.now,log=[];for(const q of all)q.hurt=false
  try{
    all[0].ask({mission:{start:'linad'}},400);assert.ok(all[0].view,JSON.stringify(all[0].errors));let last=''
    assert.ok(g.run(30*60e3,()=>{const v=all[0].view;if(v){const k=missionOf('linad').steps[v.step].id+'/'+v.try;if(k!==last){last=k;log.push(k+' '+((g.now-t)/60e3).toFixed(1))}}return !!v?.result}),'stuck '+log+JSON.stringify(all[0].view?.s)+JSON.stringify([...all[0].cast]))
    const min=(g.now-t)/60e3;if(process.env.SAY)console.log('linad',n,min.toFixed(1)+' min',log.join(', '));assert.equal(all[0].view.result,'won');assert.ok(min>1.2&&min<16,min)
  }finally{g.done()}
})
for(const [step,k,why] of [[1,{mask:'first'},/Kolm külalist/],[2,{sheets:'idle'},/väravani/]])test('lost: '+Object.keys(k)+' '+Object.values(k),()=>{
  const g=world(),[a]=party(g,1,null,missionOf('linad').start);a.ask({mission:{start:'linad'}},400)
  try{a.ask({mission:{test:{step}}},500);a.ask({mission:{test:{free:true}}},100);const cp=missionOf('linad').steps[step].cp;Object.assign(a.p,{x:cp.x,z:cp.z});Object.assign(pick,k)
    assert.ok(g.run(12*60e3,()=>!!a.view?.again),JSON.stringify(a.view?.s));assert.match(a.view.why,why);assert.ok(g.run(20e3,()=>a.view.try===1&&!a.view.again&&!!a.view.s))}finally{for(const i in k)delete pick[i];g.done()}
})

test('a cross of one\'s own each; who does not want to holds nobody up for long',()=>{
  assert.equal(beds.length,6);const d={kind:'rist',text:'t'},at=m=>({m,...beds[m-1],near:true,up:true,room:'city'}),all=[at(1),at(2)]
  let s=rist.begin(d,{});assert.equal(rist.act(s,d,{...all[0],x:0},{do:'set'},0),'far');assert.equal(rist.act(s,d,all[0],{do:'take'},0),'ok');assert.equal(rist.act(s,d,all[0],{do:'take'},0),'none')
  assert.equal(rist.act(s,d,all[0],{do:'set'},1e3),'ok');assert.deepEqual(rist.view(s),{took:[],set:[1]});assert.ok(!rist.tick(s,d,all,2e3,.25,{}).done);assert.ok(rist.tick(s,d,all,92e3,.25,{}).done)
  assert.equal(rist.act(s,d,all[1],{do:'set'},3e3),'ok');assert.ok(rist.tick(s,d,all,4e3,.25,{}).done);assert.ok(rist.left(s,d,all[1]));s=rist.begin(d,{});assert.ok(!rist.tick(s,d,all,9e5,.25,{}).done,'no clock')
})
for(const n of [1,3,6])test('„Ristimägi“ by '+n,()=>{
  const g=world(),all=party(g,n,null,missionOf('ristid').start),t=g.now,log=[]
  try{
    all[0].ask({mission:{start:'ristid'}},400);assert.ok(all[0].view,JSON.stringify(all[0].errors));let last=''
    assert.ok(g.run(30*60e3,()=>{const v=all[0].view;if(v){const k=missionOf('ristid').steps[v.step].id+'/'+v.try;if(k!==last){last=k;log.push(k+' '+((g.now-t)/60e3).toFixed(1))}}return !!v?.result}),'stuck '+log+JSON.stringify(all[0].view?.s))
    const min=(g.now-t)/60e3;if(process.env.SAY)console.log('ristid',n,min.toFixed(1)+' min',log.join(', '));assert.equal(all[0].view.result,'won');assert.ok(min>1&&min<12,min)
  }finally{g.done()}
})
test('who is caught is put down near the flock, where no guard sees them; else at the edge',()=>{
  const s=flock.begin(herd,{now:0}),far=q=>s.men.every(g=>gap(g,q)>F.range);for(const [x,z] of herd.pens.map(q=>[q.x,q.z])){Object.assign(s.ram,{x,z});const q=backAt(s,herd);assert.ok(far(q),x+' '+z);assert.ok(gap(q,s.ram)>=Math.min(BACK,gap(herd.edge,s.ram))-.01);assert.ok(gap(q,herd.edge)<=gap(herd.edge,s.ram))}
  for(const g of s.men)Object.assign(g,{x:s.ram.x,z:s.ram.z});const q=backAt(s,herd);assert.ok(far(q)||gap(q,herd.edge)<.01)
})

// ---- cellar.
const dark=missionOf('linad').steps.find(s=>s.id==='kelder').do[0]
test('cellar: every room has a way to every other, and a corner or two when the doors are shut',()=>{
  assert.deepEqual(cellar.faults(dark),[]);const open=doors.map(()=>false)
  for(let i=0;i<15;i++){assert.ok(roomSteps([i],open).every(Number.isFinite),i);assert.equal(roomOf(dark,cellarPlace(dark,...roomAt(i))),i)}
  assert.equal(roomOf(dark,{x:dark.at.x+60,z:dark.at.z}),-1)
  const shut=doors.map(q=>q.includes(14));assert.equal(flee(14,[13],shut),-1);assert.notEqual(flee(14,[13],open),13)
})
test('cellar: a grip only from near by, two he gets out of and the doors fly open, the third holds; the time runs out',()=>{
  const s=cellar.begin(dark,{players:1,now:0}),r=s.r[0],q={m:1,room:'city',up:true,near:true,...cellarPlace(dark,r.u,r.v)}
  assert.equal(s.r.length,1);assert.deepEqual([2,3,6].map(players=>cellar.begin(dark,{players,now:0}).r.length),[2,3,3])
  const k=doors.findIndex(d=>d.includes(r.room)),by={...q,...cellarPlace(dark,...doorAt(k))};assert.equal(cellar.act(s,dark,by,{do:'door',i:k},1),'ok');assert.ok(s.shut[k]);assert.equal(cellar.act(s,dark,{...q,x:q.x+30},{do:'door',i:k},1),'far')
  assert.equal(cellar.act(s,dark,{...q,x:q.x+9},{do:'grab',i:0},10),'far');assert.equal(cellar.act(s,dark,q,{do:'grab',i:0},10),'ok');assert.ok(!s.shut.some(Boolean));assert.equal(cellar.act(s,dark,q,{do:'grab',i:0},20),'none')
  let t=10;const on=()=>{Object.assign(q,cellarPlace(dark,r.u,r.v))};for(let i=0;i<40;i++)cellar.tick(s,dark,[],t+=100,.1,{})
  for(let n=2;n<4;n++){t=Math.max(t,r.slip+1);on();assert.equal(cellar.act(s,dark,q,{do:'grab',i:0},t),'ok')}
  assert.ok(cellar.tick(s,dark,[q],t+100,.1,{}).done)
  const late=cellar.begin(dark,{players:1,now:0});assert.ok(cellar.tick(late,dark,[],dark.secs*1000+1,.1,{}).lost)
})
test('cellar: whoever stands above it in the court is led down to where one begins, and only then',()=>{
  const s=cellar.begin(dark,{players:1,now:0}),out={m:1,room:'city',up:true,near:true,...cellarPlace(dark,0,30)};let t=0,led=null
  for(let i=0;i<60&&!led;i++)led=cellar.tick(s,dark,[out],t+=100,.1,{}).bring?.[0]
  assert.ok(t>3000);assert.equal(led.m,1);assert.equal(roomOf(dark,led.to),10)
  for(let i=0;i<60;i++)assert.ok(!cellar.tick(s,dark,[{...out,...led.to}],t+=100,.1,{}).bring?.length)
})
test('cellar: a door that shuts moves whoever stands in it to their own side',()=>{
  doors.forEach((_,k)=>{for(const off of [-.2,.1]){
    const [u,v]=doorAt(k),x=doors[k][1]-doors[k][0]===1,q=cellarPlace(dark,u+(x?off:.3),v+(x?.3:off)),to=clear(dark,k,q)
    assert.ok(to);assert.ok(Math.abs(Math.hypot(to.x-q.x,to.z-q.z)-(.5-Math.abs(off)))<1e-6);assert.equal(clear(dark,k,to),null);assert.equal(roomOf(dark,to),roomOf(dark,q))
  }})
})
test('the ferry shows its side and sails on over deep water; what was won at sea stays won',()=>{
  const d=missionOf('saar').steps.find(s=>s.id==='tuled').do[0],s=lights.begin(d,{players:1,now:0});s.lit.fill(1);let t=0,r={},low=1e9;for(;!r.done&&t<2e5;){r=lights.tick(s,d,[],t+=100,.1,{});low=Math.min(low,s.v)}
  assert.ok(r.done&&t<7e4,String(t));assert.ok(Math.abs(s.h)>1.5,'broadside');assert.ok(low>60,String(low))
  const w=missionOf('saar').steps.find(s=>s.id==='paat').do[0],o=wake.begin(w,{players:1,now:0});o.n=2;o.f.sp=1;const out=wake.tick(o,w,[],o.until+1,.1,{});assert.ok(out.lost);assert.equal(wake.begin(w,{players:1,now:0,kept:out.keep}).n,2);assert.equal(wake.begin(w,{players:1,now:0}).n,0)
})
test('two boats never lie in one another: astern, ahead, beside and crosswise',()=>{
  const q={x:0,z:0,a:.7};for(const a of [.7,2.3,-.9])for(let i=0;i<24;i++)for(const r of [.5,2,3.5,5]){
    const o={x:Math.sin(i*.26)*r,z:Math.cos(i*.26)*r,a};for(let n=0;n<8;n++){const [x,z]=apart(o,q);o.x+=x;o.z+=z}
    assert.ok(Math.hypot(...apart(o,q))<.05,[a,i,r]+'')
  }
  assert.deepEqual(apart({x:6.3*-Math.sin(.7),z:6.3*-Math.cos(.7),a:.7},q).map(v=>Math.abs(Math.round(v))),[0,0]);assert.ok(Math.hypot(...apart({x:5*-Math.sin(.7),z:5*-Math.cos(.7),a:.7},q))>1)
})
test('cellar: what he was robbed of in the first try he does not get back in the second',()=>{
  const d=missionOf('linad').steps.find(s=>s.id==='kelder').do[0],s=cellar.begin(d,{players:1,now:0});s.r[0].got=2;const o=cellar.tick(s,d,[],s.until+1,.1,{})
  assert.ok(o.lost);const n=cellar.begin(d,{players:1,now:0,kept:o.keep,ease:1});assert.equal(n.r[0].got,2);assert.equal(cellar.begin(d,{players:2,now:0,kept:{got:[3]}}).r[0].got,2)
})
// A slow hand: 4 m/s, a thought every 1.2 s, no door ever shut, straight after the boy of their number.
function clumsy(d,n,ease,kept,now){
  const s=cellar.begin(d,{players:n,now,ease,kept}),far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),men=Array.from({length:n},(_,i)=>({m:i+1,up:true,near:true,room:'city',...cellarPlace(d,...roomAt(10)),think:now+i*100}))
  for(;;){
    now+=100;const out=cellar.tick(s,d,men,now,.1,{});if(out.done||out.lost)return out
    for(const q of men){
      if(now>=q.think){
        q.think=now+1200;let i=(q.m-1)%s.r.length;if(s.r[i].got>=3)i=s.r.findIndex(r=>r.got<3);if(i<0)break
        const r=s.r[i],f=cellarPlace(d,r.u,r.v),here=roomOf(d,q),there=roomOf(d,f);q.to=null
        if(far(q,f)<2.2&&now>r.slip)cellar.act(s,d,q,{do:'grab',i},now,{})
        else if(here===there)q.to=f
        else{
          const l=roomSteps([there],s.shut,2),e=doors.map(([a,b],k)=>({k,n:a===here?b:b===here?a:-1})).filter(o=>o.n>=0).sort((a,b)=>l[a.n]-l[b.n])[0],at=cellarPlace(d,...doorAt(e.k))
          if(s.shut[e.k]&&far(q,at)<2)cellar.act(s,d,q,{do:'door',i:e.k},now,{});else q.to=far(q,at)<.9?cellarPlace(d,...roomAt(e.n)):at
        }
      }
      if(q.to){const k=Math.min(1,.4/(far(q,q.to)||1));q.x+=(q.to.x-q.x)*k;q.z+=(q.to.z-q.z)*k}
    }
  }
}
test('cellar: each lost try gives more time, and who is slow and shuts no door wins the third at the latest',()=>{
  const d=missionOf('linad').steps.find(s=>s.id==='kelder').do[0];assert.deepEqual([0,1,2,4,9].map(ease=>cellar.begin(d,{players:1,now:0,ease}).until/1000/d.secs),[1,1.25,1.5,2,2])
  for(const n of [1,2,3,6])for(let g=0;g<4;g++){let out={},k=0,kept;for(;k<3&&!out.done;k++){out=clumsy(d,n,k,kept,1e6+g*7919);kept=out.keep}assert.ok(out.done,n+' players, '+k+' tries')}
})
test('mask: E means the nearest not looked at yet; whoever was is blamed when none of those is in reach',()=>{
  const d={guests:[{x:0},{x:1},{x:9}]},s={out:[0,0,0],seen:[true,false,false]},from=x=>(l,r)=>{let b=-1;l.forEach((q,i)=>{if(q&&Math.abs(q.x-x)<=r){r=Math.abs(q.x-x);b=i}});return b}
  assert.equal(meant(s,d,from(0)),1);s.seen[1]=true;assert.equal(meant(s,d,from(0)),0);assert.equal(meant(s,d,from(9)),2);s.out[0]=1;assert.equal(meant(s,d,from(0)),1);assert.equal(meant(s,d,from(30)),-1)
})
test('lights: what stands lit is lit when the ferry tries again; the distance is counted down for the players',()=>{
  const d=missionOf('saar').steps.find(s=>s.id==='tuled').do[0],s=lights.begin(d,{players:1,now:0}),q={m:1,up:true,ride:'Tractor',speed:0,...markOf(d,0)};let t=0,out={},told=0
  for(let i=0;i<20;i++)lights.tick(s,d,[q],t+=100,.1,{})
  assert.deepEqual(s.lit,[1,0,0]);for(let i=0;i<9000&&!out.lost;i++){out=lights.tick(s,d,[],t+=100,.1,{});if(out.news)told++}
  assert.ok(out.lost);assert.ok(told>30,told);assert.deepEqual(lights.begin(d,{players:1,now:t,ease:1,kept:out.keep}).lit,[1,0,0])
})
test('cellar: he runs through open doors only, and kicks a shut one open when nobody comes',()=>{
  const s=cellar.begin(dark,{players:1,now:0}),r=s.r[0],walls=[];let t=0
  for(const k of doors.keys())if(doors[k].includes(r.room))s.shut[k]=true
  const q={m:1,room:'city',up:true,near:true,...cellarPlace(dark,...roomAt(doors.find(d=>d.includes(r.room)).find(i=>i!==r.room)))};let kicks=0
  for(let i=0;i<60;i++){const was=[r.u,r.v],room=r.room;cellar.tick(s,dark,[q],t+=100,.1,{quip:k=>{if(k==='kick')kicks++}});if(r.room!==room)walls.push(doors.some((d,k)=>d.includes(room)&&d.includes(r.room)&&!s.shut[k]));assert.ok(Math.hypot(r.u-was[0],r.v-was[1])<1.2)}
  assert.ok(kicks>0);assert.ok(walls.length>0&&walls.every(Boolean))
})
// ---- wake.
const flight=missionOf('saar').steps.find(s=>s.id==='paat').do[0]
test('wake: it waits for the first boat; three times beside it and its engine stops, all are put ashore',()=>{
  assert.deepEqual(wake.faults(flight),[]);const s=wake.begin(flight,{now:0}),u0=s.f.u;let t=0
  for(let i=0;i<50;i++)wake.tick(s,flight,[],t+=100,.1,{});assert.equal(s.f.u,u0);assert.ok(s.until>flight.secs*1000)
  const said=[];let out={};for(let i=0;i<1200&&!out.done;i++){const q={m:1,up:true,boat:'rib',...ofSea(flight,s.f.u+4,s.f.v)};out=wake.tick(s,flight,[q],t+=100,.1,{quip:k=>said.push(k)});assert.ok(!out.lost)}
  assert.ok(out.done);assert.deepEqual(said.filter(k=>k.startsWith('hold')),['hold1','hold2','hold3']);assert.equal(out.bring.length,1)
})
test('wake: what it threw stops a boat once; nobody beside it and the time runs out',()=>{
  const s=wake.begin(flight,{now:0});s.junk.push([1,0,60,0,0]);const q={m:1,up:true,boat:'rib',...ofSea(flight,1,60)},said=[]
  wake.tick(s,flight,[q],100,.1,{quip:k=>said.push(k)});assert.deepEqual(said,['bump']);assert.equal(s.junk.length,0);assert.ok(s.hit[1]>100)
  let out={},t=100;while(!out.lost&&t<600e3)out=wake.tick(s,flight,[q],t+=250,.25,{});assert.ok(out.lost);assert.ok(t<flight.secs*1000+1e3)
  for(const r of flight.stones)assert.ok(flight.course.every(([u,v])=>Math.hypot(u-r[0],v-r[1])>r[2]+8))
})
const row5=missionOf('saar').steps.find(s=>s.id==='tuled').do[0]
test('a vehicle counts when it stands still on its mark with its nose along the line, and stays when left on foot',()=>{
  const s=lights.begin(row5,{players:1,now:0}),k=markOf(row5,0),me={m:1,...k,ride:'Van',speed:0,up:true};assert.equal(s.lit.length,3);assert.ok(Math.abs(-Math.sin(k.a)-row5.shore.out[0])<.01&&Math.abs(-Math.cos(k.a)-row5.shore.out[1])<.01,'out to sea')
  assert.equal(stands(row5,0,me),2);assert.equal(stands(row5,0,{...me,a:k.a+1}),1);assert.equal(stands(row5,0,{...me,speed:5}),1);assert.equal(stands(row5,0,{...me,ride:''}),0);assert.equal(stands(row5,0,{...me,ride:'Bike'}),0)
  let t=0;const go=(ms,l=[me])=>{let r={};for(const e=t+ms;t<e;)r=lights.tick(s,row5,l,t+=250,.25,{});return r};go(500);assert.equal(s.lit[0],0);go(750);assert.equal(s.lit[0],1)
  Object.assign(me,ofShore(row5,60,-40));go(250);assert.equal(s.lit[0],0,'driven off again');Object.assign(me,k);go(1500);me.ride='';go(250);Object.assign(me,ofShore(row5,60,-40));go(500);assert.equal(s.lit[0],1,'left there');const by={...me,m:2,...markOf(row5,0),ride:'Van',speed:7};go(250,[by]);Object.assign(by,ofShore(row5,60,-40));go(250,[by]);assert.equal(s.lit[0],1,'somebody drove by')
})
test('the ship comes to the line as it grows; too few lamps and it is at the shoal',()=>{
  const s=lights.begin(row5,{players:1,now:0});let t=0,r={};for(;t<120e3;)r=lights.tick(s,row5,[],t+=250,.25,{});assert.ok(Math.abs(s.u-row5.ship.off)<1);s.lit[0]=1;for(;t<200e3;)lights.tick(s,row5,[],t+=250,.25,{});assert.ok(s.u<row5.ship.off*.7+1)
  while(!r.lost&&t<9e5)r=lights.tick(s,row5,[],t+=250,.25,{});assert.match(r.lost,/madalale/);assert.ok(t>row5.secs*1e3-2e3)
  const o=lights.begin(row5,{players:1,now:0});o.lit.fill(1);r={};for(t=0;!r.done&&t<2e5;)r=lights.tick(o,row5,[],t+=250,.25,{});assert.ok(r.done,'in '+t);assert.ok(t<9e4,String(t))
  assert.equal(lights.begin(row5,{players:6,now:0}).lit.length,8)
})
for(const n of [1,3,6])test('„Saar paneb tuled põlema“ by '+n,()=>{
  const g=world(),all=party(g,n,null,missionOf('saar').start),t=g.now,log=[]
  try{
    all[0].ask({mission:{start:'saar'}},400);assert.ok(all[0].view,JSON.stringify(all[0].errors));let last=''
    assert.ok(g.run(40*60e3,()=>{const v=all[0].view;if(v){const k=missionOf('saar').steps[v.step].id+'/'+v.try;if(k!==last){last=k;log.push(k+' '+((g.now-t)/60e3).toFixed(1))}}return !!v?.result}),'stuck '+log+JSON.stringify(all[0].view?.s)+all[0].view?.part)
    const min=(g.now-t)/60e3;if(process.env.SAY)console.log('saar',n,min.toFixed(1)+' min',log.join(', '));assert.equal(all[0].view.result,'won');assert.ok(min>2&&min<20,min)
  }finally{g.done()}
})
