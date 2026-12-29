// B2258: chooses where in the towns somebody may ask for help (public/helper-places.js): one place every few hundred metres,
// each by something that fits its troubles (a park, a shop, a building site, the shore, a sight, a block of flats, a street of
// gardens, a wide road), off every stop, station and platform and out of the quiet circle at Toompuiestee 35 (helper-rules.js).
// Parks, beaches, markets, stations and building sites come from OpenStreetMap (ODbL): asked for once, kept in the file named.
//   node tools/place-helpers.mjs osm.json --more > rows.json              more places than are needed
//   node dev/helpers-check.mjs --url … --rooms rows.json --out rooms.json  what the game has room for at each, with its trees and houses
//   node tools/place-helpers.mjs osm.json --rooms rooms.json              writes public/helper-places.js
// Through heavy-run: it reads every street and house round the towns.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {archiveBlocks,archiveWays,bundledWater,transit,overpass,shopSource} from '../server/geo.mjs'
import {stops as rail,second} from '../public/rail-stops.js'
import {terminals} from '../public/coach-rules.js'
import {verges} from '../public/care-rules.js'
import {inside} from '../public/shapes.js'
import {dice} from '../public/gang-rules.js'
import {themes,offStop,offStation,stray,apart,calm} from '../public/helper-rules.js'

const args=process.argv.slice(2),file=args[0],roomsFile=args.includes('--rooms')&&args[args.indexOf('--rooms')+1],more=args.includes('--more')
const zip=f=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+f+'.json.gz',import.meta.url)))),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Name, middle, how far it reaches, how many places. Tallinn's old town first, then the city round it and its suburbs.
export const towns=[['Tallinn',621,124,8500,66],['Tartu',117700,114900,2600,10],['Pärnu',-12268,117232,2200,6],['Narva',196477,-339,1800,4],['Viljandi',51256,118752,1300,2],['Rakvere',92674,7917,1300,2],
  ['Haapsalu',-68063,55676,1200,2],['Kuressaare',-130613,131296,1200,2],['Võru',136991,174425,1000,1],['Valga',79200,183456,1000,1],['Jõhvi',152407,4260,1000,1],['Paide',48847,60608,900,1]]
export async function stopsAll(osm){
  const t=JSON.parse(gunzipSync(transit)),stops=t.stops.map(([x,z])=>({x,z}))
  const stations=[...rail,...second,...terminals].map(({x,z})=>({x,z}))
  for(const e of osm)if(e.tags.public_transport==='station'||/^(bus_station|ferry_terminal)$/.test(e.tags.amenity||''))stations.push(at(e))
  return {stops,stations}
}
const at=e=>{const q=e.center||e,[x,z]=project([q.lon,q.lat]);return {x,z}}
async function osmData(){
  if(existsSync(file))return JSON.parse(readFileSync(file)).elements
  const a='(area.a)',q='[out:json][timeout:170];area["ISO3166-1"="EE"][admin_level=2]->.a;('+['way'+a+'[landuse=construction]','way'+a+'[building=construction]','nwr'+a+'[leisure=park]','nwr'+a+'[natural=beach]','nwr'+a+'[amenity=marketplace]','nwr'+a+'[public_transport=station]','nwr'+a+'[amenity~"^(bus_station|ferry_terminal)$"]'].join(';')+';);out tags center;'
  const r=await overpass(q,'place-helpers',180000);writeFileSync(file,JSON.stringify(r));return r.elements
}
const clampTo=(q)=>{ // where the person of a place stands is inside one tile
  const f=v=>{const t=Math.round(v/300)*300;return Math.max(t-150+stray+4,Math.min(t+150-stray-4,v))}
  return {...q,x:Math.round(f(q.x)),z:Math.round(f(q.z))}
}
const osm=await osmData(),{stops,stations}=await stopsAll(osm)
if(roomsFile)write(JSON.parse(readFileSync(roomsFile)))
else console.log(JSON.stringify(await find()))
process.exit()

