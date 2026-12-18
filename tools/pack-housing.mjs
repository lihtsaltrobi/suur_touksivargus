// B1444: packs the rows of tools/extract-housing.py into server/housing.json.gz: per 300 m tile a flat list of
// [dx, dz (decimetres from the tile centre), storeys, roof, year, material] (codes in public/housing-rules.js).
// node tools/pack-housing.mjs housing.ndjson YYYY-MM-DD
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'

const [file,date]=process.argv.slice(2)
if(!file||!/^\d{4}-\d\d-\d\d$/.test(date||''))throw Error('usage: node tools/pack-housing.mjs housing.ndjson YYYY-MM-DD')
const tiles={}
let n=0
for(const line of readFileSync(file,'utf8').split('\n')){
  if(!line)continue
  const [lon,lat,...facts]=JSON.parse(line),[x,z]=project([lon,lat]),i=Math.round(x/300),j=Math.round(z/300)
  ;(tiles[i+','+j]??=[]).push(Math.round((x-i*300)*10),Math.round((z-j*300)*10),...facts);n++
}
const source='© OpenStreetMap contributors, ODbL 1.0, Geofabrik Estonia '+date
writeFileSync(new URL('../server/housing.json.gz',import.meta.url),gzipSync(JSON.stringify({source,tiles}),{level:9}))
console.log(n,'houses in',Object.keys(tiles).length,'tiles')
