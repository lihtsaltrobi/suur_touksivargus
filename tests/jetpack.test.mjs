// B1653: the jetpack at Ämari (public/jetpack-rules.js, public/jetpack.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {jetpack,stand,mark,pack,stepJet,lean,canLeave,fuelLeft} from '../public/jetpack-rules.js'
import {campOf,inside,lines} from '../public/camps-rules.js'
import {validHeli,validCraft} from '../public/heli-rules.js'
import {validState} from '../server/state.mjs'
import {doing} from '../public/players-rules.js'

const flat=()=>0,open=()=>false
const run=(j,input,s,blocked=open,ground=flat)=>{const ev=[];for(let t=0;t<s;t+=1/60){const e=stepJet(j,input,1/60,ground,blocked);if(e)ev.push(e)};return ev}

test('B1653: the jetpack stands on the Ämari apron inside the fence, beside the jet', () => {
  const c=campOf('amari')
  assert.ok(inside(c,stand.x,stand.z));assert.ok(Math.hypot(stand.x-c.plane.x,stand.z-c.plane.z)>8&&Math.hypot(stand.x-c.plane.x,stand.z-c.plane.z)<10)
  assert.ok(lines.jetpack.length)
})
test('B1653: Space lifts it off, it hovers with nothing pressed, flies forward and lands softly', () => {
  const j=pack({x:0,z:0,a:0})
  assert.deepEqual(run(j,{rise:1},2).slice(0,1),['lift']);assert.ok(j.y>6&&!j.landed)
  const y=j.y;run(j,{},2);assert.ok(Math.abs(j.y-y)<2,'hovers')
  const z=j.z;run(j,{forward:1},3);assert.ok(z-j.z>25,'flies along -z');assert.ok(lean(j).p<0)
  const ev=run(j,{rise:-1},10);assert.ok(ev.includes('land')&&!ev.includes('hard'));assert.ok(j.landed&&canLeave(j))
})
test('B1653: the tank lasts a minute, empty it lets the pilot down slowly, and the ground fills it again', () => {
  const j=pack({x:0,z:0,a:0});run(j,{rise:1},20)
  const ev=run(j,{},jetpack.fuel+60)
  assert.ok(ev.includes('empty'))
  assert.ok(ev.includes('land')&&!ev.includes('hard'),'never a fall');assert.ok(j.landed)
  j.fuel=0;assert.deepEqual(run(j,{rise:1},.02),[],'an empty tank does not lift')
  run(j,{},jetpack.refill);assert.equal(fuelLeft(j),100)
})
test('B1653: a wall stops it, and a dive at full sink is still a landing, not a hurt', () => {
  const j=pack({x:0,z:0,a:0});run(j,{rise:1},1)
  run(j,{forward:1},4,(x,y,z)=>z<-10);assert.ok(j.z>-10.5)
  run(j,{rise:-1},10);assert.ok(j.landed)
})
test('B1653: the pilot snapshot k 3 and the shared state key pass the checks, and the game wires it in', () => {
  assert.deepEqual(validHeli({s:.8,p:.1,r:-.1,k:mark}),{s:.8,p:.1,r:-.1,k:3})
  assert.ok(validCraft({x:1,y:2,z:3,a:0,owner:4}))
  assert.ok(validState('city',{jetpack:{x:stand.x,y:0,z:stand.z,a:stand.a,owner:7}}))
  assert.equal(doing({room:'city',heli:{s:1,p:0,r:0,k:3}}),'Lendab jetpackiga')
  const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
  assert.ok(read('public/features.js').includes("import './jetpack.js'"))
  assert.ok(/heli===3[^\n]*lines\.jetpack/.test(read('public/camps.js')))
  assert.ok(/q\.heli\?\.k===1\|\|q\.heli\?\.k===2/.test(read('public/plane.js')),'the plane is not drawn round a jetpack pilot')
})
