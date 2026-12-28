import test from 'node:test'
import assert from 'node:assert/strict'
import {paper,brief,refill,sender,sending,ahead,HALF} from '../public/paper.js'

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
test('B1982 the pictures of a new square go ahead: big ones in strips, small ones whole, what is there not again; half sent is not sent',()=>{
  const kept=new Map(),get=o=>kept.get(o)||(kept.set(o,{}),kept.get(o)),whole=[],strips=[]
  const gl=new Proxy({isContextLost:()=>false,texSubImage2D(...a){strips.push(a)}},{get:(o,k)=>o[k]??(/^[A-Z]/.test(k)?k:()=>{})})
  sender({isWebGLRenderer:true,capabilities:{maxTextureSize:4096},getContext:()=>gl,properties:{get},state:{bindTexture(){}},
    initTexture(m){if(m.source.dataReady)whole.push(m);const q=get(m);q.__webglTexture??={};q.__version=m.version;get(m.source).__version=m.source.version}})
  const tex=(w,h,more={})=>({isTexture:true,version:1,image:{width:w,height:h},source:{dataReady:true,version:1},userData:{},...more})
  const page=tex(1024,512,{format:1030,type:1009,flipY:false,unpackAlignment:1});page.image.data=new Uint8Array(1024*512*2)
  const small=tex(64,64),there=tex(64,64),target=tex(64,64,{isRenderTargetTexture:true}),empty=tex(64,64,{version:0});get(there).__version=1
  const materials=[{map:small,normalMap:there,userData:{sends:[page]}},{map:small,envMap:target,alphaMap:empty,opacity:1}]
  try{
    const go=ahead(materials);let n=0
    for(const _ of go)if(++n===4){assert.equal(get(page).__version,HALF);assert.equal(get(page.source).__version,HALF);break} // (its square is given up)
    assert.deepEqual(whole,[small]);assert.equal(strips.length,1)
    strips.length=0;for(const _ of ahead(materials));assert.deepEqual(strips.map(a=>[a[3],a[5],a[6],a[9]]),[[0,96,'RG',0],[96,96,'RG',196608],[192,96,'RG',393216],[288,96,'RG',589824],[384,96,'RG',786432],[480,32,'RG',983040]],'the next square sends all of it')
    assert.equal(get(page).__version,1);assert.equal(get(page.source).__version,1);assert.deepEqual(whole,[small])
    strips.length=0;for(const _ of ahead(materials));assert.equal(strips.length,0)
    // Drawn by something else halfway: three.js has sent it whole, the strips stop.
    get(page).__version=HALF;const half=ahead(materials);half.next();half.next();half.next();get(page).__version=1;for(const _ of half);assert.ok(strips.length<=1)
  }finally{sender(null)}
})
