import {readFileSync} from 'node:fs'
import {heights,houses} from './land.mjs'

import {E,N,project,inverse} from '../public/projection.js'
export {E,N,project,inverse}
const seed=JSON.parse(readFileSync(new URL('./osm-tallinn.json',import.meta.url)))
const roads=seed.roads.map(r=>({line:r.line.map(project),width:7}))
// A small OSM extract keeps arrivals playable even when Overpass is busy.
const bundled=JSON.parse(readFileSync(new URL('./osm-stations.json',import.meta.url)))
const stations=Object.values(bundled.areas).map(area=>({
  ways:area.ways.map(([line,width,name])=>({line:line.map(project),width,name})),
  blocks:area.blocks.map(([line,h])=>({line:line.map(project),h}))
}))
const cache=new Map()
function once(key,fn){
  if(!cache.has(key)){
    if(cache.size>160)cache.delete(cache.keys().next().value)
    const result=Promise.resolve().then(fn).catch(()=>null)
    cache.set(key,result)
    result.then(v=>{if(!v)setTimeout(()=>cache.delete(key),60000).unref()})
  }
  return cache.get(key)
}
export async function get(url,timeout=9000){
  if(process.env.OFFLINE)throw Error('offline')
  const response=await fetch(url,{headers:{'User-Agent':'SuurTouksivargus/1.0 Tallinn map game'},signal:AbortSignal.timeout(timeout)})
  if(!response.ok)throw Error('upstream '+response.status)
  return response
}
let queue=Promise.resolve(),pending=0
function streets(i,j){
  const X=i*900,Z=j*900
  return once('osm'+[i,j],()=>{
    if(pending>=5)return null
    pending++
    queue=queue.catch(()=>{}).then(async()=>{
      const corners=[-480,480].flatMap(x=>[-480,480].map(z=>inverse(X+x,Z+z)))
      const lon=corners.map(p=>p[0]),lat=corners.map(p=>p[1])
      const box=[Math.min(...lat),Math.min(...lon),Math.max(...lat),Math.max(...lon)].join(',')
      const q='[out:json][timeout:18];(way[highway]('+box+');way[building]('+box+'););out geom;'
      const json=await (await get('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(q),24000)).json()
      const ways=[],blocks=[]
      for(const {tags,geometry} of json.elements){
        if(!geometry?.length||!tags)continue
        const line=geometry.map(p=>project([p.lon,p.lat]))
        if(tags.highway)ways.push({line,name:tags.name,bridge:!!tags.bridge&&tags.bridge!=='no',width:/foot|path|cycle|steps|pedestrian/.test(tags.highway)?2:tags.highway==='service'?4:7})
        else blocks.push({line,h:parseFloat(tags.height)||Number(tags['building:levels'])*3.2||10})
      }
      return {ways,blocks}
    })
    return queue.finally(()=>{pending--})
  })
}
export async function data(type,i,j){
  const span=type==='atlas'?1500:300
  const x=i*span,z=j*span
  if(x < -220000 || x>210000 || z< -40000 || z>220000)return null
  const bbox=[E+x-span/2,N-z-span/2,E+x+span/2,N-z+span/2]
  if(type==='photo'||type==='atlas')return once(type+[i,j],async()=>{
    const r=await get('https://kaart.maaamet.ee/wms/fotokaart?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=EESTIFOTO&STYLES=&SRS=EPSG:3301&FORMAT=image/jpeg&WIDTH=512&HEIGHT=512&BBOX='+bbox)
    const buf=Buffer.from(await r.arrayBuffer())
    return buf[0]===255&&buf[1]===216?buf:null
  })
  if(type==='houses')return houses(i,j,E,N,get)
  const near=({line})=>line.some(([u,v],k)=>{
    const [s,t]=line[k+1]||[u,v]
    return Math.max(u,s)>=x-150&&Math.min(u,s)<=x+150&&Math.max(v,t)>=z-150&&Math.min(v,t)<=z+150
  })
  if(type==='tile'){
    for(const area of stations){
      const [u,v]=area.ways[0].line[0]
      if(Math.abs(x-u)>1600||Math.abs(z-v)>1600)continue
      const ways=area.ways.filter(near)
      const blocks=area.blocks.filter(({line})=>Math.round(line[0][0]/300)===i&&Math.round(line[0][1]/300)===j)
      if(ways.length||blocks.length)return {ways,blocks}
    }
    return {ways:roads.filter(near)}
  }
  return once('l'+[i,j],async()=>{
    const [osm,grid]=await Promise.all([streets(Math.round(i/3),Math.round(j/3)),heights(bbox,get).catch(()=>null)])
    if(!osm&&grid)setTimeout(()=>cache.delete('l'+[i,j]),90000).unref()
    return osm||grid?{ways:osm?.ways.filter(near),blocks:osm?.blocks.filter(near),grid}:null
  })
}