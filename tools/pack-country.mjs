// The whole of Estonia for the map and its routes (B904): main roads from tertiary up, car
// ferries and towns from OpenStreetMap, county outlines from Maa- ja Ruumiamet.
// node tools/pack-country.mjs [overpass.json counties.json] writes server/country.json.gz.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {project,E,N} from '../public/projection.js'

const query='[out:json][timeout:280][maxsize:900000000];area["ISO3166-1"="EE"][admin_level=2]->.a;(way(area.a)[highway~"^(motorway|trunk|primary|secondary|tertiary|motorway_link|trunk_link|primary_link)$"];node(area.a)[place~"^(city|town)$"];way(57.5,21.5,59.9,28.3)[route=ferry];);out tags geom;'
const counties='https://gsavalik.envir.ee/geoserver/baasandmed/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=baasandmed:ehak_maakond&outputFormat=application/json'
const headers={'User-Agent':'map-build/1.0'}
const [osmFile,countyFile]=process.argv.slice(2)
const osm=osmFile?JSON.parse(readFileSync(osmFile,'utf8')):await (await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query}),headers})).json()
const land=countyFile?JSON.parse(readFileSync(countyFile,'utf8')):await (await fetch(counties,{headers})).json()

// Douglas-Peucker on [x,z] points, keeping both ends.
function simplify(line,tolerance){
  const keep=new Uint8Array(line.length),stack=[[0,line.length-1]];keep[0]=keep[line.length-1]=1
  while(stack.length){
    const [a,b]=stack.pop(),[x,z]=line[a],dx=line[b][0]-x,dz=line[b][1]-z,q=dx*dx+dz*dz
    let far=tolerance,at=0
    for(let i=a+1;i<b;i++){
      const u=line[i][0]-x,v=line[i][1]-z,f=q?Math.max(0,Math.min(1,(u*dx+v*dz)/q)):0,d=Math.hypot(u-f*dx,v-f*dz)
      if(d>far){far=d;at=i}
    }
    if(at){keep[at]=1;stack.push([a,at],[at,b])}
  }
  return line.filter((_,i)=>keep[i])
}
const flat=line=>{const out=[];let x=0,z=0;for(const q of line){const u=Math.round(q[0]),v=Math.round(q[1]);out.push(u-x,v-z);x=u;z=v}return out}

