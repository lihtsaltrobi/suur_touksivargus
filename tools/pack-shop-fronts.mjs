// B1902: packs the rows of tools/extract-shop-fronts.py into server/shop-fronts.json.gz: per 300 m tile a flat list of [dx, dz
// (decimetres from the tile centre), kind] (public/shop-place-rules.js), with the shops up to 60 m past its edge.
// node tools/pack-shop-fronts.mjs shops.ndjson YYYY-MM-DD
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {kindOf,SHOP_KINDS} from '../public/shop-place-rules.js'

const [file,date]=process.argv.slice(2),pad=60
if(!file||!/^\d{4}-\d\d-\d\d$/.test(date||''))throw Error('usage: node tools/pack-shop-fronts.mjs shops.ndjson YYYY-MM-DD')
const tiles={},count={},seen=new Set()
let n=0
for(const line of readFileSync(file,'utf8').split('\n')){
  if(!line)continue
  const {x:lon,y:lat,t}=JSON.parse(line),kind=kindOf(t)
  if(kind===null)continue
  const [x,z]=project([lon,lat]),key=Math.round(x)+','+Math.round(z)+kind
  if(seen.has(key))continue
  seen.add(key);n++;count[kind||'-']=(count[kind||'-']||0)+1
  for(let i=Math.round((x-pad)/300);i<=Math.round((x+pad)/300);i++)for(let j=Math.round((z-pad)/300);j<=Math.round((z+pad)/300);j++)
    (tiles[i+','+j]??=[]).push(Math.round((x-i*300)*10),Math.round((z-j*300)*10),SHOP_KINDS.indexOf(kind))
}
const source='© OpenStreetMap contributors, ODbL 1.0, Geofabrik Estonia '+date
const packed=gzipSync(JSON.stringify({source,tiles}),{level:9})
writeFileSync(new URL('../server/shop-fronts.json.gz',import.meta.url),packed)
console.log(n,'shops in',Object.keys(tiles).length,'tiles,',packed.length,'bytes',JSON.stringify(count))
