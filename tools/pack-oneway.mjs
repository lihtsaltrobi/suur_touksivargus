// B950: which streets are one-way and how many lanes they have, for the tiles in server/cities.json.
// node tools/pack-oneway.mjs ways.json 2026-12-16 writes server/oneway.json.gz from the output of
// tools/extract-oneway.py and the date of the OSM extract.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {traffic} from '../server/oneway.mjs'

const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url),'utf8'))
const ways=JSON.parse(readFileSync(process.argv[2],'utf8')),roads=[],tiles={}
for(const {tags,geometry} of ways){
  const {oneway,lanes}=traffic(tags)
  if(!oneway&&lanes<3)continue
  const line=geometry.map(project);if(oneway<0)line.reverse()
  const keys=new Set(),flat=[oneway?1:0,lanes];let x=0,z=0
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k]
    for(let i=Math.round((Math.min(a,c)-4)/300);i<=Math.round((Math.max(a,c)+4)/300);i++)
      for(let j=Math.round((Math.min(b,d)-4)/300);j<=Math.round((Math.max(b,d)+4)/300);j++)if(index[i+','+j])keys.add(i+','+j)
  }
  if(!keys.size)continue
  for(const [a,b] of line){const u=Math.round(a*10),v=Math.round(b*10);flat.push(u-x,v-z);x=u;z=v}
  roads.push(flat);for(const key of keys)(tiles[key]??=[]).push(roads.length-1)
}
const out=gzipSync(JSON.stringify({source:'© OpenStreetMap contributors via Geofabrik Estonia, ODbL 1.0, '+process.argv[3],roads,tiles}),{level:9})
writeFileSync(new URL('../server/oneway.json.gz',import.meta.url),out)
console.log(ways.length+' ways, '+roads.filter(r=>r[0]).length+' one-way, '+roads.filter(r=>!r[0]).length+' wide two-way, '+Object.keys(tiles).length+' tiles, '+out.length+' bytes')
