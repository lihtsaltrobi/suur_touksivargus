// B1445: how loud the road traffic is along each street of Tallinn, so that the busy streets get more cars and the
// quiet ones fewer. The grid comes from the national noise maps 2022 of Maa- ja Ruumiamet, the road traffic layer
// alone, day level Ld at 2 m (tools/pack-noise.mjs). A street gets the middle band of the cells along its own line,
// so the few loud cells where a side street crosses a main road do not make it busy. Outside Tallinn, where there is
// no map, a street gets nothing and the traffic stays as it was.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

export function load(buffer){
  const {source,cell,x0,z0,w,h,runs}=JSON.parse(gunzipSync(buffer)),grid=new Uint8Array(w*h)
  let i=0
  for(const row of runs)for(let k=0;k<row.length;k+=2){grid.fill(row[k],i,i+row[k+1]);i+=row[k+1]}
  // 0 no map, 1 below 40 dB, 2…9 the bands from 40–44 to 75+ dB.
  const at=(x,z)=>{const c=Math.floor((x-x0)/cell),r=Math.floor((z-z0)/cell);return c<0||r<0||c>=w||r>=h?0:grid[r*w+c]}
  return {source,at,cell}
}
const bundle=load(readFileSync(new URL('./noise.json.gz',import.meta.url)))
export const source=bundle.source
// The band as the dB it starts at; below 40 counts as 35.
export const decibels=v=>v===1?35:30+5*v

// The middle band along a line, sampled every 5 m, or null where less than half of it lies on the map.
export function noiseOf(line,at=bundle.at){
  const found=[];let all=0
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/5))
    for(let i=0;i<n;i++){all++;const v=at(a+(c-a)*(i+.5)/n,b+(d-b)*(i+.5)/n);if(v)found.push(v)}
  }
  if(!found.length||found.length*2<all)return null
  found.sort((x,y)=>x-y)
  return decibels(found[found.length>>1])
}
// Every street cars drive on (4 m or more) gets `noise`, the dB band of its traffic, where the map covers it.
export function noisy(ways,at=bundle.at){
  for(const way of ways){
    if(way.width<4||way.line.length<2||'noise' in way)continue
    const n=noiseOf(way.line,at)
    if(n!=null)way.noise=n
  }
  return ways
}
