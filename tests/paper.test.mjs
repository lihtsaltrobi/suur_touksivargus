import test from 'node:test'
import assert from 'node:assert/strict'
import {paper,brief,refill} from '../public/paper.js'

test('B1982 a canvas is painted by the processor, empty once its texture is on the graphics card, and painted again for a new one',()=>{
  const asked=[],was=globalThis.document
  globalThis.document={createElement:()=>({width:300,height:150,getContext(kind,o){asked.push([kind,o]);return {}}})}
  try{
    const wall=paper(256,96),light=paper(256,96),maps=[wall,light].map(image=>({image,userData:{}}));let painted=0
    assert.deepEqual(asked,[['2d',{willReadFrequently:true}],['2d',{willReadFrequently:true}]])
    brief(maps,()=>{painted++;assert.ok(maps.every(m=>m.image.width===256&&m.image.height===96),'its old size first')})
    refill();assert.equal(painted,0,'not sent yet, so still painted')
    maps[0].onUpdate();assert.equal(wall.width*wall.height,0);assert.equal(light.width,256,'each when its own texture has it')
    maps[1].onUpdate();assert.equal(light.width,0)
    refill();assert.equal(painted,1);refill();assert.equal(painted,1)
    maps.forEach(m=>m.onUpdate());assert.equal(wall.width+light.width,0)
    assert.equal(paper().width,300,'a painter that sets the size itself')
  }finally{globalThis.document=was}
})
