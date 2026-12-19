// B1170 (M102): the cover system (takecover-rules.js), and where the game uses it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rule,kindOf,boxFace,segmentFace,findCover,clampAlong,spotAt,intent,slide,peekOf,leaveWhy,hideOf,validHide,facing,shielded} from '../public/takecover-rules.js'
import {keyOf,B} from '../public/gamepad-rules.js'
import {bindings} from '../public/controls-data.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' ≈ '+b)
// A parked car 1.8 wide and 4.4 long, 1.45 tall, along z at the origin.
const car={x:0,z:0,w:1.8,d:4.4,h:1.45,a:0,base:0}

test('B1170 kind: too low hides nothing, a car is low, a van or a wall is high', () => {
  assert.equal(kindOf(.4),null)
  assert.equal(kindOf(1.45),'low')
  assert.equal(kindOf(2.45),'high')
  assert.equal(kindOf(NaN),null)
})

test('B1170 a box face: the side nearest the point, normal out towards it, its length along', () => {
  const f=boxFace(car,2,1)
  near(f.nx,1);near(f.nz,0);near(f.ox,.9);near(f.t,1);near(f.lo,-2.2);near(f.hi,2.2);near(f.dist,1.1)
  const g=boxFace(car,0,-3)
  near(g.nz,-1);near(g.lo,-.9);near(g.dist,.8)
  assert.equal(boxFace(car,0,0),null,'inside it there is no face')
  // Turned a quarter: the long side now runs along x.
  const r=boxFace({...car,a:Math.PI/2},1,-2)
  near(Math.abs(r.nz),1);near(r.hi-r.lo,4.4)
})

test('B1170 a wall line: the normal on the player\'s side', () => {
  const f=segmentFace(0,0,10,0,3,-1)
  near(f.nz,-1);near(f.dist,1);near(f.t,-2);near(f.hi,5)
  near(segmentFace(0,0,10,0,3,2).nz,1)
})

test('B1170 finding cover: the nearest wide, tall enough face within 1.5 m', () => {
  const f=findCover({boxes:[car]},2,1,0)
  assert.equal(f.kind,'low');near(f.nx,1);near(f.top,1.45)
  assert.equal(findCover({boxes:[car]},3,1,0),null,'2.1 m off is too far')
  assert.equal(findCover({boxes:[{x:0,z:0,w:.3,d:.3,h:9,a:0}]},.6,0,0),null,'a post is no cover')
  assert.equal(findCover({boxes:[{...car,h:.5}]},1.5,0,0),null,'a kerb is no cover')
  assert.equal(findCover({boxes:[{...car,base:3,h:4.5}]},1.5,0,0),null,'overhead is no cover')
  const wall=findCover({lines:[{ax:-5,az:3,bx:5,bz:3,h:12}],boxes:[car]},.5,2.7,0)
  assert.equal(wall.kind,'high','the wall is nearer than the car')
  near(wall.nz,-1)
  // Standing past the car's end, the spot is pulled inside it.
  const end=findCover({boxes:[car]},1.5,2.6,0)
  near(end.t,2.2-rule.keep)
})

test('B1170 the spot sits gap off the face; the keys turn with the view', () => {
  const f=findCover({boxes:[car]},2,1,0),s=spotAt(f,f.t)
  near(s.x,.9+rule.gap);near(s.z,1)
  const fw=intent(0,1,0);near(fw.x,0);near(fw.z,-1)
  const right=intent(0,0,1);near(right.x,1);near(right.z,0)
  const turned=intent(Math.PI/2,1,0);near(turned.x,-1);near(turned.z,0)
})

test('B1170 sliding along stops at the ends; pushing off the face counts as away', () => {
  const f=findCover({boxes:[car]},2,0,0)
  // Looking at the car (towards -x): heading a=PI/2; D (right) is towards -z.
  const right=intent(Math.PI/2,0,1)
  let t=0,s
  for(let i=0;i<40;i++){s=slide(f,t,right,.1);t=s.t}
  near(t,f.lo+rule.keep);assert.equal(s.edge,-1);assert.equal(s.moving,false)
  const back=slide(f,0,intent(Math.PI/2,-1,0),.1)
  near(back.away,1);near(back.t,0)
  assert.equal(slide(f,0,{x:0,z:0},.1).edge,0)
  near(clampAlong({lo:-.3,hi:.3},.2),0,1e-9)
})

