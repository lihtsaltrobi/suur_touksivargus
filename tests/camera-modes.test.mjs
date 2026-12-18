// B1126 (M044), B1116 (M034): the camera by walking, running, aiming and driving.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {modes,speedBack,target,ease} from '../public/camera-modes-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1126 walking is the usual view, running a little further and wider, aiming unchanged', () => {
  assert.deepEqual(target({moving:true}),modes.walk)
  assert.deepEqual(target({moving:true,sprint:true}),modes.sprint)
  assert.deepEqual(target({sprint:true}),modes.walk,'Shift held standing still')
  assert.deepEqual(target({moving:true,sprint:true,aiming:true}),modes.aim)
  assert.ok(modes.sprint.d>0&&modes.sprint.d<.6&&modes.sprint.fov>0&&modes.sprint.fov<=5)
})

test('B1116 behind a vehicle the camera goes further back with the speed, up to 1.6 m', () => {
  assert.equal(speedBack(3),0)
  assert.ok(speedBack(10)>0&&speedBack(10)<speedBack(20))
  assert.equal(speedBack(30),1.6);assert.equal(speedBack(60),1.6)
  assert.equal(speedBack(-12),speedBack(12),'reversing the same')
  const t=target({ride:true,speed:20});assert.ok(t.d>1&&t.h>0&&t.fov===0)
})

test('B1126 B1116 the changes ease: out faster than back in, never past the target', () => {
  let s={d:0,h:0,fov:0};for(let i=0;i<30;i++)s=ease(s,modes.sprint,1/60)
  const out=s.d/modes.sprint.d
  let b={...modes.sprint};for(let i=0;i<30;i++)b=ease(b,modes.walk,1/60)
  const back=1-b.d/modes.sprint.d
  assert.ok(out>back,'half a second: out '+out.toFixed(2)+', back '+back.toFixed(2))
  for(let i=0;i<600;i++)s=ease(s,modes.sprint,1/60)
  assert.ok(Math.abs(s.d-modes.sprint.d)<1e-6&&s.d<=modes.sprint.d)
})

test('B1126 B1116 view.js adds the eased mode, not while aiming in', () => {
  const view=read('view.js')
  assert.ok(view.includes('d+=(G.camMode?.d||0)*(1-G.zoom)')&&view.includes('+(G.camMode?.h||0)*(1-G.zoom)')&&view.includes('+(G.camMode?.fov||0))*(1-G.zoom)'))
  assert.match(read('features.js'),/import '\.\/camera-modes\.js' \/\/ B1126, B1116\r?\n/)
})
