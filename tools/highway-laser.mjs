// B2263: Maa- ja Ruumiamet's laser ground (dtm-1, WCS) along the highways: one place each 5 m, in blocks of 1.5 km kept in
// .debug/laser (some 400 MB for all of them, never committed).
// node tools/highway-laser.mjs [--jobs 3] fetches those that are not there yet.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {E,N} from '../server/geo.mjs'
import {raster} from '../server/land.mjs'

export const span=1500,px=5
const side=span/px,none=-32768,dir=new URL('../.debug/laser/',import.meta.url)
const fileOf=(a,b)=>new URL(a+'_'+b+'.gz',dir),wait=ms=>new Promise(r=>setTimeout(r,ms))
export const blockOf=(x,z)=>[Math.floor((E+x)/span),Math.floor((N-z)/span)]
export async function fetchBlock(a,b){
  if(existsSync(fileOf(a,b)))return false
  mkdirSync(dir,{recursive:true})
  for(let k=0;;k++)try{
    const e=a*span,n=b*span
    const r=await fetch('https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=dtm-1&CRS=EPSG:3301&FORMAT=GTiff&BBOX='+[e,n,e+span,n+span]+'&WIDTH='+side+'&HEIGHT='+side,{headers:{'User-Agent':'map-build/1.0'},signal:AbortSignal.timeout(40000)})
    if(!r.ok)throw Error('upstream '+r.status)
    const {read}=raster(Buffer.from(await r.arrayBuffer())),out=new Int16Array(side*side)
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){const h=read(i,j);out[j*side+i]=h>-10&&h<320&&h!==0?Math.round(h*100):none}
    writeFileSync(fileOf(a,b),gzipSync(Buffer.from(out.buffer)));return true
  }catch(e){if(k>4)throw e;await wait(3000*(k+1))}
}
const kept=new Map()
// The block's heights as read(i,j), its middles at e0+(i+.5)*px, n1-(j+.5)*px; null when it was not fetched.
export function block(a,b){
  const k=a+'_'+b
  if(!kept.has(k)){
    if(kept.size>60)kept.delete(kept.keys().next().value)
    const f=fileOf(a,b);let v=null
    if(existsSync(f)){const q=gunzipSync(readFileSync(f));v=new Int16Array(q.buffer.slice(q.byteOffset,q.byteOffset+q.length))}
    kept.set(k,v)
  }
  return kept.get(k)
}
// The laser places within r metres of x,z: calls got(x,z,H) for each.
export function around(x,z,r,got){
  const e=E+x,n=N-z
  for(let i=Math.ceil((e-r)/px-.5);i<=Math.floor((e+r)/px-.5);i++)for(let j=Math.ceil((n-r)/px-.5);j<=Math.floor((n+r)/px-.5);j++){
    const a=Math.floor(i/side),b=Math.floor(j/side),v=block(a,b);if(!v)continue
    const h=v[(side-1-(j-b*side))*side+i-a*side];if(h!==none)got((i+.5)*px-E,N-(j+.5)*px,h/100)
  }
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {highwayTiles}=await import('./highways.mjs'),i=process.argv.indexOf('--jobs'),jobs=i<0?3:+process.argv[i+1]
  const todo=new Map();for(const [u,v] of highwayTiles)for(const dx of [-150,150])for(const dz of [-150,150]){const q=blockOf(u*300+dx,v*300+dz);todo.set(q+'',q)}
  const list=[...todo.values()].filter(q=>!existsSync(fileOf(...q)));let done=0,failed=0;const t0=Date.now()
  console.log(todo.size+' blocks, '+list.length+' to fetch')
  await Promise.all(Array.from({length:jobs},async()=>{for(let q;q=list.shift();){try{await fetchBlock(...q)}catch(e){failed++;console.log(q+'',e.message)}if(++done%200===0)console.log(done,Math.round((Date.now()-t0)/1000)+' s')}}))
  console.log(done+' fetched, '+failed+' failed, '+Math.round((Date.now()-t0)/1000)+' s');process.exit(failed?1:0)
}
