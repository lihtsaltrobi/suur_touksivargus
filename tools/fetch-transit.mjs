// City bus, trolleybus and tram routes and stops of Tallinn and Tartu (B937), fetched once at build time.
// B1022: Tallinn comes from the city's own GTFS (every line, both directions, the stops past the city
// border like Laagri), since OSM relations had stale or other operators' lines. OSM still gives Tartu,
// the tram tracks and which Tallinn stops have a shelter. B2175: the trams' lines are laid onto those tracks (tram-lay.mjs).
// node tools/fetch-transit.mjs [gtfs.zip tallinn.json tartu.json tracks.json] writes server/transit.json.gz.
// Without files it downloads the GTFS and asks Overpass, one city at a time.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,inflateRawSync} from 'node:zlib'
import {project} from '../public/projection.js'
import {graph,heal} from './heal-route.mjs'
import {route,point,unpack} from '../public/transit.js'
import {QUERY,tramNetwork} from './lay-trams.mjs'
import {lay,packTenths} from './tram-lay.mjs'
import {streetGraph,snap,near} from './snap-route.mjs'

const UA={'User-Agent':'SuurTouksivargus/1.0 map game build'}
const gtfsZip=process.argv[2]?readFileSync(process.argv[2]):Buffer.from(await (await fetch('https://transport.tallinn.ee/data/gtfs.zip',{headers:UA})).arrayBuffer())
// A zip's files by name from its central directory, so no unzip tool is needed.
function unzip(buf){
  const files={}
  let at=buf.lastIndexOf(Buffer.from([80,75,5,6])),p=buf.readUInt32LE(at+16)
  for(let n=buf.readUInt16LE(at+10);n--;){
    const method=buf.readUInt16LE(p+10),size=buf.readUInt32LE(p+20),nl=buf.readUInt16LE(p+28),xl=buf.readUInt16LE(p+30),cl=buf.readUInt16LE(p+32)
    const name=buf.toString('utf8',p+46,p+46+nl),local=buf.readUInt32LE(p+42)
    const data=local+30+buf.readUInt16LE(local+26)+buf.readUInt16LE(local+28),raw=buf.subarray(data,data+size)
    files[name]=(method?inflateRawSync(raw):raw).toString('utf8').replace(/^\uFEFF/,'')
    p+=46+nl+xl+cl
  }
  return files
}
// GTFS tables as arrays of objects; a quoted field may hold commas.
function csv(text){
  const rows=text.split(/\r?\n/).filter(Boolean).map(l=>{
    const out=[];let f='',q=false
    for(let i=0;i<l.length;i++){const c=l[i];if(q){if(c==='"'){if(l[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===','){out.push(f);f=''}else f+=c}
    out.push(f);return out
  })
  const head=rows.shift()
  return rows.map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]??''])))
}
const gtfs=unzip(gtfsZip),table=name=>csv(gtfs[name+'.txt'])
const gtfsModes={3:1,800:2,11:2,900:4,0:4}
const gtfsRoutes=new Map(table('routes').filter(r=>gtfsModes[r.route_type]).map(r=>[r.route_id,r]))
// The busiest shape of each line and direction is the one the game drives; its commonest headsign is the end.
const variants=new Map()
for(const t of table('trips')){
  if(!gtfsRoutes.has(t.route_id))continue
  const key=t.route_id+'|'+t.direction_id
  if(!variants.has(key))variants.set(key,new Map())
  const v=variants.get(key),s=v.get(t.shape_id)||{n:0,trip:t.trip_id,heads:new Map()}
  s.n++;s.heads.set(t.trip_headsign,(s.heads.get(t.trip_headsign)||0)+1);v.set(t.shape_id,s)
}
const picks=[...variants].map(([key,v])=>{const [shape,s]=[...v].sort((a,b)=>b[1].n-a[1].n)[0];return {route:gtfsRoutes.get(key.split('|')[0]),shape,trip:s.trip,to:[...s.heads].sort((a,b)=>b[1]-a[1])[0][0]}})
const wantTrips=new Set(picks.map(p=>p.trip)),wantShapes=new Set(picks.map(p=>p.shape))
const shapes=new Map(),tripStops=new Map()
for(const r of table('shapes'))if(wantShapes.has(r.shape_id)){if(!shapes.has(r.shape_id))shapes.set(r.shape_id,[]);shapes.get(r.shape_id).push(r)}
for(const r of table('stop_times'))if(wantTrips.has(r.trip_id)){if(!tripStops.has(r.trip_id))tripStops.set(r.trip_id,[]);tripStops.get(r.trip_id).push(r)}
const gtfsStops=new Map(table('stops').map(s=>[s.stop_id,s]))
const used=new Set([...tripStops.values()].flat().map(r=>r.stop_id))
const lats=[...used].map(id=>+gtfsStops.get(id).stop_lat),lons=[...used].map(id=>+gtfsStops.get(id).stop_lon)
const tallinnBox=[Math.min(...lats)-.005,Math.min(...lons)-.01,Math.max(...lats)+.005,Math.max(...lons)+.01].map(v=>v.toFixed(3)).join(',')

