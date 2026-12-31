// B2157: server/stairs.json.gz: every open-air stair of Tallinn that OpenStreetMap has (highway=steps) as flights and landings on the
// ground as Maa- ja Ruumiamet's 1 m laser model (dtm-1, WCS) measured it, with that ground round it. One rule for all (server/stair-lay.mjs):
// the line and the number of steps come from the map, the heights from the model; where the map counts none, the climb tells how many.
//   node dev/slope-stairs.mjs            writes .debug/steps.json (the stairs, from Overpass)
//   node tools/pack-stairs.mjs [--osm .debug/steps.json] [--report .debug/stairs-report.json]
// Asks the Land Board for the tiles that .debug/dtm does not hold yet. © OpenStreetMap contributors, ODbL 1.0; Maa- ja Ruumiamet, open data.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {project,E,N} from '../public/projection.js'
import {datum,terrain} from '../public/streets.js'
import {nearest,graded,prepare} from '../public/grades.js'
import {raster} from '../server/land.mjs'
import {closeCaches} from '../server/geo.mjs'
import {pageTile} from '../dev/page-tile.mjs'
import {stairPatches} from '../server/stairs.mjs'
import * as linnahall from '../public/linnahall-rules.js'
import {look,box as square} from '../public/vabaduse-rules.js'
import {box as column} from '../public/vabaduse-column-rules.js'
import {box as viru} from '../public/viru-gate-rules.js'
import {CELL,nodeAt,nodeOf,corners,soft,lengths,pointAt,nearestOn,profileOf,countOf,flightsOf,trimmed,layStair,straighter,underStreets,onStreet,drivable,FADE,footprint,fitUnder} from '../server/stair-lay.mjs'

const here=p=>fileURLToPath(new URL(p,import.meta.url)),{values:o}=parseArgs({options:{only:{type:'string'},osm:{type:'string',default:here('../.debug/steps.json')},report:{type:'string',default:here('../.debug/stairs-report.json')}}})
const {hypot,abs,min,max,round,floor,ceil}=Math
const roofed=t=>t.tunnel&&t.tunnel!=='no'||+t.layer<0||t.indoor&&t.indoor!=='no'||t.covered==='yes'||/^(underground|indoor)/.test(t.location||'')||/^-/.test(t.level||'')||t.conveying&&t.conveying!=='no'
const keyOf=(x,z)=>round(x/300)+','+round(z/300)

// ---- The measured ground ----
const dir=here('../.debug/dtm/'),laser=new Map();mkdirSync(dir,{recursive:true})
async function fetchLaser(k){
  if(laser.has(k))return
  const f=dir+k.replace(',','_')+'.f32'
  if(!existsSync(f)){
    const [i,j]=k.split(',').map(Number),e0=E+i*300-150,n1=N-(j*300-150)
    for(let t=0;;t++)try{
      const r=await fetch('https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=dtm-1&CRS=EPSG:3301&FORMAT=GTiff&BBOX='+[e0,n1-300,e0+300,n1]+'&WIDTH=300&HEIGHT=300',{headers:{'User-Agent':'map-build/1.0'},signal:AbortSignal.timeout(40000)})
      if(!r.ok)throw Error('dtm-1 '+r.status)
      const d=raster(Buffer.from(await r.arrayBuffer())),out=new Float32Array(90000);for(let v=0;v<300;v++)for(let u=0;u<300;u++)out[v*300+u]=d.read(u,v)
      writeFileSync(f,Buffer.from(out.buffer));break
    }catch(e){if(t>3)throw e;await new Promise(r=>setTimeout(r,2000*(t+1)))}
  }
  const b=readFileSync(f);laser.set(k,new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)))
}
const cellAt=(X,Z)=>{const i=floor((X+150)/300),j=floor((Z+150)/300),g=laser.get(i+','+j),v=g?g[(Z-j*300+150)*300+X-i*300+150]:NaN;return v>-20&&v<400?v:NaN}
const measured=(x,z)=>{const u=floor(x-.5),v=floor(z-.5),a=x-.5-u,b=z-.5-v;return cellAt(u,v)*(1-a)*(1-b)+cellAt(u+1,v)*a*(1-b)+cellAt(u,v+1)*(1-a)*b+cellAt(u+1,v+1)*a*b}
const broad=(x,z)=>{let s=0,n=0;for(const a of [-1,0,1])for(const b of [-1,0,1]){const h=measured(x+a,z+b);if(h===h){s+=h;n++}}return n?s/n:NaN}

