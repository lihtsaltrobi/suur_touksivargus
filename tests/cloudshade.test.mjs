// B1219: cloud shadows (cloudshade-rules.js, cloudshade.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/kit/shaded.js'
import {bake,offset,depth,shadeAt,period} from '../public/cloudshade-rules.js'
import {clouds,skyOf,grown,drift,high,ball,SHARE} from '../public/clouds-rules.js'
import {wayAt,travel} from '../public/wind-rules.js'
import {forecast,weatherPeriod} from '../public/weather-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const size=128,at=c=>bake(size,c),share=c=>at(c).filter(v=>v>128).length/size/size

test('B2432: a few clouds in a fair sky, more and larger as it closes, nearly all of it grey in a storm', () => {
  const s=[0,.12,.24,.5,.65,.8,1].map(share)
  assert.ok(s[0]>.004&&s[0]<.05,'fair: '+s[0]);assert.ok(s[2]<.12);assert.ok(s[4]>.2&&s[6]>.4&&s[6]<.8,'storm: '+s[6])
  for(let i=1;i<s.length;i++)assert.ok(s[i]>s[i-1])
  assert.equal(clouds(),clouds());for(const c of clouds())assert.ok(c.y>=high[0]&&c.y<=high[1]&&c.rank>=0&&c.rank<=1)
  // All of them above Oleviste (124 m), their undersides too, however they swell.
  const sky=skyOf(1);for(const c of clouds())for(const b of c.puffs)assert.ok(c.y+b.y*grown(c.rank,sky)*sky.tall-.22*b.h*grown(c.rank,sky)*sky.tall*1.07>140)
})
test('B2432: they swell before the rain falls and thin out only after it, without a jump', () => {
  const size=s=>clouds().reduce((n,c)=>n+grown(c.rank,skyOf(forecast(s).cloud)),0)
  const dry=size(20);let first=0;while(forecast(first).rain<.02)first++
  assert.ok(size(first-20)>dry*2,'grown 20 s before the first drop');let last=first;while(forecast(last).rain>.02||last<216)last++
  assert.ok(size(last)>dry*1.5,'still there as the last drop falls');assert.ok(size(weatherPeriod-60)<dry*1.1)
  for(let s=0;s<weatherPeriod;s+=.25)assert.ok(Math.abs(size(s+.25)-size(s))<2.2,'at '+s)
})
test('B2432: they go where the wind blows', () => {
  for(const t of [1000,5e6,3e7]){
    const a=drift(t),b=drift(t+1),w=wayAt(t),turn=v=>((v+period*1.5)%period)-period/2,dx=turn(b.x-a.x),dz=turn(b.z-a.z),l=Math.hypot(dx,dz)
    assert.ok(l>2&&l<7,'metres a second '+l);assert.ok((dx*w.x+dz*w.z)/l>.999,'with the wind at '+t)
    assert.ok(a.x>=0&&a.x<period&&a.z>=0&&a.z<period);assert.ok(Math.abs(travel(t+1)[0]-travel(t)[0])*SHARE-Math.abs(dx)<1e-6)
  }
  const {points,faces}=ball();assert.equal(points.length,42);assert.equal(faces.length,80)
  for(const f of faces){const [a,b,c]=f.map(i=>points[i]),n=[0,1,2].map(k=>{const [i,j]=[(k+1)%3,(k+2)%3];return (b[i]-a[i])*(c[j]-a[j])-(b[j]-a[j])*(c[i]-a[i])});assert.ok(n[0]*a[0]+n[1]*a[1]+n[2]*a[2]>0,'faces outwards')}
})
test('a shadow is dark under a cloud, soft at its edges, and lies away from the sun', () => {
  const data=at(.24),c=clouds().reduce((a,b)=>a.rank<b.rank?a:b),seconds=1234,d=1,gone=drift(seconds),x=c.x+gone.x,z=c.z+gone.z
  assert.ok(data.some(v=>v>0&&v<200),'soft edges')
  const up=offset(seconds,{x:0,y:1,z:0});assert.ok(shadeAt(data,size,x,z,up,d)<.05,'straight below at noon')
  // The texture wraps: one period further is the same.
  assert.ok(Math.abs(shadeAt(data,size,x+period,z-period,up,d)-shadeAt(data,size,x,z,up,d))<1e-9)
  const s=new T.Vector3(.5,.7,-.3).normalize(),o=offset(seconds,s),away=185/s.y
  assert.ok(shadeAt(data,size,x-s.x*away,z-s.z*away,o,d)<.05,'cast away from the sun')
  assert.ok(Math.abs(shadeAt(data,size,x+s.x*away,z+s.z*away,o,d)-shadeAt(data,size,x+2*s.x*away,z+2*s.z*away,up,d))<1e-9,'not towards it')
})

test('deep in sun and cloud, weaker under an overcast sky, none in the minigames', () => {
  assert.ok(depth({cloud:0})>.7);assert.ok(depth({cloud:1})<depth({cloud:.3}));assert.equal(depth({cloud:.3,indoors:true}),0)
})

test('the shader takes the shade off the sun only, as three.js lights it', () => {
  const lib=readFileSync(new URL('../public/vendor/three.shaders.min.js',import.meta.url),'utf8')
  assert.equal(lib.split('getDirectionalLightInfo( directionalLight, directLight );').length,2,'one place to hook')
  assert.ok(lib.includes('vec3 geometryPosition = - vViewPosition;'))
  // World direction back from view space as the shader does it, (v, 0) * viewMatrix.
  const cam=new T.PerspectiveCamera();cam.position.set(4,9,-2);cam.lookAt(30,2,11);cam.updateMatrixWorld()
  const sun=new T.Vector3(.3,.8,.5).normalize(),inView=sun.clone().transformDirection(cam.matrixWorldInverse)
  const back=new T.Vector4(inView.x,inView.y,inView.z,0).applyMatrix4(cam.matrixWorldInverse.clone().transpose())
  assert.ok(Math.abs(back.x-sun.x)+Math.abs(back.y-sun.y)+Math.abs(back.z-sun.z)<1e-9)
  assert.match(read('features.js'),/import '\.\/motes\.js' \/\/ B1266\r?\nimport '\.\/cloudshade\.js' \/\/ B1219/)
})
