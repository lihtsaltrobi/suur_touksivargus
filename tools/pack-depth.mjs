// B2092: how far from land every 80 m of Tallinn's bay is, for the sea floor under water (public/deep-rules.js): read out of the coast
// (server/coast.json.gz) and the open sea round Aegna (boat-rules.js). node tools/pack-depth.mjs writes public/deep-map.js.
// The map has no depths of the real sea; the floor is made up from these distances.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,deflateRawSync} from 'node:zlib'
import {openSea,openArea} from '../public/boat-rules.js'

const step=80,fine=20,x0=-7600,z0=openArea.north,w=Math.floor((5800-x0)/step)+1,h=Math.floor((1400-z0)/step)+1
const W=(w-1)*step/fine+1,H=(h-1)*step/fine+1,wet=new Uint8Array(W*H)
const tiles=JSON.parse(gunzipSync(readFileSync(new URL('../server/coast.json.gz',import.meta.url))))
for(const [key,spans] of Object.entries(tiles)){
  const [i]=key.split(',').map(Number)
  for(const [a,b,c,d] of spans)for(let m=Math.ceil((i*300+a-x0)/fine);m*fine+x0<i*300+b;m++)for(let n=Math.ceil((c-z0)/fine);n*fine+z0<d;n++)if(m>=0&&m<W&&n>=0&&n<H)wet[n*W+m]=1
}
for(let n=0;n<H;n++)for(let m=0;m<W;m++)if(openSea(x0+m*fine,z0+n*fine))wet[n*W+m]=1
// Squared distances to the nearest dry point, along the rows and then down the columns; the edge of the map counts as open.
const far=1e9,g=new Float64Array(W*H)
for(let n=0;n<H;n++){
  let d=far;for(let m=0;m<W;m++){d=wet[n*W+m]?d+1:0;g[n*W+m]=Math.min(d,far)}
  d=far;for(let m=W-1;m>=0;m--){d=wet[n*W+m]?d+1:0;g[n*W+m]=Math.min(g[n*W+m],d)}
}
const out=Buffer.alloc(w*h)
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const m=i*step/fine,n=j*step/fine;let best=far
  for(let k=0;k<H;k++){const v=(k-n)**2;if(v<best){const u=g[k*W+m];if(u<1e4)best=Math.min(best,v+u*u)}}
  out[j*w+i]=Math.min(255,Math.round(Math.sqrt(Math.sqrt(best)*fine)*4))
}
const text=deflateRawSync(out,{level:9}).toString('base64')
writeFileSync(new URL('../public/deep-map.js',import.meta.url),`// Written by tools/pack-depth.mjs (B2092): metres to the nearest land as round(4·√m), one byte a point, rows from the north. © OpenStreetMap contributors, ODbL 1.0
export const grid={x:${x0},z:${z0},step:${step},w:${w},h:${h}}
export const packed='${text}'
`)
console.log(w+'×'+h,text.length,'characters')
