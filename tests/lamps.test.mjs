import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spots,fresh,brake,glow,facing,pool,pace,sluggish,far} from '../public/lamp-rules.js'
import {vehicles} from '../public/motion.js'

const run=(s,from,to,seconds,fps=60)=>{let on=false;for(let t=0;t<seconds;t+=1/fps)on=brake(s,from+(to-from)*t/seconds,1/fps);return on}
test('every vehicle one can drive has its lamps at its ends',()=>{
  for(const type of Object.keys(vehicles)){const s=spots[type],end=['Bike','Skate','Solo'].includes(type)?.4:.5;assert.ok(s,type);assert.ok(s.front[2]<-end&&s.rear[2]>end,type)}
})
test('the brake lamp shows real slowing and standing still, not coasting or speeding up',()=>{
  const s=fresh()
  assert.equal(run(s,0,14,4),false)
  assert.equal(run(s,14,14,2),false)
  assert.equal(run(s,14,11,3),false,'lifting off the throttle')
  assert.equal(run(s,11,3,1.2),true,'the brake')
  assert.equal(run(s,3,3,1),false)
  assert.equal(run(s,3,0,.5),true);assert.equal(run(s,0,0,2),true,'waiting at a light')
  assert.equal(run(s,0,6,2),false)
})
test('another player\'s speed arrives in steps and the lamp does not flicker',()=>{
  const s=fresh();for(let i=0;i<120;i++)brake(s,20,1/60)
  let flips=0,was=null,v=20
  for(let i=0;i<90;i++){if(i%6===0)v=Math.max(0,v-.6);const on=brake(s,v,1/60);if(i>20){if(was!==null&&on!==was)flips++;was=on}}
  assert.equal(was,true);assert.equal(flips,0)
})
test('night brings the pool of light, braking brightens the rear, a wreck is dark',()=>{
  const day=glow(0,false),night=glow(1,false)
  assert.equal(day.road,0);assert.ok(day.front>0&&night.front>day.front&&night.road===1)
  for(const n of [0,.5,1])assert.ok(glow(n,true).rear>glow(n,false).rear+.3)
  assert.equal(glow(1,false,2).other,0);assert.ok(glow(1,false,2).front>0)
  assert.deepEqual(Object.values(glow(1,true,3)).every(v=>v===0),true)
})
test('a lamp is seen from its own side and fades out far away; the pool fades at its edges',()=>{
  assert.ok(facing(1,10)===1&&facing(-.5,10)===0&&facing(1,far)===0&&facing(1,far-20)<1)
  for(const [x,y] of [[-1,.5],[1,.5],[0,0],[0,1]])assert.ok(pool(x,y)<.02,x+','+y)
  assert.ok(pool(.1,.35)>.4)
  let m=.016;for(let i=0;i<60;i++)m=pace(m,.2);assert.ok(m>sluggish);m=pace(.016,5);assert.ok(m<sluggish,'one long frame is no slow device')
})

// B1641: the pools of light on the ground light what they fall on and lie on it; the headlights' a patch of beam.
test('B1641 a car\'s headlight pool is a patch of beam in front of it, never a white sheet down the road',async()=>{
  const {BEAM,beamLevel,GRID,corner,FALL}=await import('../public/lamp-rules.js')
  assert.ok(BEAM.long<30&&BEAM.wide<17&&BEAM.smallLong<16&&BEAM.smallWide<8,'shorter and narrower than B1225')
  assert.ok(BEAM.level<.55&&BEAM.rear<.5)
  assert.ok(FALL>1.7,'falls off sooner towards its far end')
  assert.ok(pool(0,.9)<pool(0,.5)*.35)
  assert.equal(beamLevel(1,0),1)
  assert.ok(Math.abs(beamLevel(1,1)-BEAM.snow)<1e-12&&BEAM.snow<1)
  // The grid's corners span the quad.
  assert.deepEqual(corner(0,0),[-.5,-.5]);assert.deepEqual(corner(GRID,GRID),[.5,.5])
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const lamps=src('lamps.js')
  // Multiplied (dst × (1 + pool)), so it can at most double what is there; no more 4 pixels' depth slope.
  assert.match(lamps,/blendSrc:T\.DstColorFactor,blendDst:T\.OneFactor/)
  assert.match(lamps,/polygonOffsetFactor:-1,/)
  assert.doesNotMatch(lamps,/polygonOffsetFactor:-4/)
  assert.match(lamps,/new T\.PlaneGeometry\(1,1,GRID,GRID\)/)
  assert.match(lamps,/registerEffects\(mesh,\.\.\.lies\)/)
  assert.match(lamps,/lie\(roads,puddles,m4,\.13\)/)
  assert.match(src('night.js'),/lie\(grounds,lit,m,\.14\)/)
})
