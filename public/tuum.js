// tuum.js: the core (tuum/, docs/tuum.md) for the game's scripts: the same face whether it is WebAssembly (browser) or machine code
// (globalThis.__tuum, put there by the app). load() answers null where there is no core; the game then goes on without it.
export const FACE=2
const over=(calls,buffer)=>{
  // WebAssembly's memory moves when it grows, so nobody keeps a view of it for longer than one call.
  const floats=(at,n)=>new Float32Array(buffer(at,n*4),buffer.whole?at:0,n),words=(at,n)=>new Uint32Array(buffer(at,n*4),buffer.whole?at:0,n)
  // A row of the core's own numbers to keep: Kind is Float64Array and the like. Good until the memory moves (moved()).
  const row=(Kind,at,n)=>new Kind(buffer(at,n*Kind.BYTES_PER_ELEMENT),buffer.whole?at:0,n)
  return {kind:buffer.whole?'wasm':'native',calls,floats,words,row}
}
export function fromNative(part){
  if(part?.tuum_face?.()!==FACE)return null
  return over(part,(at,bytes)=>part.view(at,bytes))
}
export async function fromWasm(bytes){
  const {instance:{exports:e}}=await WebAssembly.instantiate(bytes,{})
  if(e.tuum_face()!==FACE)return null
  // Addresses come back signed; none is above 2 GB.
  return over(e,Object.assign(()=>e.memory.buffer,{whole:true}))
}
let asked=null
// ?tuum=1 for one visit; the setting `tuum` = 1 of this device for good (the app has no address line); ?tuum=0 leaves it out all the same.
// The server loads this file too (city.js) and has no page: Node warns when it is asked for a page's storage.
const kept=k=>{try{return globalThis.location?globalThis.localStorage?.getItem(k):null}catch{return null}}
const said=(name,search,without=false)=>{const v=new URLSearchParams(search||'').get(name)??kept(name);return v===null?without:v==='1'}
export const wanted=(search=globalThis.location?.search)=>said('tuum',search)
// B2302: whether the core joins a tile's small things (tuum-join.js): ?tuumTiles=1 or 0, or the setting `tuumTiles`, apart from the above. Without a word
// of it: in the app and in every browser (half the thread's time of this step on an Xbox); not in Node, where the server reads this file. tiles.on may be changed while the game runs, to compare: it holds for what is joined from then on.
export const tilesWanted=(search=globalThis.location?.search)=>said('tuumTiles',search,!!(globalThis.__tuum||globalThis.document))
export const tiles={on:tilesWanted()}
export const load=()=>asked||=(async()=>{
  try{
    if(globalThis.__tuum)return fromNative(globalThis.__tuum)
    if(typeof WebAssembly!=='object')return null
    const r=await fetch(new URL('./tuum/tuum.wasm',import.meta.url));if(!r.ok)return null
    return await fromWasm(await r.arrayBuffer())
  }catch(e){console.warn('tuum:',e.message||e);return null}
})()
