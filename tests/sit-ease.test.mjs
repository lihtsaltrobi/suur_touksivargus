// B1162 (M094): sitting down and getting up go over a moment.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {takes,lean,seated,toward,shape,hips,mix} from '../public/sit-ease-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const rot=x=>({x,y:0,z:0})
const joints=(leg,shin,arm)=>({legs:[{rotation:rot(leg)},{rotation:rot(-leg)}],shins:[{rotation:rot(shin)},{rotation:rot(shin)}],arms:[{rotation:rot(arm)},{rotation:rot(-arm)}],body:{rotation:rot(0)}})

test('B1162 the seated weight goes the whole way in a fraction of a second, smoothly', () => {
  let s=0,n=0;while(s<1&&n<100){s=toward(s,true,1/60);n++}
  assert.ok(Math.abs(n/60-takes)<.03,String(n));assert.equal(toward(1,true,.1),1);assert.equal(toward(.1,false,.5),0)
  assert.equal(shape(0),0);assert.equal(shape(1),1);assert.equal(shape(.5),.5)
})

test('B1162 the hips meet the seat and the ground at the ends, whichever height the place is at', () => {
  const drop=.41
  assert.ok(Math.abs(hips(0,true,drop)+drop)<1e-9,'sitting down starts where it stood');assert.equal(hips(1,true,drop),seated.hips)
  assert.ok(Math.abs(hips(1,false,drop)-(drop+seated.hips))<1e-9,'getting up starts where it sat');assert.ok(Math.abs(hips(0,false,drop))<1e-12)
})

test('B1162 half way the legs are half folded and the torso leans forward; at the ends nothing is changed', () => {
  const j=joints(.4,-.2,.3),b={position:{y:0}};mix(j,b,.5,false,.41)
  assert.ok(Math.abs(j.legs[0].rotation.x-(.4+(seated.leg-.4)*.5))<1e-9);assert.ok(Math.abs(j.body.rotation.x+lean)<1e-9);assert.ok(b.position.y<0)
  const k=joints(seated.leg,seated.shin,seated.arm),c={position:{y:seated.hips}};mix(k,c,1,true,.41);assert.equal(k.legs[0].rotation.x,seated.leg);assert.equal(c.position.y,seated.hips)
  const m=joints(.2,0,0);mix(m,{position:{y:0}},0,false,.41);assert.equal(m.legs[0].rotation.x,.2);mix({},null,.5,true)
})

test('B1162 sit-ease.js lays it on every figure after sync.js poses it and sits by what the snapshot says', () => {
  const s=read('sit-ease.js');assert.ok(s.includes('onFrame(471,')&&s.includes('(q.bench||q.stand?.sit)&&!q.ride&&!q.moving&&!q.swimming'))
  assert.ok(read('features.js').includes("import './sit-ease.js' // B1162"))
  const y=read('sync.js');assert.ok(y.includes('o.body.position.y=-.73')&&y.includes('legs[i].rotation.x=1.53;shins[i].rotation.x=-1.52'),'the seated pose it mixes with')
})
