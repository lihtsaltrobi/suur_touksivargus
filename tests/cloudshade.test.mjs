// B1219: cloud shadows (cloudshade-rules.js, cloudshade.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'
import {clouds,balls,bake,offset,drift,depth,shadeAt,period,cell,x0,z0} from '../public/cloudshade-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const size=128,data=bake(size)

test('the shadows are those of the clouds view.js puts in the sky, drifting as weather.js moves them', () => {
  const view=read('view.js')
  assert.ok(view.includes(`x=${x0}+i*${cell}+(u*37+v*13)%97,z=${z0}+j*${cell}+(u*11+v*29)%83,k=u+v*3`),'same cloud layout')
  assert.ok(view.includes('const size=1+(k%4)*.35')&&view.includes('orb(clouds,white,x+n*13*size,')&&view.includes(',37*size,(9+high)*size,29*size)'))
  const weather=read('weather.js')+read('weather-rules.js') // B1795: the cycle's numbers have a file of their own
  assert.ok(weather.includes(`cloudPeriod=${period}`)&&weather.includes('drift=time*.55%cloudPeriod')&&weather.includes('clouds.position.set(680+near(p.x-drift)+drift,0,near(p.z))'))
  assert.equal(clouds().length,25);assert.equal(balls(clouds()[0]).length,5);assert.equal(drift(period/.55+10),10*.55)
})

test('a sliver of the town lies in shade: dark under a cloud, soft at its edges, open sky between', () => {
  const shaded=data.filter(v=>v>128).length/data.length
  assert.ok(shaded>.01&&shaded<.15,'share in shade '+shaded.toFixed(3))
  assert.ok(data.some(v=>v>0&&v<200),'soft edges')
  const c=clouds()[7],o={x:-x0,z:-z0}
  assert.ok(shadeAt(data,size,c.x,c.z,o,1)<.05,'under the middle of a cloud')
  assert.ok(shadeAt(data,size,c.x,c.z+60*c.size,o,1)>.99,'beside it')
  // The texture wraps: one period further is the same.
  assert.ok(Math.abs(shadeAt(data,size,c.x+period,c.z-period,o,1)-shadeAt(data,size,c.x,c.z,o,1))<1e-9)
})

test('the shadow lies under the drifting cloud and falls away from the sun', () => {
  const c=clouds()[12],seconds=1234,shift=680+drift(seconds),d=depth({cloud:0})
  const below={x:c.x+shift,z:c.z},high=offset(seconds,{x:0,y:1,z:0})
  assert.ok(shadeAt(data,size,below.x,below.z,high,d)<1-d*.95,'straight below at noon')
  const s=new T.Vector3(.5,.7,-.3).normalize(),o=offset(seconds,s),away=185/s.y
  assert.ok(shadeAt(data,size,below.x-s.x*away,below.z-s.z*away,o,d)<1-d*.95,'cast away from the sun')
  assert.ok(shadeAt(data,size,below.x+s.x*away,below.z+s.z*away,o,d)>.99,'not towards it')
})

test('deep in sun and cloud, weaker under an overcast sky, none in the minigames', () => {
  assert.ok(depth({cloud:0})>.7);assert.ok(depth({cloud:1})<depth({cloud:.3}));assert.equal(depth({cloud:.3,indoors:true}),0)
})

test('the shader takes the shade off the sun only, as three.js lights it', () => {
  const lib=readFileSync(new URL('../public/vendor/three.module.min.js',import.meta.url),'utf8')
  assert.equal(lib.split('getDirectionalLightInfo( directionalLight, directLight );').length,2,'one place to hook')
  assert.ok(lib.includes('vec3 geometryPosition = - vViewPosition;'))
  // World direction back from view space as the shader does it, (v, 0) * viewMatrix.
  const cam=new T.PerspectiveCamera();cam.position.set(4,9,-2);cam.lookAt(30,2,11);cam.updateMatrixWorld()
  const sun=new T.Vector3(.3,.8,.5).normalize(),inView=sun.clone().transformDirection(cam.matrixWorldInverse)
  const back=new T.Vector4(inView.x,inView.y,inView.z,0).applyMatrix4(cam.matrixWorldInverse.clone().transpose())
  assert.ok(Math.abs(back.x-sun.x)+Math.abs(back.y-sun.y)+Math.abs(back.z-sun.z)<1e-9)
  assert.match(read('features.js'),/import '\.\/motes\.js' \/\/ B1266\r?\nimport '\.\/cloudshade\.js' \/\/ B1219/)
})
