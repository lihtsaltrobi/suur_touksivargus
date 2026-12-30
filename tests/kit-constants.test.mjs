import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.core.min.js'
import * as K from '../public/kit/constants.js'
import {EventDispatcher} from '../public/kit/events.js'
import {files} from './fixtures/kit-same.mjs'

test('every name has the value of three.js',()=>{for(const [k,v] of Object.entries(K))assert.ok(k in T&&Object.is(v,T[k]),k+': '+v+' '+T[k])})
test('every one the game asks for is here',()=>{
  const all=new Set(Object.keys(T).filter(k=>/^(number|string)$/.test(typeof T[k]))),lost=new Set()
  let found=0
  const ask=(k,f)=>{if(!all.has(k)||/^(DEG2RAD|RAD2DEG)$/.test(k))return;found++;if(!(k in K))lost.add(k+' in '+f)}
  for(const [f,s] of files()){
    for(const m of s.matchAll(/\b(?:T|W|whole)\.([A-Z]\w+)/g))ask(m[1],f)
    for(const m of s.matchAll(/(?:import|const|let)\s*\{([^}]*)\}\s*(?:=\s*T\b|from\s*['"][^'"]*three)/g))for(const k of m[1].split(','))ask(k.trim().split(/[ :]/)[0],f)
  }
  assert.ok(found>500,found+' asked');assert.deepEqual([...lost],[])
})
test('listening: who hears what, as with three.js',()=>{
  const run=D=>{
    const o=new D(),out=[],a=function(e){out.push('a',this===o,e.target===o,e.type,e.more)},once=e=>{out.push('once');o.removeEventListener('x',once)},b=()=>out.push('b')
    o.dispatchEvent({type:'x'});o.removeEventListener('x',a);out.push(o.hasEventListener('x',a))
    for(const f of [a,once,b,a])o.addEventListener('x',f)
    out.push(o.hasEventListener('x',a),o.hasEventListener('y',a),o.hasEventListener('x',run));o.removeEventListener('y',a);o.removeEventListener('x',run)
    const e={type:'x',more:3};o.dispatchEvent(e);out.push(e.target);o.dispatchEvent(e);o.dispatchEvent({type:'y'});o.removeEventListener('x',a);o.dispatchEvent(e);out.push(o._listeners.x.length)
    return out
  }
  assert.deepEqual(run(EventDispatcher),run(T.EventDispatcher))
  assert.deepEqual(Object.keys(new EventDispatcher()),['_listeners'])
})
