// B1150 (M081): the knocks a car has taken tell in how it drives.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {controls} from '../public/motion.js'
import {knocks,shaking} from '../public/wear-handling-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const car=(wear,speed)=>({ride:'Car',x:0,y:0,z:0,a:0,speed,wear})
// Heading after 3 s of light throttle with the wheel straight, in degrees.
const drift=wear=>{const p=car(wear,20);let a=0;for(let i=0;i<180;i++)a+=controls(p,.6,0,false,1/60);return a*180/Math.PI}
const stop=wear=>{const p=car(wear,22);let d=0,n=0;while(p.speed>.1&&n<1000){controls(p,-1,0,false,1/60);d+=p.speed/60;n++}return d}
const pickup=wear=>{const p=car(wear,0);let t=0;while(p.speed<20&&t<30){controls(p,1,0,false,1/60);t+=1/60}return t}

test('B1150 a whole car and a scraped one drive as before', () => {
  assert.equal(knocks(0),null);assert.equal(knocks(.2),null);assert.equal(knocks(undefined),null)
  assert.equal(drift(0),0);assert.equal(drift(.2),0)
})

test('B1150 a knocked car pulls to one side, more the worse it is, and always the same side between crashes', () => {
  const one=drift(1),bad=drift(2.5)
  assert.ok(Math.abs(one)>2&&Math.abs(one)<10,'wear 1: '+one.toFixed(1)+' degrees');assert.ok(Math.abs(bad)>Math.abs(one)*1.8)
  assert.equal(Math.sign(knocks(1.51).pull),Math.sign(knocks(1.51).pull));assert.notEqual(Math.sign(knocks(1.51).pull),Math.sign(knocks(1.5).pull))
})

test('B1150 the front shakes only above town speeds; the brakes and the engine weaken', () => {
  assert.equal(shaking(10),0);assert.equal(shaking(30),1);assert.ok(shaking(19)>0&&shaking(19)<1)
  assert.ok(stop(1.5)>stop(0)*1.04,'brakes '+stop(0).toFixed(1)+' to '+stop(1.5).toFixed(1))
  assert.ok(pickup(1.5)>pickup(0)*1.03,'pickup '+pickup(0).toFixed(2)+' to '+pickup(1.5).toFixed(2))
})

test('B1150 motion.js applies the knocks to the power, the steering and the brakes', () => {
  const m=read('motion.js')
  for(const s of ['const hurt=knocks(p.wear)','*flat.power*(hurt?hurt.power:1)','bias+=hurt.pull*Math.min(1,u/4)*dir+hurt.shake*Math.sin(p.shimmy)*shaking(u)','const weak=A.brake*(hurt?hurt.brake:1)'])assert.ok(m.includes(s),s)
})
