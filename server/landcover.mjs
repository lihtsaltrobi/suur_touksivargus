// B1401: what covers the ground of a 300 m tile, as the 10 m cell grid of public/landcover-rules.js.
// Maa-amet's ETAK land cover (kõlvikud) over its open WFS first, OSM landuse/natural over Overpass when that is out.
import {CELL,SIDE,FOREST,SCRUB,MEADOW,OPEN,FIELD,YARD,WETLAND,PARK} from '../public/landcover-rules.js'

// Fill the cells whose middle lies inside each polygon, even-odd over all its edges, so holes and
// multipolygon members that are not closed rings of their own come out right. Later polygons win.
// polys: [{cls,edges:[x1,z1,x2,z2,...]}] in world metres; x0,z0 the tile's west/north edge.
export function rasterize(polys,x0,z0){
  const cells=new Uint8Array(SIDE*SIDE),xs=[]
  for(const {cls,edges} of polys)for(let r=0;r<SIDE;r++){
    const zc=z0+(r+.5)*CELL
    xs.length=0
    for(let k=0;k<edges.length;k+=4){
      const z1=edges[k+1],z2=edges[k+3]
      if((z1<=zc)!==(z2<=zc))xs.push(edges[k]+(zc-z1)*(edges[k+2]-edges[k])/(z2-z1))
    }
    if(xs.length<2)continue
    xs.sort((a,b)=>a-b)
    for(let n=0;n+1<xs.length;n+=2){
      const from=Math.max(0,Math.ceil((xs[n]-x0)/CELL-.5)),to=Math.min(SIDE-1,Math.ceil((xs[n+1]-x0)/CELL-.5)-1)
      for(let c=from;c<=to;c++)cells[r*SIDE+c]=cls
    }
  }
  return cells.join('')
}
// A polygon's rings as edges, only those in the tile's rows (a forest can be kilometres across). Edges east or west
// of it stay: they pair up the crossings.
function edgesOf(rings,box,map){
  const edges=[]
  for(const ring of rings)for(let k=1;k<ring.length;k++){
    const [x1,z1]=map(ring[k-1]),[x2,z2]=map(ring[k])
    if(Math.max(z1,z2)<box[1]||Math.min(z1,z2)>box[3])continue
    edges.push(x1,z1,x2,z2)
  }
  return edges
}
// ETAK layer, then the class for its tyyp code. Drawn in this order: wood over everything else.
const layers=[
  ['e_302_ou_a',()=>YARD],
  ['e_303_haritav_maa_a',t=>t===20?PARK:FIELD],
  ['e_304_lage_a',t=>t===10?MEADOW:OPEN],
  ['e_301_muu_kolvik_a',t=>t===10?PARK:OPEN],
  ['e_307_turbavali_a',()=>FIELD],
  ['e_306_margala_a',()=>WETLAND],
  ['e_305_puittaimestik_a',t=>t===30?SCRUB:FOREST],
]
export const etakUrl=(layer,bbox)=>'https://gsavalik.envir.ee/geoserver/etak/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=etak:'+layer+
  '&outputFormat=application/json&srsName=EPSG:3301&propertyName=tyyp,shape&bbox='+bbox.join(',')+',EPSG:3301'
async function etak(i,j,E,N,get){
  const x0=i*300-150,z0=j*300-150,box=[x0,z0,x0+300,z0+300]
  const bbox=[E+x0,N-z0-300,E+x0+300,N-z0]
  const map=([X,Y])=>[X-E,N-Y]
  const found=await Promise.all(layers.map(async([layer,cls])=>{
    const json=await (await get(etakUrl(layer,bbox),15000)).json()
    if(!Array.isArray(json?.features))throw Error('etak '+layer)
    return json.features.flatMap(({properties,geometry:g})=>{
      const polys=g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[]
      return polys.map(rings=>({cls:cls(properties?.tyyp),edges:edgesOf(rings,box,map)}))
    })
  }))
  return {grid:rasterize(found.flat(),x0,z0),src:'etak'}
}
// OSM tags to the same classes, for when the WFS does not answer.
export function osmClass(t){
  if(t.landuse==='forest'||t.natural==='wood')return FOREST
  if(t.natural==='scrub'||t.natural==='heath')return SCRUB
  if(t.natural==='wetland')return WETLAND
  if(t.landuse==='farmland')return FIELD
  if(['meadow','grass'].includes(t.landuse)||t.natural==='grassland')return MEADOW
  if(['orchard','allotments'].includes(t.landuse)||t.leisure==='park')return PARK
  if(t.landuse==='farmyard')return YARD
  return 0
}
const rank=[0,7,5,2,1,3,0,6,4] // drawing order by class: forest last, as with ETAK
async function osm(i,j,inverse,overpass,project){
  const x0=i*300-150,z0=j*300-150,box=[x0,z0,x0+300,z0+300]
  const corners=[x0,x0+300].flatMap(x=>[z0,z0+300].map(z=>inverse(x,z)))
  const lon=corners.map(p=>p[0]),lat=corners.map(p=>p[1])
  const b='('+[Math.min(...lat),Math.min(...lon),Math.max(...lat),Math.max(...lon)].join(',')+')'
  const sel=['[landuse~"^(forest|meadow|grass|farmland|orchard|allotments|farmyard)$"]','[natural~"^(wood|scrub|heath|grassland|wetland)$"]','[leisure=park]']
  const q='[out:json][timeout:18];('+sel.map(s=>'way'+s+b+';relation'+s+b+';').join('')+');out geom;'
  const json=await overpass(q,i+','+j)
  if(!json)throw Error('overpass')
  const ll=p=>[p.lon,p.lat]
  const polys=[]
  for(const e of json.elements){
    const cls=osmClass(e.tags||{})
    if(!cls)continue
    const rings=e.type==='way'?[e.geometry||[]]:(e.members||[]).filter(m=>m.geometry).map(m=>m.geometry)
    polys.push({cls,edges:edgesOf(rings.map(r=>r.map(ll)),box,p=>project(p))})
  }
  polys.sort((a,b)=>rank[a.cls]-rank[b.cls])
  return {grid:rasterize(polys,x0,z0),src:'osm'}
}
export const validCover=v=>typeof v?.grid==='string'&&v.grid.length===SIDE*SIDE&&/^[0-8]+$/.test(v.grid)
// At most a few tiles ask upstream at once: a fast flight must not fire hundreds of requests together.
let active=0
const waiting=[]
export async function landcover(i,j,{E,N,get,inverse,project,overpass}){
  if(active>=4)await new Promise(go=>waiting.push(go))
  active++
  try{
    try{return await etak(i,j,E,N,get)}
    catch(e){if(e?.message==='offline')throw e;return await osm(i,j,inverse,overpass,project)}
  }finally{active--;waiting.shift()?.()}
}
