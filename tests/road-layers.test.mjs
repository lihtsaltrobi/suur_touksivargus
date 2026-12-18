import test from 'node:test'
import assert from 'node:assert/strict'
import {ladder,lift,rankOf,rank,steps,bias,decal} from '../public/road-layers.js'

test('B1610: every road layer has its own lift and rank, both rising from the ground up',()=>{
  const names=ladder.map(l=>l[0])
  assert.equal(new Set(names).size,names.length)
  for(let i=1;i<ladder.length;i++){
    const [name,h,r]=ladder[i],[below,g,q]=ladder[i-1]
    // At least 3 mm apart, so close by the lift alone keeps them apart, and one rank up, which far off does.
    assert.ok(h-g>=.0029,`${name} over ${below}`)
    assert.equal(r,q+1,`${name} over ${below}`)
  }
  assert.deepEqual(ladder[0],['ground',0,0])
})
test('B1610: each lift the road surface uses lands on its own rank',()=>{
  // Bare strips by their lift: tracks, aprons, pistes, paving (streets.js rail, tram, band, field; airfield, slopes, plaza).
  for(const [h,name] of [[.03,'bed'],[.033,'bed'],[.052,'sleepers'],[.053,'sleepers'],[.06,'apron'],[.068,'rails'],[.069,'rails'],
    [.079,'tram'],[.08,'tram'],[.084,'stripe'],[.09,'paint'],[.091,'line']])assert.equal(rank(h,'bare'),rankOf[name],`${h}`)
  // Every surface cut against its neighbours shares one rank, whatever its lift.
  for(const h of [.045,.052,.06,.061,.067,.068,.074,.081])assert.equal(rank(h,'surface'),rankOf.surface)
  // Paint lies over every surface and every bare strip it may cross.
  for(const [h,name] of [[.06,'paint'],[.072,'paint'],[lift.paint,'paint'],[lift.line,'line'],[lift.symbol,'symbol']])assert.equal(rank(h,'paint'),rankOf[name])
  for(const kind of ['bare','surface'])for(const h of [.03,.06,.074,.08])assert.ok(rank(h,'paint')>rank(h,kind))
  // The road lies over the ground and the tracks it crosses, the tram's band over the road, its rails over the band.
  assert.ok(rankOf.surface>rank(.069,'bare')&&rank(.079,'bare')>rankOf.surface&&rank(.091,'bare')>rank(.079,'bare'))
})
test('B1610: the depth bias is whole steps of a 24-bit buffer, and decals sit over the top rank',()=>{
  assert.equal(bias*2**23,steps)
  assert.ok(steps>=2)
  assert.ok(-decal>rankOf.symbol*steps)
  // Far off the pull stays small next to what it fixes: at 300 m with the 5 cm near plane a step is about 11 cm,
  // so the top rank comes some 2 m forward along the view ray: at the low angle of such a view that hides only the
  // lowest centimetres of what stands on the road.
  const step=z=>2**-24*z*z/.05
  assert.ok(step(300)>lift.surface&&step(300)*rankOf.symbol*steps<2.5)
})
