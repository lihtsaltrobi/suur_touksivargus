// B1549: real trees and house heights for small towns from the Land Board's nDSM (ndsm-5, open WCS of Maa- ja
// Ruumiamet: what stands above the bare ground in 5 m cells), written to server/canopy.json.gz. Per tile: the tree
// crowns as flat [dx,dz,size,...] from its centre (they replace greenery.json.gz's park fill there) and height fixes
// [x,z,h] for the bundled blocks whose OSM height is off. node tools/fetch-canopy.mjs [town ...]: the named towns
// are fetched again, the others kept. A town is a range of bundled tiles; add a line to `towns` for another one.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync,inflateRawSync} from 'node:zlib'
import {E,N} from '../public/projection.js'
import {raster} from '../server/land.mjs'
import {CELL,crowns,heightFixes} from './canopy.mjs'

// [i0,j0,i1,j1] of 300 m tiles, both ends included.
export const towns={'Jõgeva':[322,247,325,251]}
const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url)))
const bin=readFileSync(new URL('../server/cities.bin',import.meta.url))
const stations=JSON.parse(gunzipSync(readFileSync(new URL('../server/stations.json.gz',import.meta.url))))
const bundled=(i,j)=>{const e=index[i+','+j];return e?JSON.parse(inflateRawSync(bin.subarray(e[0],e[0]+e[1]))).blocks:[]}
const file=new URL('../server/canopy.json.gz',import.meta.url)
const old=existsSync(file)?JSON.parse(gunzipSync(readFileSync(file))):{towns:{},tiles:{},heights:{}}
const only=process.argv.slice(2)
for(const [name,[i0,j0,i1,j1]] of Object.entries(towns)){
  if(only.length&&!only.includes(name))continue
  // The cells on the WCS grid (edges on whole 5 m) that cover the tiles.
  const x0=i0*300-150,z0=j0*300-150,x1=i1*300+150,z1=j1*300+150
  const e0=Math.floor((E+x0)/CELL)*CELL,e1=Math.ceil((E+x1)/CELL)*CELL,n1=Math.ceil((N-z0)/CELL)*CELL,n0=Math.floor((N-z1)/CELL)*CELL
  const url='https://teenus.maaamet.ee/ows/wcs-dsm?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=ndsm-5&FORMAT=image/tiff&SUBSET=x('+e0+','+e1+')&SUBSET=y('+n0+','+n1+')'
  const r=await fetch(url,{headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'},signal:AbortSignal.timeout(60000)})
  const tif=raster(Buffer.from(await r.arrayBuffer()))
  // Below 0 or no data is bare ground.
  const grid={w:tif.width,h:tif.height,at:(c,r)=>{const v=tif.read(c,r);return v>0&&v<200?v:0}}
  const cx=e0+CELL/2-E,cz=N-n1+CELL/2
  for(const k of Object.keys(old.tiles))if(old.towns[name]?.includes(k)){delete old.tiles[k];delete old.heights[k]}
  const keys=[]
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
    const key=i+','+j,blocks=[...bundled(i,j),...stations.blocks?.[key]||[]]
    // Houses of the tiles around mask the crowns too: a block's outline crosses the seam.
    const near=[];for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)near.push(...bundled(a,b).map(b=>b.line))
    const x=i*300,z=j*300,mine=([u,v])=>u>=x-150&&u<x+150&&v>=z-150&&v<z+150
    const trees=crowns(grid,cx,cz,near).filter(mine)
    old.tiles[key]=trees.flatMap(([u,v,s])=>[Math.round((u-x)*10)/10,Math.round((v-z)*10)/10,s])
    const fixes=heightFixes(grid,cx,cz,blocks)
    if(fixes.length)old.heights[key]=fixes
    keys.push(key)
    console.log(name,key,trees.length,'trees',fixes.length,'heights fixed')
  }
  old.towns[name]=keys
}
old.source='Maa- ja Ruumiamet nDSM (ndsm-5 WCS), '+new Date().toISOString().slice(0,10)
writeFileSync(file,gzipSync(JSON.stringify(old)))
