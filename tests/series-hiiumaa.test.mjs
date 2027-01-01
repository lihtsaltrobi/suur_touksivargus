// B2394: „Valetuli“, the story of Hiiumaa: its kinds of work and its missions played by the server's own words.
import test from 'node:test'
import assert from 'node:assert/strict'
import {world,party} from './mission-world.mjs'
import {missionOf} from '../public/missions.js'
import {pick} from '../dev/mission-bot.mjs'
import {alongWay,claimOf} from '../public/mission-isle.js'
import {lineOf,onLine} from '../public/mission-firm.js'
import {lineOf as said} from '../public/scene-rules.js'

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
