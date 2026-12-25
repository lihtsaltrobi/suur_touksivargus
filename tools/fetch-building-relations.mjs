// B2004: the houses OpenStreetMap maps as multipolygon relations: those with a courtyard, or an outline put together of
// several lines, such as T1, Ülemiste keskus, the Estonia theatre and the National Library. tools/extract-cities.py reads
// ways only, so the bundled archives (cities, belt, rural) lack every one of them and a lawn lay in their place wherever
// the Land Board's houses had not come. © OpenStreetMap contributors, ODbL 1.0, via the Overpass API.
// node tools/fetch-building-relations.mjs [overpass.json] writes server/building-relations.json.gz: {i,j: [{line,h,holes}]}.
import {readFileSync,writeFileSync} from 'node:fs'
import {outline as ermOutline} from '../public/erm-rules.js'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {boxOf} from '../public/landmark-rules.js'
import {within} from '../public/roadway.js'
import {overpass,archiveBlocks} from '../server/geo.mjs'

const query='[out:json][timeout:180];area["ISO3166-1"="EE"][admin_level=2]->.ee;relation[building][type=multipolygon](area.ee);out geom;'
const area=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2)
const middle=l=>{const b=boxOf(l);return [(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2]}
// The member ways of one role joined end to end into closed rings, in game metres.
export function rings(members,role){
  const parts=members.filter(m=>m.type==='way'&&(m.role||'outer')===role&&m.geometry?.length>1).map(m=>m.geometry.map(p=>[p.lon,p.lat])),out=[]
  while(parts.length){
    let line=parts.shift()
    for(let k=0;k<parts.length&&String(line[0])!==String(line.at(-1));){
      const p=parts[k],end=String(line.at(-1))
      if(String(p[0])===end)line=line.concat(p.slice(1))
      else if(String(p.at(-1))===end)line=line.concat(p.slice(0,-1).reverse())
      else{k++;continue}
      parts.splice(k,1);k=0
    }
    if(line.length>=4&&String(line[0])===String(line.at(-1)))out.push(line.map(p=>project(p).map(v=>Math.round(v*10)/10)).filter((p,k,l)=>!k||p[0]!==l[k-1][0]||p[1]!==l[k-1][1]))
  }
  return out.filter(l=>l.length>=4)
}
// As extract-cities.py has it, but a height below 3 m (Rahvusraamatukogu's height=0.1) is taken for a slip: the storeys then.
export function heightOf(t){
  const h=parseFloat(t.height),levels=parseFloat(t['building:levels'])
  return Math.round(Math.max(2,Math.min(70,h>=3?h:(levels>0?levels:2)*3.2))*10)/10
}
export const houses=json=>json.elements.filter(e=>e.type==='relation'&&e.tags?.building&&!['no','roof'].includes(e.tags.building)).flatMap(e=>{
  const holes=rings(e.members,'inner').filter(l=>area(l)>=12)
  return rings(e.members,'outer').filter(l=>area(l)>=12).map(line=>{const own=holes.filter(h=>within(line,...middle(h)));return {id:e.id,name:e.tags.name||'',line,h:heightOf(e.tags),...own.length&&{holes:own}}})
})
if(process.argv[1]?.endsWith('fetch-building-relations.mjs')){
  const json=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):await overpass(query,'building relations',300000)
  if(!json)throw Error('Overpass did not answer')
  const tiles={},big=[];let put=0,had=0
  for(const b of houses(json)){
    if(within(ermOutline,...middle(b.line)))continue // the museum of public/erm.js is drawn already
    // A ring that is tagged as a house itself is in the archive already.
    const key=b.line[0].map(v=>Math.round(v/300)).join(','),[x,z]=middle(b.line),size=area(b.line),near=[]
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)near.push(...await archiveBlocks(Math.round(x/300)+i,Math.round(z/300)+j))
    if(near.some(q=>{const m=middle(q.line);return Math.hypot(m[0]-x,m[1]-z)<4&&area(q.line)>size*.8&&area(q.line)<size*1.25})){had++;continue}
    ;(tiles[key]||=[]).push({line:b.line,h:b.h,...b.holes&&{holes:b.holes}});put++
    if(size>1500)big.push([Math.round(size),b.h,Math.round(x),Math.round(z),b.id,b.name])
  }
  const sorted=Object.fromEntries(Object.entries(tiles).sort(([a],[b])=>a<b?-1:1))
  writeFileSync(new URL('../server/building-relations.json.gz',import.meta.url),gzipSync(JSON.stringify({_about:'B2004: buildings mapped as multipolygons, © OpenStreetMap contributors, ODbL 1.0, via Overpass, '+new Date().toISOString().slice(0,10)+'. tools/fetch-building-relations.mjs makes it.',tiles:sorted}),{level:9}))
  for(const r of big.sort((a,b)=>b[0]-a[0]))console.log(...r)
  console.log(`${put} houses in ${Object.keys(tiles).length} tiles, ${had} the archives had already; ${big.length} over 1500 m²`)
}
