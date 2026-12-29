// B1414: draws a big building from its server/landmarks.json entry (landmark-rules.js) instead of the generic box
// with flat windows: panel walls in metre-true textures, glass on the facades the entry names, glass entrance
// portals with canopies and the centre's name, sign bands with made-up names, loading docks with a trailer at the
// back, rooftop units, a parking deck on a raised part and cars in the car parks. A handful of meshes a building:
// walls, glass, trim and roofs are one sheet each, the boxes are batched with the tile.
import {T,group,box,cyl,sign} from './art.js'
import {part,steps} from './tile-guard.js'
import {paint,sheet} from './rita-art.js'
import {within} from './roadway.js'
import {parsing,owner,bays,distance} from './landmark-rules.js'
import {slab} from './props-rules.js'
import {late,finish} from './build-steps.js'
import {carAt,rankOf} from './car-parks-rules.js'
import {placing,park} from './parked-cars.js'
import {fullest} from './parked-hours-rules.js'
import {settle} from './parked-hours.js'
import {church} from './church.js'
import {townhouse} from './townhouse.js'
import {kissFountain} from './kiss-fountain.js'
import {linnahall} from './linnahall.js'
import {landmarkModel} from './landmark-models.js'
import {jaaniKirik} from './jaani-kirik-art.js'

