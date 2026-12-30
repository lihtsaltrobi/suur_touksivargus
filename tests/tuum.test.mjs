// B2295: the core gives the same answer everywhere, and what is built is as new as its source.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {fingerprint} from '../tuum/build.mjs'
import {FACE,fromNative,fromWasm,wanted,tilesWanted,tiles} from '../public/tuum.js'
const at=p=>new URL('../'+p,import.meta.url),wasm=()=>fromWasm(readFileSync(at('public/tuum/tuum.wasm')))
// Both hosts reach the same numbers: a mover in a kept holder, moved once.
function trial(core){
  const {calls:c}=core,s=c.scene_new(4),row=(Kind,which,n)=>core.row(Kind,c.scene_at(s,which),n)
  const place=row(Float64Array,0,40),world=row(Float64Array,2,64),flags=row(Uint8Array,3,4),parents=row(Int32Array,5,4)
  place.set([1,2,3,0,Math.SQRT1_2,0,Math.SQRT1_2,1,2,1],0);flags[0]=128|1|4;parents[0]=1
  flags[1]=128|16;parents[1]=-1;world.set([1,0,0,0,0,1,0,0,0,0,1,0,100,0,50,1],16)
  c.scene_lay(s,2);const n=c.scene_walk(s),again=c.scene_walk(s),m=[...world.subarray(0,16)];c.scene_drop(s)
  return {n,again,m}
}
const right=({n,again,m})=>{assert.deepEqual([n,again],[2,0]);assert.deepEqual(m.slice(12),[101,2,53,1]);assert.ok(Math.abs(m[2]+1)<1e-12&&Math.abs(m[5]-2)<1e-12)}
test('the built core is as new as its source (node tuum/build.mjs)',()=>assert.equal(JSON.parse(readFileSync(at('public/tuum/tuum.json'),'utf8')).source,fingerprint()))
test('WebAssembly: a thing is placed in the world by what it hangs on',async()=>right(trial(await wasm())))
test('machine code: the same, to the last bit',{skip:!existsSync(at('tuum/target/tuum-here.node'))&&'not built here (node tuum/build.mjs here)'},async()=>{
  const own=trial(fromNative(createRequire(import.meta.url)(fileURLToPath(at('tuum/target/tuum-here.node')))));right(own);assert.deepEqual(own,trial(await wasm()))
})
test('a core of another number is refused, and nobody gets the core without asking',()=>{
  assert.equal(fromNative({tuum_face:()=>FACE+1}),null);assert.equal(fromNative(null),null)
  assert.equal(wanted(''),false);assert.equal(wanted('?tuum=1'),true)
  // B2302: the tiles' joining is asked for by a name of its own.
  assert.equal(tilesWanted(''),false);assert.equal(tilesWanted('?tuum=1'),false);assert.equal(tilesWanted('?tuumTiles=1'),true);assert.equal(wanted('?tuumTiles=1'),false);assert.equal(tiles.on,false)
  // … and a page has it without asking (B2307).
  try{globalThis.document={};assert.equal(tilesWanted(''),true);assert.equal(tilesWanted('?tuumTiles=0'),false);assert.equal(wanted(''),false)}finally{delete globalThis.document}
})
