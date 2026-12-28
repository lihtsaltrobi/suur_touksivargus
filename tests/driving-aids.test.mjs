// B1144 (M073) ABS and traction control, B1145 (M074) stability control: a setting, 'normal' as the car always drove.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {controls,aid} from '../public/motion.js'
import {levels,labels,known,aids} from '../public/driving-aids-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const fresh=(ride,speed=0)=>({ride,x:0,y:0,z:0,a:0,speed})
const run=(level,fn)=>{const was=aid.level;aid.level=level;try{return fn()}finally{aid.level=was}}
// Hard foot brake with full steer from 80 km/h for a second: how far the car turns.
const brakeTurn=level=>run(level,()=>{const p=fresh('Car',22);let turn=0;for(let i=0;i<60;i++)turn+=controls(p,-1,1,false,1/60);return turn})
// Full throttle from rest in a rear-drive coupe: the most wheelspin.
const spin=level=>run(level,()=>{const p=fresh('Coupe');let s=0;for(let i=0;i<90;i++){controls(p,1,0,false,1/60);s=Math.max(s,p.skid||0)}return s})
// A handbrake flick, then straight on: how far it keeps rotating (B2133: at most; its nose no longer whips back).
const after=level=>run(level,()=>{const p=fresh('Car',17);for(let i=0;i<30;i++)controls(p,1,1,true,1/60);let t=0,most=0;for(let i=0;i<60;i++){t+=controls(p,1,0,false,1/60);most=Math.max(most,t)}return most})

test('B1144 B1145 three levels, normal unless chosen, with Estonian names', () => {
  assert.deepEqual(levels,['off','normal','strong']);assert.equal(known('x'),'normal');assert.equal(known(null),'normal')
  assert.equal(labels.off,'Väljas');assert.equal(aid.level,'normal')
  assert.deepEqual(aids('normal',false,false),{tc:.95,yaw:4,catch:1,stab:25,firm:.95,brake:1,lock:false,abs:false},'the car as it always drove')
  assert.equal(aids('normal',true,true).tc,1.12,'the sports car spins a little, as before')
})

test('B1144 ABS: with the aids on the car steers while braking hard; off the locked front slides straight on', () => {
  const off=brakeTurn('off'),normal=brakeTurn('normal'),strong=brakeTurn('strong')
  assert.ok(normal>.4&&strong>.4,'steers: '+normal.toFixed(2)+', '+strong.toFixed(2))
  assert.ok(off<.1,'locked: '+off.toFixed(2))
})

test('B1144 traction control: off spins the driven wheels, strong none', () => {
  const off=spin('off'),normal=spin('normal'),strong=spin('strong')
  assert.ok(off>normal&&normal>=strong,off+' > '+normal+' >= '+strong);assert.ok(strong<.1)
})

test('B1145 stability control catches a slide; off it goes on rotating', () => {
  const off=after('off'),normal=after('normal'),strong=after('strong')
  assert.ok(off>normal*2,'off '+off.toFixed(2)+', normal '+normal.toFixed(2));assert.ok(strong<=normal+1e-9)
})

test('B1144 B1145 a row in the Controls panel, kept in the browser', () => {
  const mod=read('driving-aids.js')
  assert.ok(mod.includes("localStorage.setItem('aids',aid.level)")&&mod.includes('Sõiduabi (ABS, veojõu- ja stabiilsuskontroll)'))
  assert.match(read('features.js'),/import '\.\/driving-aids\.js' \/\/ B1144, B1145\r?\n/)
})
