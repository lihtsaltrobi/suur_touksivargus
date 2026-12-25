// B2004: node tools/bake-landmark-shapes.mjs <the Land Board's LoD2 zip of Tallinn (Maa- ja Ruumiamet, 3D-hooned)>
// Takes the measured walls and roofs of the buildings that landmarks.json draws from their real shape (lod2: the ids of
// the houses there) out of the 33 MB archive and keeps them in server/landmark-shapes.json.gz, so that they stand the
// same with and without the Land Board's data. A shape: {at:[x,z], base (metres above the sea), foot (the ground ring),
// faces: [[ring, hole…]…]}, a ring as x, height, z in decimetres from `at` and base, one after another; the ring turns
// so that its normal points out of the house. Ground faces are left out. gaps: where a street runs under the house
// (underpass-rules.js planOf, B1751: {line, half, high}), ends: where one stops at its wall ([x, z]), a garage door there.
import {readFileSync,writeFileSync} from 'node:fs'
import {createInflateRaw,gzipSync} from 'node:zlib'
import {Readable} from 'node:stream'
import {fileURLToPath} from 'node:url'
import {E,N} from '../public/projection.js'
import {planOf} from '../public/underpass-rules.js'
import {solid} from '../public/roadway.js'
import {data} from '../server/geo.mjs'

