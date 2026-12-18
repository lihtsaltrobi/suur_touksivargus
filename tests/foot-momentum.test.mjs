// B1086 (M001) smooth starts and stops on foot, B1087 (M002) momentum, B1088 (M003) an instant answer to the keys.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {glide,stopped,kept,local,walk} from '../public/foot-momentum-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const tick=1/120
// Ticks until the speed reaches share of the target, and the metres covered until standing still.
function until(v,want,share,grounded=true){let n=0;while(Math.hypot(...v)<share*Math.hypot(...want)&&n<1000){v=glide(v,want,tick,grounded);n++}return n*tick}
function coast(v,grounded=true){let d=0,n=0;while(Math.hypot(...v)&&n<1000){v=glide(v,[0,0],tick,grounded);d+=Math.hypot(...v)*tick;n++}return d}

test('B1088 the first tick already moves; B1086 walking pace in about a tenth of a second, a sprint takes longer', () => {
  assert.ok(glide([0,0],[walk,0],tick)[0]>.5,'moves on the first tick')
  const toWalk=until([0,0],[walk,0],.9),toSprint=until([walk,0],[8,0],.97)
  assert.ok(toWalk>.08&&toWalk<.16,'walk '+toWalk);assert.ok(toSprint>.3&&toSprint<.8,'sprint '+toSprint)
})

test('B1087 a walker stops within about a fifth of a metre, a sprinter carries on further; in the air the run goes on', () => {
  const w=coast([walk,0]),s=coast([8,0]),air=coast([8,0],false)
  assert.ok(w>.12&&w<.3,'walk '+w.toFixed(2));assert.ok(s>.4&&s<.8,'sprint '+s.toFixed(2));assert.ok(air>2*s,'air '+air.toFixed(2))
})

test('B1087 turning about slows through standing still; B1086 it ends exactly on what is asked', () => {
  let v=[8,0],low=8;for(let i=0;i<120;i++){v=glide(v,[-8,0],tick);low=Math.min(low,Math.hypot(...v))}
  assert.ok(low<.5);assert.deepEqual(v,[-8,0])
  assert.deepEqual(glide([4.68,0],[walk,0],tick),[walk,0],'snaps the last few centimetres a second')
})

test('B1086 a wall that stops the player stops the velocity into it; a slope that only slows keeps it', () => {
  assert.deepEqual(stopped([8,3],[0,3]),[0,3]);assert.deepEqual(stopped([8,0],[-.1,0]),[0,0])
  assert.deepEqual(stopped([8,0],[6,0]),[8,0])
  assert.deepEqual(kept({v:[3,1],at:10},10.1),[3,1]);assert.deepEqual(kept({v:[3,1],at:10},11),[0,0]);assert.deepEqual(kept(null,0),[0,0])
  // local() undoes advance(): x moves by l cos - f sin, z by -l sin - f cos.
  const a=.7,f=2,l=-1,[gf,gl]=local(l*Math.cos(a)-f*Math.sin(a),-l*Math.sin(a)-f*Math.cos(a),a)
  assert.ok(Math.abs(gf-f)<1e-9&&Math.abs(gl-l)<1e-9)
})

test('B1086 movement.js eases the velocity on foot only, tick by tick, and passes it to advance', () => {
  const m=read('movement.js')
  assert.ok(m.includes('const v=walking?glide(kept(G.footVel,G.elapsed),G.push?.bonk?[0,0]:[ahead*speed,across*speed],step,G.grounded!==false):null'))
  assert.ok(m.includes('const f=((v?v[0]:ahead*speed)-G.kick)*dt,l=p.ride?0:(v?v[1]:across*speed)*dt'))
})
