// B1158 (M090): the palms on the grips of a handlebar and on the sides of a carried crate.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {grips,crate,spot,lay} from '../public/hand-place-rules.js'
import {palm} from '../public/stroke-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const joint=()=>({rotation:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}}})
const shoulder=[.268,1.455+.23,0] // a scooter rider's right shoulder in the scooter's frame (sync.js lifts the body .23)

test('B1158 the grips are where the art draws them, the left mirroring the right', () => {
  // B1822: those of the hand-built stand-ins; the ones made in Blender: cycles-model.test.mjs
  assert.ok(read('vehicles-art.js').includes('box(o,ink,0,1.4,-.45,.7,.08,.09)'),'the scooter bar is .7 m wide at 1.4 m')
  assert.ok(read('vehicles-art.js').includes('box(o,ink,d*.393,1.34,-.46,.184,.111,.061)'),'the motorbike grips')
  assert.ok(read('cycle-art.js').includes('tube(o,ink,[d*.2,1.095,-.285],[d*.31,1.1,-.22],.042)'),'the bicycle grips')
  for(const k of Object.keys(grips)){const [l,r]=[spot(k,-1),spot(k,1)];const mid=k==='Sidecar'?-.42:0;assert.ok(Math.abs(l[0]+r[0]-2*mid)<1e-9,k);assert.equal(l[1],r[1]);assert.equal(l[2],r[2])}
  assert.equal(spot('Car',1),null);assert.equal(spot('Skate',1),null)
})

test('B1158 the palm lands on the spot, and the arm turns only as the solver says', () => {
  for(const [type,from] of [['Bolt',shoulder],['crate',[.268,1.455,0]]]){
    const s=spot(type,1),v={x:s[0]-from[0],y:s[1]-from[1],z:s[2]-from[2]},arm=joint(),fore=joint()
    const j=lay(arm,fore,v),q=palm({x:arm.rotation.x,z:arm.rotation.z,bend:fore.rotation.x})
    assert.ok(Math.hypot(q.x-v.x,q.y-v.y,q.z-v.z)<1e-6,type);assert.equal(arm.rotation.y,0);assert.ok(j.bend>0,'the elbow bends')
  }
})

test('B1158 the crate palms lie just outside its sides, near the carrier', () => {
  const s=spot('crate',-1);assert.ok(s[0]<-crate.half&&s[0]>-crate.half-.1);assert.ok(s[2]<crate.near&&s[2]>crate.near-.25)
})

test('B1158 hand-place.js runs after the poses, the lean and the feet, for players and street riders', () => {
  const s=read('hand-place.js');assert.ok(s.includes('onFrame(475,'));assert.ok(s.includes("if(q.carry&&o.load)hold(o,o,o.body.userData.joints,'crate')"))
  assert.ok(s.includes('if(rec.mount&&spot(rec.mount.type,1)'));assert.ok(read('features.js').includes("import './hand-place.js' // B1158"))
})
