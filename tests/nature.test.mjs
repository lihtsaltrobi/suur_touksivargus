// B2100: the birds, the book of them, and what the server counts and pays.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import * as B from '../public/birds-rules.js'
import * as N from '../public/nature-rules.js'
import {natureBook,natureDesk} from '../server/nature.mjs'

const summer={h:13,season:'summer'},night={h:23,season:'summer'}
test('every kind has places, a picture, colours, words, and a way to be seen in some season',()=>{
  const art=readFileSync(new URL('../public/birds-art.js',import.meta.url),'utf8'),tool=readFileSync(new URL('../tools/blender/birds.py',import.meta.url),'utf8')
  for(const n of B.names){
    const k=B.kinds[n];assert.ok(B.places.filter(q=>q.kind===n).length>=2,n+' lives in two places at least')
    assert.ok(existsSync(new URL('../public/birds/'+n+'.webp',import.meta.url)),n+' has its picture');assert.ok(art.includes('\n  '+n+':{'),n+' has colours');assert.ok(tool.includes("'"+n+"': dict("),n+' has a shape')
    assert.ok(k.say&&k.where&&k.when&&k.latin&&k.pay>0&&k.pay<=25);assert.ok(['spring','summer','autumn','winter'].some(s=>[2,8,13].some(h=>B.about(n,{h,season:s}))))
  }
  assert.ok(B.names.length>=6);assert.equal(new Set(B.places.map(q=>q.id)).size,B.places.length)
})
test('the season and the hour: a stork is away in winter, the owl sits at night over midnight, the bullfinch comes in the cold',()=>{
  assert.ok(B.about('toonekurg',summer)&&!B.about('toonekurg',{h:13,season:'winter'}));assert.ok(B.about('kakk',night)&&B.about('kakk',{h:3,season:'winter'})&&!B.about('kakk',summer));assert.ok(!B.about('leevike',summer)&&B.about('leevike',{h:10,season:'winter'}))
})
test('a bird is at the same place for everybody, moves without a jump, and stays round its place',()=>{
  for(const q of B.places){
    const mem={};let was=null
    for(let t=1000;t<1200;t+=.25){
      const a=B.where(q,1,t,null,mem),b=B.where(q,1,t);assert.deepEqual(a,b)
      assert.ok(Math.hypot(a.x-q.x,a.z-q.z)<=q.r+1.3,q.id);if(was)assert.ok(Math.hypot(a.x-was.x,a.z-was.z)<=Math.max(3,q.r/3),q.id+' '+Math.hypot(a.x-was.x,a.z-was.z));was=a
    }
  }
})
test('a swimmer keeps to the water it is told of',()=>{
  const q=B.places.find(q=>q.kind==='part'),wet=(x,z)=>x>q.x;for(let t=0;t<300;t+=16){const s=B.where(q,0,t+.01,wet);assert.ok(s.x>q.x-1.3)}
})
test('running and driving frighten from further away than walking',()=>{
  const d=B.kinds.vares.shy;assert.ok(!B.fright('vares',d*1.2,2));assert.ok(B.fright('vares',d*1.2,6));assert.ok(B.fright('vares',d*2.2,2,true));assert.ok(!B.fright('vares',d*.8,0))
})
test('a bird counts in the middle of the glasses, not beside it, not too far, not behind',()=>{
  const f={x:0,y:0,z:-1};assert.ok(B.inGlass({x:0,y:0,z:-100},f,.5));assert.ok(!B.inGlass({x:20,y:0,z:-100},f,.5));assert.ok(!B.inGlass({x:0,y:0,z:100},f,.5));assert.ok(!B.inGlass({x:0,y:0,z:-600},f,2.4));assert.ok(!B.inGlass({x:0,y:0,z:-300},f,.18))
})
const till=()=>{const had=new Set(),sum={};return {sum,fee(who,n){if((sum[who]??0)<n)return null;sum[who]-=n;return {money:sum[who]}},once(who,key,n){if(had.has(who+key))return null;had.add(who+key);sum[who]=(sum[who]??0)+n;return {n,state:{money:sum[who]}}}}}
const make=(at=summer)=>{const money=till(),store=natureBook(),d=natureDesk({store,here:()=>at,money,random:()=>0});return {money,store,d}}
const crow=B.places.find(q=>q.kind==='vares'),me=(o={})=>({uid:'a',name:'Ann',room:'city',x:crow.x,z:crow.z,...o})
test('the server counts who is there at the right time, pays once, and tells of the book once',()=>{
  const {d,money}=make(),p=me()
  const [[,one]]=d.see(p,{book:'bird',kind:'vares',at:crow.id},1e6);assert.ok(one.first&&one.lead&&one.pay===B.kinds.vares.pay&&one.many===1)
  assert.deepEqual(d.see(p,{book:'bird',kind:'vares',at:crow.id},1e6+5000),[]);const [[,two]]=d.see(p,{book:'bird',kind:'vares',at:crow.id},1e6+60000);assert.ok(!two.first&&two.n===2);assert.equal(money.sum.a,B.kinds.vares.pay)
  for(const bad of [{kind:'part'},{kind:'constructor'},{at:'x'},{at:null},{book:'__proto__'},{kind:7}])assert.deepEqual(d.see(p,{book:'bird',kind:'vares',at:crow.id,...bad},2e6),[])
  assert.deepEqual(d.see(me({x:crow.x+2000}),{book:'bird',kind:'vares',at:crow.id},2e6),[]);assert.deepEqual(d.see(me({room:'bar'}),{book:'bird',kind:'vares',at:crow.id},2e6),[])
  assert.deepEqual(make(night).d.see(p,{book:'bird',kind:'vares',at:crow.id},1),[])
})
test('who stands beside sees it too, even when the first one has it already',()=>{
  const {d,money}=make(),a=me(),b=me({uid:'b',name:'Bo'}),r=d.see(a,{book:'bird',kind:'vares',at:crow.id},1e6,[b]);assert.equal(r.length,2);assert.ok(r[1][0]===b&&r[1][1].first&&r[1][1].with==='Ann');assert.equal(money.sum.b,B.kinds.vares.pay)
})
test('the desk: the book once, a hint only for the unseen and never the same twice, a prize for the steps with the book',()=>{
  const {d,money,store}=make(),p=me({room:N.books.bird.room});money.sum.a=1000
  assert.ok(d.desk(me(),{book:'bird',what:'book'},1).error);assert.equal(d.desk(p,{book:'bird',what:'book'},1).got,'book');assert.ok(d.desk(p,{book:'bird',what:'book'},1).error);assert.equal(money.sum.a,1000-N.books.bird.price)
  store.see('a','bird','vares',1);const told=[];for(let i=0;i<30;i++){const r=d.desk(p,{book:'bird',what:'hint'},1);if(r.error)break;told.push(r.kind)}
  assert.equal(new Set(told).size,told.length);assert.equal(told.length,B.names.length-1);assert.ok(!told.includes('vares'));assert.ok(B.kinds[told[0]].seasons.includes('summer'))
  assert.ok(d.desk(p,{book:'bird',what:'prize'},1).error);for(const n of B.names)store.see('a','bird',n,1)
  let last;for(const [m,pay] of N.steps('bird')){last=d.desk(p,{book:'bird',what:'prize'},1);assert.deepEqual([last.step,last.pay],[m,pay])}assert.ok(last.all);assert.ok(d.desk(p,{book:'bird',what:'prize'},1).error)
  assert.ok(d.view(p,'bird').book==='bird'&&d.view(p,'bird').own)
  const poor=make();poor.money.sum.a=1;assert.match(poor.d.desk(p,{book:'bird',what:'hint'},1).error,/maksab/);assert.equal(poor.store.view('a','bird').hints.length,0)
})
test('B2103: a kiosk is a desk in the street, a room is one inside; and only at the book\'s own',()=>{
  const S=N.books.beast.seller,{d,money}=make();money.sum.a=100
  assert.ok(d.desk(me({x:S.x+40,z:S.z}),{book:'beast',what:'book'},1).error);assert.ok(d.desk(me({room:'linnuselts',x:S.x,z:S.z}),{book:'beast',what:'book'},1).error);assert.equal(d.desk(me({x:S.x,z:S.z}),{book:'beast',what:'book'},1).got,'book')
  assert.ok(d.desk(me({x:S.x,z:S.z}),{book:'bird',what:'book'},1).error);assert.ok(!d.view(me(),'bird').own&&d.view(me(),'beast').own)
})
test('the server hears it: the word stands in the order of the fields',()=>{
  assert.match(readFileSync(new URL('../server.mjs',import.meta.url),'utf8').match(/const fieldOrder=\[([^\]]*)\]/)[1],/'nature'/)
})