const landmarks=JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url))),want=new Map()
for(const [id,e] of Object.entries(landmarks))for(const k of e.lod2||[])want.set(k,id)
const buf=readFileSync(process.argv[2]),found={}
const dm=v=>Math.round(v*10)
// Newell's normal of a ring of [x,y,z].
export const normal=r=>{let nx=0,ny=0,nz=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1])}return [nx/2,ny/2,nz/2]}
function rings(poly){
  return [...poly.matchAll(/<gml:posList[^>]*>([^<]+)/g)].map(q=>{
    const v=q[1].trim().split(/\s+/).map(Number),r=[]
    for(let i=0;i<v.length;i+=3){const p=[v[i+1]-E,v[i+2],N-v[i]],l=r.at(-1);if(!l||Math.hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2])>.04)r.push(p)}
    while(r.length>1&&Math.hypot(...r[0].map((c,k)=>c-r.at(-1)[k]))<=.04)r.pop()
    return r
  }).filter(r=>r.length>2)
}
// The streets under and up to the house, from every tile it stands in.
async function streets(rings,h){
  const gaps=[],ends=[],m=v=>+v.toFixed(2)
  for(const r of rings){
    const line=[...r,r[0]],X=line.map(p=>p[0]),Z=line.map(p=>p[1]),ways=new Map(),t=v=>Math.round(v/300)
    for(let i=t(Math.min(...X));i<=t(Math.max(...X));i++)for(let k=t(Math.min(...Z));k<=t(Math.max(...Z));k++)for(const w of (await data('tile',i,k)).ways)ways.set(JSON.stringify(w.line),w)
    const plan=planOf([{line,h,eaves:h}],[...ways.values()])
    for(const g of [...plan.over.values()].flat())gaps.push({line:g.line.map(p=>p.map(m)),half:g.half,high:g.high})
    for(const e of plan.ends)for(const p of [e.way.line[0],e.way.line.at(-1)])if(!solid({line},...p)){
      const q=e.way.line,o=p===q[0]?1:-1;let a=p,b=null
      for(let k=p===q[0]?1:q.length-2;k>=0&&k<q.length;k+=o){if(solid({line},...q[k])){b=q[k];break}a=q[k]}
      if(b){for(let n=0;n<12;n++){const c=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(solid({line},...c))b=c;else a=c}ends.push([m(a[0]),m(a[1])])}
    }
  }
  return {gaps,ends}
}
let off=buf.readUInt32LE(buf.lastIndexOf(Buffer.from([80,75,5,6]))+16)
while(buf.readUInt32LE(off)===0x02014b50){
  const len=buf.readUInt16LE(off+28),name=buf.toString('utf8',off+46,off+46+len)
  if(/\.gml$/i.test(name)){
    const local=buf.readUInt32LE(off+42),start=local+30+buf.readUInt16LE(local+26)+buf.readUInt16LE(local+28)
    let text=''
    for await(const chunk of Readable.from(buf.subarray(start,start+buf.readUInt32LE(off+20))).pipe(createInflateRaw()).setEncoding('utf8')){
      text+=chunk
      const members=text.split('</core:cityObjectMember>');text=members.pop()
      for(const m of members){const k=(m.match(/etak_\d+/)||[])[0];if(want.has(k))(found[want.get(k)]||=[]).push([...m.matchAll(/<gml:Polygon[\s\S]*?<\/gml:Polygon>/g)].map(p=>rings(p[0])).filter(p=>p.length))}
    }
  }
  off+=46+len+buf.readUInt16LE(off+30)+buf.readUInt16LE(off+32)
}
const out={_about:'Baked by tools/bake-landmark-shapes.mjs from the 3D buildings (LoD2) of Maa- ja Ruumiamet; see there.'}
for(const [id,houses] of Object.entries(found)){
  // The house's ground: its largest level face that looks down. What reaches below it (a slip in the data) is left out.
  const grounds=houses.map(h=>h.filter(p=>p[0].every(q=>Math.abs(q[1]-p[0][0][1])<.05)).map(p=>[normal(p[0])[1],p]).sort((a,b)=>a[0]-b[0])[0][1])
  const lows=grounds.map(p=>p[0][0][1]),all=grounds.flatMap(p=>p[0]),mm=k=>[Math.min(...all.map(p=>p[k])),Math.max(...all.map(p=>p[k]))]
  const X=mm(0),Z=mm(2),base=Math.min(...lows),at=[Math.round((X[0]+X[1])/2),Math.round((Z[0]+Z[1])/2)]
  const pack=r=>r.flatMap(p=>[dm(p[0]-at[0]),dm(p[1]-base),dm(p[2]-at[1])]),faces=[],foot=[],yards=[]
  for(const [k,h] of houses.entries()){
    const low=lows[k]
    for(const p of h){
      const n=normal(p[0]),a=Math.hypot(...n)
      if(a<.04||p[0].some(q=>q[1]<low-1))continue
      if(p[0].every(q=>q[1]<low+.05)&&Math.abs(n[1])>a*.9){(n[1]<0?foot:yards).push(p.map(r=>r.flatMap(q=>[dm(q[0]-at[0]),dm(q[2]-at[1])])));continue}
      faces.push(p.map(pack))
    }
  }
  // Level ground that looks up is a courtyard: a hole in the ring it lies in.
  for(const [y] of yards){const pts=r=>{const l=[];for(let i=0;i<r.length;i+=2)l.push([r[i],r[i+1]]);l.push(l[0]);return l},m=pts(y).reduce((s,p,i,l)=>i?[s[0]+p[0]/(l.length-1),s[1]+p[1]/(l.length-1)]:s,[0,0]),f=foot.find(f=>solid({line:pts(f[0])},...m));if(f)f.push(y)}
  const {gaps,ends}=await streets(foot.map(f=>f[0]).filter(r=>r.length>8).map(r=>r.reduce((l,v,i)=>(i%2?l.at(-1).push(at[1]+v/10):l.push([at[0]+v/10]),l),[])),landmarks[id].h)
  out[id]={at,base:+base.toFixed(2),foot,faces,...gaps.length?{gaps}:{},...ends.length?{ends}:{}}
  console.log(landmarks[id].name,'gaps',gaps.length,'ends',JSON.stringify(ends),'faces',faces.length,'foot rings',foot.map(f=>f.map(r=>r.length/2)).join(' | '))
}
for(const [k,id] of want)if(!out[id])throw Error('no house '+k+' for '+id)
const file=fileURLToPath(new URL('../server/landmark-shapes.json.gz',import.meta.url)),bytes=gzipSync(JSON.stringify(out),{level:9})
writeFileSync(file,bytes);console.log(bytes.length,'bytes')
process.exit()