const px=32,mats=new Map()
const once=(key,make)=>mats.get(key)||mats.set(key,make()).get(key)
// Wall panels, 3 m wide with joints every 1.2 m, two shades: uv in metres over 6 x 3.6.
const panels=c=>once('panel'+c,()=>new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.8,map:paint(6*px,3.6*px,(x,w,h)=>{
  const base=new T.Color(c)
  for(let i=0;i<2;i++){x.fillStyle='#'+base.clone().offsetHSL(0,0,i?-.025:.01).getHexString();x.fillRect(i*w/2,0,w/2,h)}
  x.fillStyle='rgba(30,36,40,.45)'
  for(let i=0;i<2;i++)x.fillRect(i*w/2,0,2,h)
  for(let j=0;j<3;j++)x.fillRect(0,j*h/3,w,1)
})}))
// Glass in a mullion grid of 1.5 x 1.8 m, lighter towards the top where it mirrors the sky.
const glazing=c=>once('glass'+c,()=>new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.18,metalness:.35,map:paint(3*px,3.6*px,(x,w,h)=>{
  const g=x.createLinearGradient(0,0,0,h),base=new T.Color(c)
  g.addColorStop(0,'#'+base.clone().offsetHSL(0,0,.16).getHexString());g.addColorStop(.5,c);g.addColorStop(1,'#'+base.clone().offsetHSL(0,0,-.05).getHexString())
  x.fillStyle=g;x.fillRect(0,0,w,h)
  x.fillStyle='#a7afb3'
  for(let i=0;i<2;i++)x.fillRect(i*w/2,0,3,h)
  for(let j=0;j<2;j++)x.fillRect(0,j*h/2,w,3)
})}))
const flat=(c,rough=.9)=>once('flat'+c,()=>new T.MeshStandardMaterial({color:c,roughness:rough,side:T.DoubleSide}))
// B1693: a shop's car park, at its fullest the share its entry gives.
const inBay=(b,y)=>({...carAt(b.x,b.z,b.a,b.paint),y,use:'shop',rank:rankOf(b.x,b.z)*fullest})
const area=l=>l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2
// Wall quads along a ring from y0 to y1, out metres in front of it (uv in metres / size).
function band(s,line,mx,mz,y0,y1,out,u=6,v=3.6,from=null){
  const sign=area(line)>0?-1:1
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],len=Math.hypot(c-a,d-b)
    if(len<.05)continue
    const tx=(c-a)/len,tz=(d-b)/len,nx=-tz*sign*out,nz=tx*sign*out,[s0,s1]=from?from(i-1,len):[0,len]
    if(s1<=s0)continue
    const P=(t,y)=>[a+tx*t+nx-mx,y,b+tz*t+nz-mz]
    s.quad(P(s0,y0),P(s1,y0),P(s1,y1),P(s0,y1),[s0/u,y0/v],[s1/u,y0/v],[s1/u,y1/v],[s0/u,y1/v])
  }
}
// A flat roof over a ring, wound to face up.
function roof(s,line,mx,mz,y,uv=4){
  const pts=line.slice(0,-1).map(([x,z])=>new T.Vector2(x-mx,z-mz))
  for(let [a,b,c] of T.ShapeUtils.triangulateShape(pts,[])){
    const [p,q,r]=[pts[a],pts[b],pts[c]]
    if((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)>0)[b,c]=[c,b]
    s.tri(...[a,b,c].map(i=>[pts[i].x,y,pts[i].y]),...[a,b,c].map(i=>[pts[i].x/uv,pts[i].y/uv]))
  }
}
const solid=(x,z,w,d,h,a)=>({x,z,w,d,h,a,c:Math.cos(a),s:Math.sin(a)})
// A seeded random for rooftop units: the same roof in every game.
function random(text){let r=[...text].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261)>>>0;return ()=>(r=Math.imul(r^r>>>15,2246822507)+0x6d2b79f5>>>0)/4294967296}
function* building(t,e){
  const [mx,mz]=e.middle,yb=Math.min(...e.outline.map(([x,z])=>t.height(x,z))),g=group(t.g,mx,yb,mz),H=e.h
  g.name=e.name
  const walls={},glass=sheet(),trim=sheet(),roofs={}
  const wall=c=>walls[c]||=sheet(),top=c=>roofs[c]||=sheet()
  // Main walls, glass from the plinth up where the entry says, plinth and coping in the trim colour.
  band(wall(e.panel),e.outline,mx,mz,-.8,H,0)
  for(const f of e.facades)band(glass,e.outline,mx,mz,.45,.45+(H-1.6)*f.glass,.06,3,3.6,(i,len)=>i===f.edge?[f.from,f.to]:[0,0])
  band(trim,e.outline,mx,mz,-.8,.45,.04)
  band(trim,e.outline,mx,mz,H-.5,H+.15,.05)
  roof(top(e.roofColour),e.outline,mx,mz,H-.05)
  t.solids.push({line:e.outline,h:yb+H,...e.box})
  if(late())yield
  // Raised parts: their walls above the main roof; a parking deck gets a parapet to lean on.
  for(const p of e.parts){
    const rail=p.roof==='parking'?1.1:0
    band(wall(p.wall),p.line,mx,mz,H-.3,p.h+rail,0)
    band(trim,p.line,mx,mz,p.h+rail-.4,p.h+rail+.12,.05)
    roof(top(p.roof==='parking'?'#55585b':e.roofColour),p.line,mx,mz,p.h)
    const b=p.line
    t.solids.push({line:b,h:yb+p.h,minX:Math.min(...b.map(q=>q[0])),maxX:Math.max(...b.map(q=>q[0])),minZ:Math.min(...b.map(q=>q[1])),maxZ:Math.max(...b.map(q=>q[1]))})
  }
  const rot=d=>Math.atan2(d.nx,d.nz),at=(d,u,v)=>[d.x+d.tx*u+d.nx*v-mx,d.z+d.tz*u+d.nz*v-mz]
  // Entrances: a glass box out of the wall, taller than the roof at a main door, doors, a canopy and the name.
  for(const d of e.entrances){
    if(late())yield
    const W=d.w,D=2.4,Hp=d.main?H+1.6:Math.min(H,7),a=rot(d),[cx,cz]=at(d,0,D/2)
    const P=(u,y,v)=>{const [x,z]=at(d,u,v);return [x,y,z]}
    const g0=.25,g1=Hp-(d.sign?2.4:.6)
    const pane=(u0,u1,y0,y1)=>glass.quad(P(u0,y0,D+.03),P(u1,y0,D+.03),P(u1,y1,D+.03),P(u0,y1,D+.03),[0,0],[(u1-u0)/3,0],[(u1-u0)/3,(y1-y0)/3.6],[0,(y1-y0)/3.6])
    if(d.walkin){
      // B1442: the porch one walks through into the mall's gallery (interiors.js, shop-room-rules.js keskus): hollow below
      // the gallery's ceiling, the glass front open where the door is; the gallery's room stands inside it.
      const [tx,tz]=at(d,0,D/2);box(g,e.trim,tx,(Hp+7.3)/2,tz,W,Hp-7.3,D).rotation.y=a
      pane(-W/2+.5,-.9,g0,g1);pane(.9,W/2-.5,g0,g1);pane(-.9,.9,2.7,g1)
    }else{
      box(g,e.trim,cx,Hp/2,cz,W,Hp,D).rotation.y=a
      pane(-W/2+.5,W/2-.5,g0,g1)
    }
    for(const u of [-W/2-.03,W/2+.03])glass.quad(P(u,g0,.4),P(u,g0,D-.4),P(u,g1,D-.4),P(u,g1,.4),[0,0],[(D-.8)/3,0],[(D-.8)/3,(g1-g0)/3.6],[0,(g1-g0)/3.6])
    const [ox,oz]=at(d,0,D+.08),[kx,kz]=at(d,0,D+1.9)
    if(!d.walkin){box(g,0x1c252c,ox,1.4,oz,4.4,2.8,.12).rotation.y=a;box(g,0xb9bec1,ox,1.4,oz,.08,2.8,.16).rotation.y=a}
    box(g,e.trim,kx,4.3,kz,W+3,.32,3.8).rotation.y=a
    for(const u of [-W/2-1,W/2+1]){const [px,pz]=at(d,u,D+3.4);cyl(g,0x9aa1a5,px,2.1,pz,.16,4.2,.16)}
    if(d.sign){const [sx,sz]=at(d,0,D+.06);sign(g,d.sign,sx,Hp-1.2,sz,W-1,1.5,d.bg||'#1f2f3c',d.fg||'#ffffff').rotation.y=a}
    t.solids.push(solid(d.x+d.nx*D/2,d.z+d.nz*D/2,W,D,yb+Hp,a))
    ;(t.covers??=[]).push(solid(d.x+d.nx*(D+1.9),d.z+d.nz*(D+1.9),W+3,3.8,yb+4.46,a)) // B1465
  }
  // Sign bands with made-up names: on the wall below the coping, or standing on the roof edge.
  for(const s of e.signs){
    if(late())yield
    const a=rot(s),y=s.top?H+s.size/2+.6:s.y??H-s.size/2-1,[bx,bz]=at(s,0,.15),[fx,fz]=at(s,0,.29)
    box(g,s.top?e.trim:0x2b3136,bx,y,bz,s.w+.5,s.size+.4,.25).rotation.y=a
    if(s.top)for(const u of [-s.w/3,s.w/3]){const [px,pz]=at(s,u,-.6);box(g,0x50585e,px,H+.3,pz,.2,.9,.2).rotation.y=a}
    sign(g,s.text,fx,y,fz,s.w,s.size,s.bg,s.fg).rotation.y=a
  }
  // Loading docks: a raised platform, roller doors with dark seals, bumpers, a canopy, maybe a parked trailer.
  for(const d of e.docks){
    if(late())yield
    const a=rot(d),W=d.doors*4.6+1,[px,pz]=at(d,0,1.25)
    box(g,0x9c9a94,px,.6,pz,W,1.2,2.5).rotation.y=a
    t.props.push(slab(d.x+d.nx*1.25,d.z+d.nz*1.25,W,2.5,yb+1.2,a))
    for(let k=0;k<d.doors;k++){
      if(late())yield
      const u=(k-(d.doors-1)/2)*4.6,[x0,z0]=at(d,u,.04),[x1,z1]=at(d,u,.09)
      box(g,0x2a2d30,x0,3,z0,3.8,3.9,.08).rotation.y=a
      box(g,0x8e969c,x1,3,z1,3.2,3.5,.06).rotation.y=a
      for(const v of [-1.3,1.3]){const [bx,bz]=at(d,u+v,2.55);box(g,0x1b1b1b,bx,.9,bz,.35,.5,.2).rotation.y=a}
    }
    const [cx,cz]=at(d,0,1.8);box(g,e.trim,cx,5.4,cz,W+1,.25,3.6).rotation.y=a
    ;(t.covers??=[]).push(solid(d.x+d.nx*1.8,d.z+d.nz*1.8,W+1,3.6,yb+5.53,a))
    if(d.truck){
      // A semitrailer backed up to the first door, on its landing legs.
      const u=-(d.doors-1)/2*4.6,[tx,tz]=at(d,u,2.5+6.4),[wx,wz]=at(d,u,2.5+10.5),[lx,lz]=at(d,u,2.5+2.5)
      box(g,0xeeeeea,tx,2.75,tz,2.55,3,12.6).rotation.y=a
      box(g,0x1e1e1e,wx,.6,wz,2.4,1.1,3).rotation.y=a
      box(g,0x5a5f63,lx,.65,lz,2.1,1.2,.2).rotation.y=a
      t.solids.push(solid(d.x+d.nx*8.9+d.tx*u,d.z+d.nz*8.9+d.tz*u,2.6,12.6,yb+4.3,a))
    }
  }
  // Rooftop units on the main roof, 5 m in from the edge and off the raised parts.
  const rand=random(e.id),main=e.outline.reduce((m,p,i,l)=>{if(!i)return m;const len=Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1]);return len>m[0]?[len,Math.atan2(p[0]-l[i-1][0],p[1]-l[i-1][1])]:m},[0,0])[1],spots=[]
  for(let k=0;k<e.units*12&&spots.length<e.units;k++){
    if(late())yield
    const x=e.box.minX+rand()*(e.box.maxX-e.box.minX),z=e.box.minZ+rand()*(e.box.maxZ-e.box.minZ)
    if(!within(e.outline,x,z)||distance(e.outline,x,z)<5||e.parts.some(p=>within(p.line,x,z)||distance(p.line,x,z)<3)||spots.some(([u,v])=>Math.hypot(u-x,v-z)<7))continue
    spots.push([x,z])
    const w=2.4+rand()*2,d=1.8+rand()*1.6
    box(g,0xb8bcbe,x-mx,H+.8,z-mz,w,1.6,d).rotation.y=main
    cyl(g,0x3c4246,x-mx,H+1.7,z-mz,1.1,.2,1.1)
  }
  // Cars on the parking deck, with the bay lines painted.
  for(const lot of e.parking.filter(l=>l.roof)){
    const deck=e.parts.find(p=>p.roof==='parking'&&within(p.line,...lot.line[0]))||e.parts.find(p=>p.roof==='parking'),y=deck?deck.h:H
    for(const b of bays({...lot,share:1},5)){if(late())yield;for(const side of [-1.35,1.35])box(g,0xe8e8e2,b.x+Math.cos(b.a)*side-mx,y+.02,b.z-Math.sin(b.a)*side-mz,.12,.03,4.8).rotation.y=b.a}
    yield
    // B1640: on the list of the shapes by the camera (parked-real.js), never to be driven off a roof.
    ;(t.decked||=[]).push(...(yield* placing(t.g,settle(t,bays(lot,11).map(b=>inBay(b,yb+y+.02))))).filter(q=>!q.off))
  }
  for(const [c,s] of Object.entries(walls)){yield;const m=panels(c);if(late())yield;g.add(s.mesh(m))}
  for(const [c,s] of Object.entries(roofs)){if(late())yield;g.add(s.mesh(flat(c)))}
  yield;const pane=glazing(e.glass);if(late())yield
  g.add(glass.mesh(pane),trim.mesh(flat(e.trim,.7)))
}
// Cars in the car parks on the ground, each built by the tile it stands in.
function* parked(t,e){
  const list=[]
  for(const lot of e.parking.filter(l=>!l.roof))for(const b of bays(lot,7)){
    if(late())yield
    const [ox,oz]=owner([b.x,b.z])
    if(ox!==t.x||oz!==t.z||t.ways.some(w=>distance(w.line,b.x,b.z)<w.width/2+1.2))continue
    list.push(inBay(b,t.height(b.x,b.z)+.09))
  }
  yield
  park(t,yield* placing(t.g,settle(t,list)))
}
// The landmarks a tile's data carries (server/geo.mjs); each building is built by the tile holding its middle.
export const marks=tile=>finish(marking(tile))
export function* marking(tile){return tile?.landmarks?(yield* parsing(tile.landmarks)).map(e=>tile.shapes?.[e.id]?{...e,shape:tile.shapes[e.id]}:e):[]} // B2004: shapes, of those this tile draws
export function* landmarks(t){
  for(const e of t.marks||[]){
    yield
    const [ox,oz]=owner(e.middle)
    if(e.model==='linnahall'&&ox===t.x&&oz===t.z)yield* steps(t,'Linnahall',linnahall(t)) // B2001: a model of its own, built in steps
    else if(e.model==='jaani'&&ox===t.x&&oz===t.z)yield* steps(t,e.name,jaaniKirik(t)) // B2201
    else if(e.model&&ox===t.x&&oz===t.z)yield* steps(t,e.name,landmarkModel(t,e)) // B2004
    yield* steps(t,'maamärk '+(e.name||e.id||''),(function*(){ // B1979; B1982: in steps
      if(ox===t.x&&oz===t.z&&!e.model)yield* (e.church?church:e.house?townhouse:building)(t,e) // B1456: a church has its own model, B1458: a street house too
      if(ox===t.x&&oz===t.z&&e.fountain)kissFountain(t,e) // B1607
      yield
      yield* parked(t,e)
    })(),{where:{x:e.middle[0],z:e.middle[1]}})
  }
}