// ---- The stairs of the map, by the tile of their middle ----
const all=JSON.parse(readFileSync(o.osm,'utf8')).elements.filter(e=>e.geometry?.length>1),tiles=new Map(),report=[]
const tileOf=async k=>{if(!tiles.has(k)){const t=await pageTile(...k.split(',').map(Number)).catch(()=>null);tiles.set(k,t&&{x:t.x,z:t.z,grid:t.grid,lie:t.lie,ways:t.ways.map(({line,width,bridge,passage,name})=>({line,width,bridge,passage,name})),blocks:t.blocks,over:t.over,grades:t.grades.filter(g=>g.kind!=='stair'&&!g.nodes)})}return tiles.get(k)}
const loaded=(x,z)=>tiles.get(keyOf(x,z)),ground=(x,z)=>{const t=loaded(x,z);return t?terrain(t,x,z)+datum:NaN}
const carWays=t=>t.ways.filter(drivable)
// Where a crossing, a bridge's ramp, a highway or a railway has its own measured line the ground was made for that.
const lines=new WeakMap(),lined=(t,x,z)=>{let l=lines.get(t);if(!l)lines.set(t,l=t.grades.filter(g=>g.kind!=='patch'&&!g.walk&&!g.cut));return graded(l,x,z,-8)}
// The corners that keep their height, and how much of the measured ground the others may take (0–1), farther from them more.
const streets=new WeakMap(),kept=new Map(),shares=new Map()
function keeps(I,J){
  const k=I+','+J;let q=kept.get(k);if(q!==undefined)return q
  const [x,z]=nodeAt(I,J),t=loaded(x,z);if(!t)return true
  q=false
  for(const i of new Set([floor(I/96),ceil(I/96)-1]))for(const j of new Set([floor(J/96),ceil(J/96)-1])){ // on a seam both tiles
    const t=tiles.get(i+','+j);if(!t)continue
    let u=streets.get(t);if(!u)streets.set(t,u=underStreets(t.ways,t.x,t.z));if(u[(J-j*96)*97+I-i*96])q=true
  }
  if(!q)q=own(x,z)||lined(t,x,z)||Number.isFinite(t.lie?.bed?.[round((z-t.z+150)/CELL)*97+round((x-t.x+150)/CELL)])
  kept.set(k,q);return q
}
function share(I,J){
  const k=I+','+J;let v=shares.get(k);if(v!==undefined)return v
  let d=FADE;const n=ceil(FADE/CELL);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const e=hypot(a,b)*CELL;if(e<d&&keeps(I+a,J+b))d=e}
  shares.set(k,v=soft(d/FADE));return v
}
// The ground as it will be: the measured one, near a street the game's.
const shareAt=(x,z)=>{let f=0;for(const [i,j,w] of corners(x,z))if(w>1e-6)f+=w*share(i,j);return f}
const mixed=(x,z)=>{const f=shareAt(x,z);return f>.999?measured(x,z):f<.001?ground(x,z):ground(x,z)+(measured(x,z)-ground(x,z))*f}
const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[u,v]=ring[j];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
// What has its own model of the ground stays as it is.
const within=(b,x,z,r)=>x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r
const own=(x,z,r=2)=>within(square,x,z,r)||within(column,x,z,r)||within(viru,x,z,r)||hypot(x,z)<45||!!linnahall.partAt(...linnahall.local(x,z))
const houseBoxes=new WeakMap()
function* housesBy(x,z,r){
  for(const u of [-150,0,150])for(const v of [-150,0,150]){
    if((u||v)&&keyOf(x+u*r/150,z+v*r/150)===keyOf(x,z))continue
    const t=loaded(x+u*r/150,z+v*r/150);if(!t)continue
    let l=houseBoxes.get(t);if(!l)houseBoxes.set(t,l=[...(t.blocks||[]),...(t.over||[])].filter(b=>b.line?.length>3&&!b.base).map(b=>{const xs=b.line.map(p=>p[0]),zs=b.line.map(p=>p[1]);return {b,x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs)}}))
    for(const q of l)if(within(q,x,z,r))yield q.b
  }
}
const inHouse=(x,z)=>{for(const b of housesBy(x,z,1))if(inRing(b.line,x,z)&&!b.holes?.some(h=>inRing(h,x,z)))return true;return false}
const SEE=3.2 // how far to the side a wall still bounds a stair
function room(p,side){ // free metres from the line's point to a house on that side
  for(let c=0;c<=SEE;c+=.1)if(inHouse(p.x-p.dz*side*c,p.z+p.dx*side*c))return c
  return Infinity
}

