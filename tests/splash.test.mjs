// B1260: raindrop splashes (splash-rules.js, splash.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {life,radius,rate,spot,surface,ring,droplet,fly,shine} from '../public/splash-rules.js'

let r=.42
const rand=()=>(r=(r*9301+49297)%233280/233280)

test('as many as the rain is heavy, none in a drizzle, fewer on a slow device', () => {
  assert.equal(rate(0),0);assert.equal(rate(.01),0)
  assert.ok(rate(1)>rate(.4)&&rate(.4)>0);assert.ok(rate(1,4)<rate(1,0)*.5)
})

test('they land within reach of the eye, on a roof when there is one', () => {
  let ahead=0
  for(let i=0;i<300;i++){const s=spot(rand,10,-5,0);assert.ok(Math.hypot(s.x-10,s.z+5)<=radius+1e-9);if(s.x>10)ahead++}
  assert.ok(ahead>220,'mostly in front of the eye '+ahead)
  assert.equal(surface(3,-Infinity),3);assert.equal(surface(3,12.5),12.5);assert.equal(surface(3,3.05),3)
})

test('a ring widens and fades within a third of a second; droplets fly up and fall back', () => {
  assert.ok(ring(0).a===1&&ring(life*.5).r>ring(0).r&&ring(life).a===0&&ring(life).r<.25)
  for(let i=0;i<50;i++){
    const d=droplet(rand),top=Math.max(...[.05,.1,.15].map(t=>fly(d,t)?.y??0))
    assert.ok(top>.03&&top<.15,'a few centimetres up '+top);assert.equal(fly(d,.4),null,'back down by then')
  }
})

test('dim at night and gone where the rain fades out, wired after the dust', () => {
  assert.equal(shine(0,1),0);assert.ok(shine(.65,1)>.99);assert.ok(shine(.65,0)<.35)
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/cloudshade\.js' \/\/ B1219\r?\nimport '\.\/splash\.js' \/\/ B1260/)
  assert.match(readFileSync(new URL('../public/view.js',import.meta.url),'utf8'),/export const roofAt=\(x,z\)=>topAt\(roofs,x,z\)/)
})
