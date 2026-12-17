// B950: which streets are one-way and how many lanes they have, for the tiles in server/cities.json.
// node tools/pack-oneway.mjs ways.json 2026-12-16 writes server/oneway.json.gz from the output of
// tools/extract-oneway.py and the date of the OSM extract.
// B1418: more holds what else a road's tags say about its lanes, by road index (server/oneway.mjs lanes()),
// bans the turn restrictions per tile: [kind, via x, via z, heading in, heading out] in 0.1 m and degrees.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {traffic,lanes as laneTags,KINDS} from '../server/oneway.mjs'

const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url),'utf8'))
const raw=JSON.parse(readFileSync(process.argv[2],'utf8')),ways=raw.ways||raw,roads=[],tiles={},more={},bans={}
const cells=(a,b,c,d)=>{
  const keys=new Set()
  for(let i=Math.round((Math.min(a,c)-4)/300);i<=Math.round((Math.max(a,c)+4)/300);i++)
    for(let j=Math.round((Math.min(b,d)-4)/300);j<=Math.round((Math.max(b,d)+4)/300);j++)if(index[i+','+j])keys.add(i+','+j)
  return keys
}
for(const {tags,geometry} of ways){
  const {oneway,lanes}=traffic(tags),extra=laneTags(tags,oneway)
  if(!oneway&&lanes<3&&!extra)continue
  const line=geometry.map(project);if(oneway<0)line.reverse()
  const keys=new Set(),flat=[oneway?1:0,lanes];let x=0,z=0
  for(let k=1;k<line.length;k++)for(const key of cells(...line[k-1],...line[k]))keys.add(key)
  if(!keys.size)continue
  for(const [a,b] of line){const u=Math.round(a*10),v=Math.round(b*10);flat.push(u-x,v-z);x=u;z=v}
  roads.push(flat);for(const key of keys)(tiles[key]??=[]).push(roads.length-1)
  if(extra)more[roads.length-1]=extra
}
const deg=(p,q)=>Math.round(Math.atan2(q[0]-p[0],q[1]-p[1])*180/Math.PI)
for(const b of raw.bans||[]){
  const kind=KINDS.indexOf(b.kind),v=project(b.via),from=project(b.from),to=project(b.to)
  if(kind<0)continue
  for(const key of cells(...v,...v))(bans[key]??=[]).push([kind,Math.round(v[0]*10),Math.round(v[1]*10),deg(from,v),deg(v,to)])
}
const out=gzipSync(JSON.stringify({source:'© OpenStreetMap contributors via Geofabrik Estonia, ODbL 1.0, '+process.argv[3],roads,tiles,more,bans}),{level:9})
writeFileSync(new URL('../server/oneway.json.gz',import.meta.url),out)
console.log(ways.length+' ways, '+roads.filter(r=>r[0]).length+' one-way, '+roads.filter(r=>!r[0]).length+' two-way, '+Object.keys(more).length+' with lane tags, '+
  Object.values(bans).flat().length+' restrictions, '+Object.keys(tiles).length+' tiles, '+out.length+' bytes')
