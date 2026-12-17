import test from 'node:test'
import assert from 'node:assert/strict'
import {onRoof,fade,hold,step,bars,events,refuse,most} from '../public/rooftops-rules.js'

const roof={x:627,z:152,y:24,street:-1,grounded:true}
test('B1026: the tune belongs to the roofs inside the town wall only',()=>{
  assert.ok(onRoof(roof))
  assert.ok(!onRoof({...roof,y:-.9}),'on the street');assert.ok(!onRoof({...roof,y:1.2}),'on a kiosk or a kerb')
  assert.ok(!onRoof({...roof,grounded:false}),'in the air');assert.ok(!onRoof({...roof,x:0,z:0}),'the office is outside the old town')
})
test('B1026: it fades in and out, and a leap between roofs does not cut it',()=>{
  let level=0;for(let t=0;t<3;t+=.1)level=fade(level,0,.1);assert.equal(level,1)
  for(let t=0;t<hold-.1;t+=.1)level=fade(level,t,.1);assert.equal(level,1,'still there while jumping')
  const next=fade(level,hold,.1);assert.ok(next<1&&next>.9,'no sudden stop')
  for(let t=0;t<5;t+=.1)level=fade(level,hold+t,.1);assert.equal(level,0)
})
test('B1026: the tune loops for everyone alike with sane notes',()=>{
  const all=Array.from({length:bars*16},(_,n)=>events(n))
  assert.ok(all.flat().length>150);assert.deepEqual(events(5),events(5+bars*16*3))
  for(const e of all.flat())for(const n of [].concat(e.n))assert.ok(n>=36&&n<=84&&e.g>0&&e.g<.4&&e.d>0)
  assert.ok(step*bars*16>30,'long enough not to nag')
})
test('B1026: an own song is an audio file of a sane size',()=>{
  assert.equal(refuse({name:'lugu.mp3',type:'audio/mpeg',size:5e6}),'');assert.equal(refuse({name:'lugu.MP3',type:'',size:5e6}),'')
  assert.match(refuse({name:'pilt.png',type:'image/png',size:10}),/helifail/);assert.match(refuse({name:'a.mp3',type:'audio/mpeg',size:most+1}),/suur/);assert.ok(refuse(undefined))
})
