// B1491: lakes, ponds and rivers of a 300 m tile outside the bundled cities, in the format of water.json.gz:
// [[outline,...islands]] with each ring flat [x,z,x,z,...] in world metres. Maa-amet's ETAK over its open WFS first,
// OSM natural=water / waterway=riverbank over Overpass when that is out.
const round=v=>Math.round(v*10)/10
// Sutherland-Hodgman against the tile square plus 2 m, so seams overlap (as tools/fetch-water.mjs).
export function clip(ring,x0,z0,x1,z1){
  let out=ring
  for(const [axis,limit,keep] of [[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]]){
    const input=out;out=[]
    for(let k=0;k<input.length;k++){
      const p=input[k],q=input[(k+1)%input.length],dp=(p[axis]-limit)*keep,dq=(q[axis]-limit)*keep
      if(dp>=0)out.push(p)
      if(dp*dq<0){const f=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}
    }
    if(out.length<3)return null
  }
  return out
}
// Drop points on a straight run within 15 cm: a clipped edge along the tile border is one line.
function simplify(ring){
  const out=[]
  for(let k=0;k<ring.length;k++){
    const a=out.at(-1)||ring.at(-1),p=ring[k],b=ring[(k+1)%ring.length]
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(len>.01&&Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/len<.15)continue
    out.push(p)
  }
  return out.length>2?out:null
}
const area=ring=>Math.abs(ring.reduce((s,[x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];return s+x*v-u*z},0))/2
// Polygons as rings of [x,z] (outline first, a closing point or not) cut to tile i,j; islands that fall outside go.
export function cut(polys,i,j){
  const box=[i*300-152,j*300-152,i*300+152,j*300+152],out=[]
  for(const rings of polys){
    const open=rings.map(r=>r.length>1&&r[0][0]===r.at(-1)[0]&&r[0][1]===r.at(-1)[1]?r.slice(0,-1):r)
    if(open[0].length<3||area(open[0])<30)continue // a puddle is not for swimming
    const parts=open.map(r=>r.length>2&&clip(r,...box)).map(r=>r&&simplify(r))
    if(!parts[0])continue
    out.push(parts.filter(Boolean).map(r=>r.flatMap(([x,z])=>[round(x),round(z)])))
  }
  return out
}
// A river drawn only as a line, as a band of its width: offsets mitred at the bends, capped short of a spike.
export function band(line,width){
  const pts=line.filter((p,k)=>!k||Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1])>.01)
  if(pts.length<2)return null
  const h=width/2,left=[],right=[]
  const dir=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
  for(let k=0;k<pts.length;k++){
    const d0=dir(pts[Math.max(0,k-1)],pts[Math.max(1,k)]),d1=dir(pts[Math.min(k,pts.length-2)],pts[Math.min(k+1,pts.length-1)])
    let nx=-(d0[1]+d1[1]),nz=d0[0]+d1[0]
    const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l
    const m=h/Math.max(.5,nx*-d1[1]+nz*d1[0])
    const [x,z]=pts[k]
    left.push([x+nx*m,z+nz*m]);right.push([x-nx*m,z-nz*m])
  }
  return [[...left,...right.reverse()]]
}
// ETAK width class of a river line to metres. 10 is a brook under 2 m; 50 is the axis of a river drawn as an area.
const widths={20:3,30:5,40:7}
export const etakUrl=(layer,bbox,props)=>'https://gsavalik.envir.ee/geoserver/etak/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=etak:'+layer+
  '&outputFormat=application/json&srsName=EPSG:3301&propertyName='+props+'&bbox='+bbox.join(',')+',EPSG:3301'
