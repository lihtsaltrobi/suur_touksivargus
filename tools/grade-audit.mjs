// B958: every grade-separated crossing in Tallinn and Tartu and how the game lays it. A crossing is where two car ways
// (4 m or wider) cross in plan without a shared node and one of them is an OSM bridge or a passage (tunnel, layer < 0),
// or where a car way and a railway cross and one of them is a bridge. For each the game's own tile (server/geo.mjs
// /tile with its grade lines and the elevation grid) is driven like a traffic car does (streets.js footing() at the
// car's own height, half a metre at a time) along the upper and the lower way, 80 m either side, and the crossing is
// classed:
//   ok        the upper driver stays on a deck 4.5 m or more over the lower one, neither jumps, no ramp steeper than 12 %
//   low       a deck over the lower road, but less than 4.5 m over it (and 2 m or more)
//   grade     both at grade (less than 2 m apart)
//   snap      a driver jumps more than 0.5 m between two steps (onto a deck, off it, or through it)
//   steep     the upper driver climbs or falls more than 12 % over 10 m
//   clipped   the lower driver ends up on the deck
//   drawn     the upper driver is more than 0.5 m off the strip the game draws for that way
// Footbridges over car ways come along with --feet (kind foot/road). Prints a tab-separated row per crossing and the
// tally by area, kind and class.
//   node tools/grade-audit.mjs [--tallinn|--tartu] [--only x,z [--trace]] [--feet] [--paths] [--json out.json]
// The elevation grids come from the Land Board's WCS as the server asks them, kept in .debug/elevation.sqlite.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
mkdirSync(new URL('../.debug/',import.meta.url),{recursive:true})
const {archiveWays,data,project,useElevationCache,closeCaches}=await import('../server/geo.mjs')
const {walk}=await import('../server/road-defaults.mjs')
const {prepare}=await import('../public/grades.js')
const {footing,deck,road,terrain,railHeight,datum}=await import('../public/streets.js')
useElevationCache(new URL('../.debug/elevation.sqlite',import.meta.url).pathname.replace(/^\/(\w:)/,'$1'))

const args=process.argv.slice(2),flag=k=>{const i=args.indexOf(k);return i<0?null:args[i+1]??true}
// Tile ranges [i0,j0,i1,j1]: Tallinn with its ring road, and Tartu.
const areas=flag('--tartu')?{Tartu:[376,371,408,400]}:flag('--tallinn')?{Tallinn:[-44,-28,59,57]}:{Tallinn:[-44,-28,59,57],Tartu:[376,371,408,400]}
const feet=!!flag('--feet'),only=flag('--only')?.split(',').map(Number),trace=!!flag('--trace')
const size=300,reach=80,stepLen=.5

const car=w=>w.width>=4
const sig=line=>line.length+'|'+line[0].map(Math.round)+'|'+line.at(-1).map(Math.round)
const same=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.6
function cross([ax,az],[bx,bz],[cx,cz],[dx,dz]){
  const rx=bx-ax,rz=bz-az,sx=dx-cx,sz=dz-cz,den=rx*sz-rz*sx
  if(Math.abs(den)<1e-9)return null
  const t=((cx-ax)*sz-(cz-az)*sx)/den,u=((cx-ax)*rz-(cz-az)*rx)/den
  return t>=0&&t<=1&&u>=0&&u<=1?{p:[ax+rx*t,az+rz*t],k:0}:null
}
const unit=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [(q[0]-p[0])/l,(q[1]-p[1])/l]}

// The rails with their tags, projected.
const rails=JSON.parse(gunzipSync(readFileSync(new URL('../server/rails.json.gz',import.meta.url)))).filter(w=>w.tunnel!=='yes')
  .map(w=>({line:(w.line||w).map(project),bridge:!!w.bridge&&w.bridge!=='no',layer:+w.layer||0,rail:true,width:3.3}))
const railsIn=(x0,z0,x1,z1)=>rails.filter(r=>r.line.some(([x,z])=>x>=x0&&x<=x1&&z>=z0&&z<=z1))

