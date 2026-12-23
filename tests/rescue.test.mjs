// B1194 (M127): fire engines put out burning wrecks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reach,lead,spray,linger,wants,along,lift,flash} from '../public/rescue-rules.js'
import {units,work} from '../public/callout-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1194 an engine is sent to a wreck in flames near the player once it has burned a while, one an engine', () => {
  const f={x:0,z:0,time:10,life:45}
  assert.equal(wants(f,30,0,10+lead-.1),false);assert.equal(wants(f,30,0,10+lead),true)
  assert.equal(wants(f,reach+1,0,20),false);assert.equal(wants(f,0,0,10+45),false,'burned out')
  assert.equal(wants({...f,engine:{}},0,0,20),false)
})

test('B1194 it is there about nine seconds after the wreck went up, sprays and waits (B1790: callout.js drives it)', () => {
  assert.ok(Math.abs(lead+units.fire.time-9)<.6);assert.equal(work.fire,spray+linger);assert.equal(units.fire.stop,8)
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
  assert.ok(read('depots.js').includes("vehicle(g,'FireEngine',0xc81d25)"));assert.ok(read('rescue.js').includes("if(at>=spray){if(!c.done){c.done=true;douse(f,out);v.doused++}continue}"))
})
