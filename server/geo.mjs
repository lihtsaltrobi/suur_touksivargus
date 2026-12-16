import {readFileSync} from 'node:fs'
import {heights,houses} from './land.mjs'

// EPSG:3301 Lambert conformal conic on GRS80. World +Z points south.
const rad=Math.PI/180, e=Math.sqrt(0.0066943800229)
const t=p=>Math.tan(Math.PI/4-p/2)*((1+e*Math.sin(p))/(1-e*Math.sin(p)))**(e/2)
const m=p=>Math.cos(p)/Math.sqrt(1-(e*Math.sin(p))**2)
const a=59+20/60,b=58
const n=Math.log(m(a*rad)/m(b*rad))/Math.log(t(a*rad)/t(b*rad))
const F=6378137*m(a*rad)/(n*t(a*rad)**n), r0=F*t(57.51755393055556*rad)**n
function est(lon,lat){
  const u=n*(lon-24)*rad,r=F*t(lat*rad)**n
  return [500000+r*Math.sin(u),6375000+r0-r*Math.cos(u)]
}
export const [E,N]=est(24.734286,59.43847)
export const project=([lon,lat])=>{const [x,y]=est(lon,lat);return [+(x-E).toFixed(2),+(N-y).toFixed(2)]}
export function inverse(x,z){
  const dx=x+E-500000,dy=r0+6375000-N+z
  const q=(Math.hypot(dx,dy)/F)**(1/n)
  let p=Math.PI/2-2*Math.atan(q)
  for(let i=0;i<5;i++)p=Math.PI/2-2*Math.atan(q*((1-e*Math.sin(p))/(1+e*Math.sin(p)))**(e/2))
  return [24+Math.atan2(dx,dy)/n/rad,p/rad]
}
const seed=JSON.parse(readFileSync(new URL('./osm-tallinn.json',import.meta.url)))
const roads=seed.roads.map(r=>({line:r.line.map(project),width:7}))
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
        if(tags.highway)ways.push({line,name:tags.name,width:/foot|path|cycle|steps|pedestrian/.test(tags.highway)?2:tags.highway==='service'?4:7})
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
  if(x < -220000 || x>165000 || z< -40000 || z>220000)return null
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
  if(type==='tile')return {ways:roads.filter(near)}
  return once('l'+[i,j],async()=>{
    const [osm,grid]=await Promise.all([streets(Math.round(i/3),Math.round(j/3)),heights(bbox,get).catch(()=>null)])
    if(!osm&&grid)setTimeout(()=>cache.delete('l'+[i,j]),90000).unref()
    return osm||grid?{ways:osm?.ways.filter(near),blocks:osm?.blocks.filter(near),grid}:null
  })
}