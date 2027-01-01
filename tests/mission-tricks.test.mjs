// B2014: the kinds of work of act I (public/mission-tricks.js): what they take, what loses the step and how it begins again,
// the vehicles of a mission, the switch that opens the story, the lines somebody will read aloud.
import test from 'node:test'
import assert from 'node:assert/strict'
import {world,party} from './mission-world.mjs'
import {missions,missionOf,shown,closed,RELEASED} from '../public/missions.js'
import {faults,M} from '../public/mission-rules.js'
import {kinds} from '../public/mission-steps.js'
import {loopOf,onLoop,toLoop,stray} from '../public/mission-tricks.js'
import {lineOf,linesOf,voicedOf} from '../public/scene-rules.js'
import {missionCars} from '../server/mission-cars.mjs'

const act=(q,o)=>q.ask({mission:{act:{run:q.view.run,step:q.view.step,part:q.view.part,...o}}},400)
const tiny=(n,parts,o={})=>{
  const def={id:'tiny',title:'t',line:'l',start:{x:0,z:0,label:'s'},pay:100,debug:true,steps:[{id:'a',text:'t',do:parts},{id:'b',text:'t',do:[{kind:'reach',text:'t',at:{x:900,z:0},r:4}]}],...o}
  const g=world({missionOf:id=>id==='tiny'?def:null}),all=party(g,n,'tiny',def.start);for(const q of all)q.bot=false
  return {g,all,a:all[0],b:all[1],def}
}
const put=(q,x,z)=>Object.assign(q.p,{x,z}),mine=q=>q.view.s
const story=Object.values(missions).filter(m=>m.act===1)

