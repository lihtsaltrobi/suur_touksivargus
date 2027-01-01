// B2418: the missions of the map's panel as plain rows, the badges from far off, and nothing of them in the phone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rowsOf,nextOnes,freshOnes,storyOf,placeIn} from '../public/story-rows.js'
import {gathered,fitted,GATHER} from '../public/big-map-rules.js'
import {shown,missionOf} from '../public/missions.js'
import {series} from '../public/series-rules.js'
import {starts,follow} from '../public/mission-starts.js'
import {startOf} from '../public/mission-list.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),list=shown(false),first=list.find(d=>d.act===1),[key,one]=Object.entries(series)[0],[a,b]=one.missions.map(missionOf)
const book=(done=[],kept={})=>({done:Object.fromEntries(done.map(id=>[id,{}])),kept,things:[]})
for(const d of list)follow(startOf(d.id),{open:()=>true}) // story-book.js does it in the game
const env=(k=book(),more={})=>({list,book:k,debug:false,view:null,m:1,inside:false,running:false,party:null,asks:[],spots:starts(),far:()=>'1 km',metres:()=>1,next:nextOnes(list,k,false),fresh:new Set(),name:()=>'Mari',...more})
const rows=e=>rowsOf(e).flatMap(s=>s.rows||[]),row=(e,id)=>rows(e).find(r=>r.start===startOf(id))
test('each open mission is one row, and its start is one the map knows',()=>{
  const e=env(),l=rows(e).filter(r=>r.start),known=new Set(starts().map(s=>s.mission))
  assert.equal(new Set(l.map(r=>r.key)).size,l.length);for(const r of l)assert.ok(known.has(r.start),r.start)
  assert.equal(row(e,first.id).mark,'next');assert.equal(row(e,a.id).mark,'next');assert.equal(row(e,b.id),undefined,'not open yet: only counted')
  assert.ok(rowsOf(e).some(s=>s.group==='Põhilugu'));assert.ok(rowsOf(e).some(s=>s.group==='Eestimaa lood'))
})
test('what is done is pale and the next one comes forward',()=>{
  const e=env(book([a.id]));assert.equal(row(e,a.id).mark,'done');assert.equal(row(e,b.id).mark,'next')
  const s=storyOf(b,list,id=>id===a.id);assert.deepEqual([s.key,s.name,s.n,s.done,s.all],[key,one.place,2,1,one.missions.length]);assert.equal(placeIn(s),one.title+' · 2. missioon '+one.missions.length+'-st')
})
test('an invitation comes first, with its two answers',()=>{
  const r=rowsOf(env(book(),{asks:[{id:7,by:'Mari'}]}))[0];assert.equal(r.key,'asks');assert.deepEqual(r.rows[0].acts.map(x=>x.slice(0,3)),[['Tulen','yes',7],['Ei tule','no',7]])
})
test('new is what is open and neither seen, begun nor done',()=>{
  const of=(k,seen=[])=>freshOnes(list,k,false,new Set(seen));assert.ok(of(book()).has(a.id));assert.ok(!of(book()).has(b.id))
  assert.ok(!of(book(),[a.id]).has(a.id));assert.ok(!of(book([],{[a.id]:1})).has(a.id));assert.ok(!of(book([a.id])).has(a.id));assert.ok(of(book([a.id])).has(b.id))
})
test('from far off a story is one badge where the next one begins',()=>{
  const g={key:'x',name:'Hiiumaa',done:2,all:7},s=(name,more)=>({name,x:0,z:0,story:g,...more}),out=gathered([s('a',{done:true}),s('b',{next:true}),s('c'),{name:'pood'}])
  assert.equal(out.length,2);assert.equal(out[0].name,'Hiiumaa · 2/7');assert.equal(out[0].badge,true);assert.equal(out[0].next,true);assert.equal(out[0].group.length,3);assert.equal(out[1].name,'pood');assert.ok(!out[0].done)
  assert.ok(GATHER>.0017,'the whole country shows badges')
})
test('a way is laid beside the panel, not under it',()=>{
  const points=[{x:-5000,z:-300},{x:4000,z:900}],o={top:100,bottom:120,side:50,left:384,right:20},q=fitted(points,1280,800,o)
  for(const p of points){const u=640+(p.x-q.x)*q.scale,v=400+(p.z-q.z)*q.scale;assert.ok(u>=384+49&&u<=1280-69,'u '+u);assert.ok(v>=99&&v<=681,'v '+v)}
})
test('the phone has no Lugu, and nothing sends one there',()=>{
  for(const f of ['story.js','story-book.js','party.js'])assert.doesNotMatch(src(f),/app\('story'|id:'story',(icon|label)/,f)
  for(const f of ['party.js','story.js','story-book.js','mission.js','menu-rules.js','controls-data.js'])assert.doesNotMatch(src(f),/telefon[^'\n]{0,20}Lugu/i,f)
  assert.match(src('party.js'),/Vasta kaardil/);assert.doesNotMatch(src('story-rows.js'),/document|window\./,'plain rows: not where they are drawn')
})
