// B1240: a tile's decals (decal-rules.js): oil, gum, chalk and paint on the ground; made-up tags on garage boxes,
// works, the walls under viaducts and railway bridges and the houses of the districts that have them; poster scraps
// and stickers on lamp posts. From the tile's own data, so every player sees the same. All of a tile's ground decals
// are one mesh and one draw call, all its wall and post decals another, both on one small atlas (decal-art.js).
// Lit (Lambert), so sun and shade fall on them as on what they lie on, and the ground receives shadows. They fade out
// from 60 to 120 m; past that a tile's decals are not drawn at all.
//   Ground decals lie just over the road's top layer (road-layers.js) with its decal offset, as skid marks do.
//   Wall decals stand 12 mm off the wall, under the players' own graffiti (graffiti.js, 24 mm off and drawn after
//   them), so a player's paint always covers an old tag. A scrap on a lamp post goes when a car knocks the post
//   over (things.js plates).
import {T} from './art.js'
import {late} from './build-steps.js'
import {onFrame,camera} from './game.js'
import {labelsAt} from './areas.js'
import {lift,decal} from './road-layers.js'
import {now as today} from './season.js'
import {waterbed} from './sea.js'
import {kerbs,terrain} from './streets.js'
import {underDeck,bridges} from './grades.js'
import {abutmentShift} from './piers.js'
import {deckPlan,drawnDecks} from './deck-ribbon.js'
import {RIM} from './bridge-strip.js'
import {piers as piersOf} from './posters-rules.js'
import {places as placesOf} from './car-parks-rules.js'
import {tagsOf,groundSpotting,wallSpots,postSpots,wallsOf,wallKind,windowed,SILL,planOf,uvOf,groundQuad,wallQuad,postQuads,FADE,MOST} from './decal-rules.js'
import {paintDecals,decalsPainting} from './decal-art.js'
import {paper,brief} from './paper.js'
import {hanger} from './hung.js'
import {anyAt,nearer,anyNear,thingBy} from './shapes.js'
import {solidsBy,waysBy,ROUND} from './squares-rules.js'

let atlas=null
const materials={}
function picture(canvas){
  atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8
  brief([atlas],()=>paintDecals(canvas)) // B1982
}
// B1982: once a session, in steps, before the first tile that has some.
function* painted(){
  if(atlas)return
  const canvas=paper();yield* decalsPainting(canvas)
  if(!atlas)picture(canvas)
}
function material(kind){
  if(materials[kind])return materials[kind]
  if(!atlas)picture(paintDecals(paper()))
  const ground=kind==='ground'
  const m=new T.MeshLambertMaterial({map:atlas,transparent:true,depthWrite:false,vertexColors:true,polygonOffset:true,
    polygonOffsetFactor:ground?-2:-1,polygonOffsetUnits:ground?decal:-4})
  // Fades from FADE.near to FADE.far metres from the camera, per vertex.
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vDecalFade;')
      .replace('#include <project_vertex>',`#include <project_vertex>
      vDecalFade=clamp((${FADE.far.toFixed(1)}-distance((modelMatrix*vec4(transformed,1.)).xyz,cameraPosition))/${(FADE.far-FADE.near).toFixed(1)},0.,1.);`)
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vDecalFade;')
      .replace('#include <map_fragment>','#include <map_fragment>\n  diffuseColor.a*=vDecalFade;\n  if(diffuseColor.a<.004)discard;')
  }
  m.customProgramCacheKey=()=>'decals'
  return materials[kind]=m
}

// The meshes of the loaded tiles, hidden while the camera is further than FADE.far from all of a mesh's decals.
const shown=new Set(),box=new T.Box3(),here=new T.Vector3()
let enabled=true
export function showDecals(on=true){enabled=!!on;for(const m of shown)m.visible=enabled}
export const decalMeshes=()=>[...shown]
onFrame(509,()=>{
  if(!camera||!shown.size)return
  camera.getWorldPosition(here)
  for(const m of shown){
    if(!m.parent?.parent){shown.delete(m);continue}
    box.copy(m.geometry.boundingBox).translate(m.position)
    m.visible=enabled&&box.distanceToPoint(here)<FADE.far
  }
},{turn:true})

