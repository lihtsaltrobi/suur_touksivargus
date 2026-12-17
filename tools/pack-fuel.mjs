// B1405: server/fuel.json from tools/extract-fuel.py output. Each station keeps its chain (as the game's
// made-up chain key, never the real brand), the real canopy and shop outlines as fitted rectangles and
// a few amenity flags. node tools/pack-fuel.mjs fuel-osm.json 2026-12-17
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {project} from '../public/projection.js'

// Real brand, name or operator > chain key (public/parody-names.js fuelChains). Only this file and the
// raw extract know the real names.
const brands=[
  [/neste/i,'nastik'],[/circle\s?k/i,'kolmnurk'],[/alexela/i,'alekseela'],[/olerex/i,'olirex'],
  [/krooning/i,'troonik'],[/terminal/i,'termos'],[/jetoil/i,'lennuoli'],[/premium\s?7|sevenoil/i,'preemia'],
  [/elenger|eesti gaas/i,'gaasikoll']
]
export function chainOf(tags={}){
  for(const k of ['brand','name','operator'])for(const [re,key] of brands)if(re.test(tags[k]||''))return key
  return ''
}
// Flags: bits for what the forecourt has (public/fuel.js reads the same bits).
export const bit={air:1,wash:2,hgv:4,lpg:8,allDay:16,noShop:32,cng:64}
const yes=v=>v!=null&&v!=='no'
export function flagsOf(tags={},near=[]){
  let f=0
  if(yes(tags.compressed_air)||near.some(o=>o.tags.amenity==='compressed_air'))f|=bit.air
  if(yes(tags.car_wash)||near.some(o=>o.tags.amenity==='car_wash'))f|=bit.wash
  if(yes(tags.hgv)||tags['fuel:HGV_diesel']==='yes')f|=bit.hgv
  if(tags['fuel:lpg']==='yes'||/^lpg$|vedelgaas/i.test(tags.name||''))f|=bit.lpg
  if(tags['fuel:cng']==='yes')f|=bit.cng
  if(/^24\/7$/.test((tags.opening_hours||'').trim()))f|=bit.allDay
  // Unstaffed pumps (automaat) and gas-only sites have no shop.
  if(tags.shop==='no'||/automaa?t|^cng$|^lpg$/i.test(tags.name||'')||(!tags.shop&&/elenger|eesti gaas/i.test(tags.brand||tags.operator||'')))f|=bit.noShop
  return f
}
const area=l=>Math.abs(l.reduce((s,p,i)=>s+(i?l[i-1][0]*p[1]-p[0]*l[i-1][1]:0),0))/2
const mid=l=>{const r=l.slice(0,-1);return [r.reduce((s,p)=>s+p[0],0)/r.length,r.reduce((s,p)=>s+p[1],0)/r.length]}
export function inPolygon(l,x,z){
  let c=false
  for(let i=0,j=l.length-1;i<l.length;j=i++)if((l[i][1]>z)!==(l[j][1]>z)&&x<(l[j][0]-l[i][0])*(z-l[i][1])/(l[j][1]-l[i][1])+l[i][0])c=!c
  return c
}
// The smallest rectangle around a ring of game [x,z] points: centre, long side, short side and the long
// side's direction in degrees (game x towards z), in (-90,90].
export function rect(l){
  let best=null
  for(let i=1;i<l.length;i++){
    const a=Math.atan2(l[i][1]-l[i-1][1],l[i][0]-l[i-1][0]),c=Math.cos(a),s=Math.sin(a)
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity
    for(const [x,z] of l){const u=x*c+z*s,v=-x*s+z*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
    const A=(u1-u0)*(v1-v0)
    if(!best||A<best.A-1e-6){const u=(u0+u1)/2,v=(v0+v1)/2;best={A,x:u*c-v*s,z:u*s+v*c,L:u1-u0,W:v1-v0,a}}
  }
  let {x,z,L,W,a}=best
  if(W>L){[L,W]=[W,L];a+=Math.PI/2}
  let deg=a*180/Math.PI
  while(deg>90)deg-=180;while(deg<=-90)deg+=180
  return {x,z,L,W,deg}
}
const r1=v=>Math.round(v*10)/10
const canopyTags=t=>t.building==='roof'||t.man_made==='canopy'
const shopTags=t=>!canopyTags(t)&&(t.shop||['retail','commercial','kiosk','yes','service'].includes(t.building))
// One station row: [lon,lat,deg,islands,chain,flags,canopy,shop]; canopy [long,short] centred on lon,lat
// along deg, or 0; shop [dx,dz,long,short,deg] in game metres from the canopy centre, or 0.
export function pack(raw,old=[]){
  const sites=raw.sites.map(s=>{
    const at=project(s.at),line=s.line?.map(project)
    return {...s,x:at[0],z:at[1],ring:line,chain:chainOf(s.tags)}
  })
  const roofs=raw.roofs.map(r=>{const ring=r.line.map(project),[x,z]=mid(ring);return {...r,ring,x,z,size:area(ring)}})
  const owner=(x,z,reach)=>{
    let best=null,d0=reach
    for(const s of sites){const d=s.ring&&inPolygon(s.ring,x,z)?0:Math.hypot(s.x-x,s.z-z);if(d<d0){d0=d;best=s}}
    return best
  }
  const used=new Set(),rows=[]
  for(const r of roofs.filter(r=>canopyTags(r.tags)&&r.size>=25&&r.size<=2500).sort((a,b)=>b.size-a.size)){
    const s=owner(r.x,r.z,40)
    if(s&&!s.canopy){s.canopy=r;used.add(r)}
  }
  for(const s of sites){
    const c=s.canopy?rect(s.canopy.ring):null,cx=c?c.x:s.x,cz=c?c.z:s.z
    let shop=null,d0=Infinity
    for(const r of roofs){
      if(used.has(r)||!shopTags(r.tags)||r.size<12||r.size>1500)continue
      const d=Math.hypot(r.x-cx,r.z-cz),inside=s.ring&&inPolygon(s.ring,r.x,r.z)
      if((inside?d<70:d<35)&&owner(r.x,r.z,90)===s&&d<d0){d0=d;shop=r}
    }
    s.shop=shop
    if(shop)used.add(shop)
    const near=raw.other.filter(o=>{const [x,z]=project(o.at);return Math.hypot(x-cx,z-cz)<60&&owner(x,z,90)===s})
    let flags=flagsOf(s.tags,near)
    if(shop)flags&=~bit.noShop
    // Without a canopy the forecourt's own outline, else the earlier axis (B810), gives the direction.
    const prev=old.find(o=>Math.hypot(...project([o[0],o[1]]).map((v,i)=>v-[s.x,s.z][i]))<15)
    const f=s.ring?rect(s.ring):null
    const deg=c?c.deg:f?f.deg:prev?prev[2]:0
    const islands=c?Math.max(1,Math.min(6,Math.floor((c.L-1)/4.6))):prev?prev[3]:2
    const [lon,lat]=c?s.canopy.line.slice(0,-1).reduce((a,p,i,all)=>[a[0]+p[0]/all.length,a[1]+p[1]/all.length],[0,0]):s.at
    const sr=shop?rect(shop.ring):null
    rows.push([+lon.toFixed(6),+lat.toFixed(6),Math.round(deg),islands,s.chain,flags,c?[r1(c.L),r1(c.W)]:0,
      sr?[r1(sr.x-cx),r1(sr.z-cz),r1(sr.L),r1(sr.W),Math.round(sr.deg)]:0])
  }
  return rows.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const [src,date]=process.argv.slice(2),out=new URL('../server/fuel.json',import.meta.url)
  const old=JSON.parse(readFileSync(out)).stations
  // B1400: the whole country. The extract reaches over the border (Valka, Ainaži, Pskov), so a forecourt must lie
  // inside the county outlines of server/country.json.gz.
  const unpack=flat=>{const line=[];let x=0,z=0;for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]]);return line}
  const land=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url)))).land.map(unpack)
  const raw=JSON.parse(readFileSync(src)),all=raw.sites.length
  raw.sites=raw.sites.filter(s=>land.some(l=>inPolygon(l,...project(s.at))))
  console.log(all-raw.sites.length,'abroad left out')
  const stations=pack(raw,old)
  writeFileSync(out,JSON.stringify({source:'OpenStreetMap, Geofabrik Estonia extract',license:'ODbL 1.0',credit:'© OpenStreetMap contributors',retrieved:date,
    area:'amenity=fuel in Estonia (inside the county outlines) with building=roof, man_made=canopy and shop buildings beside it (tools/extract-fuel.py)',
    note:'[lon,lat,canopy axis in degrees (game x towards z),pump islands,chain key,flags (tools/pack-fuel.mjs bit),canopy [long,short] m or 0,shop [dx,dz,long,short,deg] m from the canopy or 0]. Real names and brands are not kept, only the made-up chain key.',
    stations}).replace(/\],\[/g,'],\n['))
  const n=k=>stations.filter(k).length
  console.log(stations.length,'stations',n(s=>s[6]),'canopies',n(s=>s[7]),'shops',n(s=>s[4]),'chained')
}