// Road classes: 0 trunk, 1 primary, 2 secondary, 3 tertiary, 4 ferry.
const classes={motorway:0,trunk:0,motorway_link:0,trunk_link:0,primary:1,primary_link:1,secondary:2,tertiary:3}
const ferries=/^(Virtsu . Kuivastu|Rohuküla . Heltermaa|Triigi-Sõru|Rohuküla . Sviby|Munalaiu-Kihnu|Kavastu parv)$/
const ways=[],ends=[]
for(const {type,tags,geometry} of osm.elements){
  if(type!=='way'||!(geometry?.length>1))continue
  const line=geometry.map(({lon,lat})=>({k:lon+','+lat,q:project([lon,lat])}))
  if(tags.route==='ferry'){if(ferries.test(tags.name||''))ends.push(line)}
  else if(classes[tags.highway]!==undefined){
    const one=tags.oneway==='yes'||tags.junction==='roundabout'||tags.highway==='motorway'?1:tags.oneway==='-1'?-1:0
    ways.push({c:classes[tags.highway],one:!!one,line:one<0?line.reverse():line})
  }
}
// A pier is served by smaller streets, so a ferry joins the nearest mapped road end.
const points=new Map();for(const {line} of ways)for(const o of line)points.set(o.k,o)
for(const line of ends){
  for(const side of [0,1]){
    const tip=side?line.at(-1):line[0];let best,range=3000
    for(const o of points.values()){const d=Math.hypot(o.q[0]-tip.q[0],o.q[1]-tip.q[1]);if(d<range){range=d;best=o}}
    if(best)side?line.push(best):line.unshift(best)
  }
  ways.push({c:4,one:false,line})
}
// Split at every vertex that ways share, then join runs that just continue one another.
const uses=new Map();for(const {line} of ways)line.forEach((o,i)=>uses.set(o.k,(uses.get(o.k)||0)+(i&&i<line.length-1?2:1)))
let edges=[]
for(const w of ways)for(let i=0,j=1;j<w.line.length;j++)if(j===w.line.length-1||uses.get(w.line[j].k)>2||uses.get(w.line[j].k)===2&&w.line.findIndex(o=>o.k===w.line[j].k)!==j){edges.push({...w,line:w.line.slice(i,j+1)});i=j}
const at=new Map(),link=e=>{for(const k of [e.line[0].k,e.line.at(-1).k])at.set(k,[...(at.get(k)||[]),e])}
edges.forEach(link)
for(const [k,two] of at){
  if(two.length!==2||two[0]===two[1])continue
  let [a,b]=two
  if(a.c!==b.c||a.one!==b.one)continue
  if(a.line.at(-1).k!==k&&!a.one)a.line.reverse()
  if(a.line.at(-1).k!==k)[a,b]=[b,a]
  if(b.line[0].k!==k&&!b.one)b.line.reverse()
  if(a.line.at(-1).k!==k||b.line[0].k!==k)continue
  const far=b.line.at(-1).k
  a.line=[...a.line,...b.line.slice(1)];b.gone=true
  at.set(far,at.get(far).map(e=>e===b?a:e));at.delete(k)
}
edges=edges.filter(e=>!e.gone)
// Only what hangs together with the rest can be driven to.
const group=new Map(),find=k=>{while(group.get(k)!==k){group.set(k,group.get(group.get(k)));k=group.get(k)}return k}
for(const e of edges)for(const k of [e.line[0].k,e.line.at(-1).k])if(!group.has(k))group.set(k,k)
for(const e of edges)group.set(find(e.line[0].k),find(e.line.at(-1).k))
const size=new Map();for(const e of edges){const g=find(e.line[0].k);size.set(g,(size.get(g)||0)+1)}
const main=[...size].sort((a,b)=>b[1]-a[1])[0][0],dropped=edges.filter(e=>find(e.line[0].k)!==main).length
edges=edges.filter(e=>find(e.line[0].k)===main)
const ids=new Map(),id=k=>{if(!ids.has(k))ids.set(k,ids.size);return ids.get(k)}
// [class, one way, from, to, x, z, dx, dz, ...] in whole metres.
const roads=edges.map(e=>{const line=e.line.map(o=>o.q);return [e.c,+e.one,id(e.line[0].k),id(e.line.at(-1).k),...flat(simplify(line,e.c===4?60:9))]})
const area=ring=>Math.abs(ring.reduce((s,[x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];return s+x*v-u*z},0)/2)
const outline=land.features.flatMap(f=>(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(p=>p[0].map(([x,y])=>[x-E,N-y])))
  .filter(r=>area(r)>3e5).map(r=>flat(simplify(r,130)))
const towns=osm.elements.filter(e=>e.type==='node'&&e.tags.place).map(e=>[e.tags.name,...project([e.lon,e.lat]).map(Math.round),+e.tags.population||0]).sort((a,b)=>b[3]-a[3])
const out={source:'Roads, ferries and towns © OpenStreetMap contributors, ODbL 1.0, via the Overpass API. County outlines: Maa- ja Ruumiamet (baasandmed:ehak_maakond).',date:new Date().toISOString().slice(0,10),query,roads,land:outline,towns}
const packed=gzipSync(JSON.stringify(out),{level:9})
writeFileSync(new URL('../server/country.json.gz',import.meta.url),packed)
const count=roads.reduce((s,r)=>s+(r.length-4)/2,0)
console.log(roads.length+' roads, '+ids.size+' junctions, '+count+' points, '+dropped+' loose roads dropped, '+outline.length+' outlines, '+outline.reduce((s,r)=>s+r.length/2,0)+' points, '+towns.length+' towns, '+packed.length+' bytes')