test('B1170 peeking: over low cover in place, round the nearer end of high cover, nowhere mid-wall', () => {
  const low=findCover({boxes:[car]},2,0,0)
  assert.deepEqual(peekOf(low,.5),{kind:'over',t:.5})
  const wall={...segmentFace(0,0,10,0,3,1),kind:'high'}
  assert.equal(peekOf(wall,-4.6).kind,'left');near(peekOf(wall,-4.6).t,-5-rule.out)
  assert.equal(peekOf(wall,4.5).kind,'right')
  assert.equal(peekOf(wall,0),null)
})

test('B1170 leaving: the key, a sprint, a jump, a push away, the cover gone or anything else taking over', () => {
  assert.equal(leaveWhy({}),null)
  assert.equal(leaveWhy({away:.5}),null)
  assert.equal(leaveWhy({away:.9}),'away')
  assert.equal(leaveWhy({key:true}),'key')
  assert.equal(leaveWhy({sprint:true}),'sprint')
  assert.equal(leaveWhy({jump:true}),'jump')
  assert.equal(leaveWhy({gone:true,key:true}),'gone')
  assert.equal(leaveWhy({busy:true,key:true}),'busy')
})

test('B1170 the pose in the snapshot, checked like the server does, and the heading it draws', () => {
  const f=findCover({boxes:[car]},2,0,0),h=hideOf(f,false)
  assert.deepEqual(h,{a:Math.round(Math.PI/2*100)/100,low:true,peek:false})
  assert.deepEqual(validHide(h),h)
  assert.equal(validHide({a:'x'}),undefined)
  assert.equal(validHide({a:9}),undefined)
  assert.equal(validHide(null),undefined)
  assert.deepEqual(validHide({a:1,low:1,peek:'yes'}),{a:1,low:false,peek:false})
  // Back to the car: the face looks along the normal (+x).
  const a=facing(h);near(-Math.sin(a),1,1e-2);near(-Math.cos(a),0,1e-2)
})

test('B1170 shots from the far side stop in the cover, not when popped out or from the open side', () => {
  const me={x:1.35,z:0},hide={a:Math.PI/2,low:true,peek:false}
  assert.equal(shielded(hide,me,{x:-20,z:0}),true,'straight across')
  assert.equal(shielded(hide,me,{x:-20,z:15}),true,'at an angle')
  assert.equal(shielded(hide,me,{x:-2,z:30}),false,'almost along the face')
  assert.equal(shielded(hide,me,{x:20,z:0}),false,'from behind')
  assert.equal(shielded({...hide,peek:true},me,{x:-20,z:0}),false,'popped out')
  assert.equal(shielded(undefined,me,{x:-20,z:0}),false)
})

test('B1170 wiring: the key and the pad button, the snapshot field, the shooters check it, movement hands over', () => {
  const b=bindings.find(b=>b.keys.includes('Quote'))
  assert.ok(b&&/kat|varj/i.test(b.text))
  assert.equal(keyOf(B.r1),'Quote')
  assert.equal(keyOf(B.r1,{modal:true}),'Quote','the chain itself drops it while a window is open')
  assert.match(read('server/msg/position.mjs'),/hide:.*validHide\(m\.pos\.hide\)/)
  for(const f of ['public/police-play.js','public/mob.js','public/camps.js'])assert.match(read(f),/shielded\(p\.hide,p,/,f)
  assert.match(read('public/weapons-play.js'),/q\.hide&&shielded\(q\.hide,q,p\)/)
  assert.match(read('public/movement.js'),/G\.inCover\?\.\(/)
  assert.match(read('public/features.js'),/takecover\.js/)
})