// Every flight straight and its bends on landings: the map's line where it leaves room for that, else straighter within its width, else
// straight from its foot to its top where neither a house nor a street is in the way. Says why not.
const clear=(line,half)=>{const al=lengths(line);for(let v=.1;v<al.at(-1);v+=.4){const p=pointAt(line,v,al);for(const c of [-half,0,half]){const x=p.x-p.dz*c,z=p.z+p.dx*c;if(inHouse(x,z)||onStreet(loaded(x,z)?.ways||[],x,z,0))return false}}return true}
function straight(s,at){
  const tries=[.15,s.half*.75,Infinity];let shut=false
  for(const most of tries){
    const line=straighter(s.line,most);if(most>.2&&!clear(line,s.half)){shut=true;continue}
    const p=profileOf(line,at);if(p.some(h=>h!==h))continue
    const total=lengths(line).at(-1);if(total/s.n<.24||p.at(-1)-p[0]<s.n*.08||(p.at(-1)-p[0])/s.n>(s.riser?.3:.216))continue
    const l=layStair(line,p[0],p.at(-1),s.n,p,s.half);if(!l)continue
    s.how=most<.2?'':most<9?'within its width':'end to end';s.line=line;s.profile=p;s.climb=p.at(-1)-p[0];s.line3=l;return ''
  }
  return s.bent?shut?'bent, and a wall or a street in the way':'bent, and no room for a landing':'steeper than a stair'
}
const list=[]
for(const e of all){
  const tags=e.tags||{};if(roofed(tags))continue
  let line=e.geometry.map(p=>project([p.lon,p.lat]));line=line.filter((p,k)=>!k||hypot(p[0]-line[k-1][0],p[1]-line[k-1][1])>.05);if(line.length<2)continue
  const m=line.length===2?[(line[0][0]+line[1][0])/2,(line[0][1]+line[1][1])/2]:line[floor(line.length/2)]
  list.push({id:e.id,tags,line,m,count:+tags.step_count||0})
}
list.sort((a,b)=>a.id-b.id)
if(o.only){const ids=o.only.split(',').map(Number);list.splice(0,list.length,...list.filter(s=>ids.includes(s.id)))} // a look at a few: writes nothing
const wide=t=>{const w=parseFloat(t.width);return w>=.8&&w<=8?w:0}
const stuff=t=>/wood/.test(t.surface||t.material||'')?2:/metal|grid|steel/.test(t.surface||t.material||'')?3:/concrete|asphalt/.test(t.surface||'')?1:0
let seen=0
for(const s of list){
  if(++seen%100===0)console.warn(seen+'/'+list.length)
  const out=why=>{report.push({id:s.id,x:round(s.m[0]),z:round(s.m[1]),count:s.count,why,...s.n&&{n:s.n}});s.out=true}
  const keys=new Set();for(const [x,z] of s.line)for(const a of [-35,0,35])for(const b of [-35,0,35])keys.add(keyOf(x+a,z+b))
  for(const k of keys){await tileOf(k);await fetchLaser(k)}
  const t=loaded(...s.m);if(!t){out('no tile');continue}
  s.was=max(...s.line.map(p=>ground(...p)))-min(...s.line.map(p=>ground(...p)))
  if(t.grades.some(g=>g.steps&&nearest(g.line,...s.m)?.d<3)||look(...s.m)||linnahall.partAt(...linnahall.local(...s.m))){out('real already');continue}
  if(s.tags.bridge&&s.tags.bridge!=='no'||+s.tags.layer>0){out('on a structure');continue}
  if(s.line.some(p=>own(...p))||hypot(s.m[0]-517,s.m[1]-501)<12){out('a place of its own');continue}
  // What of it lies outside the houses.
  let total=lengths(s.line).at(-1);const free=[],along=lengths(s.line);for(let v=0;v<=total;v+=.25){const p=pointAt(s.line,v,along);free.push(!inHouse(p.x,p.z))}
  let a=0,b=0;for(let i=0;i<free.length;i++)if(free[i]){let j=i;while(j+1<free.length&&free[j+1])j++;if(j-i>b-a){a=i;b=j}i=j}
  if((b-a)*.25<total*.6){out('in a house');continue}
  if(a>0||b<free.length-1){
    const on=v=>{const p=pointAt(s.line,v,along);return [p.x,p.z]},v0=a?a*.25+.15:0,v1=b<free.length-1?b*.25-.15:total
    s.line=[on(v0),...s.line.filter((_,k)=>along[k]>v0+.05&&along[k]<v1-.05),on(v1)];s.count&&=max(2,round(s.count*(v1-v0)/total))
  }
  // Nor on a street: the map's line often runs on to the middle of it.
  {
    const al=lengths(s.line);total=al.at(-1);const road=[];for(let v=0;v<=total;v+=.2){const p=pointAt(s.line,v,al);road.push(onStreet(loaded(p.x,p.z)?.ways||[],p.x,p.z,.3))}
    let a=0,b=road.length-1;while(a<b&&road[a])a++;while(b>a&&road[b])b--
    if((b-a)*.2<max(.6,total*.4)||road.slice(a,b+1).some(Boolean)){out('on a street');continue}
    if(a||b<road.length-1){const on=v=>{const p=pointAt(s.line,v,al);return [p.x,p.z]},v0=a*.2,v1=b<road.length-1?b*.2:total;s.line=[on(v0),...s.line.filter((_,k)=>al[k]>v0+.05&&al[k]<v1-.05),on(v1)]}
  }
  // Its flights: twice, as the climb may begin later than the map's line.
  let profile,c,runs
  for(let turn=0;turn<3;turn++){
    // Where it climbs says the measured ground, how high the ground it is to lie on.
    profile=profileOf(s.line,measured);if(profile.some(h=>h!==h))break
    if(profile.at(-1)<profile[0]){s.line.reverse();profile=profileOf(s.line,measured)}
    total=lengths(s.line).at(-1);c=countOf(profile.at(-1)-profile[0],s.count,total);if(!c)break
    runs=flightsOf(profile,total,c.n);const q=trimmed(s.line,runs);if(!q.cut||turn===2)break;s.line=q.line
  }
  if(profile.some(h=>h!==h)){out('no measured ground');continue}
  if(c){
    let p=profileOf(s.line,mixed);c=countOf(p.at(-1)-p[0],s.count,lengths(s.line).at(-1))
    // Not from where the ground a street keeps falls away across it, as long as the rest climbs enough.
    const half=(wide(s.tags)||2.2)*.45,line=s.line,al=lengths(line),T=al.at(-1),on=v=>{const p=pointAt(line,v,al);return [p.x,p.z]},cut=[0,0]
    for(const e of [0,1])for(let v=0;v<=min(4.5,T*.3);v+=.25){const q=pointAt(line,e?T-v:v,al);if(shareAt(q.x,q.z)>.9||abs(mixed(q.x-q.dz*half,q.z+q.dx*half)-mixed(q.x+q.dz*half,q.z-q.dx*half))<.13){cut[e]=v;break}}
    if(c&&(cut[0]||cut[1])){
      const a=cut[0],b=T-cut[1],to=[on(a),...line.filter((_,k)=>al[k]>a+.05&&al[k]<b-.05),on(b)],q=profileOf(to,mixed),d=countOf(q.at(-1)-q[0],s.count,b-a)
      if(d&&d.counted===c.counted&&(!d.counted||d.n===c.n)&&(b-a)/d.n>.26&&q.at(-1)-q[0]>d.n*.09){s.line=to;p=q;c=d}
    }
    profile=p;total=lengths(s.line).at(-1)
  }
  s.climb=profile.at(-1)-profile[0]
  if(!c){out('level ground');continue}
  if(max(...profile)>profile.at(-1)+.7||min(...profile)<profile[0]-.7){out('up and down');continue}
  if(s.count&&s.climb/s.count<.06){out('on a structure');continue} // the ground does not climb with it: it goes up to a terrace, a bridge
  if(c.n<3){out('two steps');continue}
  if(total/c.n<.2){ // too short on the map for its steps: longer at both ends, as the steps are at least .27 m deep
    const add=(c.n*.28-total)/2;if(add>1.2){out('steeper than a stair');continue}
    const [p,q]=[pointAt(s.line,-add),pointAt(s.line,total+add)];s.line=[[p.x,p.z],...s.line.slice(1,-1),[q.x,q.z]];profile=profileOf(s.line,mixed);c=countOf(profile.at(-1)-profile[0],s.count);if(!c){out('level ground');continue}
  }
  s.n=c.n;s.counted=c.counted;s.riser=c.riser
  // Its width: the map's, or as wide as a path; between two walls from the one to the other.
  const L=[],R=[],al=lengths(s.line),T=al.at(-1);for(let v=.3;v<T;v+=.7){const p=pointAt(s.line,v,al);L.push(room(p,-1));R.push(room(p,1))}
  const l=min(...L),r=min(...R);let w=wide(s.tags)||2.2,shift=0
  if(l<SEE&&r<SEE){w=l+r-.1;shift=(r-l)/2}
  else{if(l<w/2+.05)shift=w/2+.05-l;else if(r<w/2+.05)shift=r-w/2-.05}
  if(abs(shift)>1.2||w<.9){const v=min(l,r)*2-.1;if(v<.9){out('against a house');continue}w=min(w,v);shift=0}
  if(abs(shift)>.02)s.line=s.line.map((p,k)=>{const q=pointAt(s.line,al[k],al),g=k&&k<s.line.length-1?pointAt(s.line,al[k]+.01,al):q,nx=-(q.dz+g.dz)/2,nz=(q.dx+g.dx)/2,m=hypot(nx,nz)||1;return [p[0]+nx/m*shift,p[1]+nz/m*shift]})
  s.half=w/2;s.bent=lengths(straighter(s.line,.02)).length>2
  const why=straight(s,mixed);if(why){out(why);continue}
}
let live=list.filter(s=>s.line3)
// One mapped twice, or in the place of another: the longer one stays.
for(const s of live)for(const q of live)if(s!==q&&!s.out&&!q.out&&abs(s.m[0]-q.m[0])+abs(s.m[1]-q.m[1])<60){
  const p=pointAt(s.line,lengths(s.line).at(-1)/2),e=nearestOn(q.line3,p.x,p.z);if(e.d<.8&&s.n<=q.n&&abs(e.dx*p.dx+e.dz*p.dz)>.8){report.push({id:s.id,x:round(s.m[0]),z:round(s.m[1]),count:s.count,why:'mapped twice'});s.out=true}
}
live=live.filter(s=>!s.out)