// The ways of the tiles around a point (each once), for following a way on across tile seams.
const wayCache=new Map()
const waysAt=async(i,j)=>{const k=i+','+j;if(!wayCache.has(k))wayCache.set(k,archiveWays(i,j).catch(()=>[]));return wayCache.get(k)}
async function around(x,z){
  const i=Math.round(x/size),j=Math.round(z/size),seen=new Set(),out=[]
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)for(const w of await waysAt(u,v)){const s=sig(w.line)+w.bridge;if(!seen.has(s)){seen.add(s);out.push(w)}}
  return out
}

// The game's tile as the client has it (city.js): the /tile ways and grade lines, the elevation grid.
const tileCache=new Map()
async function tileAt(i,j){
  const k=i+','+j
  if(!tileCache.has(k))tileCache.set(k,(async()=>{
    const [tile,grid]=await Promise.all([data('tile',i,j),data('terrain',i,j).catch(()=>null)])
    const t={x:i*size,z:j*size,ways:tile.ways||[],rails:tile.rails||[],trams:tile.trams||[],ponds:tile.ponds||[],grid,grades:prepare(tile.grades,datum)}
    t.height=(x,z,y)=>footing(t,x,z,y)
    return t
  })())
  if(tileCache.size>120)tileCache.delete(tileCache.keys().next().value)
  return tileCache.get(k)
}
const tileOf=(x,z)=>tileAt(Math.round(x/size),Math.round(z/size))

// The path along a way through p, `reach` metres either side (on along the ways joining it, straightest first).
async function pathThrough(w,seg,p,ways,rail=false){
  const a=w.line[seg-1],b=w.line[seg],dir=unit(a,b)
  // Walk from p: first along the way itself, then on.
  const list=rail?[w]:ways
  const fwd=walk(list,p,dir,reach,new Set(),{c:1,w,line:[p,...w.line.slice(seg)]})
  const back=walk(list,p,[-dir[0],-dir[1]],reach,new Set(),{c:1,w,line:[p,...w.line.slice(0,seg).reverse()]})
  return [...back.reverse(),p,...fwd]
}
// Points every `stepLen` metres along a path, with the index of the sample nearest p.
function samples(path,p){
  const out=[]
  for(let k=1;k<path.length;k++){
    const [ax,az]=path[k-1],[bx,bz]=path[k],l=Math.hypot(bx-ax,bz-az)
    const n=Math.max(1,Math.ceil(l/stepLen))
    for(let m=k===1?0:1;m<=n;m++)out.push([ax+(bx-ax)*m/n,az+(bz-az)*m/n])
  }
  let at=0,best=Infinity
  out.forEach(([x,z],k)=>{const d=Math.hypot(x-p[0],z-p[1]);if(d<best){best=d;at=k}})
  return {pts:out,at}
}
// Drive a path like a traffic car: placed at its start like one spawned there, then footing() at its own height.
async function drive(path,p,rail=false){
  const {pts,at}=samples(path,p),ys=[]
  let y
  for(const [k,[x,z]] of pts.entries()){
    const t=await tileOf(x,z),a=pts[Math.max(0,k-1)],b=pts[Math.min(pts.length-1,k+1)]
    // Heading as the game has it (x += sin, z += cos); footing() uses it only where the car starts out.
    y=rail?(railHeight(t,x,z)??terrain(t,x,z)):footing(t,x,z,y,Math.atan2(b[0]-a[0],b[1]-a[1]))
    ys.push(y)
  }
  let jump=0,grade=0,where=0
  for(let k=1;k<ys.length;k++)if(Math.abs(ys[k]-ys[k-1])>jump){jump=Math.abs(ys[k]-ys[k-1]);where=k}
  if(trace)console.error((rail?'rail ':'')+'jump',jump.toFixed(2),'at',pts[where].map(v=>v.toFixed(1)).join(','),'s',((where-at)*stepLen).toFixed(1),'ys',ys.slice(Math.max(0,where-6),where+6).map(v=>v.toFixed(2)).join(' '),'| start',pts[0].map(v=>v.toFixed(1)).join(','),ys.slice(0,4).map(v=>v.toFixed(2)).join(' '),'n',ys.length)
  const span=Math.round(10/stepLen)
  let steepAt=0
  for(let k=span;k<ys.length;k++)if(Math.abs(ys[k]-ys[k-span])/10>grade){grade=Math.abs(ys[k]-ys[k-span])/10;steepAt=k}
  if(trace)console.error('steepest',grade.toFixed(3),'at',pts[steepAt].map(v=>v.toFixed(1)).join(','),'s',((steepAt-at)*stepLen).toFixed(1),'ys',ys.slice(Math.max(0,steepAt-24),steepAt+4).filter((_,i)=>i%4===0).map(v=>v.toFixed(2)).join(' '))
  return {ys,at:ys[at],jump,grade,pts,index:at}
}
// The height the game draws a way's strip at (streets.js pavement(): its own deck, else the measured road, else the ground).
const drawn=(t,w,x,z)=>deck(t,x,z,w)??road(t,x,z)??terrain(t,x,z)