// A mesh of quads: [{corners,normal,uv:[u0,v0,u1,v1],flip,color:[r,g,b,a]}].
// B2302: one into the lists number by number: a list was made for each corner, each colour and each pair of triangles.
function quad(q,k,X,Z,pos,nor,uv,col,index){
  const r=q.uv,a=q.flip?r[2]:r[0],b=q.flip?r[0]:r[2],m=k*4,i=k*6
  for(let j=0;j<4;j++){
    const c=q.corners[j],p=k*12+j*3,w=k*8+j*2,h=k*16+j*4
    pos[p]=c[0]-X;pos[p+1]=c[1];pos[p+2]=c[2]-Z
    nor[p]=q.normal[0];nor[p+1]=q.normal[1];nor[p+2]=q.normal[2]
    col[h]=q.color[0];col[h+1]=q.color[1];col[h+2]=q.color[2];col[h+3]=q.color[3]
    uv[w]=j&1?b:a;uv[w+1]=j&2?r[3]:r[1]
  }
  index[i]=m;index[i+1]=m+1;index[i+2]=m+2;index[i+3]=m+2;index[i+4]=m+1;index[i+5]=m+3
}
function* mesh(t,quads,kind,name){
  const n=quads.length,pos=new Float32Array(n*12),nor=new Float32Array(n*12),uv=new Float32Array(n*8),col=new Float32Array(n*16),index=new Uint32Array(n*6)
  for(let k=0;k<n;k++)quad(quads[k],k,t.x,t.z,pos,nor,uv,col,index)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.BufferAttribute(nor,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setAttribute('color',new T.BufferAttribute(col,4))
  geo.setIndex(new T.BufferAttribute(index,1))
  geo.computeBoundingSphere();geo.computeBoundingBox()
  return yield* hang(t,geo,{kind,name})
}
const hang=hanger('decals',(t,geo,{kind,name})=>{
  const m=new T.Mesh(geo,material(kind))
  m.name=name;m.position.set(t.x,0,t.z);m.userData.tileGeometry=true
  m.receiveShadow=true;m.castShadow=false
  // The ground's after the road surface, like the skid marks; the walls' first of all that is see-through, so the
  // players' graffiti is drawn over them.
  m.renderOrder=kind==='ground'?1:-1
  t.g.add(m);shown.add(m);m.visible=enabled
  return m
},painted)
const colorOf=s=>[...s.tint,s.alpha]

// The tile's walls that may carry tags: its houses by their look and plan, the blank ends of blocks, the retaining
// walls and piers of viaducts and the abutments of railway bridges.
function* walls(t,inside,own){
  const out=[],houses=t.solids.filter(b=>b.line)
  const into=(b)=>(x,z)=>anyAt(solidsBy(houses,x,z),x,z,0)
  for(const b of houses){
    if(late())yield
    const look=b.face
    if(!look||b.old)continue
    const height=b.h-look.y,kind=wallKind(look,height,planOf(b.line))
    if(!kind)continue
    const [x,z]=b.line[0]
    if(!own(x,z))continue
    const blank=new Set((look.blank||[]).map(e=>[e.a,e.b].map(p=>p.map(v=>Math.round(v*10)).join()).sort().join('|')))
    for(const w of wallsOf(b.line,{base:look.y,top:b.h,kind,inside:into(b),windows:windowed(look),sill:look.style===12?SILL:0,piers:len=>{const p=piersOf(len,look.style);return p.length?p:null}})){
      if(blank.size&&blank.has([[w.x0,w.z0],[w.x1,w.z1]].map(p=>p.map(v=>Math.round(v*10)).join()).sort().join('|'))){w.kind='blank';w.windows=false;w.sill=0;w.piers=null}
      out.push(w)
    }
  }
  const ground=(x,z)=>terrain(t,x,z),piers=[]
  for(const g of drawnDecks(t))for(const p of (yield* deckPlan(t,g)).pieces){
    const ax=Math.sin(p.a),az=Math.cos(p.a),cx=Math.cos(p.a),cz=-Math.sin(p.a),base=p.top-p.gap
    if(p.wall){
      // The ramp's retaining wall: both its long sides.
      for(const [k,s] of [[0,1],[1,-1]]){
        // B1771: between its corners at the two stations, under the slab's rim.
        const [[x0,z0],[x1,z1]]=[p.a0,p.b0].map(q=>[q.x+q.nx*s*(q.sides[k].e-RIM),q.z+q.nz*s*(q.sides[k].e-RIM)]),l=Math.hypot(x1-x0,z1-z0)||1
        out.push({x0,z0,x1,z1,nx:(z1-z0)/l*s,nz:-(x1-x0)/l*s,base,top:p.top-.35,kind:'underpass',piers:null})
      }
    }else if(p.pier)piers.push({p,ax,az,cx,cz,base})
  }
  // A pier under the deck: its two faces along the deck, 2.2 m wide, unless another pier stands right in front. The
  // piece leans with the deck (road-deck.js), so at a tag's height (about 1.3 m up) each face lies (top - y) × tilt
  // further along it; a steep ramp's piers get none.
  const inPier=(x,z)=>piers.some(({p,ax,az})=>{const u=(x-p.x)*ax+(z-p.z)*az,v=(x-p.x)*az-(z-p.z)*ax;return Math.abs(u)<.75&&Math.abs(v)<1.15})
  for(const {p,ax,az,cx,cz,base} of piers){
    if(p.gap<=3||Math.abs(p.tilt)>=.02)continue
    for(const s of [1,-1]){
      const at=.7*s+(p.top-base-1.3)*p.tilt,mx=p.x+ax*at,mz=p.z+az*at
      if([.5,1.2,2,2.8,3.6].some(d=>inPier(mx+ax*s*d,mz+az*s*d)))continue
      out.push({x0:mx-cx*1.1,z0:mz-cz*1.1,x1:mx+cx*1.1,z1:mz+cz*1.1,nx:ax*s,nz:az*s,base,top:p.top-p.slab,kind:'underpass',piers:null})
    }
  }
  for(const b of bridges(t.grades||[])){
    // As rail-bridge.js draws them: the inner faces of the abutments, under the deck.
    const [[ax,az],[bx,bz]]=[b.from,b.to],mx=(ax+bx)/2,mz=(az+bz)/2
    if(Math.round(mx/300)*300!==t.x||Math.round(mz/300)*300!==t.z)continue
    const [e0,e1]=abutmentShift(t,b),length=Math.hypot(bx-ax,bz-az)+e0+e1,a=Math.atan2(bx-ax,bz-az)
    const shift=(e1-e0)/2,x=mx+Math.sin(a)*shift,z=mz+Math.cos(a)*shift,ux=Math.sin(a),uz=Math.cos(a),rx=Math.cos(a),rz=-Math.sin(a)
    for(const s of [1,-1]){
      const fx=x+ux*s*length/2,fz=z+uz*s*length/2,base=terrain(t,fx,fz),W=(b.width+1)/2
      out.push({x0:fx-rx*W,z0:fz-rz*W,x1:fx+rx*W,z1:fz+rz*W,nx:-ux*s,nz:-uz*s,base,top:b.y-1.4,kind:'underpass',piers:null})
    }
  }
  return out
}

const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const p=ring[i],q=ring[j],a=p[0],b=p[1],u=q[0],v=q[1];if(b>z!==v>z&&x<(u-a)*(z-b)/(v-b)+a)c=!c}return c}
const inRings=(rings,x,z)=>{for(let i=0;i<rings.length;i++)if(inRing(rings[i],x,z))return true;return false}
const apartments=new Set(['khrushchovka','panel9','functionalist','tallinnamaja'])
export function* decals(t,distance,inside){
  const own=(x,z)=>Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<150
  const squares=new Map(),tags=(x,z)=>{
    const k=Math.floor(x/30)*4194304+Math.floor(z/30);let l=squares.get(k)
    if(!l)squares.set(k,l=tagsOf(labelsAt(t.areas||[],x,z)))
    return l
  }
  const houses=t.solids.filter(b=>b.line),zebras=kerbs(t).zebras||[],decks=t.grid&&t.grades?.length?t.grades:null
  const carriageways=t.ways.filter(w=>w.width>=3),marked=t.ways.filter(w=>w.width>=6)
  // B2302: loops in what every spot asks.
  const on=(list,x,z,r)=>{const l=waysBy(list,x,z);for(let i=0;i<l.length;i++)if(nearer(l[i].line,x,z,l[i].width/2+r))return true;return false}
  const boxed=(l,x,z,r)=>{for(let i=0;i<l.length;i++){const b=l[i];if(!b.line&&b.h>(b.base??-Infinity)&&inside(b,x,z,r*.5))return true}return false}
  const crossed=(x,z,r)=>{for(let i=0;i<zebras.length;i++){const q=zebras[i];if(Math.hypot(q.p[0]-x,q.p[1]-z)<r+q.way.width/2)return true}return false}
  const world={
    tags,
    house:(x,z,r)=>anyAt(r<ROUND?solidsBy(houses,x,z):houses,x,z,r)||boxed(r<ROUND?solidsBy(t.solids,x,z):t.solids,x,z,r),
    street:(x,z,r)=>on(carriageways,x,z,r)||anyNear(t.rails||[],x,z,2)||anyNear(t.trams||[],x,z,2),
    marked:(x,z,r)=>on(marked,x,z,r),
    zebra:crossed,
    water:(x,z)=>waterbed(t,x,z),
    deck:(x,z)=>!!decks&&underDeck(decks,x,z,1)
  }
  yield
  // --- the walls
  const list=yield* walls(t,inside,own)
  yield
  const posters=(t.posters||[]).filter(s=>s.type==='wall'),plates=t.plates||[],shops=(t.places||[]).filter(q=>Number.isFinite(q.x))
  // B1279: and off the pipes, gas pipes and cabinets on the walls (utilities.js, recorded in the tile's kits).
  const fixed=t.kits?.wall||[]
  const byPipe=(x,z,w,y,h)=>{for(let i=0;i<fixed.length;i++){const q=fixed[i];if(Math.abs(q.x-x)<8&&Math.abs(q.z-z)<8&&Math.hypot(q.x-x,q.z-z)<(w+q.w)/2+.2&&(y==null||y-h/2<q.y1+.1&&y+h/2>q.y0-.1))return true}return false}
  const keep=(x,z,w,y,h=0)=>!thingBy(posters,x,z,w/2+.7)&&!thingBy(plates,x,z,w/2+.8)&&!byPipe(x,z,w,y,h)
  const homeKeep=(x,z,w,y,h)=>keep(x,z,w,y,h)&&!thingBy(shops,x,z,5)
  const tags1=wallSpots(list.filter(w=>!w.windows),world,{keep})
  yield
  const tags2=wallSpots(list.filter(w=>w.windows),world,{keep:homeKeep})
  const tagSpots=[...tags1,...tags2].slice(0,MOST.wall)
  yield
  // --- the lamp posts
  const posts=(t.things||[]).filter(q=>q.kind==='lamp'&&own(q.x,q.z)).map(q=>({x:q.x,y:q.y,z:q.z,r:q.shaft,thing:q}))
  const scraps=postSpots(posts,world)
  yield
  // --- the ground's sources
  // A forecourt: the paving under a petrol station's canopy and a metre round it (fuel.js), not the shop's light.
  // A stop's gum: by its shelter, off the kerb (buses.js: the shelter stands behind the pole).
  const src={bays:[],forecourts:(t.forecourts||[]).filter(f=>f.roof&&own(f.x,f.z)).map(f=>({x:f.x,z:f.z,a:f.a,l:f.roof[0]+2,w:f.roof[1]+2})),
    stops:(t.platforms||[]).filter(p=>own(p.x,p.z)).map(p=>({x:p.x-Math.sin(p.a)*1.2,z:p.z-Math.cos(p.a)*1.2})),
    shops:shops.filter(q=>own(q.x,q.z)).map(q=>({x:q.x,z:q.z,kiosk:/kiosk|putka/i.test([q.kind,q.type,q.shop,q.name].join(' '))})),
    schools:(t.schools||[]).filter(s=>own(s.x,s.z)),yards:[],garages:[],works:[]}
  // The bays of the car parks: on a mapped car park's ground, or where a car stands (car-parks.js leaves out places in
  // a house, on a feature's ground or by water, and the cars at the kerb stand on the street).
  const rings=(t.lots||[]).filter(l=>l.ring).map(l=>l.ring),standing=t.standing||[]
  for(const l of t.lots||[])if(l.row)for(const q of placesOf(l.row)){if(late())yield;if(own(q.x,q.z)&&(inRings(rings,q.x,q.z)||thingBy(standing,q.x,q.z,1.5)))src.bays.push(q)}
  for(const w of list){
    if(late())yield
    const len=Math.hypot(w.x1-w.x0,w.z1-w.z0),dx=(w.x1-w.x0)/len,dz=(w.z1-w.z0)/len
    // Only where a lane or a drive passes in front: the ground round a box in the grass stays clean.
    const lane=(x,z)=>on(t.ways,x,z,5)
    if(w.kind==='garage')for(let d=1.5;d<len-1;d+=3){const x=w.x0+dx*d,z=w.z0+dz*d;if(lane(x+w.nx*1.6,z+w.nz*1.6))src.garages.push({x,z,nx:w.nx,nz:w.nz})}
    if(w.kind==='industrial')for(let d=4;d<len-2;d+=8){const x=w.x0+dx*d,z=w.z0+dz*d;if(lane(x+w.nx*1.3,z+w.nz*1.3))src.works.push({x,z,nx:w.nx,nz:w.nz})}
  }
  // A yard: 6 m out from the middle of a long wall of a block of flats that does not face a street.
  for(const b of houses){
    if(!apartments.has(b.kind)||!b.face)continue
    if(late())yield
    for(const w of wallsOf(b.line,{base:0,top:1,kind:'yard',inside:(x,z)=>anyAt(solidsBy(houses,x,z),x,z,0)})){
      const len=Math.hypot(w.x1-w.x0,w.z1-w.z0)
      if(len<18)continue
      const x=(w.x0+w.x1)/2+w.nx*6,z=(w.z0+w.z1)/2+w.nz*6
      if(own(x,z)&&!on(carriageways,x,z,9))src.yards.push({x,z})
    }
  }
  yield
  const ground=yield* groundSpotting(src,world,{winter:today.season==='winter'})
  yield
  // --- the meshes
  const height=(x,z)=>t.height(x,z)+lift.symbol+.006
  const flat=[]
  for(const s of ground){
    if(late())yield
    // Each corner on the surface under it; the whole lifted where the ground mesh's triangle rises over its middle.
    const q=groundQuad(s,height),rise=Math.max(0,height(s.x,s.z)-q.corners.reduce((a,c)=>a+c[1],0)/4)
    for(const c of q.corners)c[1]+=rise
    flat.push({...q,uv:uvOf(s.kind,s.i),flip:s.flip,color:colorOf(s)})
  }
  if(late())yield
  if(flat.length)yield* mesh(t,flat,'ground','Kleebised maas')
  yield
  const upright=[]
  for(const s of tagSpots)upright.push({...wallQuad(s),uv:uvOf('tag',s.i),flip:false,color:colorOf(s)})
  // A lamp post's scraps and stickers are its decal plate (things.js): they go with it when a car knocks it over.
  const owners=new Map()
  for(const s of scraps){
    if(late())yield
    const [u0,v0,u1,v1]=uvOf(s.kind,s.i),mid=(u0+u1)/2,from=upright.length*4
    for(const q of postQuads(s))upright.push({...q,uv:q.half?[mid,v0,u1,v1]:[u0,v0,mid,v1],flip:false,color:colorOf(s)})
    if(!s.thing)continue
    if(owners.has(s.thing))owners.get(s.thing).count+=8
    else owners.set(s.thing,{from,count:8})
  }
  if(upright.length){
    const m=yield* mesh(t,upright,'wall','Kleebised seintel')
    for(const [q,plate] of owners){plate.mesh=m;(q.plates??=[]).push(plate)}
  }
  // What was placed, for the debug inspector and the screenshots.
  t.decals={ground,tags:tagSpots,scraps:scraps.map(({thing,...s})=>s)}
}