test('the missions of act I can be played, need the one before, and stay shut until they are let out',()=>{
  story.forEach((m,i)=>{assert.deepEqual(faults(m),[]);assert.deepEqual(m.needs||[],i?[story[i-1].id]:[]);assert.equal(closed(m),i>=RELEASED)})
  assert.deepEqual(shown(false).filter(m=>!m.side),story.slice(0,RELEASED));assert.equal(shown(true).length,Object.keys(missions).length)
  const g=world({testState:false}),a=g.join('A',missionOf('oovahetus').start);a.ask({mission:{start:'oovahetus'}},400)
  if(!RELEASED){assert.equal(a.view,null);assert.equal(a.errors.at(-1),'none')}
  g.done()
})
test('swap: a battery first, the right number; too many wrong ones wake the street and the step begins again',()=>{
  const items=['12','21','34','43','56','65','78','87','90'].map((no,i)=>({x:i*6,z:10,no}))
  const {g,a}=tiny(1,[{kind:'swap',text:'t',items,want:['12','34','56','78','90','21'],n:[2,.5],from:{x:0,z:0},secs:1,most:2}])
  put(a,0,10);act(a,{do:'swap',i:0});assert.equal(a.errors.at(-1),'empty')
  put(a,0,0);g.run(500);act(a,{do:'take'});assert.deepEqual(mine(a).held,[1])
  put(a,0,10);g.run(500);act(a,{do:'swap',i:0});g.run(1500);assert.deepEqual(mine(a).done,[true,false]);assert.deepEqual(mine(a).held,[])
  put(a,0,0);g.run(500);act(a,{do:'take'});put(a,6,10);g.run(500);act(a,{do:'swap',i:1});assert.equal(mine(a).bad,1,'21 is not wanted of one player')
  act(a,{do:'swap',i:1});assert.equal(mine(a).bad,1,'it is ringing already');g.run(5000);act(a,{do:'swap',i:1});g.run(500)
  assert.match(a.view.why,/ärkvel/);const t=a.view.try;g.run(M.lie+2000);assert.equal(a.view.try,t+1);assert.deepEqual(mine(a).done,[false,false]);assert.equal(mine(a).most,4,'milder the second time');g.done()
})
test('blink: left alone the neighbour has enough; hushed in time it is won',()=>{
  const spots=Array.from({length:10},(_,i)=>({x:i*3,z:5}))
  const {g,a}=tiny(1,[{kind:'blink',text:'t',spots,n:[5,1],secs:30}])
  assert.ok(g.run(60e3,()=>!!a.view.why),'lost');g.run(5000);a.bot=true
  assert.ok(g.run(60e3,()=>a.view.step===1),'won by one who runs from one to the next');g.done()
})
test('stray: flees whoever comes, stands between two, runs flat, and is led to the van',()=>{
  const way=[{x:0,z:0},{x:80,z:0},{x:80,z:60},{x:0,z:60}];assert.equal(loopOf(way).l,280)
  for(const l of [0,79,81,200,279,-5])assert.ok(Math.abs(toLoop(way,onLoop(way,l)).l-((l+280)%280))<1e-6)
  const d={kind:'stray',text:'t',way,from:10,tire:120,to:{x:40,z:-20,r:3}},s=stray.begin(d,{now:0}),near=(m,x,z)=>({m,x,z,room:'city',up:true,near:true})
  let now=0;const tick=(...l)=>stray.tick(s,d,l,now+=250,.25)
  tick(near(1,40,0));assert.equal(s.mode,'rest');for(let i=0;i<8;i++)tick(near(1,s.x-4,0));assert.equal(s.mode,'go');assert.ok(s.x>16)
  tick(near(1,s.x-4,0),near(2,s.x+5,0));for(let i=0;i<4;i++)tick(near(1,s.x-4,0),near(2,s.x+4,0));assert.equal(s.mode,'stuck');assert.equal(stray.act(s,d,near(2,s.x+2,0),{do:'grab'},now),'ok')
  stray.left(s,d,{m:2});assert.equal(s.mode,'flat','let go of, it does not run any more')
  const {g,a}=tiny(1,[d]);a.bot=true;assert.ok(g.run(90e3,()=>a.view.step===1),'one alone runs it flat');g.done()
  const far=tiny(1,[d]);far.a.p.x=-60;far.g.run(20e3);assert.equal(mine(far.a).mode,'rest');far.a.p.x=-100;assert.ok(far.g.run(30e3,()=>!!far.a.view.why),'left alone it is gone');far.g.done()
})
test('haul: only in that vehicle; hard stops add up',()=>{
  const {g,a}=tiny(1,[{kind:'haul',text:'t',ride:'Van',most:2,to:{x:200,z:0,r:8}}])
  const go=(...v)=>{for(const s of v){a.p.speed=s;g.run(250)}}
  put(a,200,0);g.run(5e3);assert.equal(a.view.step,0);a.p.ride='Van';put(a,60,0);g.run(3e3);go(14,14,14,12,10,8,6,4,2,0);assert.equal(mine(a).bad,0,'braked gently')
  go(14,14,14,4,0);assert.equal(mine(a).bad,1);go(0,0,0,0,0,0,0,0,0,0,0,0,14,14,3,0);assert.ok(a.view.why);g.done()
})
test('hide: seen in the open, not in a hiding place until it is bored; talk holds a neighbour; it goes on from the last place',()=>{
  const d={kind:'hide',text:'t',from:{x:0,z:0},spots:[{x:12,z:0,name:'a',thing:'kast'},{x:30,z:0,name:'b',thing:'kast'}],to:{x:60,z:0,r:3},n:1,guards:Array(1).fill({who:'x',way:[{x:12,z:7,a:0}]})}
  const {g,a}=tiny(1,[d]);g.run(8e3);assert.ok(mine(a).home&&!mine(a).hot,'indoors nobody sees it')
  act(a,{do:'take'});assert.equal(mine(a).by,1);put(a,12,0);g.run(250);act(a,{do:'lay'});assert.equal(mine(a).in,0);const at=g.now
  assert.ok(g.run(40e3,()=>mine(a).bored===2));assert.ok(g.now-at>8e3);act(a,{do:'calm'});assert.equal(mine(a).bored,0)
  assert.ok(g.run(60e3,()=>!!a.view.why),'left to itself it gives itself away');g.run(6e3);assert.equal(mine(a).in,0,'on from the last hiding place')
  put(a,12,5);g.run(500);act(a,{do:'chat',i:0});assert.ok(mine(a).chat[0]>g.now);act(a,{do:'chat',i:0});assert.equal(a.errors.at(-1),'shy')
  put(a,12,0);g.run(250);act(a,{do:'take'});for(let x=12;x<=60;x+=2){put(a,x,0);g.run(250)}g.run(9e3);assert.equal(a.view.step,1);g.done()
})
test('answer: the first voice starts the clock, most voices win, wrong ones add up',()=>{
  const asks=[0,1,2].map(i=>({who:'x',text:'k'+i,options:[{text:'hea',ok:true,who:'x',say:'nii'},{text:'halb',who:'x',say:'oi'}]})),d={kind:'answer',text:'t',asks,most:2}
  const {g,all:[a,b,c]}=tiny(3,[d]);g.run(500);act(a,{do:'say',i:1,k:0});act(b,{do:'say',i:0,k:0});act(c,{do:'say',i:0,k:0});g.run(250);assert.equal(mine(a).bad,0);assert.ok(mine(a).wait)
  assert.ok(g.run(6e3,()=>mine(a).n===1));act(a,{do:'say',i:1,k:0});assert.deepEqual(mine(a).votes,{},'for the question before');act(a,{do:'say',i:1,k:1});assert.ok(g.run(9e3,()=>mine(a).bad===1),'nobody else said a word');
  assert.ok(g.run(6e3,()=>mine(a).n===2));for(const q of [a,b,c])act(q,{do:'say',i:1,k:2});assert.ok(g.run(9e3,()=>!!a.view.why));g.run(6e3);assert.equal(mine(a).n,0);g.done()
  assert.equal(lineOf({steps:[{do:[d]}]},{i:0,k:0,n:'asks:1:0'}).text,'nii');assert.equal(linesOf(d).length,9)
})
test('the van of a mission: there while a step names it, whole again when the step begins anew, away when nobody is near',()=>{
  const def={start:{x:0,z:0},steps:[{cars:[{id:'v',type:'Van',x:5,z:0,a:1}],do:[]},{do:[]}]},c=missionCars(),run={run:'abcdefghij',i:0,try:0},key='ride:mabcdefghv'
  let v=c.sync({},[run],[],()=>def);assert.deepEqual({...v[key]},{id:key.slice(5),type:'Van',x:5,z:0,a:1,color:0xe8e8e8});assert.equal(c.sync(v,[run],[],()=>def),null)
  const off={...v,[key]:{...v[key],x:500,owner:7}},p={id:7,room:'city',x:500,z:0};run.try=1;assert.equal(c.sync(off,[run],[p],()=>def),null,'somebody drives it')
  const left={...off,[key]:{...off[key],owner:undefined}};run.try=2;assert.equal(c.sync(left,[run],[p],()=>def)[key].x,5)
  run.i=1;assert.equal(c.sync(left,[run],[p],()=>def),null,'somebody is near');assert.equal(c.sync(left,[run],[],()=>def)[key],undefined);assert.equal(c.ours.size,0)
})
test('every line of the act has somebody to say it',()=>{
  const l=voicedOf(story);assert.ok(l.length>=40*story.length);for(const q of l)assert.ok(q.text.length<=110&&q.voice,q.text)
})
