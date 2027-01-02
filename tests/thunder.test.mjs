// B2432: lightning at one place for everyone, its flicker, its bolt and its sound by distance.
import test from 'node:test'
import assert from 'node:assert/strict'
import {strikeAt,flicker,nearness,late,sounds,boltOf,SHOWS,JOINTS,TWIGS,BENDS} from '../public/thunder-rules.js'
import {forecast} from '../public/weather-rules.js'

test('two who stand near each other see the same strike; most come near enough to be heard',()=>{
  const far=[]
  for(let n=0;n<60;n++){
    const a=strikeAt(n,120,-340),b=strikeAt(n,160,-300)
    if(Math.hypot(a.x-b.x,a.z-b.z)<1)assert.ok(Math.abs(a.d-b.d)<60);far.push(a.d)
    assert.equal(a.d,Math.hypot(a.x-120,a.z+340))
  }
  const same=Array.from({length:60},(_,n)=>strikeAt(n,120,-340).x===strikeAt(n,160,-300).x).filter(Boolean).length
  assert.ok(same>=54,same);assert.ok(Math.max(...far)<1750);assert.ok(Math.min(...far)<200,'some are close '+Math.min(...far))
  assert.ok(strikeAt(3,91000,-64000).d<1750,'far from the middle too')
})
test('a strike flickers and is over; near ones are brighter',()=>{
  for(let n=0;n<4;n++){
    assert.equal(flicker(0,n),1);assert.equal(flicker(SHOWS,n),0);assert.equal(flicker(-1,n),0)
    let rises=0;for(let t=.02;t<SHOWS;t+=.01)if(flicker(t,n)>flicker(t-.01,n)+.1)rises++
    assert.ok(rises>=1,'more than one stroke')
  }
  assert.ok(nearness(100)>nearness(2000)&&nearness(5000)>=.3)
})
test('the sound comes later and lower the farther it struck',()=>{
  assert.ok(Math.abs(late(1029)-3)<.01)
  const near=sounds(150),far=sounds(2200)
  assert.ok(near.level>far.level*2&&near.hz>far.hz&&near.swell<far.swell&&near.long<far.long&&near.crack>.5&&far.crack===0)
})
test('the bolt comes down to the ground at its place and has branches that end in the air',()=>{
  const [stem,...twigs]=boltOf(.4217,190);assert.equal(stem.length,JOINTS);assert.equal(twigs.length,TWIGS)
  const foot=stem.at(-1);assert.ok(Math.abs(foot.x)<1e-9&&foot.y===0&&Math.abs(foot.z)<1e-9);assert.equal(stem[0].y,190)
  for(const t of twigs){assert.equal(t.length,BENDS);assert.ok(stem.some(q=>q.x===t[0].x&&q.y===t[0].y));assert.ok(t.at(-1).y>=0&&t.at(-1).y<t[0].y&&t.at(-1).w<t[0].w)}
  for(const line of [stem,...twigs])for(const q of line)for(const k of 'xyzw')assert.ok(Number.isFinite(q[k]))
  assert.deepEqual(boltOf(.4217,190),boltOf(.4217,190))
})
test('the forecast names the strike from its flash on, and none in winter',()=>{
  const a=forecast(185,'summer'),b=forecast(187,'summer'),c=forecast(198.2,'summer')
  assert.equal(a.flash,1);assert.equal(a.bolt,b.bolt);assert.equal(c.bolt,a.bolt+1);assert.ok(Math.abs(b.since-2)<1e-6)
  assert.equal(forecast(20,'summer').bolt??null,null);assert.equal(forecast(185,'winter').bolt??null,null)
})
