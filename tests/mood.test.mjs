// B1336: music that follows the situation (mood-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {tension,follow,styleFor,layersFor,heard,change,bands} from '../public/mood-rules.js'

test('standing about is calm, driving is in between, a chase or a fight is tense', () => {
  assert.equal(tension({}),0)
  assert.ok(tension({speed:0})>=.25&&tension({speed:0})<.6)
  assert.ok(tension({speed:30})>tension({speed:5}))
  assert.ok(tension({wanted:10})>=.6&&tension({wanted:50})>tension({wanted:10}))
  assert.ok(tension({fight:1})>=.6&&tension({fight:30})===0)
  assert.ok(tension({fight:10})<tension({fight:2}))
  assert.ok(tension({health:10})>tension({health:100})&&tension({health:10})<.25)
  assert.ok(tension({wanted:50,health:0})<=1)
})

test('tension rises fast and settles slowly', () => {
  assert.equal(follow(NaN,.5,.1),.5)
  let t=0;for(let i=0;i<20;i++)t=follow(t,1,.1)
  assert.ok(t>.85,'after 2 s up: '+t)
  let d=1;for(let i=0;i<20;i++)d=follow(d,0,.1)
  assert.ok(d>.75,'after 2 s down: '+d)
  for(let i=0;i<300;i++)d=follow(d,0,.1)
  assert.ok(d<.1)
})

test('each band has its style, and within it the layers grow from the harmony to everything', () => {
  assert.equal(styleFor(0),'classical');assert.equal(styleFor(.3),'house');assert.equal(styleFor(.7),'rock');assert.equal(styleFor(1),'rock')
  for(const b of bands){
    assert.equal(layersFor(b.from),1,b.style);assert.equal(layersFor(b.to-1e-6),3,b.style)
    assert.equal(layersFor((b.from*2+b.to)/3+1e-6),2,b.style)
  }
  assert.ok(heard('pad',1)&&heard('guitar',1)&&heard('bass',1)&&!heard('kick',1)&&!heard('hat',1))
  assert.ok(heard('kick',2)&&!heard('snare',2)&&!heard('hat',2))
  assert.ok(heard('hat',3)&&heard('clap',3)&&heard('snare',3))
})

test('the style turns tenser after two bars and calmer only after eight', () => {
  assert.equal(change(null,'house',0),'house')
  assert.equal(change('house','house',0),'house')
  assert.equal(change('classical','rock',1),'classical');assert.equal(change('classical','rock',2),'rock')
  assert.equal(change('rock','house',7),'rock');assert.equal(change('rock','house',8),'house')
})
