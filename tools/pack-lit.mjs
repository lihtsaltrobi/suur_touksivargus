// B1736: node tools/pack-lit.mjs lit.jsonl 2026-12-16 writes server/lit.json.gz from the output of tools/extract-lit.py
// and the date of the OSM extract: every lit way's line in 0.1 m, each point from the one before; tiles lists the ways
// that touch each.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'

const roads=[],tiles={}
for(const row of readFileSync(process.argv[2],'utf8').trim().split('\n')){
  const line=JSON.parse(row)[1].map(project),flat=[],keys=new Set();let x=0,z=0
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k]
    for(let i=Math.round((Math.min(a,c)-4)/300);i<=Math.round((Math.max(a,c)+4)/300);i++)for(let j=Math.round((Math.min(b,d)-4)/300);j<=Math.round((Math.max(b,d)+4)/300);j++)keys.add(i+','+j)
  }
  for(const [a,b] of line){const u=Math.round(a*10),v=Math.round(b*10);flat.push(u-x,v-z);x=u;z=v}
  roads.push(flat);for(const key of keys)(tiles[key]??=[]).push(roads.length-1)
}
const out=gzipSync(JSON.stringify({source:'© OpenStreetMap contributors via Geofabrik Estonia, ODbL 1.0, '+process.argv[3],roads,tiles}),{level:9})
writeFileSync(new URL('../server/lit.json.gz',import.meta.url),out)
console.log(roads.length+' ways, '+Object.keys(tiles).length+' tiles, '+out.length+' bytes')
