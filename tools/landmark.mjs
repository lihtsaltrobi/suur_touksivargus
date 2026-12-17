// B1414: drafts a server/landmarks.json entry for a big building. The outline and the entrance nodes come
// from the OSM way, the raised roof levels from the LoD2 steps a running server hands out (/houses), car
// parks from the amenity=parking ways given with their parking aisles. Colours, glass, signs and docks
// are then written by hand. node tools/landmark.mjs 26866303 [--parking 50097475,831643436] [--server http://127.0.0.1:8090]
import {project} from '../public/projection.js'
import {within} from '../public/roadway.js'

const argv=process.argv.slice(2),opt=k=>{const i=argv.indexOf('--'+k);return i<0?null:argv.splice(i,2)[1]}
const server=opt('server')||'http://127.0.0.1:8090',lots=(opt('parking')||'').split(',').filter(Boolean).map(Number),id=+argv[0]
const api='https://api.openstreetmap.org/api/0.6/',get=async u=>(await fetch(api+u,{headers:{'User-Agent':'touks-tools'}})).json()
const r1=v=>Math.round(v*10)/10,P=n=>project([n.lon,n.lat]).map(r1)
// Douglas-Peucker on a closed ring, so a curve of short OSM edges becomes a few walls.
function simplify(pts,tol){
  if(pts.length<3)return pts
  const [a,b]=[pts[0],pts.at(-1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1
  let far=0,d=tol
  for(let k=1;k<pts.length-1;k++){const e=Math.abs((pts[k][0]-a[0])*dz-(pts[k][1]-a[1])*dx)/len;if(e>d){d=e;far=k}}
  return far?[...simplify(pts.slice(0,far+1),tol).slice(0,-1),...simplify(pts.slice(far),tol)]:[a,b]
}
const ring=(l,tol=.6)=>{const half=Math.floor(l.length/2);return [...simplify(l.slice(0,half+1),tol).slice(0,-1),...simplify(l.slice(half),tol)]}

const full=await get('way/'+id+'/full.json'),nodes=new Map(full.elements.filter(e=>e.type==='node').map(e=>[e.id,e]))
const way=full.elements.find(e=>e.type==='way'),outline=ring(way.nodes.map(n=>P(nodes.get(n))))
const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]),box=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]
const entrances=way.nodes.map(n=>nodes.get(n)).filter(n=>n.tags?.entrance).map(n=>({at:P(n),main:n.tags.entrance==='main'}))
// The LoD2 steps whose middle is inside the outline: the biggest is the main roof, higher ones are parts.
const blocks=[]
for(let i=Math.round(box[0]/300);i<=Math.round(box[1]/300);i++)for(let j=Math.round(box[2]/300);j<=Math.round(box[3]/300);j++){
  const r=await fetch(server+'/houses/'+i+'/'+j).catch(()=>null)
  if(r?.ok)blocks.push(...await r.json())
}
const area=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2)
const mid=l=>[0,1].map(k=>(Math.min(...l.map(p=>p[k]))+Math.max(...l.map(p=>p[k])))/2)
const mine=blocks.filter(b=>within(outline,...mid(b.line))).sort((a,b)=>area(b.line)-area(a.line))
const h=mine[0]?.h??+(way.tags.height||12)
const parts=mine.filter(b=>b.h>h+1.5).map(b=>({h:b.h,line:ring(b.line,1)}))
// Car parks: the lot and the aisles that run inside it.
const parking=[]
for(const lot of lots){
  const f=await get('way/'+lot+'/full.json'),n=new Map(f.elements.filter(e=>e.type==='node').map(e=>[e.id,e]))
  const w=f.elements.find(e=>e.type==='way'),line=ring(w.nodes.map(k=>P(n.get(k))))
  const ll=w.nodes.map(k=>n.get(k)),bbox=[Math.min(...ll.map(q=>q.lon)),Math.min(...ll.map(q=>q.lat)),Math.max(...ll.map(q=>q.lon)),Math.max(...ll.map(q=>q.lat))]
  const m=await get('map.json?bbox='+bbox.join(',')),mn=new Map(m.elements.filter(e=>e.type==='node').map(e=>[e.id,e]))
  const aisles=m.elements.filter(e=>e.type==='way'&&e.tags?.service==='parking_aisle').map(e=>e.nodes.filter(k=>mn.has(k)).map(k=>P(mn.get(k))))
    .filter(a=>a.length>1&&a.filter(p=>within(line,...p)).length*2>=a.length).map(a=>simplify(a,.5))
  parking.push({line,aisles,...w.tags.parking==='rooftop'&&{roof:true}})
}
console.log(JSON.stringify({['osm:way/'+id]:{name:way.tags.name,kind:way.tags.shop||way.tags.building,h,outline,parts,entrances,parking}}))
