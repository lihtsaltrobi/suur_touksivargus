// B908: what arrivals need from OSM around each rail stop, written to server/stations.json.gz:
// the mapped platform length, the station house footprint and named POIs (shops, school, church,
// post, library, cafés...) that the Maa-amet places lack. Shares the Overpass cache of
// tools/check-stations.mjs in .test/stations/. Usage: node tools/pack-stations.mjs
// Footprints the bundled extract lacks (multipolygon buildings, newer edits) go in as well.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync,inflateRawSync} from 'node:zlib'
import {stops} from '../public/rail.js'
import {inverse} from '../public/projection.js'
import {osmAround,osmBuildings,compare,stationHouse,platformLength,stationPlaces} from './stations.mjs'

const registry=JSON.parse(gunzipSync(readFileSync(new URL('../server/places.json.gz',import.meta.url))))
const {index}=JSON.parse(readFileSync(new URL('../server/cities.json',import.meta.url)))
const bin=readFileSync(new URL('../server/cities.bin',import.meta.url))
// The bundled blocks alone, not what server/geo.mjs adds from this file.
const bundled=(i,j)=>{const e=index[i+','+j];return e?JSON.parse(inflateRawSync(bin.subarray(e[0],e[0]+e[1]))).blocks:[]}
const height=t=>{const h=parseFloat(t.height)||parseFloat(t['building:levels'])*3.2||6.4;return Math.round(Math.max(2,Math.min(h,70))*10)/10}
const out={source:'© OpenStreetMap contributors, ODbL 1.0, '+new Date().toISOString().slice(0,10),stations:{},places:[],blocks:{}}
for(const stop of stops){
  if(stop.name==='Tallinn')continue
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
  for(const q of stationPlaces(json,[...registry,...out.places]))out.places.push(q)
  console.log(stop.name,out.stations[stop.name].platform+' m platform',house?'house '+house.id:'no house',missing.length+' footprints added,',out.places.length+' places so far')
}
writeFileSync(new URL('../server/stations.json.gz',import.meta.url),gzipSync(JSON.stringify(out)))
