// B1727: public/weather-station-list.js from the Keskkonnaagentuur (Estonian Environment Agency) WFS: its monitoring
// stations with a meteorological programme (eelis:kr_sj_metero_hydro_seire, prog_keht has "Meteoroloogiline seire").
// node tools/pack-weather-stations.mjs [saved.json]   (without a file it asks the WFS itself)
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export const source='https://gsavalik.envir.ee/geoserver/eelis/ows?service=WFS&version=2.0.0&request=GetFeature'+
  '&typeNames=eelis:kr_sj_metero_hydro_seire&outputFormat=application/json&srsName=EPSG:4326'
// The place of a station's name, without the agency's kind (RJ coast, MJ weather, SMJ precipitation station …) or note.
export const placeOf=name=>String(name).replace(/\s*\((Meteo|Hüdro)\)\s*$/,'').replace(/\s+(mineraalväljak)$/,'')
  .replace(/(\s+[IVX]+)?\s+(RJ|MJ|SMJ|MHJ|HJ|SJ|JJ|AJ|AMP)$/,'').replace(/\s+radar$/,'').trim()
// Stations of one place, or nearer than this (degrees, about 1 km), are one station in the game: the first of them.
const near=.012
export function pack(geojson){
  const out=[]
  for(const f of geojson.features||[]){
    const q=f.properties||{},[lon,lat]=f.geometry?.coordinates||[]
    if(!/Meteoroloogiline seire/.test(q.prog_keht||'')||!Number.isFinite(lon)||!Number.isFinite(lat))continue
    const place=placeOf(q.nimi)
    if(!place||out.some(o=>o[0]===place||Math.abs(o[1]-lon)<near*2&&Math.abs(o[2]-lat)<near))continue
    out.push([place,+lon.toFixed(5),+lat.toFixed(5)])
  }
  return out.sort((a,b)=>a[0].localeCompare(b[0],'et'))
}
export function write(list,date=new Date().toISOString().slice(0,10)){
  return '// B1727: the weather stations of Keskkonnaagentuur (its WFS, tools/pack-weather-stations.mjs, '+date+'):\n'+
    '// [place, longitude, latitude]. Generated; do not edit by hand.\n'+
    'export const stationList=[\n'+list.map(r=>'  '+JSON.stringify(r)).join(',\n')+'\n]\n'
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const file=process.argv[2]
  const data=file?JSON.parse(readFileSync(file,'utf8')):await (await fetch(source)).json()
  const list=pack(data)
  writeFileSync(new URL('../public/weather-station-list.js',import.meta.url),write(list))
  console.log(list.length+' stations')
}
