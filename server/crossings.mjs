// B978: the pedestrian crossings OpenStreetMap maps (tools/fetch-crossings.mjs), per 300 m tile. A /tile carries those
// within 190 m of its middle as tile.crossings [[x, z, kind]...] (public/crossings-rules.js KIND), so the zebras on
// its seams are laid by both tiles; public/crossings-rules.js puts them onto the streets.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

// The kind of a crossing from its OSM tags: 0 unmarked, 1 a zebra, 2 a zebra with traffic lights, 3 traffic lights
// over plain asphalt (or only dashed edge lines); null for none (a crossing=no, an informal path over the road, one
// only for bicycles). Dots and dashes alone are the edge lines of a cycle crossing, no zebra.
const plain=/^(no|dashes|dots|lines|surface)$/
export function kindOf(t={}){
  const c=t.crossing||'',m=t['crossing:markings']||'',ref=t.crossing_ref||''
  if(c==='no'||c==='informal'||t.foot==='no')return null
  if(c==='traffic_signals'||t['crossing:signals']==='yes'||t.highway==='traffic_signals'||/pelican|toucan|puffin|pegasus/.test(ref))return plain.test(m)?3:2
  if(c==='unmarked'||plain.test(m))return 0
  return 1 // zebra, marked, uncontrolled, or untagged: in Estonia a mapped crossing is painted
}
// Points [x, z, kind, fromWay] (game metres) by tile, as [x*10, z*10, kind, ...] flat. The middle of a crossing way
// gives way to a node within TWIN m (the node is where the footway meets the road; over a wide road the middle of the
// way lies off it).
export const TWIN=12
export function pack(points){
  const nodes=points.filter(p=>!p[3]),grid=new Map(),cell=p=>Math.floor(p[0]/TWIN)+','+Math.floor(p[1]/TWIN)
  for(const p of nodes){const k=cell(p);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p)}
  const near=([x,z])=>{
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of grid.get((Math.floor(x/TWIN)+i)+','+(Math.floor(z/TWIN)+j))||[])if(Math.hypot(q[0]-x,q[1]-z)<TWIN)return true
    return false
  }
  const tiles={},seen=new Set()
  for(const p of points){
    if(p[3]&&near(p))continue
    const x=Math.round(p[0]*10),z=Math.round(p[1]*10),k=Math.round(p[0]/300)+','+Math.round(p[1]/300)
    if(seen.has(x+','+z))continue
    seen.add(x+','+z);(tiles[k]??=[]).push(x,z,p[2])
  }
  for(const list of Object.values(tiles)){
    // Sorted, so the file and every tile's list come out the same from the same map.
    const rows=[];for(let n=0;n<list.length;n+=3)rows.push(list.slice(n,n+3))
    rows.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);list.length=0;for(const r of rows)list.push(...r)
  }
  return tiles
}
const file=new URL('./crossings.json.gz',import.meta.url)
const bundle=existsSync(file)?JSON.parse(gunzipSync(readFileSync(file))).tiles:{}
// The crossings within reach metres of tile i,j's square (190 m from its middle by default, so the tiles agree on the
// lights grouped within 40 m, crossings-rules.js groupOffset).
export function crossingsAt(i,j,tiles=bundle,reach=40){
  const out=[],x=i*300,z=j*300,r=150+reach
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    const list=tiles[u+','+v]
    if(list)for(let n=0;n<list.length;n+=3){
      const X=list[n]/10,Z=list[n+1]/10
      if(Math.abs(X-x)<=r&&Math.abs(Z-z)<=r)out.push([X,Z,list[n+2]])
    }
  }
  return out
}
