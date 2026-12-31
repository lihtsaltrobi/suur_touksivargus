// B2120: every mix of the five directions has a title, players of different kinds get different ones, and only an earned one is worn.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as F from '../public/fame-titles.js'
import {keys} from '../public/fame-rules.js'
import {fameStore} from '../server/fame.mjs'
import {maine} from '../server/msg/fame.mjs'
const T=1.8e12,S=(law=0,folk=0,under=0,trade=0,fame=0)=>({law,folk,under,trade,fame})

test('about 25 titles or more, each with its own short name and a way to it',()=>{
  assert.ok(F.titles.length>=25);assert.equal(new Set(F.titles.map(q=>q.name)).size,F.titles.length)
  for(const [i,q] of F.titles.entries()){assert.ok(q.name.length<=24,q.name);assert.ok(Object.keys(q.need).every(k=>keys.includes(k)));assert.equal(F.worn({...S(),...q.need}),i,q.name+' is worn by one who has just what it asks')}
})
test('every mix gives a title, and whoever stands out in anything is no mere Kodanik',()=>{
  const v=[-60,0,60],seen=new Set()
  for(const a of v)for(const b of v)for(const c of v)for(const d of v)for(const e of [0,60]){const w=F.worn(S(a,b,c,d,e));assert.ok(F.titles[w]);seen.add(w);assert.equal(w===0,!(a||b||c||d||e))}
  assert.ok(seen.size>=14,'only '+seen.size)
})
test('the players of the simulation (docs/reputation.md) are called different things',()=>{
  const kinds=[S(28,49,1,80,1),S(-86,-60,77,-37,24),S(11,37,0,71,15),S(-13,39,1,0,79),S(53,84,-9,26,13),S(-28,42,30,53,51),S(6,11,0,31,0),S(-33,-29,11,-8,16),S(0,13,0,0,40)]
  const l=kinds.map(s=>F.titles[F.worn(s)].name);assert.ok(new Set(l).size>=8,l.join(', '));console.log(l.join(', '))
})
test('the chosen title is worn while it is earned; a page cannot take another',()=>{
  const f=fameStore(),out=[],w={fame:f,send:(s,m)=>out.push(m)},p={uid:'a',room:'city'},c={};let now=T;const say=o=>maine.maine({maine:o},{s:1,p,now:now+=1000,c,w})
  assert.equal(f.label('a',T),F.OFFSET)
  for(let i=0;i<60;i++){f.act('a','business',T);f.act('a','care',T);f.act('a','rap',T)}
  const l=F.earned(f.view('a',T).s);assert.ok(l.length>=3);say({title:l.at(-2)});assert.equal(out.at(-1).maine.title,l.at(-2));assert.equal(f.label('a',now),F.OFFSET+l.at(-2))
  say({title:F.titles.findIndex(q=>q.name==='Linna hirm')});assert.equal(out.at(-1).maine.title,l.at(-2));for(const x of ['1',1.5,-2,999,null])say({title:x});assert.equal(out.at(-1).maine.title,l.at(-2))
  say({title:-1});assert.equal(out.at(-1).maine.title,undefined);assert.equal(f.label('a',now),F.OFFSET+l[0]);f.close()
  assert.equal(F.tagOf(F.OFFSET)[1],'Kodanik');assert.equal(F.tagOf(50),null);assert.equal(F.tagOf(undefined),null);assert.ok(!F.tagOf(F.OFFSET+999))
})
test('every direction says what its next step opens',()=>{
  for(const k of keys){assert.ok(F.nextStep(S(),k)[0]>0);assert.equal(F.nextStep({[k]:100},k),null);for(const [,t] of F.steps[k])assert.ok(t.length<=60)}
  for(const i of F.nearest(S(20)))assert.ok(F.short(S(20),i)>0)
})
