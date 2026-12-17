import test from 'node:test'
import assert from 'node:assert/strict'
import {T,dispose} from '../public/art.js'
import {renderer,share} from '../public/game.js'
import {releaseMaterial} from '../public/material-release.js'

test('B1430 discard geometry now and release a compiling material once all variants are ready',t=>{
  const saved=renderer,raf=globalThis.requestAnimationFrame,frames=[],props=new WeakMap()
  let lost=false,now=0
  globalThis.requestAnimationFrame=fn=>frames.push(fn)
  t.mock.method(performance,'now',()=>now)
  share({renderer:{properties:props,getContext:()=>({isContextLost:()=>lost})}})
  t.after(()=>{
    share({renderer:saved??null})
    if(raf)globalThis.requestAnimationFrame=raf
    else delete globalThis.requestAnimationFrame
  })
  const root=new T.Group(),mesh=new T.Mesh()
  root.add(mesh);mesh.userData.own=true
  let freed=0,geometry=0,ready=false
  const m=mesh.material
  m.addEventListener('dispose',()=>freed++)
  mesh.geometry.addEventListener('dispose',()=>geometry++)
  props.set(m,{programs:new Map([
    [0,{program:{},isReady:()=>true}],
    [1,{program:null,isReady:()=>assert.fail('deleted program')}],
    [2,{program:{},isReady:()=>ready}]
  ])})
  dispose(mesh)
  releaseMaterial(m)
  assert.equal(mesh.parent,null)
  assert.equal(geometry,1)
  assert.equal(frames.length,1)
  frames.shift()()
  assert.equal(freed,0)
  ready=true
  frames.shift()()
  assert.equal(freed,1)
  assert.equal(frames.length,0)
  releaseMaterial(m)
  assert.equal(freed,2)
  ready=false
  releaseMaterial(m)
  now+=2001
  frames.shift()()
  assert.equal(freed,3)
  releaseMaterial(m)
  lost=true
  frames.shift()()
  assert.equal(freed,4)
  assert.equal(frames.length,0)
})
