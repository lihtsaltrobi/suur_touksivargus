// B1128 (M046), B1129 (M047), B1130 (M048): the chase camera of the vehicle you drive (ride-camera-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cam,start,heading,surge,strength,tremble} from '../public/ride-camera-rules.js'
import {rumble} from '../public/road-surface.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const dt=1/60

test('B1130 in a bend the camera heading trails the car a little, then catches up; a sudden turn is taken at once', () => {
  const s=start(0);let a=0
  for(let i=0;i<120;i++){a+=.6*dt;heading(s,a,dt)}
  const lag=a-s.yaw
  assert.ok(lag>.1&&lag<=cam.lag,'a steady bend of .6 rad/s trails by '+lag.toFixed(3))
  for(let i=0;i<120;i++)heading(s,a,dt)
  assert.ok(Math.abs(a-s.yaw)<.005,'straight again, it lines up')
  heading(s,a+2,dt);assert.equal(s.yaw,a+2,'a respawn or a spin')
  const t=start(0);for(let i=0;i<60;i++)heading(t,3*i*dt*5,dt)
  assert.ok(Math.abs(3*59*dt*5-t.yaw)<=cam.lag+1e-9,'never more than lag behind')
})

test('B1129 the camera falls back as the car speeds up, closes in as it brakes, and settles on a spring', () => {
  const s=start(0);for(let i=0;i<30;i++)surge(s,6,dt)
  assert.ok(s.d>.15,'speeding up at 6 m/s² it falls back '+s.d.toFixed(2)+' m')
  let top=0;for(let i=0;i<120;i++){surge(s,6,dt);top=Math.max(top,s.d)}
  assert.ok(Math.abs(s.d-.3)<.01&&top>=.3)
  const b=start(0);for(let i=0;i<120;i++)surge(b,-9,dt)
  assert.ok(b.d<-.25&&b.d>=-cam.near-.05,'braking it closes in '+b.d.toFixed(2)+' m')
  const c=start(0);for(let i=0;i<120;i++)surge(c,40,dt)
  assert.ok(c.d<=cam.far+.05,'a crash does not throw it far')
  for(let i=0;i<240;i++)surge(c,0,dt)
  assert.ok(Math.abs(c.d)<.01,'back in place once the push ends')
})

test('B1128 rough surfaces tremble from low speeds, smooth asphalt only when fast; the tremble is smooth and small', () => {
  assert.equal(strength(rumble('asphalt',10),10),0)
  assert.ok(strength(rumble('asphalt',36),36)>0)
  assert.ok(strength(rumble('sett',8),8)>strength(rumble('asphalt',36),36))
  assert.ok(strength(rumble('grass',8),8)>strength(rumble('paving_stones',8),8))
  const a=.034;let jump=0,big=0
  for(let t=0;t<3;t+=dt){const [x,y,r]=tremble(a,t),[x2]=tremble(a,t+dt);big=Math.max(big,Math.abs(x),Math.abs(y),Math.abs(r));jump=Math.max(jump,Math.abs(x2-x))}
  assert.ok(big<=a*.5+1e-9,'within half the strength')
  assert.ok(jump<a*.45,'no frame jumps across the whole range')
  assert.deepEqual(tremble(0,1.3).map(Math.abs),[0,0,0])
})

test('B1128-B1130 view.js, rides.js and features.js are wired to the chase camera', () => {
  const view=read('view.js'),rides=read('rides.js')
  assert.ok(view.includes('const chase=p.ride&&!riding?G.rideCam:null')&&view.includes('if(chase)d+=chase.back')&&view.includes('camera.rotation.z=levelHorizon()?0:chase.roll'))
  assert.ok(rides.includes("G.rough=w.game||air?0:on?roughOn(")&&rides.includes(":rumble(made||(road?'asphalt':'grass'),p.speed)")&&!rides.includes('G.shake=Math.max(G.shake,rumble('))
  assert.match(read('features.js'),/import '\.\/ride-camera\.js' \/\/ B1128-B1130\r?\n/)
  assert.ok(read('ride-camera.js').includes('prefers-reduced-motion'))
})
