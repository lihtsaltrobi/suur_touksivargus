// B1411: lays the road surface class onto the shipped archives without rebuilding them, so every other field
// and tile stays as it was. Usage: python tools/extract-cities.py estonia.osm.pbf areas.json DATE [--belt], then
// node tools/pack-surface.mjs areas.json [--belt]. A way takes the class most of its pieces have in the extract
// (pack-cities.mjs rounds the points the same way, so an unchanged OSM way matches to the decimetre).
import {readFileSync,writeFileSync} from 'node:fs'
import {deflateRawSync,inflateRawSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {surfaceClass} from '../public/road-surface.js'

const {areas}=JSON.parse(readFileSync(process.argv[2]))
const name=process.argv.includes('--belt')?'belt':'cities',base=new URL('../server/',import.meta.url)
const line=points=>points.map(project).map(p=>p.map(x=>Math.round(x*10)/10)).filter(([x,z],i,a)=>!i||x!==a[i-1][0]||z!==a[i-1][1])
const piece=(p,q)=>p<q?p+'|'+q:q+'|'+p
const pieces=new Map(),count={}
for(const {ways} of Object.values(areas))for(const [points,,,,,made] of ways){
  const surface=surfaceClass(made),path=line(points).map(String)
  for(let k=1;k<path.length;k++)pieces.set(piece(path[k-1],path[k]),surface)
}
const {source,index}=JSON.parse(readFileSync(new URL(name+'.json',base)))
const bin=readFileSync(new URL(name+'.bin',base)),out={},chunks=[]
let offset=0,before=0
for(const [key,[at,size]] of Object.entries(index)){
  const tile=JSON.parse(inflateRawSync(bin.subarray(at,at+size)))
  for(const way of tile.ways){
    const votes={},path=way.line.map(String)
    for(let k=1;k<path.length;k++){const s=pieces.get(piece(path[k-1],path[k]));if(s)votes[s]=(votes[s]||0)+1}
    const best=Object.entries(votes).sort((a,b)=>b[1]-a[1])[0]?.[0]
    delete way.surface
    if(best&&best!=='asphalt')way.surface=best
    count[best||'unmatched']=(count[best||'unmatched']||0)+1
  }
  const bytes=deflateRawSync(JSON.stringify(tile),{level:9})
  out[key]=[offset,bytes.length];chunks.push(bytes);offset+=bytes.length;before+=size
}
writeFileSync(new URL(name+'.bin',base),Buffer.concat(chunks))
writeFileSync(new URL(name+'.json',base),JSON.stringify({source,index:out})+'\n')
console.log(name,count,before+' → '+offset+' bytes')
