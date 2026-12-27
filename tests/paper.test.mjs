import test from 'node:test'
import assert from 'node:assert/strict'
import {paper,brief,refill,sender,sending} from '../public/paper.js'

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
test('B1982 a big picture goes to the card in strips, all of its rows once, and is told to three.js as sent',()=>{
  const run=({lose=-1,flipY=true,height=250}={})=>{
    const rows=[],calls=[],sent={};let told=0,mips=0
    const gl=new Proxy({isContextLost:()=>false,texSubImage2D(t,l,x,y,w,h,f,type,data){rows.push([y,h,data.from])},generateMipmap(){mips++}},{get:(o,k)=>o[k]??(/^[A-Z]/.test(k)?k:()=>{})})
    const image={width:1024,height,getContext:()=>({getImageData:(x,y,w,h)=>({data:{from:y,h}})})}
    const map={image,flipY,version:1,source:{dataReady:true},onUpdate(){told++;image.width=image.height=0}},own=map.onUpdate
    sender({isWebGLRenderer:true,capabilities:{maxTextureSize:4096},getContext:()=>gl,properties:{get:()=>sent},state:{bindTexture(){}},
      initTexture(m){calls.push([m.source.dataReady,m.onUpdate]);sent.__webglTexture={}}})
    let steps=0;for(const _ of sending(map))if(steps++===lose)sent.__webglTexture={} // the card was lost
    assert.deepEqual(calls,[[false,null]],'made without its picture');assert.ok(map.source.dataReady&&map.onUpdate===own)
    return {rows,told,mips,steps}
  }
  try{
    const a=run();assert.deepEqual(a.rows,[[154,96,0],[58,96,96],[0,58,192]]);assert.deepEqual([a.told,a.mips,a.steps],[1,1,3])
    assert.deepEqual(run({flipY:false}).rows,[[0,96,0],[96,96,96],[192,58,192]])
    const b=run({lose:1});assert.equal(b.rows.length,1);assert.equal(b.told,0,'its canvas stays for three.js to send')
    sender({isWebGPURenderer:true});assert.equal([...sending({image:{width:1024,height:900,getContext:()=>({})}})].length,0)
  }finally{sender(null)}
})
