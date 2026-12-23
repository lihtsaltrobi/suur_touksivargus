// B1953: Kaardi-Heldur's temper, his memory, his manners and his marks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {all,groups,linesFor,voiced,textOf,numbers} from '../public/codriver-lines.js'
import {heldur,CALM,HURT,SHOUT,SULK,GOING,deeds,span,fits,seatFree,navOf,graded,better,revive,runs,pays,words,mistake} from '../public/codriver-rules.js'
import {choose} from '../public/seats.js'
import {freeSeat} from '../public/hitch-rules.js'

const seeded=(s=7)=>()=>(s=(s*16807)%2147483647)/2147483647
const drive=(h,t,secs,o={v:14,busy:9})=>{let r='';for(let i=0;i<secs*10&&!r;i++){t+=.1;r=h.tick(t,.1,o)}return [t,r]}
test('the lines: enough, short, each once, no strong words, every event has one for every mood',()=>{
  assert.ok(all.length>=150);assert.equal(new Set(all.map(q=>q.text)).size,all.length)
  for(const {text} of all){assert.ok(text.length<=90,text);assert.ok(!/\b(perse|vitt|munn|türa|sitt|pask|raisk|lits|debiil|idioot)/i.test(text),text);assert.equal(textOf(numbers.get(text)),text)}
  for(const k of Object.keys(deeds)){assert.ok(groups[k].flat().length>=2,k);for(const m of [CALM,HURT,SHOUT])assert.ok(linesFor(k,m).length,k+' '+m)}
  for(const {text,mood} of voiced){assert.ok(!/[{}$]/.test(text),text);assert.ok(mood>=0&&mood<=3)}
})
test('calm, hurt, shouting, a sulk, and out of the car once it stands',()=>{
  const h=heldur({r:seeded()}),seen=[h.mood];let t=0,out=''
  for(let i=0;i<40&&!out;i++){t+=4;h.did(t,'crash',{hard:.5});if(seen.at(-1)!==h.mood)seen.push(h.mood);if(h.mood===GOING)out=drive(h,t,6,{v:0})[1]}
  assert.deepEqual(seen,[CALM,HURT,SHOUT,SULK,GOING]);assert.equal(out,'out')
})
test('good driving calms him, in a sulk too',()=>{
  const h=heldur({r:seeded()});let t=0
  for(let i=0;i<3;i++){t+=4;h.did(t,'crash',{hard:.5})}
  assert.ok(h.mood>=HURT);[t]=drive(h,t,110);assert.equal(h.mood,CALM)
  while(h.mood!==SULK){t+=4;h.did(t,'crash',{hard:.8})}
  assert.equal(h.call(t+5,'left.2',5),false,'no calls while he sulks')
  drive(h,t,40);assert.ok(h.mood<SULK)
})
test('never the same line twice in a row',()=>{
  const h=heldur({r:seeded(11)});let t=0
  for(let i=0;i<900;i++){t+=5;h.did(t,Object.keys(deeds)[i%Object.keys(deeds).length]);h.tick(t+.1,.1,{v:12,busy:9});if(h.mood>=SULK)h.fresh(t)}
  const said=h.log.map(q=>q.text);assert.ok(said.length>200)
  for(let i=1;i<said.length;i++)assert.notEqual(said[i],said[i-1])
})
test('a crash cuts his bend call off at once; a bend call does not cut a crash off',()=>{
  const h=heldur({r:seeded()});assert.ok(h.call(1,'left.2',5));const words=h.now(1.2).text
  assert.ok(h.did(1.2,'crash'));assert.notEqual(h.now(1.2).text,words);assert.equal(h.log[0].cut,true)
  assert.equal(h.call(1.5,'left.4',6),false);assert.equal(h.did(1.6,'slow'),false)
  assert.ok(h.did(1.7,'person'),'a person outweighs a wall')
  assert.ok(span('Oi.')>=1.5&&span('x'.repeat(200))<=5)
})
test('he counts the posts',()=>{
  const h=heldur({r:()=>.3});h.did(1,'post');h.did(9,'post');h.did(18,'post')
  assert.equal(h.counts.post,3)
  assert.ok(h.log.some(q=>[groups.posts[1]].flat(3).includes(q.text)),h.log.map(q=>q.text).join(' | '))
})
test('his seat: closed vehicles with a front seat, never taken from a player',()=>{
  for(const k of ['Car','Van','SUV','Sport','Laada'])assert.ok(fits(k),k)
  assert.ok(seatFree([],null))
  for(const k of ['Moto','Tank','Tractor','Scooter',''])assert.ok(!fits(k),k)
  assert.ok(!seatFree([1],null));assert.ok(!seatFree([],{at:1}));assert.ok(seatFree([2],{at:2}))
  const type='Car'
  assert.equal(choose([{id:'d',ride:type,nav:{m:0,s:-1}}],'x','d',type),2,'another seat first')
  assert.equal(freeSeat([],'d',type,true),2)
})
test('the server passes on only a sound field, from a driver whose car has the seat',()=>{
  const ride='Car'
  assert.deepEqual(navOf({ride,nav:{m:2,s:5,x:'evil'}}),{m:2,s:5});assert.deepEqual(navOf({ride,nav:{m:0,s:-1}}),{m:0,s:-1})
  for(const nav of [null,1,'a',{m:9,s:1},{m:1,s:all.length},{m:1.5,s:1},{m:1,s:-2},{m:1}])assert.equal(navOf({ride,nav}),undefined)
  assert.equal(navOf({ride:'Moto',nav:{m:1,s:1}}),undefined)
})
test('the mark: clean is a five, a wreck of a drive a one; the worst complaint first; the best is kept',()=>{
  assert.equal(graded({},4000).grade,5)
  const bad=graded({crash:5,post:4,scrape:3,redlight:2,person:1,good:9},4000);assert.equal(bad.grade,1);assert.ok(!bad.list.some(q=>q.k==='good'))
  assert.ok(bad.list.every((q,i)=>!i||q.cost<=bad.list[i-1].cost))
  assert.ok(better({grade:4,cost:20,time:9},{grade:3,cost:1,time:1}));assert.ok(!better({grade:4,cost:20,time:9},{grade:4,cost:20,time:9}))
  for(const k of Object.keys(deeds).filter(mistake))assert.ok(words[k],k)
  assert.equal(runs.length,4);assert.ok(Math.max(...pays)<=20)
  const kept=revive({met:true,muted:1,best:{mere:{grade:4,cost:20,time:200},evil:{grade:5,cost:0,time:1},nomme:{grade:9,cost:0,time:1}}})
  assert.deepEqual(kept,{met:true,muted:false,best:{mere:{grade:4,cost:20,time:200}}})
})
