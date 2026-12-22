// B1786, B1793: packs the rows of tools/extract-building-kinds.py into server/building-kinds.json.gz: per 300 m tile a
// flat list of [dx, dz (decimetres from the tile centre), code] (public/building-kind-rules.js), a few points inside
// each building that is no home. A tile gets the points round it too, for a plan that reaches over its edge.
// node tools/pack-building-kinds.mjs kinds.ndjson YYYY-MM-DD
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {pickKind,codeOf} from '../public/building-kind-rules.js'

const [file,date]=process.argv.slice(2)
if(!file||!/^\d{4}-\d\d-\d\d$/.test(date||''))throw Error('usage: node tools/pack-building-kinds.mjs kinds.ndjson YYYY-MM-DD')
const tiles={},count={}
let n=0
for(const line of readFileSync(file,'utf8').split('\n')){
  if(!line)continue
  const b=JSON.parse(line),{kind,trade}=pickKind(b)
  if(!kind)continue
  const code=codeOf(kind,trade);count[kind]=(count[kind]||0)+1;n++
  // A few points spread over it are enough: a house measured in pieces is asked with all of them.
  const most=kind==='teach'||kind==='store'?10:3,step=Math.max(1,b.p.length/most)
  for(let k=0;k<b.p.length;k+=step){
    const p=b.p[Math.floor(k)]

    const [x,z]=project(p),pad=b.m2>400?Math.min(150,Math.sqrt(b.m2)*1.2):0
    for(let i=Math.round((x-pad)/300);i<=Math.round((x+pad)/300);i++)for(let j=Math.round((z-pad)/300);j<=Math.round((z+pad)/300);j++)
      (tiles[i+','+j]??=[]).push(Math.round((x-i*300)*10),Math.round((z-j*300)*10),code)
  }
}
const source='© OpenStreetMap contributors, ODbL 1.0, Geofabrik Estonia '+date
const packed=gzipSync(JSON.stringify({source,tiles}),{level:9})
writeFileSync(new URL('../server/building-kinds.json.gz',import.meta.url),packed)
console.log(n,'buildings in',Object.keys(tiles).length,'tiles,',packed.length,'bytes',JSON.stringify(count))