async function classify(c){
  const ways=await around(...c.p)
  const upPath=await pathThrough(c.up,c.upSeg,c.p,ways,c.up.rail),downPath=await pathThrough(c.down,c.downSeg,c.p,ways,c.down.rail)
  const U=await drive(upPath,c.p,c.up.rail),L=await drive(downPath,c.p,c.down.rail)
  const t=await tileOf(...c.p)
  if(!t.grid)return {...c,status:'nogrid'}
  const ground=road(t,...c.p)??terrain(t,...c.p),shown=c.up.rail?U.at:drawn(t,c.up,...c.p),clear=U.at-L.at
  const flags=[]
  if(clear<2)flags.push('grade')
  else if(clear<4.5)flags.push('low')
  if(L.at>ground+1)flags.push('clipped')
  if(U.jump>.5||L.jump>.5)flags.push('snap')
  if(!c.up.rail&&c.up.width>=4&&U.grade>.12)flags.push('steep')
  if(!c.up.rail&&c.up.width>=4&&Math.abs(shown-U.at)>.5)flags.push('drawn')
  const tags=w=>w.rail?'rail'+(w.bridge?' bridge':''):w.width+(w.bridge?' bridge':'')+(w.passage?' passage':'')+(w.surface?' '+w.surface:'')
  return {...c,ways:tags(c.up)+' / '+tags(c.down),status:flags.length?flags.join('+'):'ok',clear:+clear.toFixed(2),yUp:+U.at.toFixed(2),yDown:+L.at.toFixed(2),ground:+ground.toFixed(2),
    shown:+shown.toFixed(2),jumpUp:+U.jump.toFixed(2),jumpDown:+L.jump.toFixed(2),gradeUp:+U.grade.toFixed(3),gradeDown:+L.grade.toFixed(3),
    measured:t.grades.some(g=>g.kind==='deck'&&!g.default&&near(g.line,c.p)<30),
    ...flag('--paths')&&{upPath:U.pts.filter((_,k)=>k%4===0).map(q=>q.map(v=>+v.toFixed(1))),downPath:L.pts.filter((_,k)=>k%4===0).map(q=>q.map(v=>+v.toFixed(1))),upAt:U.index>>2,downAt:L.index>>2},
    deflt:t.grades.some(g=>g.default&&g.kind==='deck'&&near(g.line,c.p)<30)}
}
const near=(line,[x,z])=>Math.min(...line.map((q,k)=>{const r=line[k+1]||q,dx=r[0]-q[0],dz=r[1]-q[1],l2=dx*dx+dz*dz,f=l2?Math.max(0,Math.min(1,((x-q[0])*dx+(z-q[1])*dz)/l2)):0;return Math.hypot(x-q[0]-dx*f,z-q[1]-dz*f)}))

