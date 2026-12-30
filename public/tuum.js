// tuum.js: the core (tuum/, docs/tuum.md) for the game's scripts: the same face whether it is WebAssembly (browser) or machine code
// (globalThis.__tuum, put there by the app). load() answers null where there is no core; the game then goes on without it.
export const FACE=2
const over=(calls,buffer)=>{
  // WebAssembly's memory moves when it grows, so nobody keeps a view of it for longer than one call.
  const floats=(at,n)=>new Float32Array(buffer(at,n*4),buffer.whole?at:0,n),words=(at,n)=>new Uint32Array(buffer(at,n*4),buffer.whole?at:0,n)
  // Room of the core's own for what is handed over in a call; it only grows.
  let desk=0,wide=0
  const room=n=>{if(n>wide){if(desk)calls.tuum_free(desk,wide);wide=Math.max(n,wide*2,1024);desk=calls.tuum_room(wide)}return desk}
  // Things that stand still: balls = x, y, z, radius of each.
  const field=()=>{
    const f=calls.field_new()
    return {
      add(balls){const at=room(balls.length);floats(at,balls.length).set(balls);return calls.field_add(f,at,balls.length/4)},
      take:group=>calls.field_take(f,group)===1,
      first:group=>calls.field_first(f,group),
      get size(){return calls.field_size(f)},
      // The places of what is in the picture (good until the next call). planes: 24 numbers, eye: 3.
      seen(planes,eye,far){const n=calls.field_size(f),at=room(27+n),head=floats(at,27);head.set(planes);head.set(eye,24);return words(at+108,calls.field_seen(f,at,at+96,far,at+108))},
      drop(){calls.field_drop(f)}
    }
  }
  // A row of the core's own numbers to keep: Kind is Float64Array and the like. Good until the memory moves (moved()).
  const row=(Kind,at,n)=>new Kind(buffer(at,n*Kind.BYTES_PER_ELEMENT),buffer.whole?at:0,n)
  return {kind:buffer.whole?'wasm':'native',calls,floats,words,field,row}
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
// of it: where the app brought a core (half the thread's time of this step on an Xbox), not yet in browsers. tiles.on may be changed while the game runs, to compare: it holds for what is joined from then on.
export const tilesWanted=(search=globalThis.location?.search)=>said('tuumTiles',search,!!globalThis.__tuum)
export const tiles={on:tilesWanted()}
export const load=()=>asked||=(async()=>{
  try{
    if(globalThis.__tuum)return fromNative(globalThis.__tuum)
    if(typeof WebAssembly!=='object')return null
    const r=await fetch(new URL('./tuum/tuum.wasm',import.meta.url));if(!r.ok)return null
    return await fromWasm(await r.arrayBuffer())
  }catch(e){console.warn('tuum:',e.message||e);return null}
})()