test('B2101: thirty kinds, something new in every season, each with a voice of its own',async()=>{
  const {voices}=await import('../public/bird-voices.js');assert.ok(B.names.length>=30);assert.equal(new Set(B.names.map(n=>B.kinds[n].latin)).size,B.names.length)
  for(const n of B.names){
    const k=B.kinds[n];assert.ok(k.len>.1&&(k.mode==='soar'||k.beat>0),n+' has a length and a beat');const v=voices[n];assert.ok(v&&v.every>=3&&v.far>=40&&typeof v.play==='function',n+' has a voice')
  }
  const of=s=>B.names.filter(n=>B.kinds[n].seasons.includes(s)),seasons=['spring','summer','autumn','winter']
  // Whoever has seen all of one season finds something in the next but one, and summer and winter have birds the other lacks.
  for(const s of seasons)assert.ok(of(s).length>=15,s);assert.ok(of('winter').some(n=>!of('summer').includes(n)));assert.ok(of('summer').some(n=>!of('winter').includes(n)));assert.ok(of('spring').some(n=>!of('summer').includes(n)))
})
test('B2101: two swallows of three sit on the line, the third hunts round it and comes back to where it was',()=>{
  const q=B.places.find(q=>q.kind==='suitsupaasuke');let far=0
  for(let t=0;t<60;t+=.25){const s=B.where(q,0,t),e=B.where(q,0,t+.05);assert.ok(s.flies&&s.y>1&&s.y<6);assert.ok(Math.hypot(e.x-s.x,e.z-s.z)/.05<16,'no jump');far=Math.max(far,Math.hypot(s.x-q.x,s.z-q.z));const sit=B.where(q,1,t);assert.ok(!sit.flies&&Math.hypot(sit.x-q.x,sit.z-q.z)<2.6)}
  assert.ok(far<=q.r+.01)
})
