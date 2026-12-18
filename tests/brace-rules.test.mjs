// B1097 (M012): stopping looks different by speed: a runner braces through the slide, a walker just stops.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {brace,pose,mix} from '../public/brace-rules.js'
import {glide} from '../public/foot-momentum-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const dt=1/60
// A figure at speed v lets go of the keys: the most brace through the stop (the slide from foot-momentum-rules.js).
function stop(v){
  const s={};let vel=[v,0],most=0
  for(let i=0;i<60;i++)brace(s,v,dt,true)
  for(let i=0;i<60;i++){for(let k=0;k<2;k++)vel=glide(vel,[0,0],1/120);most=Math.max(most,brace(s,Math.hypot(...vel),dt,true))}
  return {most,after:brace(s,0,1,true)}
}

test('B1097 a sprinter braces fully as it stops, a walker not at all; it lets go once stopped', () => {
  const run=stop(8),walk=stop(4.7)
  assert.ok(run.most>.9,'sprint '+run.most);assert.equal(walk.most,0,'walk');assert.ok(run.after<.01)
})

test('B1097 running on, turning or riding is no brace', () => {
  const s={};let most=0
  for(let i=0;i<120;i++)most=Math.max(most,brace(s,8,dt,true));assert.equal(most,0)
  const r={};for(let i=0;i<60;i++)brace(r,8,dt,false);for(let i=0;i<30;i++)most=Math.max(most,brace(r,0,dt,false));assert.equal(most,0)
})

test('B1097 the pose: the leading leg out straight, the back knee bent, the torso back, the hips down', () => {
  assert.ok(pose.lead>.6&&pose.back<0&&pose.backShin<-.5&&pose.torso>0&&pose.drop>0)
  assert.equal(mix(.2,pose.lead,0),.2);assert.equal(mix(.2,pose.lead,1),pose.lead)
  const m=read('sync.js')
  assert.ok(m.includes('const bw=brace(o.brake??={},o.raw||0,dt,')&&m.includes('l.userData.sunk=true'))
})
