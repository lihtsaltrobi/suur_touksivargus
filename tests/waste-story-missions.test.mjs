// B2109: the five missions of the waste firm's story are played from the first call to the end by a player of each kind, alone and with a
// friend; and the kinds of work they brought (public/mission-firm.js). The ground is open here: over the real map it is dev/mission.mjs.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ambush,tail,onLine,lineOf,hiding,B,D} from '../public/mission-firm.js'
import {kinds} from '../public/mission-steps.js'
import {missions,missionOf,own,shown,mayBegin} from '../public/missions.js'
import {linesOf} from '../public/scene-rules.js'
import {free} from '../public/mind-rules.js'
import * as S from '../public/waste-story-rules.js'
import {sites,solids,at} from '../public/waste-story-places.js'
import {cast} from '../public/waste-story-people.js'
import {pick} from '../dev/mission-bot.mjs'
import {world,party} from './mission-world.mjs'

const me=(o={})=>({m:1,id:1,x:0,z:0,room:'city',up:true,near:true,ride:'',speed:0,...o})
const env=(now,o)=>({ground:free,now,dt:.25,quip:()=>{},line:()=>1000,say:()=>{},...o})
const five=S.order.map(missionOf)

test('one who comes in the dark: seen in the open he runs, from a hiding place he is jumped at',()=>{
  const d={kind:'ambush',who:'kenno',way:[{x:0,z:40},{x:0,z:0}],hides:[{x:3,z:-3,name:'a'},{x:-3,z:-3,name:'b'}]}
  let s=ambush.begin(d,{now:0}),r={},now=0
  for(;now<60e3&&!r.lost;)r=ambush.tick(s,d,[me({z:12})],now+=250,.25,env(now))
  assert.ok(r.lost,'whoever stands in his way is seen')
  s=ambush.begin(d,{now:0});r={};now=0;const q=me({x:3,z:-3});assert.ok(hiding(d,q))
  assert.equal(ambush.act(s,d,q,{do:'jump'},0,env(0)),'none','too early')
  for(;now<90e3&&!s.open;){r=ambush.tick(s,d,[q],now+=250,.25,env(now));assert.ok(!r.lost)}
  assert.ok(s.open,'his head is in the heap');assert.equal(ambush.act(s,d,me({x:60}),{do:'jump'},now,env(now)),'far');assert.equal(ambush.act(s,d,me({x:3,z:-3,ride:'Car'}),{do:'jump'},now,env(now)),'foot')
  assert.equal(ambush.act(s,d,q,{do:'jump'},now,env(now)),'ok');for(const end=now+6e3;now<end&&!r.done;)r=ambush.tick(s,d,[q],now+=250,.25,env(now))
  assert.ok(r.done)
  // Nobody jumps: he goes, and comes again.
  s=ambush.begin(d,{now:0});let times=0,was=false;for(now=0;now<240e3;){ambush.tick(s,d,[q],now+=250,.25,env(now));if(s.open&&!was)times++;was=s.open}
  assert.ok(times>=2);assert.ok(B.jump>gapOf(d.hides[0],{x:0,z:0}))
})
const gapOf=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
test('the car ahead: a lorry that keeps up stops it, one that stands loses it, and a lost one goes on from further along',()=>{
  const way=[[0,0],[0,-400],[300,-400],[300,-900]],d={kind:'tail',way,from:40,who:'kenno',ride:'BinLorry',boxes:[200,500],least:1}
  assert.deepEqual(tail.faults(d),[]);assert.equal(lineOf(way).l,1200);assert.equal(onLine(way,500).x,100)
  const drive=(v,start={})=>{const s=tail.begin(d,{now:0,...start}),q=me({ride:'BinLorry'});let l=start.kept?start.kept-90:0,r={},now=0
    for(;now<300e3&&!r.done&&!r.lost;){now+=250;l=Math.min(l+v*.25,s.l-7);const o=onLine(way,Math.max(0,l));Object.assign(q,{x:o.x,z:o.z,speed:v});r=tail.tick(s,d,[q],now,.25,env(now))}
    return {s,r,now}}
  assert.ok(drive(17).r.done,'near enough for long enough');assert.ok(drive(0).r.lost)
  const a=drive(13);assert.ok(a.r.done&&a.s.hit>=1,'at his own pace the boxes slow him')
  const b=tail.begin(d,{now:0,kept:700});assert.equal(b.l,640);assert.equal(b.hit,2)
  // Nobody in the lorry yet: he waits, and drives off before long.
  const s=tail.begin(d,{now:0});for(let t=250;t<20e3;t+=250)tail.tick(s,d,[me()],t,.25,env(t));assert.equal(s.off,false);assert.ok(D.speed<17)
})
test('a cake is walked with, not run with; a fridge is heavy; silence is an answer when time runs out',()=>{
  const d={kind:'carry',items:[{x:0,z:0}],to:{x:0,z:-60,r:3},name:'tort',gentle:3.9},c=kinds.carry
  const go=v=>{const s=c.begin(d,{players:1}),q=me();c.act(s,d,q,{do:'take',i:0},0);let r={},n=0;for(let t=250;t<60e3&&!r.done&&n<400;t+=250,n++){q.z-=v*.25;r=c.tick(s,d,[q],t,.25,env(t));if(s.bad)break}return {s,r}}
  assert.ok(go(2.9).r.done);assert.equal(go(5).s.bad,1)
  const a={kind:'answer',most:2,secs:5,asks:[{who:'kenno',text:'Noh?',options:[{text:'Räägi',who:'kenno',say:'Vale.'},{text:'(Ole vait)',wait:true,ok:true,who:'kenno',say:'Hea.'}]}]},s=kinds.answer.begin(a,{})
  let r={},t=0;for(;t<30e3&&!r.done;)r=kinds.answer.tick(s,a,[me()],t+=250,.25,env(t));assert.ok(r.done);assert.equal(s.bad,0)
})
test('the five are one story: hidden until their call comes, in their order, and each asks what it is there to ask',()=>{
  assert.equal(five.filter(Boolean).length,5);assert.ok(five.every(m=>m.owner&&m.side==='prygi'&&m.friend===70&&m.friend<=m.pay&&m.pay<=15*m.minutes&&m.minutes<=20))
  assert.ok(five.every(m=>!shown(false).includes(m)&&!mayBegin(m,false)))
  own.open=id=>id==='raskekast';assert.ok(shown(false).includes(five[0])&&mayBegin(five[0],false)&&!shown(false).includes(five[1]));own.open=()=>false
  const asked=five.map(m=>m.steps.flatMap(s=>s.do).filter(d=>d.kind==='choose').map(d=>d.id))
  assert.deepEqual(asked,[['raamat','kapp'],['peatus'],['toost'],['leht','teene','virve'],['koht','kasi']])
  for(const m of five)for(const d of m.steps.flatMap(s=>s.do).filter(d=>d.kind==='choose'))assert.deepEqual(d.options.map(o=>o.id).sort(),Object.keys(S.decisions[d.id]).sort())
  // Each of the seven speaks in the story, and nobody promises a chapter that is not there.
  const lines=five.flatMap(m=>m.steps.flatMap(s=>s.do.flatMap(linesOf)));for(const who of ['vanahaerra','kenno','leida','virve','saask','kolk','tootaja'])assert.ok(lines.some(l=>l.who===who),who)
  assert.match(S.after.aus,/Järgmine peatükk .+ tuleb\.$/);assert.match(S.after.pere,/helistab/) // B2110: the family's road goes on
  for(const l of lines)assert.doesNotMatch(l.text,/ — |–|\?\?|!!/)
})
test('everybody has a face of their own, and the places are solid where they look it',()=>{
  const faces=Object.values(cast).map(c=>JSON.stringify([c.look,c.profile]));assert.equal(new Set(faces).size,faces.length)
  for(const [id,s] of Object.entries(sites)){assert.ok(solids[id].length>=4);for(const [u,v,w,d,h] of solids[id])assert.ok(Math.hypot(u,v)<s.r&&w>0&&d>0&&h>.5,id);assert.ok(Math.hypot(at(id,3,4).x-s.x,at(id,3,4).z-s.z)-5<.02)}
  // Nobody has to walk into something solid: checkpoints, people who stand, things to press.
  for(const m of five)for(const [i,s] of m.steps.entries()){
    const spots=[s.cp,...(s.stand||[]).filter(q=>!q.sit).map(q=>q.at),...s.do.flatMap(d=>[...d.spots||[],...d.items||[],...d.hides||[]])].filter(Boolean)
    for(const q of spots)for(const [x,z,w,d,a=0] of m.solid||[]){const dx=q.x-x,dz=q.z-z,u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a);assert.ok(Math.abs(u)>w/2+.1||Math.abs(v)>d/2+.1,m.id+' '+s.id+' '+i+' stands in something at '+u.toFixed(1)+','+v.toFixed(1))}
  }
})

