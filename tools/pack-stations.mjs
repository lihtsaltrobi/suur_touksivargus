// B908: what arrivals need from OSM around each rail stop, written to server/stations.json.gz:
// the mapped platform length, the station house footprint and named POIs (shops, school, church,
// post, library, cafés...) that the Maa-amet places lack. Shares the Overpass cache of
// tools/check-stations.mjs in .test/stations/. Usage: node tools/pack-stations.mjs
// Footprints the bundled extract lacks (multipolygon buildings, newer edits) go in as well.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync,inflateRawSync} from 'node:zlib'
import {stops} from '../public/rail.js'
import {inverse} from '../public/projection.js'
import {storeys as height} from '../public/storeys.js'
import {osmAround,osmBuildings,compare,stationHouse,platformLength,stationPlaces,heightFixes} from './stations.mjs'

const registry=JSON.parse(gunzipSync(readFileSync(new URL('../server/places.json.gz',import.meta.url))))
const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url)))
const bin=readFileSync(new URL('../server/cities.bin',import.meta.url))
// The bundled blocks alone, not what server/geo.mjs adds from this file.
const bundled=(i,j)=>{const e=index[i+','+j];return e?JSON.parse(inflateRawSync(bin.subarray(e[0],e[0]+e[1]))).blocks:[]}
// B1431: node tools/pack-stations.mjs Jõgeva [...] packs only the named stations into the existing file.
const only=process.argv.slice(2),file=new URL('../server/stations.json.gz',import.meta.url)
const old=only.length?JSON.parse(gunzipSync(readFileSync(file))):null
const out={source:'© OpenStreetMap contributors, ODbL 1.0, '+new Date().toISOString().slice(0,10),stations:{},places:[],blocks:{},heights:{}}
if(old){
  // Keep every other station as it was: its entry, its places and the tiles round its stop.
  const tiles=new Set(),near=(key,s)=>{const [i,j]=key.split(',').map(Number),[I,J]=s.tile.split(',').map(Number);return Math.abs(i-I)<=3&&Math.abs(j-J)<=3}
  for(const name of only)if(old.stations[name])tiles.add(old.stations[name].tile)
  const mine=key=>[...tiles].some(tile=>near(key,{tile}))
  Object.assign(out,{stations:{...old.stations},places:old.places.filter(q=>![...tiles].some(tile=>near(Math.round(q.x/300)+','+Math.round(q.z/300),{tile}))),
    blocks:Object.fromEntries(Object.entries(old.blocks||{}).filter(([k])=>!mine(k))),heights:Object.fromEntries(Object.entries(old.heights||{}).filter(([k])=>!mine(k)))})
}
for(const stop of stops){
  if(stop.name==='Tallinn'||only.length&&!only.includes(stop.name))continue
  const [lon,lat]=inverse(stop.x,stop.z)
  const json=await osmAround(stop.name,lon.toFixed(6),lat.toFixed(6))
  const house=stationHouse(json,stop)
  out.stations[stop.name]={tile:Math.round(stop.x/300)+','+Math.round(stop.z/300),platform:platformLength(json,stop),house:house&&{line:house.line.map(p=>p.map(v=>Math.round(v*10)/10)),name:house.tags.name||''}}
  const I=Math.round(stop.x/300),J=Math.round(stop.z/300),game=[]
  for(let i=I-3;i<=I+3;i++)for(let j=J-3;j<=J+3;j++)game.push(...bundled(i,j))
  const missing=compare(game,osmBuildings(json),stop,600).missingList
  for(const b of missing){
    const line=b.line.map(p=>p.map(v=>Math.round(v*10)/10)),key=Math.round(line[0][0]/300)+','+Math.round(line[0][1]/300)
    ;(out.blocks[key]||=[]).push({line,h:height(b.tags)})
  }
  // B1431: a bundled block whose OSM height was a typo (a 25 m shed) gets the sane one, matched by its centroid.
  const fixes=heightFixes(game,osmBuildings(json),stop)
  for(const f of fixes)(out.heights[Math.round(f[0]/300)+','+Math.round(f[1]/300)]||=[]).push(f)
  for(const q of stationPlaces(json,[...registry,...out.places]))out.places.push(q)
  console.log(stop.name,out.stations[stop.name].platform+' m platform',house?'house '+house.id:'no house',missing.length+' footprints added,',fixes.length+' heights fixed,',out.places.length+' places so far')
}
writeFileSync(file,gzipSync(JSON.stringify(out)))
