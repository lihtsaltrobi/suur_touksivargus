// B1089 (M004): blending between poses by inertialization.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {blend,fade,stale} from '../public/pose-blend-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const close=(a,b,e=1e-9)=>a.every((v,i)=>Math.abs(v-b[i])<e)

test('B1089 the frame a state changes looks like the one before; the difference fades in about a tenth of a second', () => {
  const s={},dt=1/60
  blend(s,'stand',[0,0,0],0);blend(s,'stand',[.1,0,.2],dt)
  const first=blend(s,'walk',[.6,-.5,.2],2*dt)
  assert.ok(close(first,[.1,0,.2]),'no snap on the first frame')
  let v;for(let i=3;i<=12;i++)v=blend(s,'walk',[.6,-.5,.2],i*dt)
  const left=Math.abs(v[0]-.6)/.5;assert.ok(left<.25&&left>0,'mostly there after a sixth of a second: '+left)
  for(let i=13;i<40;i++)v=blend(s,'walk',[.6,-.5,.2],i*dt);assert.ok(close(v,[.6,-.5,.2],1e-6),'gone in well under a second')
})

test('B1089 the new pose moves on underneath: a walk is not damped, and nothing changes without a change of state', () => {
  const s={},dt=1/60
  for(let i=0;i<30;i++){const p=[Math.sin(i*.2)];assert.deepEqual(blend(s,'walk',p.slice(),i*dt),p)}
  // After a change the swing still goes on: the difference from the plain swing only shrinks.
  const t={};blend(t,'stand',[0],0);let last=Infinity
  for(let i=1;i<30;i++){const swing=.5*Math.sin(i*.4),v=blend(t,'walk',[swing],i*dt)[0];const gap=Math.abs(v-swing);assert.ok(gap<=last+1e-12);last=gap}
})

test('B1089 a figure not drawn for a while starts from its new pose; angles blend the short way round', () => {
  const s={};blend(s,'stand',[0],0);assert.deepEqual(blend(s,'down',[1],stale+.1),[1])
  const t={};blend(t,'a',[3.1],0);const v=blend(t,'b',[-3.1],.01)[0];assert.ok(Math.abs(v-(-3.1+(3.1-(-3.1)-2*Math.PI)))<1e-9)
  assert.ok(fade>.05&&fade<.15)
})

test('B1089 sync.js blends every figure before the hips are hinged', () => {
  const m=read('sync.js')
  assert.ok(m.includes('put(o,blend(o.blend??={},key,pose(o),G.elapsed))\n      hinge(o.body.userData.joints.body)')||m.includes('put(o,blend(o.blend??={},key,pose(o),G.elapsed))\r\n      hinge(o.body.userData.joints.body)'))
})