// Overpass: Tallinn only for tram tracks and stop shelters, Tartu for everything.
const cities=[{box:tallinnBox,network:'Tallinna Transport',gtfs:true},{box:'58.32,26.62,58.43,26.82',network:'Tartu linn'}]
const query=(box,trams)=>'[out:json][timeout:180];(relation[type=route][route~"^('+(trams?'tram':'bus|trolleybus|tram')+')$"]('+box+'););out geom;'+
  '(node[highway=bus_stop]('+box+');node[railway=tram_stop]('+box+');node[public_transport=platform]('+box+'););out;'
// A busy Overpass answers with an HTML error page: wait and ask again.
async function overpass(data){
  for(let i=0;;i++){
    const text=await (await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data}),headers:UA})).text()
    if(text.startsWith('{')||i>4)return JSON.parse(text)
    await new Promise(r=>setTimeout(r,20000))
  }
}
const answers=[]
for(const [i,c] of cities.entries())answers.push(process.argv[3+i]?JSON.parse(readFileSync(process.argv[3+i],'utf8')):await overpass(query(c.box,c.gtfs)))
const rails=tramNetwork(process.argv[5]?JSON.parse(readFileSync(process.argv[5],'utf8')):await overpass(QUERY)) // every street track, not the relations' alone
const modes={bus:1,trolleybus:2,tram:4}
const rels=answers.flatMap((json,i)=>json.elements.filter(e=>e.type==='relation'&&e.tags.network===cities[i].network&&modes[e.tags.route]).map(r=>Object.assign(r,{gtfs:cities[i].gtfs})))
const osmNodes=json=>json.elements.filter(e=>e.type==='node')
// The OSM stops of a GTFS city only lend their shelters to GTFS stops.
const nodes=new Map(answers.flatMap((json,i)=>cities[i].gtfs?[]:osmNodes(json)).map(n=>[n.id,n]))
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
// A ring line has no end of its own: show the stop halfway round.
const headsign=t=>{const via=(t.name||'').split('=>').map(s=>s.trim());return (t.to||(via.length>2?via[via.length>>1]:'')).slice(0,24)}
const served=new Map(),routes=[]
const street=m=>m.type==='way'&&!/platform/.test(m.role)&&m.geometry?.length>1&&m.geometry.every(Boolean)
const streets=graph(answers.flatMap(json=>json.elements).filter(e=>e.type==='relation').flatMap(r=>r.members.filter(street).map(m=>m.geometry.map(pt))))
for(const r of rels){
  const mode=modes[r.tags.route]
  const ways=r.members.filter(street)
  if(!ways.length)continue
  if(r.gtfs)continue
  for(const piece of heal(chain(ways.map(m=>m.geometry.map(pt))),streets)){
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
    routes.push([mode,r.tags.ref||'',headsign(r.tags),flat,kept])
  }
}
// B1022: Tallinn lines from GTFS. A stop is found walking forward along the shape: the first close
// pass after the previous stop, so a line that comes back along the same street keeps its order.
function forward(line,p,from){
  let best=Infinity,at=from,run=0,found=false
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,len=Math.hypot(dx,dz)
    if(run+len>=from){
      const f=Math.max(0,Math.min(1,((p[0]-a)*dx+(p[1]-b)*dz)/(len*len||1))),d=Math.hypot(p[0]-a-dx*f,p[1]-b-dz*f),at2=Math.max(from,run+f*len)
      if(d<best){best=d;at=at2}
      else if(found&&d>best+40)break
      if(best<30)found=true
    }
    run+=len
  }
  return [at,best]
}
// GTFS stops lie on the shape itself, so a board could not tell which side they serve. Put each on
// the right-hand side of travel: on the mapped OSM platform of that name there, else at the kerb.
const platforms=answers.flatMap((json,i)=>cities[i].gtfs?osmNodes(json):[]).filter(n=>n.tags?.name&&(n.tags.public_transport==='platform'||n.tags.highway==='bus_stop')).map(n=>[...pt(n),n.tags.name,n.tags.shelter==='yes'])
const gtfsStopModes=new Map(),gtfsPlace=new Map()
function place(id,s,r,d){
  if(gtfsPlace.has(id))return
  const q=point(r,d),right=([u,v])=>(u-q.x)*-q.dz+(v-q.z)*q.dx
  let best=30,at=null
  for(const o of platforms){const g=Math.hypot(o[0]-q.x,o[1]-q.z);if(g<best&&o[2]===s.stop_name&&right(o)>1){best=g;at=o}}
  const kerb=r.mode===4?3.5:4.5
  gtfsPlace.set(id,at?[at[0],at[1],at[3]]:[q.x-q.dz*kerb,q.z+q.dx*kerb,false])
}
// Buses and trolleybuses drive on the streets the game draws (its own tiles), not on the GTFS shape.
process.env.OFFLINE='1'
const {data}=await import('../server/geo.mjs')
const shapeLine=raw=>raw.sort((a,b)=>a.shape_pt_sequence-b.shape_pt_sequence).map(r=>pt({lat:+r.shape_pt_lat,lon:+r.shape_pt_lon}))
const tiles=new Set(),ways=[]
for(const raw of shapes.values())for(const [x,z] of shapeLine(raw))for(const dx of [-1,0,1])for(const dz of [-1,0,1])tiles.add(Math.round(x/300+dx)+','+Math.round(z/300+dz))
for(const t of tiles){const [i,j]=t.split(',').map(Number),d=await data('tile',i,j);if(d)ways.push(...d.ways)}
const roads=streetGraph(ways)
for(const p of picks){
  const mode=gtfsModes[p.route.route_type],raw=shapes.get(p.shape)
  if(!raw)continue
  const piece=mode===4?shapeLine(raw):snap(roads,shapeLine(raw))
  const laid=mode===4?lay(unpack(pack(piece)),[],rails.edges).line:null,flat=laid?packTenths(laid):pack(piece),line=[];let x=0,z=0
  for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]])
  const list=tripStops.get(p.trip).sort((a,b)=>a.stop_sequence-b.stop_sequence),kept=[],r=route([mode,'','',flat,[]])
  let from=0
  for(const st of list){
    const s=gtfsStops.get(st.stop_id),[d,off]=forward(line,pt({lat:+s.stop_lat,lon:+s.stop_lon}),from)
    if(off>60)continue
    gtfsStopModes.set(st.stop_id,(gtfsStopModes.get(st.stop_id)||0)|mode)
    place(st.stop_id,s,r,d)
    // The first stop stays a few metres in, as OSM lines had it; two within 25 m are one stop.
    const at=Math.round(Math.max(d,6))
    if(!kept.length||at-kept.at(-1)>25)kept.push(at);from=at
  }
  if(kept.length>1)routes.push([mode,p.route.route_short_name,p.to.slice(0,24),flat,kept])
}
const stops=[]
for(const [id,mode] of gtfsStopModes){
  const [x,z,shelter]=gtfsPlace.get(id)
  stops.push([Math.round(x*10)/10,Math.round(z*10)/10,gtfsStops.get(id).stop_name.slice(0,28),mode,shelter?1:0])
}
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
    for(const line of rails.tracks)for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,len=Math.hypot(dx,dz)||1
      const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(len*len)))
      const d=Math.hypot(x-a-dx*f,z-b-dz*f)
      if(d<best){best=d;side=[-dz/len,dx/len]}
    }
    if(side){x+=side[0]*2.8;z+=side[1]*2.8}
  }
  stops.push([Math.round(x*10)/10,Math.round(z*10)/10,name,mode||1,t.shelter==='yes'?1:0])
}
// B1022: a stop sign and its board stand off the carriageway, on the right-hand side of the line
// that calls there: a stop mapped on the road itself (as in Tartu) or too close to its centre goes to
// that street's kerb plus 1.5 m, beside the nearest stop of a bus or trolleybus line within 30 m.
for(const [x,z] of stops)for(const dx of [-1,0,1])for(const dz of [-1,0,1])tiles.add(Math.round(x/300+dx)+','+Math.round(z/300+dz))
const kerbWays=[]
for(const t of tiles){const [i,j]=t.split(',').map(Number),d=await data('tile',i,j);if(d)kerbWays.push(...d.ways)}
const kerbRoads=streetGraph(kerbWays),calls=new Map()
for(const raw of routes)if(raw[0]!==4){
  const r=route(raw)
  for(const d of r.stops){const q=point(r,d),c=Math.round(q.x/50)+','+Math.round(q.z/50);if(!calls.has(c))calls.set(c,[]);calls.get(c).push(q)}
}
let moved=0
// Where the game shows a sign put at p (buses.js platforms()), and whether no carriageway is under it.
function shown(p){
  const c=near(kerbRoads,p,24)[0]
  if(!c)return p
  let nx=-(c.e.b.p[1]-c.e.a.p[1])/c.e.len,nz=(c.e.b.p[0]-c.e.a.p[0])/c.e.len
  if((p[0]-c.q[0])*nx+(p[1]-c.q[1])*nz<0){nx=-nx;nz=-nz}
  const out=Math.max(c.d,c.e.width/2+1.3)
  return [c.q[0]+nx*out,c.q[1]+nz*out]
}
const free=p=>near(kerbRoads,p,12).every(c=>c.d>=Math.max(2,c.e.width/2+.5))
for(const s of stops){
  if(!(s[3]&3))continue
  let q=null,best=30
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const c of calls.get((Math.round(s[0]/50)+i)+','+(Math.round(s[1]/50)+j))||[]){const g=Math.hypot(c.x-s[0],c.z-s[1]);if(g<best){best=g;q=c}}
  if(!q){
    // No line stops beside it (a bay at a bus station): only step it off the carriageway.
    if(free(shown(s)))continue
    let spot=null
    for(const r of [2,4,6,9])for(let k=0;k<8&&!spot;k++){const c=[s[0]+r*Math.cos(k*Math.PI/4),s[1]+r*Math.sin(k*Math.PI/4)];if(free(shown(c)))spot=c}
    if(spot){s[0]=Math.round(spot[0]*10)/10;s[1]=Math.round(spot[1]*10)/10;moved++}
    continue
  }
  // The street the line drives on there: the nearest edge running along it.
  const e=near(kerbRoads,[q.x,q.z],12).find(c=>Math.abs((c.e.b.p[0]-c.e.a.p[0])*q.dx+(c.e.b.p[1]-c.e.a.p[1])*q.dz)/c.e.len>.7)
  const kerb=(e?.e.width||7)/2+1.5,side=(s[0]-q.x)*-q.dz+(s[1]-q.z)*q.dx
  // Off its own street: none of the drivable centrelines may pass closer than its half width plus a metre.
  const clear=near(kerbRoads,[s[0],s[1]],12).every(c=>c.d>=c.e.width/2+1)
  if(side>=kerb-.5&&clear&&free(shown(s)))continue
  // The game pushes a sign off its nearest street (buses.js platforms()), so try spots further out
  // and along the line until even after that push no carriageway is under it.
  let spot=null
  for(const out of [0,1.5,3,5])for(const by of [0,-8,8,-16,16]){
    if(spot)break
    const c=[q.x-q.dz*(kerb+out)+q.dx*by,q.z+q.dx*(kerb+out)+q.dz*by]
    if(free(shown(c)))spot=c
  }
  spot??=[q.x-q.dz*kerb,q.z+q.dx*kerb]
  s[0]=Math.round(spot[0]*10)/10;s[1]=Math.round(spot[1]*10)/10;moved++
}
// Store where the game will show each one, so the data says where the sign really stands.
for(const s of stops)if(s[3]&3){const [x,z]=shown(s);if(Math.hypot(x-s[0],z-s[1])>.3){s[0]=Math.round(x*10)/10;s[1]=Math.round(z*10)/10;moved++}}
console.log(moved,'stops moved to the kerb')
const date=answers.map(json=>(json.osm3s?.timestamp_osm_base||'').slice(0,10)).sort()[0]
const out={source:'Tallinna Transpordiamet GTFS (transport.tallinn.ee); © OpenStreetMap contributors, ODbL 1.0, Overpass API',date,stops,routes,tracks:rails.tracks.map(packTenths)}
const raw=JSON.stringify(out)
writeFileSync('server/transit.json.gz',gzipSync(raw,{level:9}))
console.log(routes.length,'routes',stops.length,'stops',rails.tracks.length,'tracks',raw.length,'bytes raw')
