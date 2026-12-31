// B2217: node tools/skyline-churches.mjs   the churches' towers in public/skyline.bin after their plan of today
// (church-plan.js): a prayer house has none, the others stand as tall and as wide as the church one walks up to.
// pack-skyline.mjs makes the whole file and needs the LoD2 houses; this only mends the towers in the packed one.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {churchEntry} from '../server/churches.mjs'
import {entry,churchPlan} from '../public/landmark-rules.js'
import {within} from '../public/roadway.js'
import {CELL,decode,encode,TONE,BLIND,inRegion} from '../public/skyline-rules.js'

const file=new URL('../public/skyline.bin',import.meta.url)
// Hand-made ones (server/landmarks.json) are drawn, and packed, by tools of their own.
const own=Object.values(JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url)))).filter(e=>Array.isArray(e?.outline)).map(e=>e.outline)
const made=c=>own.some(l=>Math.abs(l[0][0]-c.line[0][0])<90&&Math.abs(l[0][1]-c.line[0][1])<90&&c.line.some(p=>within(l,...p)||l.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<2)))
export function patch(raw){
  const {boxes,spires,grounds}=decode(raw),tiles=new Map(),v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  let o=8
  for(let k=0,n=v.getUint32(4,true),b=0,s=0;k<n;k++){
    const i=v.getInt16(o,true),j=v.getInt16(o+2,true),nb=v.getUint16(o+4,true),ns=v.getUint16(o+6,true);o+=8+nb*11+ns*12
    const list=(q,from,count)=>[...Array(count)].map((_,m)=>Object.fromEntries(Object.keys(q).filter(k=>k!=='n'&&k!=='tile').map(k=>[k,q[k][from+m]])))
    tiles.set(i+','+j,{i,j,boxes:list(boxes,b,nb),spires:list(spires,s,ns)});b+=nb;s+=ns
  }
  const {churches}=JSON.parse(gunzipSync(readFileSync(new URL('../server/churches.json.gz',import.meta.url))))
  let gone=0,mended=0
  for(const c of churches){
    if(made(c)||!inRegion(...c.line[0]))continue
    const e=churchEntry(c);if(!e)continue
    const {church}=entry(c.id,e),[tower]=churchPlan(church).towers,[side,shaft,tip]=church.towers
    // Where a tower stands, or would stand.
    const [x,z]=tower?.middle??churchPlan({...church,form:'country',single:true}).towers[0].middle
    for(let i=Math.floor(x/CELL);i<=Math.floor(x/CELL)+1;i++)for(let j=Math.floor(z/CELL);j<=Math.floor(z/CELL)+1;j++){
      const t=tiles.get(i+','+j);if(!t)continue
      const s=t.spires.find(s=>s.tone===TONE.metal&&Math.hypot(s.x-x,s.z-z)<4);if(!s)continue
      const b=t.boxes.find(b=>b.tone===(TONE.white|BLIND)&&Math.abs(b.w-b.d)<.6&&Math.hypot(b.x-s.x,b.z-s.z)<1)
      if(!tower){t.spires=t.spires.filter(q=>q!==s);t.boxes=t.boxes.filter(q=>q!==b);gone++;continue}
      Object.assign(s,{base:shaft,top:tip,r:side/2*.92,x,z});if(b)Object.assign(b,{w:side,d:side,h:shaft,x,z});mended++
    }
  }
  return {bytes:encode([...tiles.values()],grounds),gone,mended}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const raw=new Uint8Array(gunzipSync(readFileSync(file))),r=patch(raw)
  writeFileSync(file,gzipSync(r.bytes,{level:9}));console.log('prayer houses without a tower:',r.gone,'towers after their plan:',r.mended,'bytes',raw.length,'->',r.bytes.length)
}
