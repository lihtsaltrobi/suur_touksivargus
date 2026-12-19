// B1194 (M127): fire engines put out burning wrecks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reach,dispatch,stopAt,spray,linger,gone,next,wants,start,along,lift,flash} from '../public/rescue-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1194 an engine is sent to a wreck in flames near the player once it has burned a while, one an engine', () => {
  const f={x:0,z:0,time:10,life:45}
  assert.equal(wants(f,30,0,10+dispatch-.1),false);assert.equal(wants(f,30,0,10+dispatch),true)
  assert.equal(wants(f,reach+1,0,20),false);assert.equal(wants(f,0,0,10+45),false,'burned out')
  assert.equal(wants({...f,engine:{}},0,0,20),false)
})

test('B1194 it comes, sprays, waits and leaves, each in its time', () => {
  const s={phase:'come',since:0}
  assert.equal(next(s,stopAt+3,1),'come');assert.equal(next(s,stopAt+.4,1),'spray');assert.equal(next(s,40,26),'spray','not for ever')
  assert.equal(next({phase:'spray',since:0},0,spray-.1),'spray');assert.equal(next({phase:'spray',since:0},0,spray),'wait')
  assert.equal(next({phase:'wait',since:0},0,linger),'leave');assert.equal(next({phase:'leave',since:0},0,gone),'gone')
})

test('B1194 it comes along a street some 40 m off with a clear way to the fire', () => {
  const ways=[{width:6,line:[[-100,0],[100,0]]},{width:2,line:[[0,-50],[0,50]]}]
  const s=start(ways,0,0,()=>true);assert.ok(Math.abs(Math.hypot(...s)-40)<3.1&&s[1]===0,String(s))
  assert.deepEqual(start(ways,0,0,x=>x<0)[0]<0,true,'only where the way is clear')
  assert.equal(start(ways,0,0,()=>false),null);assert.equal(start([{width:2,line:[[-40,0],[40,0]]}],0,0,()=>true),null,'not from a footpath')
})

test('B1194 the water arcs from the nozzle on to the fire, and the blue lights take turns', () => {
  assert.deepEqual(along(0,0,3,0,8,1,0),[0,3,0]);assert.deepEqual(along(1,0,3,0,8,1,0),[8,1,0])
  const m=along(.5,0,3,0,8,1,0);assert.equal(m[0],4);assert.ok(Math.abs(m[1]-(2+lift))<1e-9)
  let a=0,b=0;for(let t=0;t<2;t+=.01){if(flash(t,0))a++;if(flash(t,1))b++;assert.ok(!(flash(t,0)&&flash(t,1)))}
  assert.ok(a>20&&b>20)
})

test('B1194 blaze.js lets the water cut a fire short, and the engine has its own body', () => {
  const b=read('blaze.js');assert.ok(b.includes('export const burning=()=>fires')&&b.includes('export function douse(f,left=2){f.life=Math.max(0,Math.min(f.life,G.elapsed-f.time+left))}'))
  assert.ok(read('trucks-art.js').includes('bodies.FireEngine=(o,color)=>{'));assert.ok(read('features.js').includes("import './rescue.js' // B1194"))
  const r=read('rescue.js');assert.ok(r.includes("vehicle(g,'FireEngine',0xc81d25)")&&r.includes("if(phase==='wait'){douse(f,out);v.doused++}"))
})
