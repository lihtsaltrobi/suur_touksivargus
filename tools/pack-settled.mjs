// B2264: what kind of place every hectare of Estonia is, for server/settled.mjs: node tools/pack-settled.mjs writes server/settled.bin.gz (a
// quarter of a minute). Run it again after a new map or new settlement outlines. By two things the game has already: the kind of the settlement
// (server/areas.json.gz: linn, alev, alevik, küla) and how close the houses of the archives stand round the hectare's middle.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {archiveTiles,ruralTiles} from '../server/geo.mjs'
import {E,N} from '../public/projection.js'
import {OPEN,VILLAGE,SMALL,TOWN} from '../public/place-rules.js'
import {GRID,levelOf,typeOf} from '../server/settled.mjs'

const RADIUS=150,LEAST=40 // metres round the middle; m² of a building that counts (a shed does not)
// Buildings within RADIUS: a village from VILLAGE_FROM on (one farm with its barns is no village), a small town's streets from SMALL_FROM;
// a village with as much floor as FLOOR m² there is a suburb or a street of blocks. A town so big keeps its whole land as it is.
const VILLAGE_FROM=5,SMALL_FROM=5,TOWN_FROM=3,FLOOR=15000,CITY=43000
const {w,h,x0,z0,cell}=GRID,at=(i,j)=>j*w+i

const heads=new Map() // by cell: [x, z, floor, …]
for await(const [,,t] of archiveTiles(ruralTiles()))for(const b of t.blocks||[]){
  const L=b.line,[ox,oz]=L[0];let a=0,x=0,z=0
  for(let k=0;k<L.length;k++){const [p,q]=L[k],[u,v]=L[(k+1)%L.length];a+=(p-ox)*(v-oz)-(u-ox)*(q-oz);x+=p;z+=q}
  a=Math.abs(a)/2;if(a<LEAST)continue
  x/=L.length;z/=L.length
  const k=at(Math.round((x-x0)/cell),Math.round((z-z0)/cell));if(!heads.has(k))heads.set(k,[]);heads.get(k).push(x,z,a*Math.max(1,Math.round(b.h/3)))
}
const round=(i,j)=>{
  const x=x0+i*cell,z=z0+j*cell;let n=0,floor=0
  for(let u=i-2;u<=i+2;u++)for(let v=j-2;v<=j+2;v++){const l=heads.get(at(u,v));if(l)for(let k=0;k<l.length;k+=3)if(Math.hypot(l[k]-x,l[k+1]-z)<RADIUS){n++;floor+=l[k+2]}}
  return [n,floor]
}
// How many people are about, of those in a town: more where the houses stand closer.
const share=(kind,n)=>kind===TOWN?n>=12?1:.5:kind===SMALL?Math.min(.7,.15+n*.01):kind===VILLAGE?Math.min(.3,.06+n*.006):0
function value(type,all,n,floor){
  if(type==='linn'&&(all||n>=TOWN_FROM))return [TOWN,all?1:share(TOWN,n)]
  if(type==='alevik'&&n>=SMALL_FROM)return [SMALL,share(SMALL,n)]
  if(type==='küla'&&floor>=FLOOR&&n>=20)return [SMALL,share(SMALL,n)]
  return n>=VILLAGE_FROM?[VILLAGE,share(VILLAGE,n)]:[OPEN,0]
}
const out=new Uint8Array(w*h),{towns}=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url))))
const cities=new Set(towns.filter(t=>t[3]>=CITY).map(t=>t[0])),sum=[0,0,0,0]
for(const [names,rings] of JSON.parse(gunzipSync(readFileSync(new URL('../server/areas.json.gz',import.meta.url))))){
  if(names.length>3||!names[0])continue
  const type=typeOf(names[1]),all=cities.has(names[1]),rows=new Map()
  for(const r of rings)for(let k=0;k+3<r.length;k+=2){
    const u0=(r[k]-Math.round(E)-x0)/cell,v0=(Math.round(N)-r[k+1]-z0)/cell,u1=(r[k+2]-Math.round(E)-x0)/cell,v1=(Math.round(N)-r[k+3]-z0)/cell
    for(let j=Math.ceil(Math.min(v0,v1));j<Math.max(v0,v1);j++){if(!rows.has(j))rows.set(j,[]);rows.get(j).push(u0+(u1-u0)*(j-v0)/(v1-v0))}
  }
  for(const [j,cuts] of rows){
    cuts.sort((a,b)=>a-b)
    for(let k=0;k+1<cuts.length;k+=2)for(let i=Math.ceil(cuts[k]);i<=cuts[k+1];i++){
      if(i<0||j<0||i>=w||j>=h)continue
      const [kind,s]=value(type,all,...round(i,j));out[at(i,j)]=kind===OPEN?0:kind|levelOf(s)<<2;sum[kind]++
    }
  }
}
writeFileSync(new URL('../server/settled.bin.gz',import.meta.url),gzipSync(out,{level:9}))
console.log('hectares: open',sum[0],'village',sum[1],'small town',sum[2],'town',sum[3],'· whole cities:',[...cities].join(', '))
process.exit()
