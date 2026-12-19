// B1096 (M011) smooth 180-degree turns on foot, walking and sprinting, and for other players.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {arc,isSharp,turnTime,turn,pivot,dip,time} from '../public/turn-about-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// Draw a turn about at a frame rate; returns the drawn angles and the seconds until it reaches the target.
function run(from,to,speed,fps){
  const s={},dt=1/fps,out=[]
  turn(s,from,dt,speed)
  let t=0,n=0
  turn(s,to,dt,speed);out.push(s.a);t+=dt
  while(Math.abs(arc(s.a,to))>1e-9&&n++<1000){turn(s,to,dt,speed);out.push(s.a);t+=dt}
  return {out,t}
}

test('the shortest arc wraps both ways', () => {
  assert.ok(Math.abs(arc(3,-3)-(2*Math.PI-6))<1e-9)
  assert.ok(Math.abs(arc(-3,3)+(2*Math.PI-6))<1e-9)
  assert.equal(arc(0,Math.PI),Math.PI)
  assert.equal(arc(0,-Math.PI),Math.PI)
  assert.ok(isSharp(0,2.5)&&!isSharp(0,2)&&isSharp(10*Math.PI,10*Math.PI+Math.PI))
})

test('a turn about takes about 0.2 s walking and 0.3 s sprinting, at 60 and at 15 fps', () => {
  assert.equal(turnTime(4.7),time.walk)
  assert.equal(turnTime(8),time.sprint)
  for(const fps of [60,15]){
    const w=run(0,Math.PI,4.7,fps),s=run(0,Math.PI,8,fps)
    assert.ok(Math.abs(w.t-.2)<=1/fps+1e-9,`walk ${w.t} at ${fps}`)
    assert.ok(Math.abs(s.t-.3)<=1/fps+1e-9,`sprint ${s.t} at ${fps}`)
    assert.ok(w.out.length>=3,'drawn over several frames, not a snap')
  }
})

test('it turns through the shorter side and never overshoots', () => {
  const {out}=run(3,-2.9,4.7,60) // 3 -> -2.9 is about 0.38 rad through PI, a small turn
  assert.equal(out[0],-2.9,'a small turn passes straight through')
  const big=run(.2,.2+2.6,4.7,60).out // 149 degrees to the left
  for(let i=1;i<big.length;i++)assert.ok(arc(big[i-1],big[i])>=-1e-9,'one way only')
  const right=run(.2,.2-2.6,4.7,60).out
  for(let i=1;i<right.length;i++)assert.ok(arc(right[i-1],right[i])<=1e-9,'the other way too')
  // The halfway frame sits between the ends on the short side, not round the long way.
  const mid=big[Math.floor(big.length/2)]
  assert.ok(Math.abs(arc(.2,mid))<2.6&&arc(.2,mid)>0)
})

test('the view still moving after a flick is followed; off foot the figure snaps as before', () => {
  const s={}
  turn(s,0,1/60,4.7);turn(s,Math.PI,1/60,4.7)
  for(let i=0;i<30;i++)turn(s,Math.PI+i*.01,1/60,4.7)
  assert.ok(Math.abs(arc(s.a,Math.PI+.29))<1e-9)
  const r={}
  turn(r,0,1/60,4.7,false);assert.equal(turn(r,Math.PI,1/60,4.7,false),Math.PI)
})

test('the feet plant: a sharp turn dips the speed to about a third, a small one keeps it', () => {
  assert.deepEqual(pivot([8,0],0,Math.PI),[8*dip,0])
  assert.ok(dip>=.3&&dip<=.4)
  assert.deepEqual(pivot([8,1],0,1),[8,1])
  assert.deepEqual(pivot([8,1],undefined,Math.PI),[8,1])
})

test('wired: movement.js plants the feet, sync.js draws the turn for every figure', () => {
  assert.match(read('movement.js'),/pivot\(G\.footVel\.v,G\.footHeading,p\.a\)/)
  assert.match(read('sync.js'),/turnAbout\(o\.turn\?\?=\{\},a,dt/)
})
