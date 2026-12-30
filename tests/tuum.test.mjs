// B2295: the core gives the same answer everywhere, and what is built is as new as its source.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {fingerprint} from '../tuum/build.mjs'
import {FACE,fromNative,fromWasm,wanted,tilesWanted,tiles} from '../public/tuum.js'
const at=p=>new URL('../'+p,import.meta.url),wasm=()=>fromWasm(readFileSync(at('public/tuum/tuum.wasm')))
// The same sum in plain JavaScript.
function seen(balls,planes,eye,far){
  const out=[],f=Math.fround
  for(let i=0;i<balls.length;i+=4){
    const [x,y,z,r]=balls.subarray(i,i+4);let ok=(x-eye[0])**2+(y-eye[1])**2+(z-eye[2])**2<=(far+r)**2
    for(let k=0;k<24;k+=4)ok&&=f(f(f(f(planes[k]*x)+f(planes[k+1]*y))+f(planes[k+2]*z))+planes[k+3])>=-r
    if(ok)out.push(i/4)
  }
  return out
}
function trial(core){
  let a=7;const chance=()=>(a=a*1103515245+12345>>>0)/2**32,n=5000,balls=new Float32Array(n*4)
  for(let i=0;i<n;i++)balls.set([chance()*800-400,chance()*20,chance()*800-400,1+chance()*4],i*4)
  // 90° wide, 60° high, looking along -z from (0, 5, 100).
  const s=Math.SQRT1_2,planes=new Float32Array([s,0,-s,100*s,-s,0,-s,100*s,0,.866,-.5,50-4.33,0,-.866,-.5,50+4.33,0,0,-1,99.9,0,0,1,400]),eye=new Float32Array([0,5,100])
  const f=core.field(),g=f.add(balls),answer=[...f.seen(planes,eye,300)]
  assert.equal(f.first(g),0);assert.equal(f.size,n)
  const h=f.add(balls.subarray(0,40));assert.equal(f.take(g),true);assert.equal(f.take(g),false)
  assert.ok([...f.seen(planes,eye,300)].every(i=>i>=n),'a group that was taken away is still seen');assert.equal(f.first(h),n);f.drop()
  return {answer,right:seen(balls,planes,eye,300)}
}
test('the built core is as new as its source (node tuum/build.mjs)',()=>assert.equal(JSON.parse(readFileSync(at('public/tuum/tuum.json'),'utf8')).source,fingerprint()))
test('WebAssembly: what is in the picture is the same as in JavaScript',async()=>{
  const {answer,right}=trial(await wasm());assert.ok(right.length>200);assert.deepEqual(answer,right)
})
test('machine code: the same',{skip:!existsSync(at('tuum/target/tuum-here.node'))&&'not built here (node tuum/build.mjs here)'},()=>{
  const {answer,right}=trial(fromNative(createRequire(import.meta.url)(fileURLToPath(at('tuum/target/tuum-here.node')))));assert.deepEqual(answer,right)
})
test('a core of another number is refused, and nobody gets the core without asking',()=>{
  assert.equal(fromNative({tuum_face:()=>FACE+1}),null);assert.equal(fromNative(null),null)
  assert.equal(wanted(''),false);assert.equal(wanted('?tuum=1'),true)
  // B2302: the tiles' joining is asked for by a name of its own.
  assert.equal(tilesWanted(''),false);assert.equal(tilesWanted('?tuum=1'),false);assert.equal(tilesWanted('?tuumTiles=1'),true);assert.equal(wanted('?tuumTiles=1'),false);assert.equal(tiles.on,false)
})