// ---- The ground's corners ----
const cm=v=>round(v*100)/100,FULL=2.5,REACH=10 // the measured ground whole so far round a stair, and eased out over REACH more
function* byNodes(line,R){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
  for(let I=ceil(nodeOf(min(...xs)-R));I<=nodeOf(max(...xs)+R);I++)for(let J=ceil(nodeOf(min(...zs)-R));J<=nodeOf(max(...zs)+R);J++)yield [I,J,I+','+J]
}
// The outward end of a stair: 0 its foot, 1 its top.
const endOf=(l,end)=>{const p=end?l.at(-1):l[0],q=end?l.at(-2):l[1],d=hypot(p[0]-q[0],p[1]-q[1])||1;return {p,ux:(p[0]-q[0])/d,uz:(p[1]-q[1])/d}}
function add(nodes,k,x,z,I,J){ // a corner of the ground's mesh: as the game has it (base) and as measured (m)
  const t=loaded(x,z);if(!t)return null
  const base=ground(x,z),m=broad(x,z),q={x,z,base,m:m===m?m:base,w:0,free:.3,far:share(I,J),fixed:keeps(I,J)}
  nodes.set(k,q);return q
}
function solve(live,say){
  const nodes=new Map()
  for(const s of live){
    s.line3=s.laid.map(p=>[...p])
    for(const [I,J,k] of byNodes(s.line3,s.half+FULL+REACH)){
      const [x,z]=nodeAt(I,J),near=nearestOn(s.line3,x,z),d=near.d-s.half,w=soft(1-(d-FULL)/REACH);if(w<=0)continue
      const q=nodes.get(k)||add(nodes,k,x,z,I,J);if(!q)continue
      q.w=max(q.w,w);if(d<1)q.free=1
      // Right beside it lies the foot of what rises there: the slope of a wall smeared over three metres stood up between the two.
      if(d<2.2)q.cap=min(q.cap??Infinity,near.h+.3)
    }
  }
  const mesh=(x,z)=>{let h=0;for(const [i,j,w] of corners(x,z)){const q=nodes.get(i+','+j);h+=w*(q?q.h:w>1e-6?ground(...nodeAt(i,j)):0)}return h}
  const over=new Set();for(const q of nodes.values()){q.h=q.fixed?q.base:min(q.base+(q.m-q.base)*q.w*q.far,q.cap??Infinity);over.add(loaded(q.x,q.z))}
  for(const q of nodes.values()){if(q.fixed)q.free=0;q.low=q.h-2.6;q.top=q.h+.6}
  // Beside a high wall the mesh, whose corners lie three metres apart, has to come down with the stair.
  for(const s of live){const R=s.half+CELL*1.5;for(const [,,k] of byNodes(s.line3,R)){const q=nodes.get(k),e=q&&nearestOn(s.line3,q.x,q.z);if(e&&e.d<R&&!q.fixed)q.low=min(q.low,e.h-1.2)}}
  // At its ends the ground comes up to it: at the foot from the first, at the top once it has its slab.
  function* ends(s,both){
    for(const end of both?[0,1]:[0]){const {p,ux,uz}=endOf(s.line3,end)
      for(const e of [.05,.5])for(const c of [-s.half*.8,0,s.half*.8]){const x=p[0]+ux*e-uz*c,z=p[1]+uz*e+ux*c;if(!inHouse(x,z))yield {x,z,most:p[2]+.03,least:p[2]-.02}}}
  }
  // There the ground may be raised to it as far as it takes.
  const raise=()=>{for(const s of live)for(const end of [0,1]){const {p}=endOf(s.line3,end);for(const [,,k] of byNodes([p],5)){const q=nodes.get(k);if(q&&!q.fixed&&hypot(q.x-p[0],q.z-p[1])<5)q.top=max(q.top,p[2]+.2)}}}
  raise()
  const fit=both=>fitUnder((function*(){for(const s of live){for(const q of footprint(s.line3,s.half))yield {...q,slack:(q.h-q.most)*.6};yield* ends(s,both)}})(),nodes)
  const first=fit()
  // A slab at an end where the mesh lies lower than the stair's last step, out to where it comes up to it.
  for(const s of live)for(const end of [0,1]){
    const l=s.line3,{p,ux,uz}=endOf(l,end)
    const least=s.slab?.[end]||0;let far=0;for(let e=0;e<=max(3.2,least)+.01;e+=.2){const x=p[0]+ux*e,z=p[1]+uz*e;if([-s.half,0,s.half].some(c=>{const a=x-uz*c,b=z+ux*c;return inHouse(a,b)||onStreet(loaded(a,b)?.ways||[],a,b,.3)}))break;far=e;if(e>=least-.01&&mesh(x,z)>p[2]-.03)break}
    s.pad??=[0,0];s.pad[end]=far
    if(far>=.4){const v=[p[0]+ux*far,p[1]+uz*far,p[2]];if(end)l.push(v);else l.unshift(v)}
  }
  raise();const left=fit(true)
  if(say)console.warn('ground fitted for',live.length,'stairs, over by at most',first.toFixed(2),'with the slabs',left.toFixed(2))
  // The corners that changed, in patches that lie together.
  const moved=new Set([...nodes].filter(([,q])=>abs(q.h-q.base)>.015||q.free===1).map(([k])=>k)),patches=[]
  while(moved.size){
    const todo=[moved.values().next().value],got=[];moved.delete(todo[0])
    while(todo.length){const k=todo.pop(),[I,J]=k.split(',').map(Number);got.push([I,J,k]);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const e=(I+a)+','+(J+b);if(moved.delete(e))todo.push(e)}}
    const I0=min(...got.map(q=>q[0])),I1=max(...got.map(q=>q[0])),J0=min(...got.map(q=>q[1])),J1=max(...got.map(q=>q[1])),cols=I1-I0+1,rows=J1-J0+1,h=Array(cols*rows).fill(null)
    for(const [I,J,k] of got)h[(J-J0)*cols+I-I0]=cm(nodes.get(k).h)
    patches.push({at:[I0,J0],cols,rows,h})
  }
  // The ground as the page will have it, with the measured lines of its streets laid over the patches (grades.js shape()).
  const laid=new Map(),now=(x,z)=>{
    const k=keyOf(x,z),t=tiles.get(k);if(!t)return NaN
    let q=laid.get(k);if(!q)laid.set(k,q={...t,fine:null,fineOf:null,grades:[...t.grades.filter(g=>g.kind==='patch'),...prepare(stairPatches(patches,t.x/300,t.z/300),datum),...t.grades.filter(g=>g.kind!=='patch')]})
    return terrain(q,x,z)+datum
  }
  return {nodes,patches,now,over}
}
// What a street rises by between two points four metres apart, as it is and as it was or truly is.
function* spans(nodes,t,w,at){
  const al=lengths(w.line),T=al.at(-1)
  for(let v=0;v+4<=T;v+=2){const p=pointAt(w.line,v,al),q=pointAt(w.line,v+4,al);if(!nodes.has(round(nodeOf(p.x))+','+round(nodeOf(p.z)))||keyOf(p.x,p.z)!==t.x/300+','+t.z/300||!loaded(q.x,q.z))continue
    yield [p,q,max(abs(ground(q.x,q.z)-ground(p.x,p.z)),abs(broad(q.x,q.z)-broad(p.x,p.z)))/4,abs(at(q.x,q.z)-at(p.x,p.z))/4]}
}
// How a stair lies on it: over: the ground over a tread at most; under: how deep under them; dip: how far the ground beside it was taken
// down; ends: the ground just past its foot and its top, over (+) or under them, 0 at a house's wall. A corner of an end may lie in the
// ground where that slopes across.
function lies(s,now){
  const l=s.line3,al=lengths(l);let over=0,under=0,dip=0,at=0
  for(const q of footprint(l,s.half)){const g=now(q.x,q.z),o=g-q.h-(min(q.s,al.at(-1)-q.s)<1.6?.18:0);if(o>over){over=o;at=q.s}under=max(under,q.h-g)}
  for(let v=0;v<al.at(-1);v+=.5)for(const c of [-.4,-1,-1.8,.4,1,1.8]){const p=pointAt(l,v,al),e=c+Math.sign(c)*s.half,x=p.x-p.dz*e,z=p.z+p.dx*e;dip=max(dip,min(broad(x,z),nearestOn(l,x,z).h)-now(x,z))}
  // How far a corner of an end hangs over the ground there.
  const hang=[0,1].map(e=>{const {p,ux,uz}=endOf(l,e);return max(0,...[-.9,.9].map(c=>{const x=p[0]+ux*.1-uz*c*s.half,z=p[1]+uz*.1+ux*c*s.half;return inHouse(x,z)?0:p[2]-now(x,z)}))})
  return {over,at,under,dip,hang,ends:[0,1].map(e=>{const {p,ux,uz}=endOf(l,e);return inHouse(p[0]+ux*.35,p[1]+uz*.35)?0:now(p[0]+ux*.2,p[1]+uz*.2)-p[2]})}
}
// Those the ground cannot be brought to stay a slope, and the ground is worked out anew without them. An end that is not on it goes up or
// down to it, the steps between sharing the difference.
const NEAR=.045,TURNS=18
for(const s of live){s.laid=s.line3;s.off=[0,0];s.slab=[0,0]}
// How much of the ground at an end hangs on corners that stay.
const firm=(s,e)=>{const {p,ux,uz}=endOf(s.line3,e);let f=0;for(const d of [-1,.2,1])for(const [i,j,w] of corners(p[0]+ux*d,p[1]+uz*d))if(keeps(i,j))f+=w/3;return f}
const HANG=.2,bad=q=>max(...q.ends.map(abs))+max(0,q.over-.08)*2+max(0,max(...q.hang)-.1)/2
function raised(s,to){ // the same steps between ends moved by `to`
  const h0=s.profile[0]+to[0],h1=s.profile.at(-1)+to[1],rise=(h1-h0)/s.n
  return rise>.085&&rise<(s.riser?.3:.216)&&layStair(s.line,h0,h1,s.n,s.profile.map((h,k,a)=>h+to[0]+(to[1]-to[0])*k/(a.length-1)),s.half)
}
// What to try next for an end that is not on the ground: a longer slab, for the ground lies too low where a corner of its mesh has to stay
// under the steps; where the corners round it stay, the end goes to them.
function mend(s,q){
  const to=[...s.off],slab=[...s.slab];let any=false
  for(const e of [0,1]){
    const gap=q.ends[e],f=firm(s,e),T=lengths(s.line3).at(-1),high=q.over>.1&&(e?T-q.at<4:q.at<4)
    if(abs(gap)<=NEAR&&!high){if(q.hang[e]>HANG*.75&&f<.5&&s.pad[e]<4.5&&s.tries[e]++<5){slab[e]=s.pad[e]+.6;any=true}continue}
    if(gap<-NEAR&&!high&&s.pad[e]>=slab[e]-.01&&s.pad[e]<4.5&&!(f>.9)&&s.tries[e]++<5){slab[e]=s.pad[e]+.6;any=true;continue}
    const by=high?max(.05,min(.3,q.over-.05)):gap>0||f>.9?gap*.9:f>.02?.07:0
    if(by&&abs(to[e]+by)<.9){to[e]+=by;any=true}
  }
  const l=any&&raised(s,to);if(l)Object.assign(s,{off:to,slab,laid:l});return !!l
}
// Stairs whose ground touches are worked out together; while the ends are sought only the groups where something moved.
const groups=list=>{
  const far=(FULL+REACH+CELL)*2,boxes=list.map(s=>{const xs=s.line3.map(p=>p[0]),zs=s.line3.map(p=>p[1]);return [min(...xs)-6,min(...zs)-6,max(...xs)+6,max(...zs)+6]}),of=list.map((_,k)=>k),root=k=>of[k]===k?k:of[k]=root(of[k])
  for(let a=0;a<list.length;a++)for(let b=0;b<a;b++){const p=boxes[a],q=boxes[b];if(p[0]<q[2]+far&&q[0]<p[2]+far&&p[1]<q[3]+far&&q[1]<p[3]+far)of[root(a)]=root(b)}
  return list.map((_,k)=>root(k))
}
let made
for(let turn=0,todo=live;;turn++){
  made=solve(turn<=TURNS?todo:live,true)
  let moved=0;const lost=[],stirred=new Set(),group=turn<TURNS?groups(live):[]
  for(const [k,s] of live.entries()){
    if(turn<TURNS&&!todo.includes(s))continue
    const q=s.lie=lies(s,made.now),b=bad(q);s.why='';s.tries??=[0,0]
    if(turn<TURNS){
      if(!s.best||b<s.best.b-.003)s.best={b,off:s.off,slab:s.slab,laid:s.laid}
      if((q.over>.1||q.ends.some(e=>abs(e)>NEAR)||q.hang.some(h=>h>HANG*.75))&&mend(s,q)){moved++;stirred.add(group[k])}
      continue
    }
    if(q.over>.12||q.ends.some(e=>abs(e)>NEAR)||q.hang.some(h=>h>HANG)){s.why=q.over>.12?'the ground there belongs to a street, a bridge or rails':'its end hangs over the ground';lost.push(s)}
  }
  todo=live.filter((_,k)=>stirred.has(group[k]))
  if(turn<TURNS&&(!moved||turn===TURNS-1)){for(const s of live)Object.assign(s,{off:s.best.off,slab:s.best.slab,laid:s.best.laid});turn=TURNS;moved=1;todo=live}
  if(o.only)for(const s of live)console.log(turn,s.id,s.lie.ends.map(cm).join(' '),s.why,'off',s.off.map(cm).join(' '),'slab',s.slab?.join(' '))
  console.warn('turn',turn,'ends moved',moved,'lost',lost.length)
  if(!moved&&(o.only||!lost.length))break
  if(o.only)continue
  if(turn>TURNS+8){console.warn('still',lost.length);break}
  for(const s of lost)report.push({id:s.id,x:round(s.m[0]),z:round(s.m[1]),count:s.count,n:s.n,was:cm(s.was),climb:cm(s.climb),...s.lie,why:s.why})
  live=live.filter(s=>!s.why)
}
const {nodes,patches,now}=made

