// B2175: puts the tram tracks of OSM into server/transit.json.gz, all of the streets', loops' and sidings', and lays the
// timetable's tram lines onto them (tram-lay.mjs). Every tram still reaches and leaves every stop at the second it did: what a leg
// became longer or shorter goes into the wait before it (server/transit-plan.json).
//   node tools/lay-trams.mjs [ways.json]     Overpass's answer to QUERY; without a file it is asked for
// tools/fetch-transit.mjs does the same with fresh data. Told once more, it changes nothing: it starts from the lines as they lie.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {project} from '../public/projection.js'
import {route,timetable,unpack} from '../public/transit.js'
import {lay,network,packTenths,streetTracks} from './tram-lay.mjs'

export const QUERY='[out:json][timeout:180];way[railway=tram](59.30,24.40,59.60,25.10);out geom;'
export const tramNetwork=json=>network(streetTracks(json.elements.filter(e=>e.type==='way'&&e.nodes&&e.geometry).map(w=>({id:w.id,nodes:w.nodes,tags:w.tags||{},oneway:w.tags?.oneway==='yes',line:w.geometry.map(p=>project([p.lon,p.lat]))}))))
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const json=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):await (await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:QUERY}),headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'}})).json()
  const file=new URL('../server/transit.json.gz',import.meta.url),planFile=new URL('../server/transit-plan.json',import.meta.url)
  const data=JSON.parse(gunzipSync(readFileSync(file))),plan=JSON.parse(readFileSync(planFile)),{tracks,edges}=tramNetwork(json)
  data.tracks=tracks.map(packTenths)
  data.routes=data.routes.map(raw=>{
    if(raw[0]!==4)return raw
    const own=plan.lines[raw.slice(0,3).join('|')],was=route([...raw.slice(0,5),own]),{line,stops,off}=lay(was.line,was.stops,edges),next=[...raw.slice(0,3),packTenths(line),stops,...raw.slice(5)]
    const now=route([...next.slice(0,5),own]),old=timetable(was).legs,fresh=timetable(now).legs
    own.waits=own.waits.map((w,i)=>Math.round((w+old[i].T-fresh[i].T)*100)/100)
    console.log(raw[1],raw[2],'moved up to',off.toFixed(1),'m, length',was.length.toFixed(0),'→',now.length.toFixed(0),'shortest wait',Math.min(...own.waits))
    return next
  })
  writeFileSync(file,gzipSync(JSON.stringify(data),{level:9}));writeFileSync(planFile,JSON.stringify(plan)+'\n')
  console.log(tracks.length,'tracks')
}
