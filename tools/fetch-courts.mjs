// B1522 (andres #20759, #22324): the outdoor basketball courts of the small places, from OpenStreetMap
// (leisure=pitch with sport=basketball; © OpenStreetMap contributors, ODbL 1.0). Writes public/court-places.js, the
// list by which court-music.js plays its song. Left out: Tallinn, courts indoors and those marked private or closed.
// Run by hand: node tools/fetch-courts.mjs
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {project} from '../public/projection.js'

// Two hoops drawn as two pitches, or a court beside a court, are one place to hear the song (metres).
export const together=40
export const open=t=>t.indoor!=='yes'&&t.covered!=='yes'&&!['private','no'].includes(t.access)
// The courts of an Overpass answer as whole game metres, sorted, those of `skip` (a set of ids) left out.
export function places(elements,skip=new Set()){
  const out=[]
  for(const e of [...elements].sort((a,b)=>a.id-b.id)){
    const p=e.center||e
    if(!open(e.tags||{})||skip.has(e.type+e.id)||!Number.isFinite(p.lon))continue
    const [x,z]=project([p.lon,p.lat]).map(Math.round)
    if(!out.some(o=>Math.hypot(o[0]-x,o[1]-z)<together))out.push([x,z])
  }
  return out.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
}
async function ask(area){
  const {overpassHosts}=await import('../server/geo.mjs')
  const data='[out:json][timeout:60];area'+area+'->.a;nwr[leisure=pitch][sport~"(^|;)basketball(;|$)"](area.a);out center tags;'
  for(let n=0;n<6;n++){
    const r=await fetch(overpassHosts[n%overpassHosts.length],{method:'POST',body:new URLSearchParams({data}),
      headers:{'User-Agent':'map-build-script/1.0'},signal:AbortSignal.timeout(30000)}).catch(()=>null)
    const json=r?.ok&&await r.json().catch(()=>null)
    if(json?.elements?.length)return json
  }
  throw Error('Overpass unavailable')
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const all=await ask('["ISO3166-1"="EE"][admin_level=2]'),city=await ask('[name="Tallinn"][boundary=administrative]')
  const list=places(all.elements,new Set(city.elements.map(e=>e.type+e.id))),lines=[]
  for(let i=0;i<list.length;i+=10)lines.push('  '+list.slice(i,i+10).map(p=>p.join(',')).join(', '))
  writeFileSync(new URL('../public/court-places.js',import.meta.url),
    '// B1522: made by tools/fetch-courts.mjs, not by hand. Outdoor basketball courts outside Tallinn, x,z after x,z in\n'+
    '// game metres. © OpenStreetMap contributors, ODbL 1.0, '+all.osm3s.timestamp_osm_base.slice(0,10)+'.\n'+
    'export const places=[\n'+lines.join(',\n')+'\n]\n')
  console.log(all.elements.length+' in Estonia, '+city.elements.length+' in Tallinn, '+list.length+' kept')
}
