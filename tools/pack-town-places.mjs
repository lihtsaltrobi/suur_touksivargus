// B1607: the shops, eateries and other named places of a town centre that neither the Maa-amet registry
// (server/places.json.gz) nor the station file (server/stations.json.gz) has, from OSM shop/amenity/tourism within
// a radius, written to server/town-places.json.gz. The server shows every business under a made-up name
// (server/parody.mjs, invent). Shares the Overpass cache of tools/stations.mjs in .test/stations/.
// Usage: node tools/pack-town-places.mjs
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {overpass,stationPlaces} from './stations.mjs'

// Town centres: the middle (lon, lat) and how far out in metres.
const towns=[{name:'Tartu',lon:26.7224,lat:58.3802,r:1000}],perHouse=3,perTile=45
const read=name=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+name,import.meta.url))))
const cache=new URL('../.test/stations/',import.meta.url)
const registry=[...read('places.json.gz'),...read('stations.json.gz').places]
const out={source:'© OpenStreetMap contributors, ODbL 1.0, '+new Date().toISOString().slice(0,10),places:[]}
for(const t of towns){
  mkdirSync(cache,{recursive:true})
  const file=new URL('town-'+t.name+'-'+t.r+'.json',cache)
  let json
  if(existsSync(file))json=JSON.parse(readFileSync(file,'utf8'))
  else{
    const a='(around:'+t.r+','+t.lat+','+t.lon+')'
    json=await overpass('[out:json][timeout:90];(nwr[shop]'+a+';nwr[amenity~"^(school|kindergarten|college|place_of_worship|post_office|library|cafe|restaurant|fast_food|pub|bar|pharmacy|townhall|bank)$"]'+a+
      ';nwr[tourism~"^(museum|hotel|guest_house|hostel)$"]'+a+';);out center tags;')
    writeFileSync(file,JSON.stringify(json))
  }
  // Not too many doors on one house (a mall's shops are mapped on one spot) or in one tile, as busy as Tallinn's centre.
  const list=[],key=q=>Math.round(q.x/300)+','+Math.round(q.z/300),count=new Map()
  for(const q of registry)count.set(key(q),(count.get(key(q))||0)+1)
  for(const q of stationPlaces(json,[...registry,...out.places])){
    if(list.filter(o=>Math.hypot(o.x-q.x,o.z-q.z)<15).length>=perHouse||(count.get(key(q))||0)>=perTile)continue
    list.push(q);count.set(key(q),(count.get(key(q))||0)+1)
  }
  out.places.push(...list)
  console.log(t.name,list.length+' places')
}
writeFileSync(new URL('../server/town-places.json.gz',import.meta.url),gzipSync(JSON.stringify(out)))
