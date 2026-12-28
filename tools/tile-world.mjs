// B2139: one tile of the game built in node by the game's own city.js, from the bundled map: its streets, houses and all that
// stands by them, with nothing drawn. For the checks that ask what stands where (tools/track-clear.mjs).
// from: the address of a running server, for the layers that are not in the repository (its measured houses, the land cover);
// without it the bundled data alone, no network.
import {gunzipSync} from 'node:zlib'
process.env.OFFLINE??='1'
// A canvas that takes anything and paints nothing.
const canvas=(w=8,h=8)=>{
  const c={width:w,height:h,style:{},addEventListener(){},removeEventListener(){},remove(){},setAttribute(){}}
  const own={canvas:c,measureText:s=>({width:String(s).length*9}),getImageData:(x,y,w,h)=>({width:w,height:h,data:new Uint8ClampedArray(Math.max(1,w*h)*4)}),createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),createPattern:()=>({})}
  const x=new Proxy(own,{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}})
  c.getContext=()=>x;c.toDataURL=()=>'';return c
}
const {city}=await import('../public/city.js')
const {T}=await import('../public/art.js')
const {data}=await import('../server/geo.mjs')
globalThis.document??={createElement:()=>canvas(),createElementNS:()=>canvas(),fonts:{ready:Promise.resolve(),status:'loaded',load:async()=>[]},addEventListener(){}} // after the modules: they ask whether there is a page

const plain=v=>v==null?null:Buffer.isBuffer(v)||v instanceof Uint8Array?JSON.parse(v[0]===31&&v[1]===139?gunzipSync(v):v):JSON.parse(JSON.stringify(v))
async function layer(type,i,j,from){
  if(from&&type!=='tile'){
    const r=await fetch(from+'/'+type+'/'+i+'/'+j).catch(()=>null)
    return r?.ok?r.json().catch(()=>null):null
  }
  if(type==='houses'||type==='water'||type==='cover'||type==='streets')return null
  return plain(await data(type,i,j).catch(()=>null))
}
const never=new Promise(()=>{})
// The tile once it stands. change(d): what a check alters of its map before it is built.
export async function build(i,j,{from=null,change=null}={}){
  const x=i*300,z=j*300,got={}
  for(const type of ['tile','terrain','cover','water','houses','oldtown'])got[type]=await layer(type,i,j,from)
  if(!got.tile)return null
  change?.(got.tile)
  const real=globalThis.fetch;globalThis.fetch=()=>never
  const town=city(new T.Group(),[],()=>()=>true)
  try{
    town.update(x,z,1)
    const t=town.current(x,z)
    for(const o of town.tiles.values()){o.controller.abort();o.ready=false}
    for(const [k,v] of Object.entries(got))if(v&&(!Array.isArray(v)||v.length))t.pending[k]=v
    t.ready=t.dirty=true
    for(let n=0;n<20000&&!t.built&&!t.failed;n++){town.update(x,z,1);if(n%50===49)await new Promise(r=>setTimeout(r))}
    if(!t.built)throw Error('ruut '+i+','+j+' ei valminud: '+(t.failed?.message||t.failed||''))
    return {t,town}
  }finally{globalThis.fetch=real}
}
