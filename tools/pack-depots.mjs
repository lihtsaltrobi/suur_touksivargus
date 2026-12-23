// B1790: server/depots.json, the homes of the emergency vehicles: the police stations of server/police.json, the fire
// stations and ambulance bases of tools/extract-depots.py and the hospitals of public/hospital-rules.js, each with the
// places where its vehicles stand, worked out from the bundled map: a row before the doors or in the yard, clear of
// houses, trees, water, tracks and carriageways, with a clear way straight ahead or aslant to a street.
// OFFLINE=1 node tools/pack-depots.mjs depots-osm.json 2026-12-17
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {data} from '../server/geo.mjs'
import {inPolygon} from './pack-fuel.mjs'
import {hospitals} from '../public/hospital-rules.js'
import {outlines} from '../public/car-parks-rules.js'
import {sizes,spotsOf} from '../public/depot-rules.js'

const [src,date]=process.argv.slice(2),read=f=>readFileSync(new URL('../server/'+f,import.meta.url))
const unpack=flat=>{const line=[];let x=0,z=0;for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]]);return line}
const land=JSON.parse(gunzipSync(read('country.json.gz'))).land.map(unpack),home=q=>land.some(l=>inPolygon(l,q.x,q.z))
const r1=v=>Math.round(v*10)/10
// ---- The homes. Offices, dispatch centres, border posts, the municipal police and the airport's own brigade send nobody.
const sites=[]
for(const [lon,lat,name] of JSON.parse(read('police.json'))){
  const [x,z]=project([lon,lat])
  if(!/piiripunkt|Kohtuekspertiisi|Kaitsepolitsei|Keskkriminaal|Pašvaldības|Munitsipaalpolitsei/i.test(name))sites.push({kind:'police',x,z,name})
}
const raw=JSON.parse(readFileSync(src)).filter(s=>!s.old&&!/häirekeskus|lennujaama/i.test(s.name)).sort((a,b)=>!!b.line-!!a.line||!!b.name-!!a.name)
for(const s of raw){
  const [x,z]=project(s.at)
  // The companies that run the ambulances are not named.
  sites.push({kind:s.kind,x,z,name:s.kind==='fire'?s.name||'Päästekomando':'Kiirabi',line:s.line?.map(project)})
}
for(const h of hospitals)if(h.kind==='hospital')sites.push({kind:'ambulance',x:h.door?.x??h.x,z:h.door?.z??h.z,name:h.name,entrance:[h.x,h.z]})
// One home for a point and an outline of the same place, or for two neighbours in one house.
const homes=[]
for(const s of sites)if(home(s)&&!homes.some(o=>o.kind===s.kind&&Math.hypot(o.x-s.x,o.z-s.z)<(s.kind==='police'?40:120)))homes.push(s)

const taken=[]
const seg=(x,z,[a,b],[u,v])=>{const dx=u-a,dz=v-b,l=dx*dx+dz*dz||1,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l));return Math.hypot(a+dx*f-x,b+dz*f-z)}
const gap=(line,x,z)=>{let d=Infinity;for(let i=1;i<line.length;i++)d=Math.min(d,seg(x,z,line[i-1],line[i]));return d}
const REACH=60
async function around(h){
  const i=Math.round(h.x/300),j=Math.round(h.z/300),near=line=>gap(line.length>1?line:[line[0],line[0]],h.x,h.z)<REACH+30
  const out={blocks:[],ways:[],posts:[],wet:[],rails:[],lots:[]}
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    if(Math.abs(u*300-h.x)>150+REACH+30||Math.abs(v*300-h.z)>150+REACH+30)continue
    const t=await data('tile',u,v)
    for(const b of t.blocks||[])if(near(b.line)||inPolygon(b.line,h.x,h.z))out.blocks.push(b.line)
    for(const w of t.ways||[])if(near(w.line))out.ways.push(w)
    for(const d of t.details||[])if(d[0]!=='school'&&d[0]!=='wire'&&Math.hypot(d[1]-h.x,d[2]-h.z)<REACH+30)out.posts.push([d[1],d[2]])
    for(const rings of t.ponds||[])for(const r of [rings].flat(1))if(Array.isArray(r)){const line=[];for(let k=0;k<r.length;k+=2)line.push([r[k],r[k+1]]);if(line.length>2)out.wet.push(line)}
    for(const l of [...t.rails||[],...t.trams||[]])if(near(l.line||l))out.rails.push(l.line||l)
    for(const ring of outlines(t.parking,t.x??u*300,t.z??v*300))if(near(ring)||inPolygon(ring,h.x,h.z))out.lots.push(ring)
  }
  return out
}
const rows=[],count={}
for(const h of homes){
  const a=await around(h),s=spotsOf(h,a,taken)
  const c=count[h.kind]??={homes:0,placed:0,cars:0,bare:[]}
  c.homes++;if(s){c.placed++;c.cars+=s.bays.length;taken.push(...s.bays.map(b=>[b[0],b[1],sizes[h.kind][1]/2]))}else c.bare.push(h.name)
  rows.push([h.kind,r1(h.x),r1(h.z),h.name,...s?[s.bays.map(b=>[r1(b[0]),r1(b[1]),+b[2].toFixed(3)]),s.out.map(r1),s.pad]:[]])
}
writeFileSync(new URL('../server/depots.json',import.meta.url),JSON.stringify({source:'OpenStreetMap, Geofabrik Estonia extract (tools/extract-depots.py); police.json and hospital-rules.js',license:'ODbL 1.0',credit:'© OpenStreetMap contributors',retrieved:date,
  note:'[kind,x,z,name,bays [x,z,heading],out [x,z] on the street,pad: 1 when the yard is not paved on the map] in game metres; without bays there was no room',homes:rows}).replace(/,(\["(police|fire|ambulance)")/g,',\n$1')+'\n')
for(const [k,c] of Object.entries(count))console.log(k,c.homes,'homes,',c.placed,'with a yard,',c.cars,'vehicles; no room:',c.bare.join(', '))
process.exit(0)