async function find(){
  const shops=[...shopSource.shops.filter(s=>s.kind==='pood'&&!/kiosk/.test(s.shop||'')),...zip('town-places').places.filter(p=>p.kind==='pood')]
  const churches=zip('churches').churches.map(c=>({x:c.line[0][0],z:c.line[0][1]})),out=[]
  const marks=Object.values(JSON.parse(readFileSync(new URL('../server/landmarks.json',import.meta.url)))).flatMap(e=>e.lat&&e.lon?[at({lat:e.lat,lon:e.lon})]:[])
  for(const [name,cx,cz,R,want] of towns){
    const near=q=>Math.hypot(q.x-cx,q.z-cz)<R,list=[],add=(theme,q,w=1)=>{if(near(q))list.push({theme,w,...clampTo(q)})}
    for(const e of osm){const t=e.tags,q=at(e);if(t.leisure==='park')add('park',q);if(t.landuse==='construction'||t.building==='construction')add('site',q);if(t.natural==='beach')add('shore',q,1.4);if(t.amenity==='marketplace')add('sight',q,1.1)}
    for(const s of shops)add('shop',s)
    for(const c of [...churches,...marks])add('sight',c,1.2)
    // The streets tell the rest: wide roads, blocks of flats, streets of gardens, the edge of the water.
    const tiles=new Map()
    for(let i=Math.round((cx-R)/300);i<=Math.round((cx+R)/300);i++)for(let j=Math.round((cz-R)/300);j<=Math.round((cz+R)/300);j++){
      if(Math.hypot(i*300-cx,j*300-cz)>R)continue
      const blocks=await archiveBlocks(i,j)
      if(blocks.length<10)continue
      const big=blocks.filter(b=>{const xs=b.line.map(p=>p[0]),zs=b.line.map(p=>p[1]);b.w=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs));b.x=(Math.max(...xs)+Math.min(...xs))/2;b.z=(Math.max(...zs)+Math.min(...zs))/2;return b.h>=11&&b.w>28})
      const water=bundledWater(i,j)
      for(let a=0;a<3;a++)for(let b=0;b<3;b++){
        const q={x:i*300-100+a*100,z:j*300-100+b*100},about=blocks.filter(o=>gap(o,q)<75)
        if(big.filter(o=>gap(o,q)<75).length>=2)add('flats',q,.8)
        else if(about.length>=7&&about.every(o=>o.w<32))add('gardens',q,.8)
      }
      const ways=await archiveWays(i,j)
      for(const w of ways)if(w.width>=7&&w.name){const m=w.line[w.line.length>>1];add('road',{x:m[0],z:m[1]},.6)}
      for(const [x0,x1,z0,z1] of water.sea)if(x1-x0<280)add('shore',{x:i*300+(x0>-150?x0-20:x1+20),z:(z0+z1)/2},1.2)
      for(const p of water.ponds){const l=p[0];if(Array.isArray(l))for(let k=0;k<l.length;k+=24)add('shore',{x:l[k],z:l[k+1]},.9)}
    }
    // Everywhere somebody could stand on, off the stops.
    const good=[]
    for(const q of list){
      if(stops.some(s=>gap(s,q)<offStop+stray)||stations.some(s=>gap(s,q)<offStation+stray)||gap(calm,q)<calm.r+stray+40)continue
      const i=Math.round(q.x/300),j=Math.round(q.z/300),k=i+','+j
      if(!tiles.has(k))tiles.set(k,[await archiveWays(i,j),(await archiveBlocks(i,j)).filter(b=>b.line).map(b=>{const xs=b.line.map(p=>p[0]),zs=b.line.map(p=>p[1]);return {...b,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}})])
      const [ways,blocks]=tiles.get(k),room=verges(ways.filter(w=>!w.tunnel&&!w.bridge&&!w.under&&!w.off),q.x,q.z,0,stray).filter(v=>!blocks.some(b=>v.x>b.minX-1&&v.x<b.maxX+1&&v.z>b.minZ-1&&v.z<b.maxZ+1&&inside(b,v.x,v.z,.9)))
      if(room.length>=6)good.push(q)
    }
    // The themes take turns, and each takes the place that is farthest from what is there already, near the middle first.
    const taken=[],most=Math.ceil(want*(more?2:1)),order=Object.keys(themes),far=q=>Math.max(apart+10,Math.min(900,apart+10+Math.max(0,Math.hypot(q.x-cx,q.z-cz)-1500)*.09)*(more?.8:1))
    for(let idle=0,n=0;taken.length<most&&idle<order.length;n++){
      const theme=order[n%order.length];let best=null,score=-1
      for(const [m,q] of good.entries())if(q.theme===theme){
        const d=Math.min(9999,...taken.map(t=>gap(t,q)));if(d<Math.max(apart+10,far(q)))continue
        const s=q.w*(.6+.4*dice(m,n))/(1+Math.hypot(q.x-cx,q.z-cz)/(R*.45));if(s>score){score=s;best=q}
      }
      if(best){taken.push(best);idle=0}else idle++
    }
    for(const q of taken)out.push([q.x,q.z,q.theme,themes[q.theme],name])
    console.error(name,list.length,'→',good.length,'→',taken.length,JSON.stringify(taken.reduce((o,q)=>({...o,[q.theme]:(o[q.theme]||0)+1}),{})))
  }
  return out
}
// rooms: [[x,z,theme,[the kinds it has room for],town,{kind:[where its person stood]}]]. The best of them, as many as each
// town is to have. A trouble whose person stands by a wall or a car near a stop is left out, and so are photos beyond the
// foreign guests there are names for (helper-folk.js).
function write(rooms){
  const rows=[],PHOTOS=14;let photos=0
  rooms=rooms.map(r=>[r[0],r[1],r[2],r[3].filter(k=>!(r[5]?.[k]||[]).some(([x,z])=>stops.some(s=>gap(s,{x,z})<offStop)||stations.some(s=>gap(s,{x,z})<offStation))),r[4]])
  for(const [name,cx,cz,,want] of towns){
    const all=rooms.filter(r=>r[4]===name&&r[3].length>=2&&r[3].some(k=>/^(phone|cat|bags|push|cross|home|ladder)$/.test(k))),left=new Map(Object.keys(themes).map(t=>[t,all.filter(r=>r[2]===t)])),mine=[]
    while(mine.length<want&&[...left.values()].some(l=>l.length))for(const l of left.values())if(l.length&&mine.length<want)mine.push(l.shift())
    for(const r of mine)if(r[3].includes('photo')&&++photos>PHOTOS)r[3]=r[3].filter(k=>k!=='photo')
    rows.push(...mine.filter(r=>r[3].length>=2).sort((a,b)=>a[0]+a[1]*3-b[0]-b[1]*3));console.log(name,mine.length,'of',all.length)
  }
  writeFileSync(new URL('../public/helper-places.js',import.meta.url),`// B2258: where somebody may ask for help: [x, z, what is there, what they may ask for]. Made by tools/place-helpers.mjs from
// OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0) and tried in the game by dev/helpers-check.mjs --rooms.
export const rows=[
${rows.map(([x,z,t,k])=>'  '+JSON.stringify([x,z,t,k]).replace(/"/g,"'")).join(',\n')}
]
`)
}
