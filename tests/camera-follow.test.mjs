// B1114 (M032), B1115 (M033), B1127 (M045): a camera that follows softly.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spring,follow,reach,arm,inertia,aboveGround,clearance,slope} from '../public/camera-follow-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const run=(omega,dt,steps,target=1)=>{let x=0,v=0,top=0;for(let i=0;i<steps;i++){[x,v]=spring(x,v,target,omega,dt);top=Math.max(top,x)}return {x,top}}

test('B1114 the spring reaches the target without overshoot, the same at 60, 20 and 5 frames a second', () => {
  for(const fps of [60,20,5]){
    const r=run(follow.walk.up,1/fps,fps*2)
    assert.ok(Math.abs(r.x-1)<1e-3,fps+' fps ends there');assert.ok(r.top<=1+1e-9,fps+' fps no overshoot')
  }
  const fast=run(follow.walk.up,1/60,15),slow=run(follow.walk.up,1/20,5)
  assert.ok(Math.abs(fast.x-slow.x)<.03,'a quarter second looks the same at any frame rate')
})

test('B1114 up and down is soft, sideways on foot nearly rigid and capped, none sideways in a vehicle', () => {
  assert.ok(follow.walk.up<follow.walk.side&&follow.ride.side===0)
  assert.ok(follow.cap<=.25&&follow.snap>=2)
  const jump=run(follow.walk.up,1/60,6).x;assert.ok(jump>.1&&jump<.6,'a tenth of a second into a jump: part of the way')
})

test('B1115 a wall pulls the arm in at once; once clear it slides back out', () => {
  assert.equal(reach(3.8,1.2,true,1/60),1.2)
  assert.equal(reach(1.2,.9,false,1/60),.9,'shorter at once')
  const one=reach(1.2,3.8,false,1/60);assert.ok(one>1.2&&one<1.6)
  let d=1.2,n=0;while(d<3.8&&n<200){d=reach(d,3.8,false,1/60);n++}
  assert.equal(d,3.8);assert.ok(n>30&&n<120,'about a second: '+n+' frames')
  assert.equal(reach(null,3.8,false,1/60),3.8)
  assert.ok(arm.out>2)
})

test('B1121 the camera stays above a hillside behind, but under a bridge deck', () => {
  assert.equal(aboveGround(11,10,11.1),true,'a slope a metre up behind: lift the camera')
  assert.equal(aboveGround(11,10,12),false,'already clear')
  assert.equal(aboveGround(16,10,11.8),false,'a deck six metres up is over the camera, not under it')
  assert.ok(clearance>.2&&clearance<.6&&slope>=2&&slope<=3)
})

test('B1120 B1121 on foot the camera meets cars, buses and trailers; in a vehicle not its own', () => {
  const view=read('view.js')
  assert.ok(view.includes('if(!kind&&G.footCars?.length)close.push(...nearby(G.footCars,at.x,at.z,d*1.1+.5))'))
  assert.ok(view.includes('g=floor(c.x,c.z,at.y+1);if(aboveGround(g,at.y,c.y))c.y=g+clearance'))
  assert.ok(read('movement.js').includes('G.footCars=cars'))
})

test('B1127 the stick gathers speed and coasts briefly; zero stays zero', () => {
  let s=0;for(let i=0;i<3;i++)s=inertia(s,600,1/60);assert.ok(s>100&&s<600)
  for(let i=0;i<30;i++)s=inertia(s,600,1/60);assert.ok(s>590)
  let c=s,n=0;while(c&&n<120){c=inertia(c,0,1/60);n++};assert.equal(c,0);assert.ok(n<60,'stops within a second: '+n)
  assert.equal(inertia(0,0,1/60),0)
})

test('B1114 B1115 B1127 wired in: view.js anchor and arm, the gamepad, the mouse untouched', () => {
  const view=read('view.js')
  assert.ok(view.includes('d=arm.d=G.zoom>.01||riding||sat?d:reach(arm.d,d,blocked,dt)'))
  assert.ok(view.includes('spring(anchor.y,anchor.vy,at.y,k.up,dt)')&&view.includes('if(top||G.indoor||lid<Infinity)camera.position.y=Math.min(camera.position.y,y)'))
  assert.ok(read('gamepad.js').includes("look(swing[0]*dt,swing[1]*dt,'pad')"))
  assert.ok(!read('input.js').includes('inertia'),'the mouse stays direct')
})
