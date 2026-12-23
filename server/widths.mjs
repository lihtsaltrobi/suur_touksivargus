// Real carriageway widths from ETAK road axes, laid onto the OSM streets.
// OSM gives a width by road class only, so Toompuiestee and a side street
// were both 7 m. Geometry, names and paths stay OSM: the two agree to about
// half a metre on main streets and OSM maps far more service roads and paths
// (docs/roads-etak.md). Streets only get wider, never narrower, because the
// game's road classes (car traffic, pavements) hang on the OSM width.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {rings} from '../public/parking.js'

export function load(buffer){
  const {source,roads,tiles}=JSON.parse(gunzipSync(buffer))
  const lines=roads.map(([w,...flat])=>{
    const line=[];let x=0,z=0
    for(let i=0;i<flat.length;i+=2)line.push([(x+=flat[i])/10,(z+=flat[i+1])/10])
    return {width:w,line}
  })
  return {source,at:key=>(tiles[key]||[]).map(i=>lines[i])}
}
const bundle=load(readFileSync(new URL('./widths.json.gz',import.meta.url)))
export const source=bundle.source

function along(line,step){
  const out=[]
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],len=Math.hypot(c-a,d-b),n=Math.ceil(len/step)
    for(let i=0;i<n;i++)out.push([a+(c-a)*(i+.5)/n,b+(d-b)*(i+.5)/n,(c-a)/len,(d-b)/len])
  }
  return out
}
// Distance and width of the nearest line running parallel to (dx,dz) beside
// a point, within reach. Only lines level with the point count, so a street
// carrying on past a junction is not its own neighbour.
function beside(lines,x,z,dx,dz,reach){
  let best=reach,w=0
  for(const {width,line} of lines)for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],ux=line[k][0]-a,uz=line[k][1]-b,len=Math.hypot(ux,uz)
    if(!len||Math.abs(ux*dx+uz*dz)/len<.94)continue
    const t=((x-a)*ux+(z-b)*uz)/len/len
    if(t<0||t>1)continue
    const d=Math.abs((x-a)*uz-(z-b)*ux)/len
    if(d<best){best=d;w=width}
  }
  return [best,w]
}
// Streets of 5.5 m or more take the median ETAK width along them when most
// of the way lies within 3 m of an ETAK axis and that is at least a metre
// wider, up to 18 m. A road never grows into a parallel one beside it: OSM
// often maps the two carriageways of Toompuiestee as two ways where ETAK has
// one 15 m axis. Roundabouts keep their mapped width: ETAK gives the Tulika
// ring 12 m where the photo shows about 5 m.
// mine: only these of them are widened (B1927).
export function widen(ways,at=bundle.at,mine=ways){
  const loops=rings(ways),cells=new Map(),cell=(x,z)=>Math.floor(x/20)+','+Math.floor(z/20)
  for(const way of ways){
    if(way.width<4)continue
    for(const [x,z] of along(way.line,10)){const key=cell(x,z);if(!cells.has(key))cells.set(key,new Set());cells.get(key).add(way)}
  }
  const wider=new Map()
  for(const way of mine){
    if(way.width<5.5||way.line.length<2)continue
    if(loops.some(r=>way.line.every(([x,z])=>Math.abs(Math.hypot(x-r.x,z-r.z)-r.r)<Math.max(3,r.r*.3))))continue
    const points=along(way.line,5),found=[],room=[]
    for(const [x,z,dx,dz] of points){
      const [,w]=beside(at(Math.round(x/300)+','+Math.round(z/300)),x,z,dx,dz,3)
      if(w)found.push(w)
      const near=new Set()
      for(const u of [-20,0,20])for(const v of [-20,0,20])for(const o of cells.get(cell(x+u,z+v))||[])if(o!==way)near.add(o)
      const [d,o]=beside(near,x,z,dx,dz,20)
      room.push(o?2*d-o:Infinity)
    }
    if(found.length<points.length/2)continue
    found.sort((a,b)=>a-b);room.sort((a,b)=>a-b)
    const w=Math.floor(Math.min(18,found[found.length>>1],room[Math.floor(room.length*.2)]))
    if(w>=way.width+1)wider.set(way,w)
  }
  for(const [way,w] of wider)way.width=w
  return ways
}