// ---- From the first call to the end.
const kindsOf={
  pere:[{kapp:'kennole',raamat:'jata',peatus:'tee',toost:'nali',leht:'ei',virve:'vana',koht:'mooda',kasi:'labidas'},'pere'],
  aus:[{kapp:'politsei',raamat:'loe',peatus:'mooda',toost:'leida',teene:'ei',virve:'saask',koht:'leiavad',kasi:'tass'},'aus'],
  segu:[{kapp:'peida',raamat:'loe',peatus:'vaata',toost:'vaiki',virve:'jaab',koht:'mooda',kasi:'labidas'},'pere'],
  tagasi:[{kapp:'kennole',raamat:'jata',peatus:'tee',toost:'nali',leht:'anna',virve:'laev',koht:'leiavad',kasi:'tass'},'aus']
}
const keeper=()=>{let s=S.fresh(0);return {get s(){return s},may:(who,id)=>S.nextOf(s)===id,choseOf:()=>({...s.chose}),workerOf:()=>({name:'Katre',look:1,profile:{model:1}}),state:()=>null,view:()=>null,won(who,id,chose,now){const n=S.won(s,id,chose,now);if(n===s)return null;s=n;return {}}}}
for(const [name,[want,end]] of Object.entries(kindsOf))for(const n of name==='pere'?[1,2]:[1])test(`the whole story, ${name}, ${n===1?'alone':'with a friend'}`,()=>{
  const g=world({testState:false}),story=g.w.wasteStory=keeper();for(const k in pick)delete pick[k];Object.assign(pick,want)
  const all=party(g,n,null,five[0].start),[a,b]=all,spoken=new Set(),cash=all.map(q=>q.cash())
  for(const m of five){
    for(const [i,q] of all.entries())Object.assign(q.p,{x:m.start.x+i,z:m.start.z,ride:'',dead:0})
    g.run(1000);a.ask({mission:{start:m.id}},400);assert.equal(a.errors.length,0,m.id+' '+a.errors)
    const t0=g.now,parts=[]
    const over=g.run(25*60e3,()=>{const k=a.view?.step+'/'+a.view?.part;if(parts.at(-1)!==k)parts.push(k);for(const l of a.view?.talk||[])if(l.at<=g.now)spoken.add(l.i+'/'+l.k+'/'+l.n);return !!a.view?.result})
    assert.ok(over&&a.view.result==='won',m.id+' ends: '+a.view?.result+' at '+parts.at(-1)+' '+JSON.stringify(a.view?.s||{}).slice(0,200)+' '+(a.view?.why||''))
    if(process.env.LOUD)console.log(name,n,m.id,((g.now-t0)/60e3).toFixed(1)+' min',parts.length+' parts','try '+a.view.try)
    assert.ok(story.s.done.includes(m.id));g.run(16e3)
  }
  assert.equal(story.s.end,end);assert.match(S.sentence(story.s.chose,story.s.end),/^Sa .+ Nüüd on sul/)
  for(const k in want)assert.equal(story.s.chose[k],want[k],k)
  assert.equal(a.cash()-cash[0],five.reduce((n,m)=>n+m.pay,0));if(b){assert.equal(b.cash()-cash[1],five.length*70);assert.equal(b.book.done?.raskekast,undefined)}
  g.done()
})
