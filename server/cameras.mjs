// B1695: the fixed speed cameras (server/speed-cameras.json, tools/fetch-cameras.mjs). A /tile carries those near it as
// tile.cameras [[index, x, z, km/h or 0, heading...]...], with room for the warning signs before them
// (public/speed-checks-rules.js), and the fines (server/fines.mjs) are checked against them.
import {readFileSync,existsSync} from 'node:fs'
import {project} from '../public/projection.js'
import {bearing,apart} from '../public/speed-checks-rules.js'
import {maxspeedOf} from './signs.mjs'

const file=new URL('./speed-cameras.json',import.meta.url)
const bundle=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{list:[]}
export const source=bundle._about||''
export const list=bundle.list
// The cameras whose place lies within reach m of tile i,j's square.
export function camerasAt(i,j,reach=160,cams=list){
  const out=[],r=150+reach
  cams.forEach((c,n)=>{if(Math.abs(c[0]-i*300)<=r&&Math.abs(c[1]-j*300)<=r)out.push([n,...c])})
  return out
}
// The Overpass elements as the file's list, sorted, so it comes out the same from the same map. A direction tag says where
// the camera looks: at the traffic that comes, so that goes the other way.
export function packCameras(elements){
  const cams=new Map(),at=q=>project([q.lon,q.lat])
  for(const e of elements)if(e.type==='node'&&e.tags?.highway==='speed_camera'&&!cams.has(e.id)){
    const [x,z]=at(e),d=/^\d{1,3}(\.\d+)?$/.exec(String(e.tags.direction??''))
    cams.set(e.id,{x,z,kmh:maxspeedOf(e.tags.maxspeed)||0,own:d?(+d[0]+180)%360:null,heads:[]})
  }
  const loose=[]
  for(const r of elements){
    if(r.type!=='relation')continue
    const of=role=>r.members.filter(m=>m.role===role&&m.type==='node'&&Number.isFinite(m.lat)),from=of('from')[0],to=of('to')[0],device=of('device')
    if(!from)continue
    const [fx,fz]=at(from)
    for(const m of device){const c=cams.get(m.ref),[x,z]=at(m);if(c)add(c,bearing(x-fx,z-fz))}
    if(!device.length&&to){const [x,z]=at(to);loose.push([x,z,bearing(x-fx,z-fz)])}
  }
  // A relation without its device: the camera within 60 m of its end that no other relation names.
  const free=[...cams.values()].filter(c=>!c.heads.length)
  for(const [x,z,h] of loose){
    const c=free.map(c=>[Math.hypot(c.x-x,c.z-z),c]).filter(([d])=>d<60).sort((a,b)=>a[0]-b[0])[0]?.[1]
    if(c)add(c,h)
  }
  const r1=n=>Math.round(n*10)/10
  return [...cams.values()].map(c=>[r1(c.x),r1(c.z),c.kmh,...(c.heads.length?c.heads:c.own!=null?[c.own]:[]).map(Math.round)])
    .sort((a,b)=>a[0]-b[0]||a[1]-b[1])
}
// A direction once: two relations a few degrees apart say the same.
function add(c,h){if(!c.heads.some(k=>apart(k,h)<60))c.heads.push(h)}
