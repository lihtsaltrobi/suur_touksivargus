// B1141 (M068): a car's body gives on its springs up and down: a kerb, a deck or a hollow presses it down or lets it
// rise and it comes back. Checked in the browser: a van stepped 15 cm up between the traffic and lean.js went 3 %
// down, rose 2.5 % and settled, and bodies on a level street stayed still.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fresh,heave,heaveLimit,shape,soft} from '../public/lean-rules.js'

const run=(steps,dt=1/60,k=1)=>{const s=fresh(0,0,0),out=[];let y=0;for(let i=0;i<1.5/dt;i++){y=steps(i*dt,y);heave(s,y,dt,k);out.push(s.h)};return out}
const kerb=(t,y)=>t>=.2&&y===0?.15:y

test('B1141 up a kerb the body is pressed down, rises a little past level and settles',()=>{
  const h=run(kerb)
  assert.ok(Math.max(...h)>.03&&Math.max(...h)<=heaveLimit.down);assert.ok(Math.min(...h)<-.001&&Math.min(...h)>-.01,'B2133: it comes back a hair past level')
  assert.ok(Math.abs(h.at(-1))<.002,'and comes to rest');assert.ok(h.slice(0,10).every(v=>v===0),'nothing before the kerb')
})

test('B1141 the same at any frame rate, softer bodies give more, a tank hardly at all',()=>{
  const at=dt=>Math.max(...run(kerb,dt));const a=at(1/30),b=at(1/60),c=at(1/144)
  assert.ok(Math.max(a,b,c)-Math.min(a,b,c)<.008,[a,b,c].join(' '))
  assert.ok(Math.max(...run(kerb,1/60,soft.Van))>b);assert.ok(Math.max(...run(kerb,1/60,soft.Tank))<.006)
})

test('B1141 onto a slope a little give, on it none; a new place is no bump; the shape presses the roof most',()=>{
  const slope=run(t=>t*2);assert.ok(Math.max(...slope.map(Math.abs))<.03,'onto a 10 % slope at 72 km/h (2 m/s up)');assert.ok(Math.abs(slope.at(-1))<.001,'then still on it')
  const s=fresh(0,0,0);heave(s,0,1/60);heave(s,3,1/60);assert.equal(s.h,0);assert.equal(s.y,3)
  assert.equal(shape({roll:0,pitch:0,h:.05})[4],.95);assert.equal(shape({roll:0,pitch:0})[4],1)
  const src=readFileSync(new URL('../public/lean.js',import.meta.url),'utf8')
  assert.ok(src.includes('heave(s,v.pos.y,dt,soft[v.type])'))
})