// Find the crossings of one tile.
function crossingsIn(ways,tracks,i,j){
  const out=[],x0=i*size-size/2,x1=i*size+size/2,z0=j*size-size/2,z1=j*size+size/2
  const inside=([x,z])=>x>=x0&&x<x1&&z>=z0&&z<z1
  const cars=ways.filter(car)
  const pair=(a,b)=>{
    for(let s=1;s<a.line.length;s++)for(let r=1;r<b.line.length;r++){
      const h=cross(a.line[s-1],a.line[s],b.line[r-1],b.line[r])
      if(!h||!inside(h.p))continue
      // A shared node (a junction at grade) or a way ending on the other.
      if(!a.rail&&!b.rail&&(a.line.some(q=>same(q,h.p))&&b.line.some(q=>same(q,h.p))))continue
      if(!a.rail&&!b.rail&&[a.line[0],a.line.at(-1),b.line[0],b.line.at(-1)].some(q=>Math.hypot(q[0]-h.p[0],q[1]-h.p[1])<1.5))continue
      out.push({p:h.p,a,b,as:s,bs:r})
    }
  }
  for(let m=0;m<cars.length;m++)for(let n=m+1;n<cars.length;n++){
    const a=cars[m],b=cars[n]
    if(!(a.bridge||b.bridge||a.passage||b.passage))continue
    if(a.bridge&&b.bridge)continue // two pieces of one viaduct, or ramps side by side: no order to tell
    pair(a,b)
  }
  for(const a of cars)for(const r of tracks)if(a.bridge||r.bridge)pair(a,r)
  // Footbridges (and pavement or cycle bridges) over car ways, listed apart (kind foot/road).
  if(feet)for(const a of ways.filter(w=>w.bridge&&w.width<4))for(const b of cars)if(!b.bridge)pair(a,b)
  return out.map(({p,a,b,as,bs})=>{
    // The upper one: the bridge, else the one that is not a passage.
    const aUp=a.rail?a.bridge:b.rail?!b.bridge:a.bridge&&!(b.bridge&&b.width>=4&&a.width<4)||b.passage
    const [up,upSeg,down,downSeg]=aUp?[a,as,b,bs]:[b,bs,a,as]
    return {p:p.map(v=>+v.toFixed(1)),up,upSeg,down,downSeg,kind:up.rail?'rail/road':down.rail?'road/rail':up.width<4?'foot/road':'road/road',
      names:(up.rail?'raudtee':up.name||'?')+' × '+(down.rail?'raudtee':down.name||'?')}
  })
}

const found=[],seen=[]
for(const [area,[i0,j0,i1,j1]] of Object.entries(areas)){
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
    if(only&&(Math.round(only[0]/size)!==i||Math.round(only[1]/size)!==j))continue
    const ways=await waysAt(i,j)
    if(!ways.length)continue
    const tracks=railsIn(i*size-160,j*size-160,i*size+160,j*size+160)
    for(const c of crossingsIn(ways,tracks,i,j)){
      if(seen.some(q=>Math.hypot(q[0]-c.p[0],q[1]-c.p[1])<3))continue
      if(only&&Math.hypot(only[0]-c.p[0],only[1]-c.p[1])>3)continue
      seen.push(c.p)
      found.push({...c,area})
    }
  }
  if(wayCache.size>2000)wayCache.clear()
}
console.error('crossings',found.length)
const rows=[]
for(const c of found){
  try{rows.push(await classify(c))}catch(e){rows.push({...c,status:'error',error:String(e?.message||e)})}
}
const tally={}
for(const r of rows)tally[r.area+' '+r.kind+' '+r.status.split('+')[0]]=(tally[r.area+' '+r.kind+' '+r.status.split('+')[0]]||0)+1
const lines=rows.map(r=>[r.area,r.kind,r.status,r.p.join(','),r.names,r.clear,r.yUp,r.yDown,r.ground,r.shown,r.jumpUp,r.jumpDown,r.gradeUp,r.measured?'measured':r.deflt?'default':'-',r.ways,r.error||''].join('\t'))
console.log(lines.join('\n'))
console.log(JSON.stringify(tally,null,1))
const out=flag('--json')
if(out)writeFileSync(out,JSON.stringify(rows.map(({up,down,...r})=>r),null,1))
closeCaches()
process.exit(0)
