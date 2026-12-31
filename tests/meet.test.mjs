import test from 'node:test'
import assert from 'node:assert/strict'
import {lain,wheelsDown,blow,left,slides,met} from '../public/meet-rules.js'
import {inside} from '../public/shapes.js'
import {over} from '../public/car-bodies.js'

const turn=(axis,a)=>({x:axis[0]*Math.sin(a/2),y:axis[1]*Math.sin(a/2),z:axis[2]*Math.sin(a/2),w:Math.cos(a/2)}),size=[1.8,4.2],high=1.45,near=(a,b,m)=>assert.ok(Math.abs(a-b)<.02,m+': '+a+' for '+b)

test('B2331: a car on its side is as high as it was wide, on its roof as high as before, and as long as ever',()=>{
  const side=lain({x:10,y:3,z:5},turn([0,0,1],Math.PI/2),size,high) // to the left: its top points to −x
  near(side.h-side.base,1.8,'height');near(side.w,1.45,'width');near(side.d,4.2,'length');near(side.x,10-high/2,'middle')
  const roof=lain({x:0,y:1.45,z:0},turn([0,0,1],Math.PI),size,high)
  near(roof.h,1.45,'top');near(roof.base,0,'foot');near(roof.w,1.8,'width')
})
test('B2331: turned about its height the solid lies the way the car does',()=>{
  const b=lain({x:0,y:0,z:0},turn([0,1,0],.7),size,high)
  near(b.a,.7,'heading');near(b.w,1.8,'width');near(b.d,4.2,'length')
  assert.ok(inside(b,Math.sin(.7)*2,Math.cos(.7)*2,0));assert.ok(!inside(b,Math.cos(.7)*2,-Math.sin(.7)*2,0))
})
test('B2331: only what does not stand on its wheels counts as lying; a steep street does not',()=>{
  assert.ok(wheelsDown(turn([1,0,0],.25)));assert.ok(wheelsDown(turn([0,1,0],2)));assert.ok(!wheelsDown(turn([0,0,1],1.2)))
})
const car={...lain({x:0,y:0,z:0},turn([0,1,0],0),size,high),base:0}
test('B2331: a car that slides at somebody throws them the way it goes; one that slides past or away does nothing',()=>{
  const o=blow(car,6,0,1300,1.2,0,0)
  near(o.strength,6*1300/1380,'strength');near(-Math.sin(o.angle),1,'to +x')
  assert.equal(blow(car,-6,0,1300,1.2,0,0),null);assert.equal(blow(car,0,6,1300,1.2,0,0),null);assert.equal(blow(car,6,0,1300,2,0,0),null)
})
test('B2331: nobody on its roof or under a bridge it crosses is struck',()=>{
  assert.equal(blow(car,6,0,1300,.5,0,1.45),null);assert.ok(!over({...car,stand:true},.5,0,1.45))
  assert.equal(blow({...car,base:4,h:5.4},6,0,1300,1.2,0,0),null)
})
test('B2331: what is light hardly moves anybody: a cone nothing, a wheelie bin a push',()=>{
  assert.ok(left(12,3)<met.least);assert.ok(left(12,15)>1&&left(12,15)<3);assert.ok(left(8,1300)>7)
})
test('B2331: one already inside is thrown out by the nearest side, not through',()=>{
  const o=blow(car,6,0,1300,.8,0,0);assert.ok(o&&-Math.sin(o.angle)>.9)
})
test('B2331: driving is told from sliding',()=>{
  assert.ok(!slides(0,0,-8));assert.ok(!slides(0,1,-8));assert.ok(slides(0,8,0));assert.ok(slides(.8,0,-8))
})
