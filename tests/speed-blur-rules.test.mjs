import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {active,known,strength,fits,step,follow,away,streak,roomOf,SLOW,FULL,SHUTTER,FADE,LONGEST,LEAP} from '../public/speed-blur-rules.js'
import {boxOf} from '../public/taa-movers-rules.js'
const file=n=>readFileSync(new URL('../public/'+n,import.meta.url),'utf8')
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,a+' ~ '+b)

test('on by itself on the high setting only, not on phones nor with less motion asked for; a choice wins',()=>{
  assert.equal(active(null,0),'on');assert.equal(active(null,2),'off');assert.equal(active(null,4),'off')
  assert.equal(active(null,0,true),'off');assert.equal(active(null,0,false,true),'off')
  assert.equal(active('on',4,true,true),'on');assert.equal(active('off',0),'off');assert.equal(known('x'),null)
})
test('none at a walk or a slow ride, all of it at town speed, no step between',()=>{
  assert.equal(strength(0),0);assert.equal(strength(SLOW),0);assert.equal(strength(FULL),1);assert.equal(strength(40),1)
  assert.ok(strength(11)>.9) // a scooter at full speed
  let last=0;for(let v=0;v<20;v+=.1){const s=strength(v);assert.ok(s>=last&&s-last<.03);last=s}
})
test('only carried by something in the city, and not over what wants a still picture',()=>{
  const ride={carried:'Bolt',city:true,far:6}
  assert.equal(fits(ride),true);assert.equal(fits({...ride,carried:''}),false);assert.equal(fits({...ride,city:false}),false);assert.equal(fits({...ride,far:80}),false)
  for(const k of ['game','scene','modal','phone','flying','aiming','down'])assert.equal(fits({...ride,[k]:true}),false,k)
  let t=0,n=0;while(t<1){t=step(t,true,1/60);n++}
  near(n/60,FADE,.03);assert.equal(step(.1,false,1),0)
})
test('the speed is the same at any frame rate, and a leap leaves nothing',()=>{
  for(const fps of [30,60,144]){
    const v={x:0,y:0,z:0},at={x:0,y:0,z:0}
    for(let i=1;i<=fps;i++)assert.ok(follow(v,at,0,0,-20*i/fps,1/fps))
    near(v.z,-20,.01);near(v.x,0)
    assert.equal(follow(v,at,500,0,0,1/fps),false);assert.deepEqual(v,{x:0,y:0,z:0})
    assert.equal(follow(v,at,500,0,0,1/fps),true);near(Math.hypot(v.x,v.y,v.z),0)
  }
  const v={x:0,y:0,z:0},at={x:NaN,y:0,z:0};assert.equal(follow(v,at,1,2,3,1/60),false);assert.equal(v.x,0);assert.equal(follow(v,at,1,2,3,0),true)
  assert.ok(LEAP>72) // the fastest car
})
// A camera at the origin that looks along -z: clip x = X/tan/aspect, y = Y/tan, w = -Z.
const W=1920,H=1080,tan=Math.tan(30*Math.PI/180),aspect=W/H
const seen=(X,Y,Z,v)=>{const w=-Z;return streak([X/tan/aspect/w,Y/tan/w],w,[v[0]*SHUTTER/tan/aspect,v[1]*SHUTTER/tan,-v[2]*SHUTTER],W,H)}
test('B1310: who is seen for the second time has its speed at once; the car ahead at one\'s own speed is sharp, an oncoming one streaks more',()=>{
  const v={x:0,y:0,z:0};follow(v,{x:0,y:0,z:0},0,0,-.25,1/60,false);near(v.z,-15,1e-9)
  const by=(mine,other)=>Math.hypot(...seen(2.5,-1,-12,[0,0,mine-other]))
  assert.equal(by(-20,-20),0);assert.ok(by(-20,14)>by(-20,0)*1.4);assert.ok(by(-20,-14)<by(-20,0)*.5)
  assert.match(file('speed-blur.js'),/other>=0&&other!=own/) // none runs into the road or into another
})
test('driving ahead: the edges streak away from the middle, the road ahead and the far houses hardly move',()=>{
  const v=[0,0,-20]
  const [x,y]=seen(5,-2,-8,v);assert.ok(x>10&&y<-4) // the kerb beside, outward and down
  assert.ok(Math.hypot(...seen(0,-2,-40,v))<1);assert.ok(Math.hypot(...seen(6,3,-120,v))<1);near(Math.hypot(...seen(0,0,-10,v)),0)
  const slow=Math.hypot(...seen(5,-2,-8,[0,0,-10])),fast=Math.hypot(...seen(5,-2,-8,v));assert.ok(slow<fast&&slow>fast*.4)
})
test('from a side window the near runs past far more than the far; no streak is longer than its most, also right before the eye',()=>{
  const v=[30,0,0],a=Math.hypot(...seen(0,0,-15,v)),b=Math.hypot(...seen(0,0,-60,v));assert.ok(a>b*3&&b>3)
  for(const z of [-.05,-.3,-1])for(const way of [v,[0,0,-30],[0,0,30]]){const s=Math.hypot(...seen(.3,-.2,z,way));assert.ok(Number.isFinite(s)&&s<=LONGEST*H+1e-6)}
})
test('the depth gives the distance back',()=>{
  const n=.1,f=3000;for(const w of [.2,5,80,900]){const d=((f+n)/(f-n)-2*f*n/((f-n)*w)+1)/2;near(away(d,n,f),w,w*1e-6)}
})
test('the room kept sharp holds the rider of an open vehicle, a horse too, and leaves the road out',()=>{
  const bolt=roomOf(boxOf('Bolt'),true);assert.ok(bolt.high>2.1&&bolt.x>=.7&&bolt.floor>.02)
  const car=roomOf(boxOf('Car'),false);assert.ok(car.high<2&&car.x>.97);assert.ok(roomOf(boxOf('Horse'),true).high>2.5)
})
test('wired: one pass behind the TAA, the depth of field before it; nothing of the camera\'s own turning is read',()=>{
  const bloom=file('bloom.js'),blur=file('speed-blur.js')
  assert.match(bloom,/lensBlur\.wanted\(\)\?lensBlur:speedBlur\.wanted\(\)\?speedBlur:null/)
  assert.match(file('features.js'),/speed-blur\.js/);assert.match(blur,/Liikumisudusus/)
  assert.equal(blur.match(/renderer\.render\(/g).length,1);assert.doesNotMatch(blur,/quaternion|vehicleLook/)
})