if(o.only){
  for(const r of report)console.log(JSON.stringify(r))
  for(const s of list.filter(s=>s.lie)){const f=v=>+v.toFixed(2);console.log(s.id,'n',s.n,'half',f(s.half),'lie',s.lie,'line',JSON.stringify(s.line3.map(p=>p.map(f))))
    let w=null;for(const q of footprint(s.line3,s.half)){const g=now(q.x,q.z)-q.h;if(!w||g>w[2])w=[f(q.x),f(q.z),g,q.s,corners(q.x,q.z)]}
    console.log('  over at',w.slice(0,4).map(f).join(' '),w[4].map(([i,j,v])=>{const q=nodes.get(i+','+j);return f(v)+':'+(q?f(q.h)+(q.fixed?'!':''):'-')}).join(' '))
    for(const e of [0,1]){const {p,ux,uz}=endOf(s.line3,e);console.log('  '+(e?'top ':'foot '),f(p[2]),corners(p[0]+ux*.2,p[1]+uz*.2).map(([i,j,v])=>{const q=nodes.get(i+','+j);return f(v)+':'+(q?f(q.h)+' b'+f(q.base)+' m'+f(q.m)+(q.fixed?'!':'')+' t'+f(q.top):'-')}).join('  '))}}
  process.exit(0)
}
// ---- What came of it ----
const stairs=[]
for(const s of live){
  const {over,under,dip,ends}=s.lie
  report.push({id:s.id,x:round(s.m[0]),z:round(s.m[1]),count:s.count,n:s.n,counted:s.counted,riser:s.riser,climb:cm(s.climb),was:cm(s.was),rise:round(s.climb/s.n*1000)/1000,long:cm(lengths(s.line3).at(-1)),wide:cm(s.half*2),over:cm(over),under:cm(under),dip:cm(dip),ends:ends.map(cm),hang:s.lie.hang.map(cm),why:'made',bent:s.bent,how:s.how})
  const rail=s.tags.handrail==='no'?0:s.tags.handrail==='yes'||s.tags['handrail:both']==='yes'?3:0
  stairs.push({id:s.id,n:s.n,w:cm(s.half*2),...(rail||(s.tags.handrail!=='no'&&s.n>=6?1:0))&&{rail:rail||1},...stuff(s.tags)&&{of:stuff(s.tags)},...s.riser&&{riser:s.riser},line:s.line3.map(p=>p.map(cm))})
}
const source=`© OpenStreetMap contributors (ODbL 1.0): the stairs; Maa- ja Ruumiamet, ground model of 1 m (WCS dtm-1), ${new Date().toISOString().slice(0,10)}: the heights`
writeFileSync(here('../server/stairs.json.gz'),gzipSync(JSON.stringify({source,stairs,patches}),{level:9}))
// The streets by them: how much steeper than before they are at the worst.
const lean=[]
for(const t of made.over)for(const w of carWays(t))for(const [p,q,was,is,before=abs(ground(q.x,q.z)-ground(p.x,p.z))/4] of spans(nodes,t,w,now))if(is>before+.02)lean.push([round(p.x),round(p.z),cm(was),cm(is),w.name||''])
lean.sort((a,b)=>(b[3]-b[2])-(a[3]-a[2]))
const by={};for(const r of report)by[r.why]=(by[r.why]||0)+1
writeFileSync(o.report,JSON.stringify({by,lean,report},null,1))
console.log(by,'corners',nodes.size,'patches',patches.length,'steeper streets',lean.length,lean.slice(0,12))
await closeCaches?.();process.exit(0)
