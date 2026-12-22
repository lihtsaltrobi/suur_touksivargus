// B1792: near vehicles, players and the signs over them are smoothed with their own motion, not the road's.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3,Vector4,PerspectiveCamera} from '../public/vendor/three.module.min.js'
import {MOVERS,SIGNS,boxOf,within,nearest,leapt} from '../public/taa-movers-rules.js'
const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('the box holds the car and the signs over it, not the road under it or the car beside it', () => {
  const b=boxOf('Car')
  assert.ok(within(b,.9,.5,2.2),'a tail lamp')
  assert.ok(within(b,0,1.4,0),'the roof')
  assert.ok(within(b,1.7,3.42,0),'the end of a long name over a rider in a side seat')
  assert.ok(!within(b,0,0,0),'the road')
  assert.ok(!within(b,2.6,.5,0),'the next lane')
  assert.ok(!within(b,0,6,0),'a lamp post\'s arm')
  assert.ok(boxOf('')&&boxOf('bus')&&boxOf('tram')&&boxOf('coach'))
  assert.equal(boxOf('Heli'),null)
})
test('the nearest few, the player\'s own first, none past the reach', () => {
  const l=nearest(Array.from({length:12},(_,i)=>({d:i*4,i})))
  assert.equal(l.length,MOVERS.most);assert.equal(l[0].d,0)
  assert.deepEqual(nearest([{d:MOVERS.reach+1},{d:3}]),[{d:3}])
  assert.ok(leapt(0,0,20));assert.ok(!leapt(1,0,1));assert.ok(leapt(NaN,0,0))
})
test('a car the camera drives along with comes from its own place on the screen, the road from where it was', () => {
  const at=(z,a)=>{
    const car=new Matrix4().makeRotationY(a).setPosition(20000,5,z)
    const cam=new PerspectiveCamera(59,1.6,.1,1000)
    cam.position.copy(new Vector3(0,3,8).applyMatrix4(car));cam.lookAt(new Vector3(0,1,0).applyMatrix4(car));cam.updateMatrixWorld()
    return {car,vp:new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)}
  }
  const last=at(-30000,0),now=at(-30000.45,.03),inverse=now.vp.clone().invert()
  const toLocal=now.car.clone().invert().multiply(inverse),toPrev=new Matrix4().multiplyMatrices(last.vp,last.car)
  const lamp=new Vector3(.8,.6,2.2),clip=new Vector4(...lamp.clone().applyMatrix4(now.car),1).applyMatrix4(now.vp)
  const uv=clip.clone().divideScalar(clip.w)
  const l=uv.clone().applyMatrix4(toLocal);l.divideScalar(l.w)
  assert.ok(new Vector3(l.x,l.y,l.z).distanceTo(lamp)<1e-3)
  const q=l.applyMatrix4(toPrev);q.divideScalar(q.w)
  assert.ok(Math.hypot(q.x-uv.x,q.y-uv.y)<1e-3,'the lamp stood still on the screen')
  const world=uv.clone().applyMatrix4(new Matrix4().multiplyMatrices(last.vp,inverse));world.divideScalar(world.w)
  assert.ok(Math.hypot(world.x-uv.x,world.y-uv.y)>.02,'read as part of the road it was somewhere else')
})
test('wired: the resolve tracks after the city is drawn; whoever rides along does not fade the car', () => {
  const taa=src('taa.js'),see=src('see-through.js')
  assert.match(taa,/track\(curVP,inverse,lastVP,/)
  assert.match(taa,/q=toPrev\[i\]\*l/)
  assert.match(see,/together\(q,p,net\.id\)/);assert.match(see,/crewed\.has\(o\)/)
})
