// B1695: Estonia's fixed speed cameras from OpenStreetMap: every highway=speed_camera node, with the direction it
// measures from its enforcement=maxspeed relations (from → device, or from → to where the relation names no device) or its
// own direction tag. © OpenStreetMap contributors, ODbL 1.0, via the Overpass API.
// node tools/fetch-cameras.mjs [overpass.json] writes server/speed-cameras.json: list, [x, z, km/h or 0, heading...] with
// the headings (compass degrees) of the traffic measured, none where the map does not say. A named file that does not
// exist yet keeps the Overpass answer, so a rerun needs no new query.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {packCameras} from '../server/cameras.mjs'
import {inTallinn} from '../public/chores-rules.js'

const query='[out:json][timeout:180];area["ISO3166-1"="EE"][admin_level=2]->.a;(node(area.a)[highway=speed_camera];'+
  'relation(area.a)[type=enforcement][enforcement=maxspeed];)->.c;.c out geom;node(r.c:"device");out;'
const saved=process.argv[2]
let elements
if(saved&&existsSync(saved))elements=JSON.parse(readFileSync(saved,'utf8')).elements
else{
  for(let wait=10;;wait*=2){
    try{
      const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),headers:{'User-Agent':'MapGameBuild/1.0'},signal:AbortSignal.timeout(200000)})
      if(r.ok){elements=(await r.json()).elements;break}
      console.warn(r.status)
    }catch(e){console.warn(e.message)}
    if(wait>160)throw Error('Overpass unavailable')
    await new Promise(r=>setTimeout(r,wait*1000))
  }
  if(saved)writeFileSync(saved,JSON.stringify({elements}))
}
const list=packCameras(elements)
const about='B1695: the fixed speed cameras of Estonia as [x, z, km/h or 0, heading of the traffic measured...], © OpenStreetMap contributors, ODbL 1.0, via Overpass, '+new Date().toISOString().slice(0,10)+'. tools/fetch-cameras.mjs makes it.'
writeFileSync(new URL('../server/speed-cameras.json',import.meta.url),'{"_about":'+JSON.stringify(about)+',"list":[\n'+list.map(c=>JSON.stringify(c)).join(',\n')+'\n]}\n')
console.log(list.length,'cameras,',list.filter(c=>inTallinn(c[0],c[1])).length,'in Tallinn,',list.filter(c=>c.length>3).length,'with a direction,',list.filter(c=>c.length>4).length,'of them both ways,',list.filter(c=>c[2]).length,'with a limit')
