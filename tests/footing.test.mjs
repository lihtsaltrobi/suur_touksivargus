// B1112 (M030): a figure walks by what is under its feet.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ways,footing,toward,paceOf,lay} from '../public/footing-rules.js'
import {under} from '../public/surface-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const rot=x=>({x,y:0,z:0})
const joints=leg=>({legs:[{rotation:rot(leg)},{rotation:rot(-leg)}],shins:[{rotation:rot(0)},{rotation:rot(0)}],arms:[{rotation:rot(0)},{rotation:rot(0)}],body:{rotation:rot(0)}})

test('B1112 ice is slowest, then snow and slush; dry ground and the wet are walked as ever', () => {
  assert.ok(ways.ice.pace<ways.snow.pace&&ways.snow.pace<ways.slush.pace&&ways.slush.pace<1)
  for(const k of ['asphalt','grass','floor','cobbles'])assert.equal(footing(k),null)
  assert.equal(footing('wet').pace,1);assert.equal(paceOf(null,1),1);assert.equal(paceOf(ways.ice,1),ways.ice.pace);assert.equal(paceOf(ways.ice,.5),(1+ways.ice.pace)/2)
  assert.equal(footing(under({ice:true})),ways.ice);assert.equal(footing(under({snow:true})),ways.snow);assert.equal(footing(under({road:true,rain:.5})),ways.wet)
})

test('B1112 on ice short steps with the arms out, in snow the knee comes up, in the rain a hunch', () => {
  const i=joints(.6);lay(i,ways.ice,1)
  assert.ok(Math.abs(i.legs[0].rotation.x-.6*ways.ice.stride)<1e-9);assert.ok(i.arms[0].rotation.z<0&&i.arms[1].rotation.z>0,'both arms out');assert.equal(i.body.rotation.x,-ways.ice.hunch)
  const s=joints(.6);lay(s,ways.snow,1)
  assert.ok(s.shins[0].rotation.x<-.4,'the forward knee bends');assert.equal(s.shins[1].rotation.x,0,'not the one behind')
  const w=joints(.6);lay(w,ways.wet,1);assert.equal(w.body.rotation.x,-ways.wet.hunch);assert.equal(w.legs[0].rotation.x,.6)
  const h=joints(.6);lay(h,ways.ice,.5);assert.ok(Math.abs(h.arms[1].rotation.z-ways.ice.arms/2)<1e-9,'half way in')
  lay({},ways.ice,1);lay(joints(.6),null,1)
})

test('B1112 it eases in and out', () => {
  let w=0;for(let k=0;k<10;k++)w=toward(w,1,.05);assert.ok(w>.7&&w<1)
  assert.ok(Math.abs(toward(.5,0,10))<1e-9) // B1636: by the frame time (frame-rules.js), so all but there
})

test('B1112 footing.js lays it between the walk and the lean, and movement.js slows the player by it', () => {
  const f=read('footing.js');assert.ok(f.includes('onFrame(471,')&&f.includes("G.footing=paceOf(s.way,s.w)")&&f.includes("kind==='wet'&&!(today.rain>.2)?null"))
  const m=read('movement.js');assert.ok(m.includes("*(G.footing??1)*(G.pace??1)*slower(hurt(w.stats?.health))"))
  assert.ok(read('features.js').includes("import './footing.js' // B1112"))
})
