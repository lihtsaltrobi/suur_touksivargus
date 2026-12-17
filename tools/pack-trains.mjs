// B1391: the ways of the trains at Balti jaam, from the OpenStreetMap rails the server already has. From the buffer
// of each platform track to the two main lines 2.6 km out, right-hand running, and the level crossings on the way.
// Writes public/trains-data.js. Run: node tools/pack-trains.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {stops} from '../public/rail.js'
import {project} from '../public/projection.js'
import {data} from '../server/geo.mjs'

const {x:X,z:Z,a}=stops[0],c=Math.cos(a),s=Math.sin(a),local=([x,z])=>[(x-X)*c-(z-Z)*s,(x-X)*s+(z-Z)*c]
const far=2600,D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),key=p=>p.map(v=>v.toFixed(1)).join(),next=new Map()
for(const way of JSON.parse(gunzipSync(readFileSync(new URL('../server/rails.json.gz',import.meta.url))))){
  const w=way.map(project)
  for(let i=1;i<w.length;i++)for(const [p,q] of [[w[i-1],w[i]],[w[i],w[i-1]]]){if(!next.has(key(p)))next.set(key(p),[]);next.get(key(p)).push(q)}
}
const buffers=[...next].filter(([,l])=>l.length===1).map(([k])=>k.split(',').map(Number))
  .filter(p=>{const [u,v]=local(p);return u>20&&u<45&&Math.abs(v)<60}).sort((p,q)=>local(q)[1]-local(p)[1])
// The ends of the ways without a sharp turn, shortest first.
function goals(start){
  const seen=new Set(),queue=[{at:start,d:0,path:[start]}],out=[]
  while(queue.length){
    queue.sort((p,q)=>p.d-q.d);const q=queue.shift(),k=key(q.at)+'|'+(q.from?key(q.from):'')
    if(seen.has(k))continue
    seen.add(k);if(q.d>far){out.push(q);continue}
    for(const b of next.get(key(q.at))||[]){
      if(q.from&&((q.at[0]-q.from[0])*(b[0]-q.at[0])+(q.at[1]-q.from[1])*(b[1]-q.at[1]))/D(q.at,q.from)/D(b,q.at)<.9)continue
      queue.push({at:b,from:q.at,d:q.d+D(q.at,b),path:[...q.path,b]})
    }
  }
  return out
}
const tracks=buffers.map(b=>{
  // The pair of main lines towards Lilleküla lies side by side. Heading south, the right-hand one is further west.
  const [p,q]=goals(b).slice(0,2);if(D(p.at,q.at)>6)throw Error('not a pair of main lines')
  const [left,right]=local(p.at)[0]>local(q.at)[0]?[p,q]:[q,p]
  return {in:left.path,out:right.path}
})
// Streets on the same level as the rails.
const crossings=[],meet=([ax,az],[bx,bz],[cx,cz],[dx,dz])=>{
  const n=(bx-ax)*(dz-cz)-(bz-az)*(dx-cx);if(!n)return
  const f=((cx-ax)*(dz-cz)-(cz-az)*(dx-cx))/n,g=((cx-ax)*(bz-az)-(cz-az)*(bx-ax))/n
  if(f>=0&&f<=1&&g>=0&&g<=1)return [ax+f*(bx-ax),az+f*(bz-az)]
}
const tiles=new Map()
for(const path of [tracks[2].in,tracks[2].out])for(let i=1;i<path.length;i++){
  const [p,q]=[path[i-1],path[i]],n=Math.ceil(D(p,q)/100)
  for(let k=0;k<=n;k++){
    const x=p[0]+(q[0]-p[0])*k/n,z=p[1]+(q[1]-p[1])*k/n,id=[Math.round(x/300),Math.round(z/300)]
    if(!tiles.has(id.join()))tiles.set(id.join(),await data('tile',...id))
    const t=tiles.get(id.join())
    for(const w of t.ways||[])for(let j=1;j<w.line.length;j++){
      const at=meet(p,q,w.line[j-1],w.line[j])
      if(at&&!crossings.some(o=>Math.hypot(o.x-at[0],o.z-at[1])<1))crossings.push({x:at[0],z:at[1],name:w.name,w})
    }
  }
}
if(process.argv[2]==='list')for(const o of crossings)console.log(local([o.x,o.z]).map(Math.round).join(),o.name,o.w.width)
else{
  // Streets only: footpaths keep their own eyes open. One entry for each place, whichever main line it was met on.
  const streets=crossings.filter(o=>o.w.width>=4&&!/^Endla/.test(o.name)).reduce((l,o)=>l.some(q=>Math.hypot(q[0]-o.x,q[1]-o.z)<9)?l:[...l,[o.x,o.z]],[])
  const flat=path=>'['+path.flat().map(v=>Math.round(v*100)/100).join()+']'
  writeFileSync(new URL('../public/trains-data.js',import.meta.url),`// Written by tools/pack-trains.mjs from OpenStreetMap rails (ODbL). x,z pairs from the buffer outwards.
export const tracks=[
${tracks.map(t=>`  {in:${flat(t.in)},\n   out:${flat(t.out)}}`).join(',\n')}
]
export const crossings=${JSON.stringify(streets.map(p=>p.map(v=>Math.round(v*10)/10)))}
`)
}
