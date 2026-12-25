import test from 'node:test'
import assert from 'node:assert/strict'
import * as W from '../public/vendor/three.webgpu.min.js'
import {quickLights} from '../public/webgpu-patch.js'

test("the lights' key is three.js's own, and is worked out anew only when the lights change",()=>{
  const p=W.LightsNode.prototype,full=p.getCacheKey,sun=new W.DirectionalLight(),lamp=new W.SpotLight(),q=new W.LightsNode(),fresh=[]
  let walks=0
  const children=p._getChildren;p._getChildren=function(...of){if(this===q)walks++;return children.apply(this,of)}
  quickLights(W.LightsNode);quickLights(W.LightsNode)
  const step=(what,change,walked)=>{
    change();const was=walks,key=q.getCacheKey(true)
    assert.equal(walks-was,walked,what+': walked')
    assert.equal(key,full.call(q,true),what+': the same key as three.js')
    fresh.push(key)
  }
  try{
    step('first',()=>q.setLights([sun]),1)
    step('nothing changed',()=>{},0)
    step('brighter',()=>{sun.intensity=3},0)
    step('another lamp',()=>q.setLights([sun,lamp]),1)
    step('it casts',()=>{lamp.castShadow=true},1)
    step('a picture in it',()=>{lamp.map=new W.Texture()},1)
    step('new version',()=>{q.needsUpdate=true},1)
    step('and on',()=>{},0)
    assert.equal(fresh[0],fresh[2]);assert.equal(new Set(fresh.slice(2,6)).size,4,'each change is another key')
  }finally{p.getCacheKey=full;p._getChildren=children}
})
