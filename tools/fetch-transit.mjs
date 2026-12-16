// Tallinn bus, trolleybus and tram routes and stops from OpenStreetMap, fetched once at build time.
// node tools/fetch-transit.mjs [overpass.json] writes server/transit.json.gz. Without a file it asks Overpass.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project} from '../public/projection.js'

const box='59.35,24.55,59.51,24.97'
const query='[out:json][timeout:180];(relation[type=route][route~"^(bus|trolleybus|tram)$"]('+box+'););out geom;'+
  '(node[highway=bus_stop]('+box+');node[railway=tram_stop]('+box+');node[public_transport=platform]('+box+'););out;'
const json=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):
  await (await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),headers:{'User-Agent':'SuurTouksivargus/1.0 map game build'}})).json()
const modes={bus:1,trolleybus:2,tram:4}
const rels=json.elements.filter(e=>e.type==='relation'&&e.tags.network==='Tallinna Transport'&&modes[e.tags.route])
const nodes=new Map(json.elements.filter(e=>e.type==='node').map(n=>[n.id,n]))
const pt=p=>project([p.lon,p.lat])
// Douglas-Peucker in metres, then integer metres as deltas: x0,z0,dx1,dz1...
function simplify(line,tol=.7){
  if(line.length<3)return line
  const [a,b]=[line[0],line.at(-1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1
  let worst=0,at=0
  for(let i=1;i<line.length-1;i++){
    const d=len>.01?Math.abs((line[i][0]-a[0])*dz-(line[i][1]-a[1])*dx)/len:Math.hypot(line[i][0]-a[0],line[i][1]-a[1])
    if(d>worst){worst=d;at=i}
  }
  return worst<tol?[a,b]:[...simplify(line.slice(0,at+1),tol).slice(0,-1),...simplify(line.slice(at),tol)]
}
function pack(line){
  const out=[];let x=0,z=0
  for(const [u,v] of simplify(line)){
    const X=Math.round(u),Z=Math.round(v)
    if(out.length&&X===x&&Z===z)continue
    out.push(X-x,Z-z);x=X;z=Z
  }
  return out
}
// Chain the member ways end to end, turning each one to meet the previous.
// A gap in a broken relation starts a new piece.
function chain(ways){
  const pieces=[]
  let line=[]
  for(let k=0;k<ways.length;k++){
    let w=ways[k]
    if(line.length){
      const last=line.at(-1)
      if(Math.min(...[w[0],w.at(-1)].map(q=>Math.hypot(q[0]-last[0],q[1]-last[1])))>30){pieces.push(line);line=[]}
    }
    if(!line.length){
      const next=ways[k+1],end=p=>next&&Math.min(...[next[0],next.at(-1)].map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])))
      if(next&&end(w[0])<end(w.at(-1)))w=[...w].reverse()
      line.push(...w);continue
    }
    const last=line.at(-1),d=p=>Math.hypot(p[0]-last[0],p[1]-last[1])
    if(d(w.at(-1))<d(w[0]))w=[...w].reverse()
    line.push(...(d(w[0])<.5?w.slice(1):w))
  }
  return [...pieces,line]
}
// Distance along a polyline of its nearest point to p.
function along(line,p){
  let best=Infinity,at=0,run=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,len=Math.hypot(dx,dz)
    const f=Math.max(0,Math.min(1,((p[0]-a)*dx+(p[1]-b)*dz)/(len*len||1)))
    const d=Math.hypot(p[0]-a-dx*f,p[1]-b-dz*f)
    if(d<best){best=d;at=run+f*len}
    run+=len
  }
  return [at,best]
}
const served=new Map(),tracks=new Map(),routes=[]
for(const r of rels){
  const mode=modes[r.tags.route]
  const ways=r.members.filter(m=>m.type==='way'&&!/platform/.test(m.role)&&m.geometry?.length>1&&m.geometry.every(Boolean))
  if(!ways.length)continue
  if(mode===4)for(const m of ways)tracks.set(m.ref,m.geometry.map(pt))
  for(const piece of chain(ways.map(m=>m.geometry.map(pt)))){
    // Measure stops on the packed line the game follows.
    const flat=pack(piece),line=[];let x=0,z=0,length=0
    for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]])
    for(let i=1;i<line.length;i++)length+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1])
    if(length<300)continue
    const stops=[]
    for(const m of r.members)if(m.type==='node'&&/^(stop|platform)/.test(m.role)){
      const n=nodes.get(m.ref)||m
      if(/platform/.test(m.role))served.set(m.ref,(served.get(m.ref)||0)|mode)
      if(n.lat==null)continue
      const [d,off]=along(line,pt(n))
      if(off<(/platform/.test(m.role)?30:8))stops.push(Math.round(d))
    }
    // A stop position and its platform give the same stop. Keep one per 25 m.
    stops.sort((a,b)=>a-b)
    const kept=stops.filter((d,i)=>!i||d-stops[i-1]>25).filter(d=>d>5)
    routes.push([mode,r.tags.ref||'',(r.tags.to||'').slice(0,24),flat,kept])
  }
}
const stops=[]
for(const n of nodes.values()){
  const t=n.tags||{},name=(t.name||'').slice(0,28)
  if(!name)continue
  const platform=t.public_transport==='platform'||t.highway==='bus_stop'
  if(!platform&&t.railway!=='tram_stop')continue
  let mode=served.get(n.id)||(t.trolleybus==='yes'?2:0)|(t.tram==='yes'||t.railway==='tram_stop'?4:0)|(t.bus==='yes'||t.highway==='bus_stop'?1:0)
  let [x,z]=pt(n)
  if(!platform){
    // A tram stop position sits on the track. Show it beside the track unless a platform is mapped.
    if([...nodes.values()].some(o=>o!==n&&o.tags?.name===t.name&&(o.tags.public_transport==='platform'||o.tags.highway==='bus_stop')&&Math.hypot(...pt(o).map((v,i)=>v-[x,z][i]))<45))continue
    let best=Infinity,side
    for(const line of tracks.values())for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,len=Math.hypot(dx,dz)||1
      const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(len*len)))
      const d=Math.hypot(x-a-dx*f,z-b-dz*f)
      if(d<best){best=d;side=[-dz/len,dx/len]}
    }
    if(side){x+=side[0]*2.8;z+=side[1]*2.8}
  }
  stops.push([Math.round(x*10)/10,Math.round(z*10)/10,name,mode||1,t.shelter==='yes'?1:0])
}
const date=(json.osm3s?.timestamp_osm_base||'').slice(0,10)
const out={source:'© OpenStreetMap contributors, ODbL 1.0, Overpass API',date,stops,routes,tracks:[...tracks.values()].map(pack)}
const raw=JSON.stringify(out)
writeFileSync('server/transit.json.gz',gzipSync(raw,{level:9}))
console.log(routes.length,'routes',stops.length,'stops',tracks.size,'tracks',raw.length,'bytes raw')
