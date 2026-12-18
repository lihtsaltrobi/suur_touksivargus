// B1548: every church of Estonia for the generic church model (public/church-plan.js): the OSM outline of each
// building=church|cathedral and each Christian place of worship with a building, its name, height, material and
// colours. © OpenStreetMap contributors, ODbL 1.0, via the Overpass API.
// node tools/fetch-churches.mjs [overpass.json] writes server/churches.json.gz.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {overpass} from '../server/geo.mjs'

const query='[out:json][timeout:240];area["ISO3166-1"="EE"][admin_level=2]->.a;(way(area.a)[building~"^(church|cathedral)$"];way(area.a)[amenity=place_of_worship][religion=christian][building][building!=no];);out tags geom;'
const file=process.argv[2]
const json=file?JSON.parse(readFileSync(file,'utf8')):await overpass(query,'churches',300000)
if(!json)throw Error('Overpass did not answer')
const area=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2)
const num=v=>{const n=parseFloat(v);return Number.isFinite(n)&&n>0&&n<200?n:null}
const churches=[]
for(const {id,tags,geometry} of json.elements){
  if(!geometry||geometry.length<4)continue
  const line=geometry.map(p=>project([p.lon,p.lat]).map(v=>+v.toFixed(1)))
  // A wayside chapel or a bell stand is no church to draw: 80 m² and 10 m long at least.
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
  if(area(line)<80||Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs))<12)continue
  churches.push({id:'osm:way/'+id,name:tags.name||'',h:num(tags.height),levels:num(tags['building:levels']),
    material:tags['building:material']||'',colour:tags['building:colour']||'',roofColour:tags['roof:colour']||'',
    denomination:tags.denomination||'',line})
}
churches.sort((a,b)=>a.id<b.id?-1:1)
const out={_about:'B1548: churches of Estonia, outlines in game metres, © OpenStreetMap contributors, ODbL 1.0, via Overpass, '+new Date().toISOString().slice(0,10)+'. tools/fetch-churches.mjs makes it.',churches}
const gz=gzipSync(JSON.stringify(out))
writeFileSync(new URL('../server/churches.json.gz',import.meta.url),gz)
console.log(churches.length,'churches',gz.length,'bytes')
process.exit(0)
