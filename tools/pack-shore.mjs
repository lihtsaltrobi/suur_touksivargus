// B2198: the sea all round Estonia. node tools/pack-shore.mjs coast.json writes server/shore.json.gz (read by server/shore.mjs); coast.json is
// what tools/shore.py takes out of the Geofabrik extract: {rings: the islands, open: [the mainland, from the Narva river round to Ikla]}.
// For each 300 m tile the shore runs through: the land in it as rings of flat [x,z,dx,dz,…] from its middle in quarter metres, each point as its step from the one before. For the tiles that are
// all sea: runs of them, row by row. A tile that is in neither is land.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {clip} from '../server/water.mjs'

const {rings,open}=JSON.parse(readFileSync(process.argv[2],'utf8'))
if(open.length!==1)throw Error('the mainland must be one line, not '+open.length)
const main=open[0].map(project),[ax,az]=main[0],[bx,bz]=main.at(-1),FAR=60000
// Closed behind the border: from Ikla south, east round and north to the Narva river; what is north and west of that is sea.
const land=[main.concat([[bx,bz+FAR],[ax+FAR,bz+FAR],[ax+FAR,az]]),...rings.map(r=>r.slice(0,-1).map(project))]
// Points that stray less than 30 cm from the line between their neighbours go.
function thin(line,tolerance=.3){
  const keep=new Uint8Array(line.length),stack=[[0,line.length-1]];keep[0]=keep[line.length-1]=1
  while(stack.length){
    const [a,b]=stack.pop(),[x,z]=line[a],dx=line[b][0]-x,dz=line[b][1]-z,q=dx*dx+dz*dz;let far=tolerance,at=0
    for(let i=a+1;i<b;i++){const u=line[i][0]-x,v=line[i][1]-z,f=q?Math.max(0,Math.min(1,(u*dx+v*dz)/q)):0,d=Math.hypot(u-f*dx,v-f*dz);if(d>far){far=d;at=i}}
    if(at){keep[at]=1;stack.push([a,at],[at,b])}
  }
  return line.filter((_,i)=>keep[i])
}
// The map: 30 km of water past the outermost shores, not past the closing lines.
const T=300,tileOf=v=>Math.round(v/T),shores=[main,...land.slice(1)]
let i0=1e9,i1=-1e9,j0=1e9,j1=-1e9
const touched=new Set(),mark=(i,j)=>{touched.add(i+','+j)}
for(const line of shores)for(let n=1;n<=line.length;n++){
  if(n===line.length&&line===main)break
  const [x,z]=line[n-1],[u,v]=line[n%line.length],l=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/20))
  for(let k=0;k<=l;k++){
    const X=x+(u-x)*k/l,Z=z+(v-z)*k/l,i=tileOf(X),j=tileOf(Z);i0=Math.min(i0,i);i1=Math.max(i1,i);j0=Math.min(j0,j);j1=Math.max(j1,j)
    for(const a of [-3,3])for(const b of [-3,3])mark(tileOf(X+a),tileOf(Z+b))
  }
}
i0-=100;j0-=100
console.log('tiles by the shore',touched.size,'from',i0,j0,'to',i1,j1)
// The land of each such tile: every ring that comes near, clipped to it. The mainland is long: only its part in the tile's row of tiles first.
const bands=new Map()
const box=r=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of r){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}return [a,b,c,d]}
const all=land.map(r=>{const t=thin(r.concat([r[0]])).slice(0,-1);return {r:t,b:box(t)}}).filter(q=>q.r.length>2)
const rowOf=j=>{
  if(!bands.has(j)){if(bands.size>3)bands.clear();bands.set(j,all.filter(q=>q.b[3]>=j*T-160&&q.b[1]<=j*T+160).map(q=>q.r.length<2000?q:{r:clip(q.r,-1e7,j*T-160,1e7,j*T+160),b:q.b}).filter(q=>q.r))}
  return bands.get(j)
}
const columnsOf=(q,i)=>{ // and of a long row its part in some forty tiles
  if(q.r.length<600)return q.r
  const k=Math.floor(i/40);q.c??=new Map();if(!q.c.has(k))q.c.set(k,clip(q.r,k*40*T-T,-1e7,(k+1)*40*T+T,1e7));return q.c.get(k)
}
const tiles={};let points=0,empty=0
const byRow=[...touched].map(k=>k.split(',').map(Number)).sort((a,b)=>a[1]-b[1]||a[0]-b[0])
const area=r=>Math.abs(r.reduce((s,[x,z],i)=>{const [u,v]=r[(i+1)%r.length];return s+x*v-u*z},0))/2
for(const [i,j] of byRow){
  const x0=i*T-150,z0=j*T-150,out=[]
  for(const q of rowOf(j)){
    if(q.b[2]<x0||q.b[0]>x0+T)continue
    const r=columnsOf(q,i),c=r&&clip(r,x0,z0,x0+T,z0+T);if(!c||area(c)<2)continue
    const flat=[];let u=NaN,v=NaN
    for(const [x,z] of c){const a=Math.round((x-i*T)*4),b=Math.round((z-j*T)*4);if(a!==u||b!==v)flat.push(flat.length?a-u:a,flat.length?b-v:b);u=a;v=b}
    if(flat.length>=6)out.push(flat)
  }
  tiles[i+','+j]=out;points+=out.reduce((s,r)=>s+r.length/2,0);if(!out.length)empty++
}
// Is the middle of a tile the shore does not touch land? By crossings along its row.
const rows={};let sea=0
for(let j=j0;j<=j1;j++){
  const z=j*T+.123,cuts=[]
  for(const {r,b} of all){if(b[1]>z||b[3]<z)continue;for(let a=0,c=r.length-1;a<r.length;c=a++){const [p,q]=r[a],[u,v]=r[c];if((q>z)!==(v>z))cuts.push(p+(u-p)*(z-q)/(v-q))}}
  cuts.sort((a,b)=>a-b);const runs=[];let at=0,run=null
  for(let i=i0;i<=i1+30;i++){
    while(at<cuts.length&&cuts[at]<i*T)at++
    const wet=at%2===0&&!touched.has(i+','+j)
    if(wet){sea++;if(run)run[1]=i;else runs.push(run=[i,i])}else run=null
  }
  if(runs.length)rows[j]=runs
}
const file=new URL('../server/shore.json.gz',import.meta.url),data=gzipSync(JSON.stringify({source:'OpenStreetMap contributors, ODbL 1.0 (Geofabrik Estonia, 2026-12-16)',tiles,rows}),{level:9});writeFileSync(file,data)
console.log({shore:Object.keys(tiles).length,allSea:empty,points,sea,kB:Math.round(data.length/1024)})
