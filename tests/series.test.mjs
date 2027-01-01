// B2394: the stories of the regions: every entry has a start, an unbroken order, known places and people of its own; the pay of the whole.
import test from 'node:test'
import assert from 'node:assert/strict'
import {series,seriesOf,standing,wholeOf,waits,wrong,inArea} from '../public/series-rules.js'
import {missions,missionOf,closed,shown} from '../public/missions.js'
import {things} from '../public/perk-rules.js'
import {chapters} from '../public/story-acts.js'
import {people} from '../public/mission-people.js'
import {land} from '../public/hiiu-map-rules.js'
import {world,party} from './mission-world.mjs'

test('every entry is complete, in order and with its own people',()=>{
  const owner=new Map()
  for(const [id,s] of Object.entries(series)){
    assert.deepEqual(wrong(id,s,missionOf),[],id);assert.ok(things[s.thing],'its thing');assert.ok(s.hint.length<=110&&s.line.length<=110)
    for(const f of s.folk){assert.ok(!owner.has(f),f+' is of '+owner.get(f));owner.set(f,id)}
  }
  for(const m of Object.values(missions)){
    const s=seriesOf(m.side);if(s)for(const who of Object.keys(m.folk||{}))assert.ok(s.folk.includes(who),m.id+': '+who+' is not in the folk of the series')
    else for(const who of Object.keys(m.folk||{}))assert.ok(!owner.has(who),m.id+': '+who+' is of '+owner.get(who))
    for(const who of m.with||[])if(owner.has(who))assert.ok(s&&people[who],who)
  }
})
test('what is wrong is told',()=>{
  const d={a:{side:'x',start:{x:0,z:0}},b:{side:'y',act:1,start:{x:900,z:0}}},s={title:'t',place:'p',line:'l',hint:'h',missions:['a','b','c'],start:{x:0,z:0,label:'s'},area:[-9,-9,9,9],pay:900}
  const l=wrong('xxx',s,id=>d[id]);for(const k of ['a: side','b: side','b: act or owner','b: needs','b: starts outside','no mission c','pay'])assert.ok(l.some(t=>t.includes(k)),k+' in '+l)
})
test('the start is on the island, the area is not the mainland',()=>{
  const s=series.hiiumaa,inside=(x,z)=>{let on=false;for(const l of land)for(let i=0,j=l.length-1;i<l.length;j=i++){const [a,b]=l[i],[c,d]=l[j];if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)on=!on}return on}
  assert.ok(inside(s.start.x-300,s.start.z+150),'a step inland');assert.ok(inArea(s,-145374,57042)&&!inArea(s,0,0)&&!inArea(s,-73600,90000))
})
test('a mission outside the list is closed; the phone has the regions on their own page',()=>{
  const all={x:{missions:['a','b'],whole:true,title:'X',pay:600,thing:'t'}}
  assert.ok(waits({id:'c',side:'x'},all)&&!waits({id:'a',side:'x'},all)&&!waits({id:'c',side:'prygi'},all)&&!waits({id:'c',act:1},all))
  for(const m of Object.values(missions))if(seriesOf(m.side))assert.equal(closed(m),!series[m.side].missions.includes(m.id),m.id)
  assert.ok(!chapters(shown(true),{done:{},kept:{}},true).some(a=>a.open.some(d=>seriesOf(d.side))))
  assert.deepEqual(standing(all.x,id=>id==='a'),{done:1,all:2,next:'b',over:false});assert.ok(!standing({missions:[]},()=>true).over)
  assert.equal(wholeOf({id:'b',side:'x'},id=>id==='b',all),null);assert.equal(wholeOf({id:'b',side:'x'},()=>true,all).pay,600)
  assert.equal(wholeOf({id:'b',side:'x'},()=>true,{x:{...all.x,whole:false}}),null,'not while parts are to come');assert.equal(wholeOf({id:'proov'},()=>true,all),null)
})
test('the whole is paid once and gives its thing once',()=>{
  const step=x=>({id:'s',text:'t',do:[{kind:'reach',text:'t',at:{x,z:0},r:4}]}),of=id=>({id,title:id,line:'l',side:'proovisaar',start:{x:0,z:0,label:'s'},pay:100,steps:[step(20)]}),defs={esi:of('esi'),tagu:{...of('tagu'),needs:['esi']}}
  series.proovisaar={title:'Proov',missions:['esi','tagu'],whole:true,pay:500,thing:'latern'}
  try{
    const g=world({missionOf:id=>defs[id]||null}),[a]=party(g,1,'esi',{x:0,z:0}),cash=a.cash()
    const play=id=>{g.run(20e3,()=>!!a.view?.result);g.run(20e3,()=>!a.view);if(id){a.p.x=a.p.z=0;g.run(5000);a.ask({mission:{start:id}},400)}}
    play('tagu');assert.equal(a.cash(),cash+100);assert.equal(a.ends.at(-1).whole,undefined)
    play('tagu');assert.equal(a.cash(),cash+700);assert.deepEqual(a.ends.at(-1).whole,{title:'Proov',euros:500});assert.equal(a.ends.at(-1).thing,'latern');assert.ok(a.book.things.includes('latern'))
    play();assert.equal(a.ends.length,3);assert.equal(a.cash(),cash+750,'a repeat, and nothing for the whole');assert.equal(a.ends.at(-1).whole,undefined);assert.equal(a.ends.at(-1).thing,undefined);g.done()
  }finally{delete series.proovisaar}
})
