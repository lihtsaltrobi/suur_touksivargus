import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {active,known,subject,threat,step,amount,street,STRENGTH,FADE,HURT} from '../public/talk-focus-rules.js'
import {blurOf,lift} from '../public/focus-rules.js'
const file=n=>readFileSync(new URL('../public/'+n,import.meta.url),'utf8')

test('on by itself on the high setting only, off on the lower ones and on phones; a choice wins',()=>{
  assert.equal(active(null,0),'on');assert.equal(active(null,2),'off');assert.equal(active(null,4),'off');assert.equal(active(null,0,true),'off')
  assert.equal(active('on',4,true),'on');assert.equal(active('off',0),'off');assert.equal(known('x'),null)
})
test('only in a talk one stands still in: not on the move, on a street, in a fight or over a scene',()=>{
  assert.deepEqual(subject({talk:5.8,self:3.9}),{near:3.9,far:5.8})
  assert.deepEqual(subject({talk:3,self:4}),{near:3,far:3})
  assert.deepEqual(subject({talk:3,self:0}),{near:3,far:3})
  assert.equal(subject({}),null)
  for(const k of ['threat','moving','road','scene'])assert.equal(subject({talk:5,self:4,[k]:true}),null,k)
})
test('a fight is being wanted, aiming, lying down, or health lost in the last seconds',()=>{
  const s={health:100,at:null},calm={health:100,wanted:0,aiming:false,down:false}
  assert.equal(threat(s,calm,10),false)
  assert.equal(threat(s,{...calm,wanted:1},10),true);assert.equal(threat(s,{...calm,aiming:true},10),true);assert.equal(threat(s,{...calm,down:true},10),true)
  assert.equal(threat(s,{...calm,health:90},11),true)
  assert.equal(threat(s,{...calm,health:91},11+HURT-.1),true);assert.equal(threat(s,{...calm,health:92},11+HURT+.1),false)
})
test('cars drive on streets, not on paths nor the paved lanes of the Old Town',()=>{
  assert.ok(street({width:7}));assert.ok(street({width:4}));assert.ok(street({width:6,surface:'sett'}))
  assert.ok(!street({width:4,surface:'sett'}));assert.ok(!street({width:4,surface:'paving_stones'}));assert.ok(!street({width:2.5}));assert.ok(!street({width:7,tunnel:true}))
})
test('it comes and goes in FADE seconds, softly and without a jump',()=>{
  let t=0,last=0,n=0;while(t<1){t=step(t,true,1/60);const a=amount(t);assert.ok(a>=last&&a-last<.09);last=a;n++}
  assert.ok(Math.abs(n/60-FADE)<.03);assert.equal(amount(1),STRENGTH);assert.equal(amount(0),0)
  assert.equal(step(.1,false,1),0)
})
test('all from the player to the other one is sharp, the street behind is not, nor what is close before the lens',()=>{
  for(const z of [3.6,3.9,5,5.8,6.4])assert.equal(blurOf(z,5.8,3.9),0)
  assert.ok(blurOf(30,5.8,3.9)>.9);assert.ok(blurOf(1.5,5.8,3.9)<-.8)
  let last=-1;for(let z=.3;z<500;z*=1.1){const b=blurOf(z,5.8,3.9);assert.ok(b>=last-1e-9);last=b}
})
test('lamps open up more by night than under a white sky, never without bound',()=>{
  assert.ok(lift(0)>lift(1));assert.ok(lift(0)<1&&lift(1)>0)
})
test('wired: names and bubbles are marked, both ends of the frame hand the marks over',()=>{
  assert.equal(file("bloom.js").match(/soft\.apply\(city\.depthTexture,(before|end),city\.texture\)/g).length,1)
  assert.equal(file('bloom.js').match(/[;\n ]last\(\)/g).length,2)
  assert.equal(file('prims-art.js').match(/new T\.Sprite\(words\(/g).length,2)
  assert.match(file('features.js'),/talk-focus\.js/)
  assert.match(file('talk-focus.js'),/Teravussügavus/)
})