// B1743: every body round the tile whole, with its number, `past` metres over its edge: a shore or an axis just past the
// seam counts for the level and the banks (server/water-level.mjs). {still:[{id,rings}], flow:[{rings}],
// lines:[{id,line,width,area}]}; area: the axis of a river drawn as an area.
export const past=120
export async function etakAround(i,j,{E,N,get}){
  const x0=i*300-150-past,z0=j*300-150-past,wide=300+2*past
  const bbox=[E+x0,N-z0-wide,E+x0+wide,N-z0]
  const map=([X,Y])=>[X-E,N-Y]
  const ask=async(layer,props)=>{
    const json=await (await get(etakUrl(layer,bbox,props),15000)).json()
    if(!Array.isArray(json?.features))throw Error('etak '+layer)
    return json.features
  }
  const [lakes,rivers,axes]=await Promise.all([ask('e_202_seisuveekogu_a','etak_id,shape'),ask('e_203_vooluveekogu_a','etak_id,shape'),ask('e_203_vooluveekogu_j','etak_id,tyyp,telje_tyyp,laius,shape')])
  const polys=list=>list.flatMap(({properties:p,geometry:g})=>(g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[]).map((rings,k)=>({id:p?.etak_id&&p.etak_id+(k?'.'+k:''),rings:rings.map(r=>r.map(map))})))
  const lines=[]
  for(const {properties:p,geometry:g} of axes){
    const area=p?.laius===50
    // Only rivers above ground (telje_tyyp 10): ditches stay dry land and a culvert runs under the road.
    if(!area&&(p?.tyyp!==10||p.telje_tyyp!==10||!widths[p.laius]))continue
    for(const [k,line] of (g?.type==='LineString'?[g.coordinates]:g?.type==='MultiLineString'?g.coordinates:[]).entries())
      if(line.length>1)lines.push({id:p.etak_id&&p.etak_id+(k?'.'+k:''),line:line.map(map),area,width:widths[p.laius]||0})
  }
  return {still:polys(lakes),flow:polys(rivers),lines}
}
// Its water cut to the tile, as before the levels.
export function pondsOf(around,i,j){
  return cut([...around.still,...around.flow].map(b=>b.rings).concat(around.lines.filter(l=>!l.area).map(l=>band(l.line,l.width)).filter(Boolean)),i,j)
}
// Chain open member ways end to end into closed rings.
export function rings(ways){
  const open=ways.filter(w=>w.length>1).map(w=>w.slice()),out=[]
  const same=(a,b)=>Math.abs(a[0]-b[0])<.01&&Math.abs(a[1]-b[1])<.01
  while(open.length){
    let ring=open.pop()
    for(let grew=true;grew&&!same(ring[0],ring.at(-1));){
      grew=false
      for(let k=0;k<open.length;k++){
        const w=open[k]
        if(same(ring.at(-1),w[0]))ring=ring.concat(w.slice(1))
        else if(same(ring.at(-1),w.at(-1)))ring=ring.concat(w.slice(0,-1).reverse())
        else continue
        open.splice(k,1);grew=true;break
      }
    }
    if(same(ring[0],ring.at(-1))&&ring.length>3)out.push(ring)
  }
  return out
}
const inside=(ring,x,z)=>{
  let odd=false
  for(let a=0,b=ring.length-1;a<ring.length;b=a++){
    const [p,q]=ring[a],[u,v]=ring[b]
    if((q>z)!==(v>z)&&x<p+(u-p)*(z-q)/(v-q))odd=!odd
  }
  return odd
}
// Fountains, culverts and seasonal puddles are not for swimming.
const skip=t=>/^(fountain|reflecting_pool|wastewater)$/.test(t.water)||t.intermittent==='yes'||t.seasonal==='yes'||t.covered==='yes'||t.tunnel
async function osm(i,j,inverse,overpass,project){
  const corners=[i*300-150,i*300+150].flatMap(x=>[j*300-150,j*300+150].map(z=>inverse(x,z)))
  const lon=corners.map(p=>p[0]),lat=corners.map(p=>p[1])
  const b='('+[Math.min(...lat),Math.min(...lon),Math.max(...lat),Math.max(...lon)].join(',')+')'
  const json=await overpass('[out:json][timeout:18];(way[natural=water]'+b+';relation[natural=water]'+b+';way[waterway=riverbank]'+b+';);out tags geom;',i+','+j)
  if(!json)throw Error('overpass')
  const pts=g=>(g||[]).map(({lon,lat})=>project([lon,lat]))
  const polys=[]
  for(const e of json.elements){
    if(!e.tags||skip(e.tags))continue
    const role=r=>rings((e.members||[]).filter(m=>m.type==='way'&&m.role===r&&m.geometry).map(m=>pts(m.geometry)))
    const outer=e.type==='way'?rings([pts(e.geometry)]):role('outer'),inner=e.type==='way'?[]:role('inner')
    for(const ring of outer)polys.push([ring,...inner.filter(h=>inside(ring,...h[0]))])
  }
  return {ponds:cut(polys,i,j),src:'osm'}
}
// B1606: which tiles keep the bundled water of water.json.gz instead of asking the WFS: Tallinn's (index: the bundled
// city tiles, water: the bundled water tiles, both by "i,j"), within `tallinn` metres of the office. The file holds
// the other towns' ponds but lost their river areas (Emajõgi through Tartu, Narva jõgi, ...), so every tile past it
// takes the on-demand water like the country around.
export const tallinn=15000
export const ownWater=(i,j,index,water)=>!!(index[i+','+j]||water[i+','+j])&&Math.hypot(i,j)*300<tallinn
const ring=r=>Array.isArray(r)&&r.length>=6&&r.length%2===0&&r.every(Number.isFinite)
// A dry tile is an answer too, so it is kept and the WFS is not asked again.
export const validWater=v=>Array.isArray(v?.ponds)&&v.ponds.every(p=>Array.isArray(p)&&p.length>0&&p.every(ring))
// At most a few tiles ask upstream at once: a fast flight must not fire hundreds of requests together.
// B1743: a gate of its own for the levels, so they never hold up the water itself.
export const gate=(most=4)=>{
  let active=0
  const waiting=[]
  return async fn=>{
    if(active>=most)await new Promise(go=>waiting.push(go))
    active++
    try{return await fn()}finally{active--;waiting.shift()?.()}
  }
}
const asking=gate()
export async function waterOf(i,j,{E,N,get,inverse,project,overpass,near=etakAround}){
  return asking(async()=>{
    try{return {ponds:pondsOf(await near(i,j,{E,N,get}),i,j),src:'etak'}}
    catch(e){if(e?.message==='offline')throw e;return await osm(i,j,inverse,overpass,project)}
  })
}
