// B1159 (M091): grabbing and moving the loose things of the street by hand: mass classes, reach, where it is held,
// the walking pace, throw and drop, the arc with its bounce, what it meets, and the shared rest spot.
import test from 'node:test'
import assert from 'node:assert/strict'
import {reach,classOf,grabbable,burden,holdAt,free,nearest,throwOf,dropOf,flight,meets,MOST,keyOf,entry,validMoved,change,settled,calm} from '../public/grab-rules.js'
import {things} from '../public/thing-rules.js'
import {hands,validToss} from '../public/breakables-rules.js'
import {encode,yawed} from '../public/topple-rules.js'
import {validState} from '../server/state.mjs'

test('the weight decides: light loose things are carried, a wheelie bin dragged, posts and shelters never',()=>{
  for(const k of ['cone','box','crate','chair'])assert.equal(classOf(k),'carry',k)
  assert.equal(classOf('bin'),'drag')
  for(const k of ['lamp','sign','bench','shelter','bollard','adBig','nothing'])assert.equal(classOf(k),null,k)
  assert.ok(grabbable('cone')&&!grabbable('lamp'))
})
test('carrying slows a little, the heavier the more; dragging a bin about halves the walk',()=>{
  assert.ok(burden('box')>burden('crate')&&burden('crate')>=.8&&burden('crate')<1)
  assert.ok(burden('bin')>=.45&&burden('bin')<=.7)
  assert.equal(burden('lamp'),1)
})
test('held before the chest when carried, a metre ahead on the ground and tipped back when dragged',()=>{
  const p={x:10,y:2,z:5}
  assert.deepEqual(holdAt('cone',p,0),{...hands(p,0),tilt:0})
  const d=holdAt('bin',p,Math.PI/2)
  assert.ok(Math.abs(d.x-(10-1.05))<1e-9&&Math.abs(d.z-5)<1e-9&&d.y===null&&d.tilt>0)
})
test('only on foot in the city, with empty hands and no menu open',()=>{
  const s={room:'city'}
  assert.ok(free(s))
  for(const k of ['ride','seat','carry','swimming','down','modal','holding','game'])assert.ok(!free({...s,[k]:'x'}),k)
  assert.ok(!free({room:'arena'})&&!free(null))
})
test('the nearest grabbable thing within reach and a step of height; one already taken is not',()=>{
  const p={x:0,y:0,z:0}
  const list=[{kind:'cone',x:1.5,y:0,z:0},{kind:'box',x:.8,y:0,z:0,was:[1]},{kind:'lamp',x:.3,y:0,z:0},{kind:'chair',x:0,y:3,z:.5},{kind:'crate',x:0,y:.2,z:1}]
  assert.equal(nearest(list,p).kind,'crate')
  assert.equal(nearest([{kind:'cone',x:reach+.1,y:0,z:0}],p),null)
})
test('a throw: light things fly farther than a crate, a bin is not thrown; aiming up lifts the arc',()=>{
  const cone=throwOf('cone'),crate=throwOf('crate')
  assert.ok(cone.v>crate.v&&crate.v>3)
  assert.equal(throwOf('bin'),null)
  assert.ok(throwOf('cone',.5).u>throwOf('cone',0).u&&throwOf('cone',-.5).u<throwOf('cone',0).u)
})
test('letting go keeps the player\'s own velocity, no faster than a sprint; standing it just falls',()=>{
  const d=dropOf(0,-4,1)
  assert.equal(d.v,4);assert.ok(Math.abs(d.a)<1e-9);assert.equal(d.u,0)
  assert.equal(dropOf(30,0,0).v,7)
  assert.deepEqual(dropOf(0,0,.7),{v:0,u:0,a:.7})
})
test('it leaves the hands the way it is thrown, a hard throw head over heels, a drop just falls',()=>{
  const f=flight(6,3,Math.PI/2)
  assert.ok(Math.abs(f.v[0]+6)<1e-9&&f.v[1]===3&&Math.abs(f.v[2])<1e-9)
  assert.ok(Math.hypot(...f.w)>2&&Math.abs(f.w[0]*f.v[0]+f.w[2]*f.v[2])<1e-9,'turns about the line across its way')
  // Forward: the top goes the way it flies (w x up points along v).
  assert.ok(f.w[1]===0&&(f.w[2]*-1)*f.v[0]+f.w[0]*f.v[2]>0)
  assert.equal(Math.hypot(...flight(2,0,1).w),0)
})
test('in flight it gives a passer-by a light knock, not over his head',()=>{
  const people=[{x:5,z:5}]
  assert.equal(meets({x:5.3,z:5,up:1.2},people),people[0])
  assert.equal(meets({x:5.3,z:5,up:2.2},people),null)
  assert.equal(meets({x:8,z:5,up:1},people),null)
})
test('the rest spot in the room state: one entry a thing, checked, capped with the oldest out',()=>{
  const e=entry('cone',10.04,20.4,14.123,18.9,1.2345,1000.4)
  const key=keyOf('cone',10.04,20.4)
  assert.equal(key,'moved:cone:10:20')
  assert.ok(validMoved(key,e))
  assert.ok(!validMoved(key,{...e,k:'lamp'})&&!validMoved('moved:cone:11:20',e)&&!validMoved(key,{...e,X:NaN})&&!validMoved(key,{...e,X:900})&&!validMoved(key,{...e,more:1}))
  assert.ok(validState('city',{[key]:e}))
  // B2327: with how it lies there: on its side, on top of another.
  const lies={...entry('cone',10.04,20.4,14.123,18.9,1.2345,1000.4,3.21)};lies.end=encode([[0,14.12,3.21,18.9,...yawed(1),0,0]],{x:lies.X,y:lies.Y,z:lies.Z})
  assert.ok(validMoved(key,lies)&&validState('city',{[key]:lies}))
  assert.ok(!validMoved(key,{...lies,end:'?'})&&!validMoved(key,{...lies,Y:undefined})&&!validMoved(key,{...lies,end:lies.end+lies.end}))
  assert.ok(!validState('city',{[key]:{...e,k:'shelter'}}))
  const many=n=>Object.fromEntries(Array.from({length:n},(_,i)=>{const o=entry('box',i*3,5,i*3+1,6,0,100+i);return [keyOf('box',o.x,o.z),o]}))
  assert.ok(validState('city',many(MOST)));assert.ok(!validState('city',many(MOST+1)))
  const c=change(many(MOST),e)
  assert.equal(c[key],e);assert.equal(c[keyOf('box',0,5)],null);assert.equal(Object.keys(c).length,2)
  assert.equal(Object.keys(change(many(3),e)).length,1)
})
test('a drop and a dragged bin let go pass as a toss event, with their speed up',()=>{
  const e={k:'cone',x:5,z:5,X:6,Y:1,Z:4,a:.5,v:0,u:0}
  assert.ok(validToss(e)&&validToss({...e,k:'bin'})&&validToss({...e,u:3.2})&&!validToss({...e,u:NaN}))
})
test('a menu closing: the key or click that closed it does nothing for a moment',()=>{
  assert.ok(!settled(10,10+calm/2))
  assert.ok(settled(10,10+calm))
  assert.ok(things.cone.kg<things.crate.kg)
})
