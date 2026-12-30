// B1140 (M067): each wheel on its own spring, on its own ground under the leaning body.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {droop,bump,travels,follow} from '../public/wheel-travel-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1140 a body leaning out of a bend: the wheels it lifts come down, those it presses go up, all stay on the road', () => {
  const ground=[0,0,0,0],still=[.08,.08,.08,.08],shown=[.18,.18,-.02,-.02]
  const t=travels(still,shown,ground);assert.deepEqual(t.map(x=>+x.toFixed(3)),[-.1,-.1,.1,.1])
  shown.forEach((y,i)=>assert.ok(Math.abs(y+t[i]-ground[i]-.08)<1e-9))
})

test('B1140 a kerb under one wheel is taken up by that wheel, the car rides as high as before', () => {
  const t=travels([.08,.08,.08,.08],[.08,.08,.08,.08],[.1,0,0,0])
  assert.ok(t[0]>.05&&t.slice(1).every(x=>x<0&&x>-.05));assert.ok(Math.abs(t.reduce((s,x)=>s+x,0))<1e-9,'on average nothing moves')
})

test('B1140 a spring has its end: past droop or bump the wheel stays where it can', () => {
  const t=travels([0,0],[1,-1],[0,0]);assert.deepEqual(t,[-droop,bump]);assert.deepEqual(travels([],[],[]),[])
  assert.equal(follow(undefined,.05,.016),.05);const f=follow(0,.05,.016);assert.ok(f>0&&f<.05);assert.equal(follow(0,.05,1),.05)
})

test('B1140 parts.js puts each wheel of a car, van, lorry or bus on its spring after it rolls and steers', () => {
  const s=read('parts.js');assert.ok(s.includes('if(wheelSpots[v.type])springs(s,dt,id)'));assert.ok(s.includes('const shown=s.hold.parent,still=shown.userData.shell?shown:shown.parent'))
  assert.ok(s.includes('q.m.position.copy(q.home);q.m.position.y+=q.travel'))
})
