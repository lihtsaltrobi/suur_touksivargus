// B1324: the Doppler effect of passing vehicles (passing-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {doppler,follow,nearest,voice,engineOf,fall,muffle,far,voices,sound} from '../public/passing-rules.js'

test('a car coming closer sounds higher and one going away lower, as physics says', () => {
  // 50 km/h straight at a standing listener and straight away from one.
  const v=50/3.6,up=doppler(0,-40,0,v,0,0,0,0),down=doppler(0,40,0,v,0,0,0,0)
  assert.ok(Math.abs(up-sound/(sound-v))<1e-12&&Math.abs(down-sound/(sound+v))<1e-12)
  // The drop as it passes is about one and a half semitones.
  const semitones=12*Math.log2(up/down)
  assert.ok(semitones>1.2&&semitones<1.6,'semitones '+semitones)
  // Going across the line of hearing, at the closest point, there is no shift; nor when both move together.
  assert.equal(doppler(0,0,v,0,0,5,0,0),1)
  assert.ok(Math.abs(doppler(0,-10,0,v,0,0,0,v)-1)<1e-12)
  // A listener running towards a still source hears it higher too.
  assert.ok(doppler(0,-10,0,0,0,0,0,-5)>1)
  // Never wild, even at absurd speeds.
  assert.ok(doppler(0,-10,0,1000,0,0,0,0)<=1.6&&doppler(0,10,0,1000,0,0,0,0)>=.6&&doppler(0,0,5,5,0,0,0,0)===1)
})

test('speed is followed smoothly, and a jump is never heard as speed', () => {
  let q
  for(let i=0;i<=180;i++)q=follow(q,i*.25,0,i/60)
  assert.ok(Math.abs(q.vx-15)<.1&&Math.abs(q.vz)<1e-9&&q.s>14&&q.s<=15&&!q.fresh,'vx '+q.vx+' s '+q.s)
  // A teleport of 500 m, a pause of a second, or time running back each start again at rest.
  for(const next of [follow(q,500,0,3+1/60),follow(q,45.25,0,4.2),follow(q,45,0,.5)])assert.ok(next.fresh&&next.vx===0&&next.s===0)
  // A bus that moves in steps (every third frame) is still heard at a steady speed for its engine.
  let b,lo=Infinity,hi=0
  for(let i=0;i<=480;i++){b=follow(b,Math.floor(i/3)*3*.15,0,i/60);if(i>360){lo=Math.min(lo,b.s);hi=Math.max(hi,b.s)}}
  assert.ok(hi-lo<.3&&Math.abs(b.s-9)<.6,'s '+lo+'..'+hi)
})

test('the nearest three within hearing, without the ride the player is in', () => {
  const list=Array.from({length:10},(_,i)=>({id:i,x:i*10,z:0}))
  assert.deepEqual(nearest(list,0,0).map(o=>o.q.id),[0,1,2])
  assert.deepEqual(nearest(list,0,0,q=>q.id===0).map(o=>o.q.id),[1,2,3])
  assert.equal(nearest(list,500,0).length,0)
  assert.ok(voices===3&&nearest(list,45,0).length===voices)
})

test('engines by kind, loud close by, gone at the edge, dull behind glass', () => {
  assert.equal(engineOf('Bus','bus'),'Truck');assert.equal(engineOf('Bus','coach'),'Truck');assert.equal(engineOf('','tram'),'')
  assert.equal(engineOf('Sport','Sport'),'Sport');assert.equal(engineOf('Hover','Hover'),'Car')
  const car=voice('Car','Car',14,5),tram=voice('','tram',10,5),still=voice('Car','Car',0,5),far1=voice('Car','Car',14,far)
  assert.ok(car.engine.level>0&&car.engine.hz>40&&car.tyres.level>0)
  assert.ok(tram.engine.level===0&&tram.tyres.level>voice('Car','Car',10,5).tyres.level)
  assert.ok(still.tyres.level===0&&still.engine.level>0,'an idling engine is heard')
  assert.ok(far1.engine.level===0&&far1.tyres.level===0)
  for(let m=0;m<far;m+=5)assert.ok(fall(m+5)<=fall(m))
  assert.ok(voice('Car','Car',25,5).tyres.level>car.tyres.level&&voice('Car','Car',25,5).tyres.hz>car.tyres.hz)
  assert.ok(muffle(5,true)<=900&&muffle(5,false)>5000&&muffle(60,false)<muffle(5,false))
})
