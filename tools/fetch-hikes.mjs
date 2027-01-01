// B2321: the real way of each learning and hiking trail (public/hike-list.js) from OpenStreetMap: what a trail's data file gives is a box and the
// points its way goes by (osm: {via, bog}), and this finds the way between them on the map's own paths, notes where it is a boardwalk, steps, gravel or
// bare ground, and takes the edge of the bogs round it. A new trail is a data file and a run of this.
//   node tools/fetch-hikes.mjs [id …]      writes public/hike-lines.js (the trails named, or all); answers are kept in .debug/osm
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {project,inverse} from '../public/projection.js'
import {simplify as open} from './fetch-trails.mjs'

// A line that comes back to its start is thinned in two halves: between two equal ends nothing would be left.
const simplify=(line,m)=>{const a=line[0],b=line.at(-1);if(line.length<4||Math.hypot(a[0]-b[0],a[1]-b[1])>1e-4)return open(line,m);const h=line.length>>1;return [...open(line.slice(0,h+1),m),...open(line.slice(h),m).slice(1)]}
const HOST='https://overpass.private.coffee/api/interpreter'
const foot=new Set(['path','footway','steps','track','service','cycleway','pedestrian','unclassified','residential','living_street','tertiary'])
const boxOf=(via,m)=>{const q=via.map(([x,z])=>[x,z]),a=inverse(Math.min(...q.map(p=>p[0]))-m,Math.max(...q.map(p=>p[1]))+m),b=inverse(Math.max(...q.map(p=>p[0]))+m,Math.min(...q.map(p=>p[1]))-m);return [a[1],a[0],b[1],b[0]].map(v=>+v.toFixed(4)).join(',')}
const ask=(t)=>{const b=boxOf(t.osm.via,500);return `[out:json][timeout:120];(way(${b})[highway];way(${b})[natural=wetland];relation(${b})[natural=wetland];way(${b})[natural=water];);out body geom;`}
async function fetched(t){
  const dir=new URL('../.debug/osm/',import.meta.url),file=new URL('hike-'+t.id+'.json',dir);mkdirSync(dir,{recursive:true})
  const q=ask(t),known=existsSync(file)&&JSON.parse(readFileSync(file,'utf8'));if(known?.asked===q)return known
  for(let i=0;i<12;i++){
    const r=await fetch(HOST,{method:'POST',body:new URLSearchParams({data:q}),headers:{'User-Agent':'game-data-script'}}),text=await r.text()
    if(text.startsWith('{')){const j=JSON.parse(text);j.asked=q;writeFileSync(file,JSON.stringify(j));return j}
    console.log(t.id,'busy, again');await new Promise(r=>setTimeout(r,12000))
  }
  throw Error('no answer for '+t.id)
}
// What one walks on there.
export function kindOf(tags){
  if(tags.bridge==='boardwalk'||tags.surface==='wood'||tags.surface==='wood:planks')return 'boards'
  if(tags.highway==='steps')return 'steps'
  if(/gravel|compacted|asphalt|paving|woodchips/.test(tags.surface||'')||/service|cycleway|tertiary|residential|unclassified/.test(tags.highway))return 'gravel'
  return 'ground'
}
// The shortest way by the map's paths through the points given; boardwalks and paths count as shorter than roads.
export function route(json,via){
  const at=new Map(),links=new Map(),ends=(a,b,kind,len,cost)=>{if(!links.has(a))links.set(a,[]);links.get(a).push({to:b,kind,len,cost})}
  for(const w of json.elements)if(w.type==='way'&&foot.has(w.tags?.highway)&&!/^(no|private)$/.test(w.tags.foot||'')){
    const kind=kindOf(w.tags),dear=kind==='boards'?.7:/path|footway|steps/.test(w.tags.highway)?1:w.tags.highway==='track'?1.25:1.8
    w.nodes.forEach((n,i)=>{at.set(n,project([w.geometry[i].lon,w.geometry[i].lat]));if(!i)return;const m=w.nodes[i-1],l=Math.hypot(at.get(n)[0]-at.get(m)[0],at.get(n)[1]-at.get(m)[1]);ends(m,n,kind,l,l*dear);ends(n,m,kind,l,l*dear)})
  }
  const near=([x,z])=>{let b=null,d=60;for(const [n,[u,v]] of at)if(links.has(n)){const e=Math.hypot(u-x,v-z);if(e<d){d=e;b=n}}if(!b)throw Error('no path by '+x+','+z);return b}
  const out=[];let from=near(via[0])
  for(const p of via.slice(1)){
    const to=near(p),cost=new Map([[from,0]]),back=new Map(),open=new Set([from])
    while(open.size){
      let n=null;for(const o of open)if(n===null||cost.get(o)<cost.get(n))n=o
      if(n===to)break
      open.delete(n);for(const l of links.get(n)){const c=cost.get(n)+l.cost;if(c<(cost.get(l.to)??Infinity)){cost.set(l.to,c);back.set(l.to,{n,kind:l.kind});open.add(l.to)}}
    }
    if(to!==from&&!back.has(to))throw Error('no way to '+p)
    const leg=[];for(let n=to;n!==from;n=back.get(n).n)leg.push([n,back.get(n).kind])
    out.push(...leg.reverse());from=to
  }
  const first=near(via[0]);return {points:[first,...out.map(([n])=>n)].map(n=>at.get(n)),kinds:out.map(([,k])=>k)}
}
// Rings of a relation's outer ways, joined end to end.
function rings(ways){
  const left=ways.map(g=>g.slice()),out=[],same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.5
  while(left.length){
    const ring=left.shift()
    for(let go=true;go&&!same(ring[0],ring.at(-1));){go=false;for(let i=0;i<left.length;i++){const g=left[i];if(same(g[0],ring.at(-1)))ring.push(...g.slice(1));else if(same(g.at(-1),ring.at(-1)))ring.push(...g.reverse().slice(1));else continue;left.splice(i,1);go=true;break}}
    out.push(ring)
  }
  return out
}
// The bogs within reach of the way: coarse, as the land cover's cells are 10 m wide.
function bogs(json,t,line){
  const close=ring=>ring.some(([x,z])=>line.some(([u,v])=>Math.hypot(u-x,v-z)<900))||inRing(ring,line[line.length>>1]),out=[]
  for(const e of json.elements){
    if(e.tags?.natural!=='wetland'||e.tags.wetland&&!/bog|fen|swamp/.test(e.tags.wetland)||t.osm.no?.includes(e.id))continue
    const list=e.type==='way'?[e.geometry]:rings((e.members||[]).filter(m=>m.type==='way'&&m.role!=='inner'&&m.geometry).map(m=>m.geometry.filter(Boolean)).map(g=>g.map(({lon,lat})=>[lon,lat]))).map(r=>r.map(([lon,lat])=>({lon,lat})))
    for(const g of list){const ring=simplify(g.filter(Boolean).map(({lon,lat})=>[+lon.toFixed(5),+lat.toFixed(5)]),8);if(ring.length>3&&close(ring.map(project)))out.push(ring)}
  }
  return out
}
// The pools of those bogs, each an ellipse of its own length, width and turn in the game's metres: the ground is painted in bands round them.
function pools(json,rings){
  const out=[],bog=rings.map(r=>r.map(project))
  for(const w of json.elements){
    if(w.type!=='way'||w.tags?.natural!=='water'||!w.geometry)continue
    const g=w.geometry.map(q=>project([q.lon,q.lat])),P=[];let l=0
    for(let i=1;i<g.length;i++){const [a,b]=g[i-1],[u,v]=g[i],n=Math.max(1,Math.round(Math.hypot(u-a,v-b)));for(let k=0;k<n;k++)P.push([a+(u-a)*k/n,b+(v-b)*k/n])}
    const x=P.reduce((s,p)=>s+p[0],0)/P.length,z=P.reduce((s,p)=>s+p[1],0)/P.length;if(P.length<14||!bog.some(r=>inRing(r,[x,z])))continue
    let xx=0,zz=0,xz=0;for(const [u,v] of P){xx+=(u-x)**2;zz+=(v-z)**2;xz+=(u-x)*(v-z)}
    const n=P.length,mid=(xx+zz)/2/n,half=Math.hypot((xx-zz)/2/n,xz/n),turn=Math.atan2(2*xz,xx-zz)/2
    out.push([Math.round(x),Math.round(z),+Math.sqrt(2*(mid+half)).toFixed(1),+Math.max(1.5,Math.sqrt(2*Math.max(0,mid-half))).toFixed(1),+turn.toFixed(2)])
  }
  return out
}
// The other boardwalks within reach of the way: spurs, short cuts. Ours too, so that there is one kind of boardwalk on the spot.
function spurs(json,t,way){
  const on=([x,z])=>way.some(([u,v],i)=>{if(!i)return false;const [a,b]=way[i-1],dx=u-a,dz=v-b,l=dx*dx+dz*dz||1,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l));return Math.hypot(x-a-dx*f,z-b-dz*f)<1.5}),out=[]
  for(const w of json.elements){
    if(w.type!=='way'||t.osm.no?.includes(w.id)||!foot.has(w.tags?.highway)||w.tags.highway==='steps'||kindOf(w.tags)!=='boards'||!/boardwalk|yes/.test(w.tags.bridge||'boardwalk'))continue
    const g=w.geometry.map(q=>project([q.lon,q.lat]));if(!g.some(([x,z])=>way.some(([u,v])=>Math.hypot(u-x,v-z)<400)))continue
    let run=[];const end=()=>{if(run.length>1)out.push(simplify(run.map(p=>inverse(...p).map(v=>+v.toFixed(6))),.25));run=[]}
    for(let i=1;i<g.length;i++){const m=[(g[i][0]+g[i-1][0])/2,(g[i][1]+g[i-1][1])/2];if(on(g[i-1])&&on(m)&&on(g[i])){end();continue}if(!run.length)run.push(g[i-1]);run.push(g[i])}
    end()
  }
  return out
}
const inRing=(ring,[x,z])=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[u,v]=ring[j];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
// The way in stretches of one kind each, every one simplified by itself: {line: [[lon,lat]…], kinds: [[index of its first point, kind]…]}.
function packed({points,kinds}){
  const line=[],runs=[],put=p=>{const [lon,lat]=inverse(...p);return [+lon.toFixed(6),+lat.toFixed(6)]}
  // A metre or two of another kind is a seam in the map, no stretch.
  for(let i=1;i<kinds.length-1;i++)if(kinds[i]!==kinds[i-1]&&kinds[i-1]===kinds[i+1]&&Math.hypot(points[i+1][0]-points[i][0],points[i+1][1]-points[i][1])<12)kinds[i]=kinds[i-1]
  for(let i=0;i<kinds.length;){
    let j=i;while(j<kinds.length&&kinds[j]===kinds[i])j++
    const part=simplify(points.slice(i,j+1).map(put),.25);runs.push([line.length?line.length-1:0,kinds[i]]);line.push(...line.length?part.slice(1):part);i=j
  }
  return {line,kinds:runs}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {files}=await import('../public/hike-list.js'),only=process.argv.slice(2),out={...(await import('../public/hike-lines.js').catch(()=>({default:{}}))).default};delete out.source
  for(const t of files){
    if(only.length&&!only.includes(t.id))continue
    const json=await fetched(t),way=route(json,t.osm.via),p=packed(way);const b=bogs(json,t,way.points);out[t.id]={...p,more:spurs(json,t,way.points),bogs:b,pools:pools(json,b)}
    const l=way.points.reduce((s,q,i)=>i?s+Math.hypot(q[0]-way.points[i-1][0],q[1]-way.points[i-1][1]):0,0)
    console.log(t.id,Math.round(l)+' m,',p.line.length,'points,',p.kinds.map(([i,k])=>i+' '+k).join(', '),'· spurs',out[t.id].more.length,'· bogs',out[t.id].bogs.map(b=>b.length).join(' '),'· pools',out[t.id].pools.length)
  }
  writeFileSync(new URL('../public/hike-lines.js',import.meta.url),'// Made by tools/fetch-hikes.mjs: © OpenStreetMap contributors, ODbL 1.0, via the Overpass API. Do not write it by hand.\nexport default {\n'+Object.entries(out).map(([k,v])=>k+':'+JSON.stringify(v)).join(',\n')+'\n}\n')
}
