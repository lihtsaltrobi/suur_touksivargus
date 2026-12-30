// B2198: the sea of any 300 m tile, in the form of the bay's bundled strips (coast.json.gz): [[x0,x1,z0,z1],…], 2 m wide scans joined where
// they are alike, x from the tile's middle, z in the world. Worked out when a tile is asked for, from the shore round all Estonia
// (tools/pack-shore.mjs). Tallinn Bay keeps its own strips, which the harbours and the boats were laid out by.
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {openArea} from '../public/boat-rules.js'

const T=300
const read=file=>JSON.parse(gunzipSync(readFileSync(file)))
const landFile=new URL('./shore-land.json',import.meta.url),land=existsSync(landFile)?JSON.parse(readFileSync(landFile)):{dry:{},ford:{}}
const bay=read(new URL('./coast.json.gz',import.meta.url)),shore=read(new URL('./shore.json.gz',import.meta.url))
// The tiles the bay's strips cover whole.
export const own=(i,j)=>i>=-24&&i<=30&&j>=-31&&j<=5
const unpack=ring=>{const out=ring.slice();for(let k=2;k<out.length;k++)out[k]+=out[k-2];return out.map(v=>v/4)}
// The land's rings of a tile as its sea's strips. dry: pieces of land over those, each by itself (tools/pack-shore-land.mjs).
export function scan(rings,j,dry=[]){
  const out=[],top=j*T-150,bottom=j*T+150,cuts=[]
  const lines=rings.map(unpack),cross=(r,x)=>{for(let a=0,b=r.length-2;a<r.length;b=a,a+=2){const p=r[a],q=r[a+1],u=r[b],v=r[b+1];if(p>x+1!==u>x+1)cuts.push(Math.round(q+(v-q)*(x+1-p)/(u-p))+j*T)}}
  for(let x=-150;x<150;x+=2){
    cuts.length=0
    for(const r of lines)cross(r,x)
    cuts.sort((a,b)=>a-b)
    // Between the pieces of land.
    const free=[]
    for(let k=0,from=top;k<=cuts.length;k+=2){
      const to=k<cuts.length?Math.max(top,cuts[k]):bottom
      if(to>from)free.push([from,to])
      from=k+1<cuts.length?Math.min(bottom,cuts[k+1]):bottom
    }
    for(const r of dry){
      cuts.length=0;cross(r,x);cuts.sort((a,b)=>a-b)
      for(let k=0;k+1<cuts.length;k+=2)for(let n=free.length-1;n>=0;n--){
        const [a,b]=free[n],c=cuts[k],d=cuts[k+1];if(c>=b||d<=a)continue
        free.splice(n,1,...(c>a?[[a,c]]:[]),...(d<b?[[d,b]]:[]))
      }
    }
    for(const [from,to] of free){
      if(to>from){let last=null;for(let n=out.length-1;n>=0&&out[n][1]>=x;n--)if(out[n][1]===x&&out[n][2]===from&&out[n][3]===to){last=out[n];break}
        if(last)last[1]=x+2;else out.push([x,x+2,from,to])}
    }
  }
  return out
}
// The page draws the open sea north of the bay itself, with its own Aegna in it (boats.js): none of a tile's strips lie in there.
const open=(i,j)=>i*T+150>openArea.west&&i*T-150<openArea.east&&j*T+150>openArea.north&&j*T-150<openArea.south
function outside(strips,i){
  const {west,east,north,south}=openArea,out=[]
  for(const [a,b,c,d] of strips){
    const w=Math.max(a,Math.min(b,west-i*T)),e=Math.max(w,Math.min(b,east-i*T))
    if(w>a)out.push([a,w,c,d]);if(b>e)out.push([e,b,c,d])
    if(e>w){if(c<north)out.push([w,e,c,Math.min(d,north)]);if(d>south)out.push([w,e,Math.max(c,south),d])}
  }
  return out
}
export const allSea=(i,j)=>!!shore.rows[j]?.some(([a,b])=>i>=a&&i<=b)
const kept=new Map(),none=Object.freeze([])
export function seaAt(i,j){
  const key=i+','+j
  if(own(i,j))return bay[key]||none
  const rings=shore.tiles[key],dry=land.dry[key]
  if(!rings&&!(dry&&allSea(i,j))){const s=allSea(i,j)?[[-150,150,j*T-150,j*T+150]]:none;return s.length&&open(i,j)?outside(s,i):s}
  let s=kept.get(key)
  if(!s){s=scan(rings||[],j,dry?.map(r=>r.map(v=>v/10)));if(open(i,j))s=outside(s,i);if(kept.size>600)kept.delete(kept.keys().next().value);kept.set(key,s)}
  return s
}
// By "i,j" like the bundled file, for who reads several tiles (nearStrips).
export const seas=new Proxy({},{get:(_,key)=>{const [i,j]=String(key).split(',').map(Number);return Number.isInteger(i)&&Number.isInteger(j)?seaAt(i,j):undefined}})
export const seaThere=(x,z)=>{const i=Math.round(x/T),j=Math.round(z/T);return seaAt(i,j).some(([a,b,c,d])=>x>=i*T+a&&x<i*T+b&&z>=c&&z<d)}
// A pond the coast calls sea already (ETAK keeps some coves as lakes) must not lie in the sea a second time.
export function drySide(ponds,i,j){
  const sea=seaAt(i,j);if(!sea.length||!ponds?.length)return ponds
  return ponds.filter(rings=>{
    const r=rings[0];let n=0,wet=0,a=1e9,b=-1e9,c=1e9,d=-1e9
    for(let k=0;k<r.length;k+=2){a=Math.min(a,r[k]);b=Math.max(b,r[k]);c=Math.min(c,r[k+1]);d=Math.max(d,r[k+1])}
    for(let u=.5;u<12;u++)for(let v=.5;v<12;v++){
      const x=a+(b-a)*u/12,z=c+(d-c)*v/12;let odd=false
      for(let k=0,m=r.length-2;k<r.length;m=k,k+=2)if((r[k+1]>z)!==(r[m+1]>z)&&x<r[k]+(r[m]-r[k])*(z-r[k+1])/(r[m+1]-r[k+1]))odd=!odd
      if(odd){n++;if(sea.some(([p,q,s,t])=>x>=i*T+p&&x<i*T+q&&z>=s&&z<t))wet++}
    }
    return !n||wet<n*.6
  })
}
// A tile's ways without those that lie in open water: ice roads, wading paths.
export const noFords=(i,j,ways)=>{const f=land.ford[i+','+j];return f&&ways?ways.filter(w=>!f.includes(w.line[0].join()+';'+w.line.at(-1).join())):ways}
