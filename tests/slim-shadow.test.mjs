import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {slimColor} from '../public/kept-depth.js'

test('B1982 the unread colour picture of a shadow map takes one byte a texel, also when the map is made anew',()=>{
  const {shadow}=new T.DirectionalLight();slimColor(shadow);assert.equal(shadow.map,null)
  for(const size of [512,1024]){
    const made=new T.WebGLRenderTarget(size,size);shadow.map=made
    assert.equal(shadow.map,made);assert.equal(made.texture.format,T.RedFormat);assert.equal(made.texture.type,T.UnsignedByteType)
    shadow.map=null;assert.equal(shadow.map,null)
  }
})
