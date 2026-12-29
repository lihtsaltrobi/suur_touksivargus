// B1279: the street's utilities (utility-rules.js has the rules): the grey power and green telecom distribution
// cabinets at the back edge of the town's pavements, and the small brick transformer houses (alajaam) in the yards of
// the blocks of flats where the map has none (OSM building=service or power ones are drawn as houses, facades.js and
// utilities.js). Put up after the bins (street-bins.js), clear of everything standing there; drawn into the tile's
// facade kits (facade-kits.js), so they cost instances, not draw calls. Each is solid (props-rules.js) and gets its
// contact pad (contact-pads.js reads t.utilityPads).
import {kerbs} from './streets.js'
import {edges} from './road-joins.js'
import {flareAt} from './street-edge-rules.js' // B1745
import {waterbed} from './sea.js'
import {inTheWay,onTrack} from './track-way.js' // B2139
import {slab as propSlab} from './props-rules.js'
import {seedOf} from './material-variety-rules.js'
import {spaced} from './street-bins-rules.js'
import {places as placesOf} from './car-parks-rules.js'
import {sidesOf,fronts} from './facade-details.js'
import {late} from './build-steps.js'
import {nearestEdge,nearer} from './shapes.js'
import {solidsBy,waysBy,ROUND} from './squares-rules.js'
import {place} from './street-model.js'
import {CABINET,SUBSTATION,SERVED,PAINTS,alongLine,cabinetAt,roomFor,yardSpots,hash,farOf} from './utility-rules.js'

const hex=c=>typeof c==='string'?parseInt(c.slice(1),16):c
const inBox=(b,x,z,r)=>{const u=x-b.x,v=z-b.z,c=b.c??1,s=b.s??0;return Math.abs(u*c-v*s)<(b.w||0)/2+r&&Math.abs(u*s+v*c)<(b.d||0)/2+r}
const inRing=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const p=ring[i],q=ring[j],b=p[1],v=q[1];if(b>z!==v>z&&x<(q[0]-p[0])*(z-b)/(v-b)+p[0])c=!c}return c}

// B1982: in loops, the cheap look at how far off first: it is asked thousands of times for a tile, with hundreds of trees each time. Of the module: made
// anew for each tile it began every time as code not yet compiled, with an object for every fraction.
function close(list,x,z,r){
  for(let i=0;i<list.length;i++){const q=list[i],dx=q.x-x,dz=q.z-z;if(dx<r&&dx>-r&&dz<r&&dz>-r&&Math.hypot(dx,dz)<r)return true}
  return false
}
// Whether anything stands within r of x, z on tile t: the street's things and solids, kept spots, parked cars and
// scooters, the houses, water, a school's door, trees, car parks and their bays. B1283: the stories ask it too.
export function busyOf(t,inside){
  const things=t.things||[],trunks=t.g?.userData?.trunks||[],lots=(t.lots||[]).filter(l=>l.ring).map(l=>l.ring)
  const bays=(t.lots||[]).filter(l=>l.row).flatMap(l=>placesOf(l.row))
  const trunk=(x,z,r)=>{
    for(let i=0;i<trunks.length;i++){const q=trunks[i],k=r+.9,dx=q[0]-x,dz=q[1]-z;if(dx<k&&dx>-k&&dz<k&&dz>-k&&Math.hypot(dx,dz)<k)return true}
    return false
  }
  const kept=(x,z,r)=>{const l=t.keep||[];for(let i=0;i<l.length;i++){const q=l[i];if(Math.hypot(q[0]-x,q[1]-z)<q[2]+r)return true}return false}
  const slab=(x,z,r)=>{const l=t.props||[];for(let i=0;i<l.length;i++){const b=l[i];if(Math.abs(b.x-x)<8&&Math.abs(b.z-z)<8&&inBox(b,x,z,r))return true}return false}
  const solid=(x,z,r)=>{const l=r+.2<ROUND?solidsBy(t.solids,x,z):t.solids;for(let i=0;i<l.length;i++){const b=l[i];if(b.line?inside(b,x,z,r+.2):inBox(b,x,z,r))return true}return false}
  // Only a ring whose box the spot reaches can hold it.
  const boxes=lots.map(l=>{let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;for(const [x,z] of l){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}return [a,b,c,d]})
  const lot=(x,z,r)=>{
    for(let i=0;i<lots.length;i++){
      const l=lots[i],b=boxes[i];if(x+r<b[0]||x-r>b[1]||z+r<b[2]||z-r>b[3])continue
      if(inRing(l,x,z)||inRing(l,x+r,z+r)||inRing(l,x+r,z-r)||inRing(l,x-r,z+r)||inRing(l,x-r,z-r))return true
    }
    return false
  }
  return (x,z,r)=>close(things,x,z,r+.8)||slab(x,z,r)||kept(x,z,r)||close(t.rides||[],x,z,r+1.5)||solid(x,z,r)||waterbed(t,x,z)||close(t.schools||[],x,z,r+3)||inTheWay(t,x,z,r)||
    trunk(x,z,r)||lot(x,z,r)||close(t.standing||[],x,z,r+2.5)||close(bays,x,z,r+3)
}
export function* streetUtilities(t,inside,distance){
  const kits=t.kits
  if(!kits)return {cabinets:0,substations:0}
  const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const shared=kerbs(t),busy=busyOf(t,inside)
  const pads=t.utilityPads=[] // fresh each build: a rebuilt tile starts from its old one as prototype
  // --- the distribution cabinets, along the streets with pavements
  const ways=(t.ways||[]).filter(w=>w.width>=6&&!w.bridge&&!w.tunnel&&w.passage!==true),crossings=shared.zebras||[]
  const found=[]
  for(const way of ways){
    if(late())yield
    const W=shared.width(way)
    if(!roomFor(W))continue
    const spots=alongLine(way.line,CABINET.step,hash(way.line[0][0],way.line[0][1],62)*CABINET.step)
    for(const p of spots)for(const s of [1,-1]){
      if(hash(p.x+s,p.z,63)>=CABINET.share)continue
      const q=cabinetAt(p,way.width+2*flareAt(way,p.at,s),W,s)
      if(!own(q.x,q.z)||!(edges(way,p.at)&(s>0?8:4))||shared.under(q.x,q.z,null,-.3))continue
      if(crossings.some(c=>Math.hypot(c.p[0]-q.x,c.p[1]-q.z)<c.way.width/2+6))continue
      // Off a corner: no other street within a few metres (the sight lines at a junction).
      if(waysBy(t.ways,q.x,q.z).some(w=>w!==way&&w.width>=3&&nearer(w.line,q.x,q.z,w.width/2+3)))continue
      if(busy(q.x,q.z,Math.max(q.w,q.d)/2+.3))continue
      found.push(q)
    }
  }
  found.sort((p,q)=>hash(p.x,p.z,64)-hash(q.x,q.z,64))
  const cabinets=spaced(found,CABINET.apart).slice(0,CABINET.most)
  for(const q of cabinets){
    const y=t.height(q.x,q.z),a=Math.atan2(q.nx,q.nz)
    // B1825: the model is the grey one's size; a green one has no sign on its door.
    const colour=q.green?PAINTS.green:PAINTS.grey,P=CABINET.plinth,whole=CABINET.grey
    if(!place(t.g,'cabinet',{x:q.x,y,z:q.z,a,scale:[q.w/whole.w,(P+q.h)/(P+whole.h),q.d/whole.d],foot:()=>.1,
      colours:{case:hex(colour),cover:hex(colour),...q.green?{warn:hex(colour)}:{}}}))cabinet(kits,q,y)
    t.props.push(propSlab(q.x,q.z,q.w+.08,q.d+.08,y+q.h+.15,a))
    pads.push({x:q.x,z:q.z,w:q.w+.08,d:q.d+.08,a,kind:'cabinet'})
  }
  // --- the transformer houses, in the yards behind the blocks
  const mapped=(t.addresses||[]).filter(r=>r[4]==='service'||r[4]==='power').map(r=>({x:r[0],z:r[1]}))
  const streets=t.ways.filter(w=>w.width>=6),near=(x,z)=>nearestEdge(streets,x,z,60)
  const S=SUBSTATION,reach=Math.hypot(S.w,S.d)/2,yards=[]
  for(const b of t.solids){
    if(!b.line||!SERVED.has(b.kind)||hash(b.minX,b.minZ,65)>=S.share)continue
    if(late())yield
    const plain=b.line.slice(0,String(b.line[0])===String(b.line.at(-1))?-1:undefined)
    if(plain.length<3)continue
    const area=plain.reduce((s,p,k)=>s+plain[(k+plain.length-1)%plain.length][0]*p[1]-p[0]*plain[(k+plain.length-1)%plain.length][1],0)
    const {back}=fronts(sidesOf(plain,area<0?-1:1),s=>near((s.a.x+s.b.x)/2+s.nx*4,(s.a.y+s.b.y)/2+s.nz*4))
    if(!back)continue
    for(const q of yardSpots([(back.a.x+back.b.x)/2,(back.a.y+back.b.y)/2],[back.nx,back.nz],back.len)){
      if(!own(q.x,q.z)||mapped.some(m=>Math.hypot(m.x-q.x,m.z-q.z)<S.apart))continue
      if(waysBy(t.ways,q.x,q.z).some(w=>distance(w.line,q.x,q.z)<w.width/2+S.path+reach)||onTrack(t,q.x,q.z,4+reach))continue
      if(t.solids.some(o=>o.line&&inside(o,q.x,q.z,S.house+reach))||busy(q.x,q.z,reach+S.clear-.8))continue
      const ys=[[1,1],[1,-1],[-1,1],[-1,-1]].map(([u,v])=>t.height(q.x+q.nz*u*S.w/2+q.nx*v*S.d/2,q.z-q.nx*u*S.w/2+q.nz*v*S.d/2))
      if(Math.max(...ys)-Math.min(...ys)>.6)continue
      yards.push({...q,y:Math.min(...ys)});break
    }
  }
  yards.sort((p,q)=>hash(p.x,p.z,66)-hash(q.x,q.z,66))
  const houses=spaced(yards,S.apart).slice(0,S.most)
  for(const q of houses){
    const a=Math.atan2(q.nx,q.nz)
    substation(kits,q)
    t.props.push(propSlab(q.x,q.z,S.w+.4,S.d+.4,q.y+S.h+.3,a))
    pads.push({x:q.x,z:q.z,w:S.w+.12,d:S.d+.12,a,kind:'substation'})
  }
  return {cabinets:cabinets.length,substations:houses.length}
}

// A cabinet q (utility-rules.js cabinetAt) standing at y: plinth, body, lid, the seam of its doors, the lock and on a
// power cabinet the high voltage sign. Kept whole while its square is drawn (far 0), not flattened as a wall's part.
export function cabinet(kits,q,y){
  const n=[q.nx,q.nz],t=[n[1],-n[0]],bx=q.x-q.nx*q.d/2,bz=q.z-q.nz*q.d/2,colour=q.green?PAINTS.green:PAINTS.grey,P=CABINET.plinth,o={far:0}
  kits.house(y,.5,seedOf(q.x,q.z))
  kits.slab(bx,y+P/2-.05,bz,n,q.w+.08,P+.1,q.d+.08,PAINTS.plinth,{...o,out:-.04})
  kits.slab(bx,y+P+q.h/2,bz,n,q.w,q.h,q.d,colour,o)
  kits.slab(bx,y+P+q.h+.03,bz,n,q.w+.07,.06,q.d+.07,colour,{...o,out:-.035})
  if(!q.green)kits.slab(bx,y+P+q.h/2,bz,n,.025,q.h-.12,.012,PAINTS.fan,{out:q.d,far:farOf(.06)})
  kits.slab(bx+t[0]*.08,y+P+q.h*.55,bz+t[1]*.08,n,.03,.09,.025,PAINTS.fan,{out:q.d,far:farOf(.09)})
  if(!q.green)kits.slab(bx-t[0]*q.w*.26,y+P+q.h*.74,bz-t[1]*q.w*.26,n,.15,.15,.01,PAINTS.sign,{out:q.d,far:farOf(.15)})
}
// A transformer house q {x, z (its middle), nx, nz (its door's side), y}: on a concrete plinth, brick walls under a
// flat roof with its eaves, a steel double door with the sign, louvres in its sides.
export function substation(kits,q){
  const S=SUBSTATION,n=[q.nx,q.nz],t=[n[1],-n[0]],y=q.y,o={far:0}
  const bx=q.x-n[0]*S.d/2,bz=q.z-n[1]*S.d/2,wall=hash(q.x,q.z,67)<.6?PAINTS.silicate:PAINTS.brick
  kits.house(y,.7,seedOf(q.x,q.z))
  kits.slab(bx,y+.025,bz,n,S.w+.12,.65,S.d+.12,PAINTS.plinth,{...o,out:-.06})
  kits.slab(bx,y+.35+(S.h-.35)/2,bz,n,S.w,S.h-.35,S.d,wall,o)
  kits.slab(bx,y+S.h+.1,bz,n,S.w+.45,.2,S.d+.45,PAINTS.roof,{...o,out:-.225})
  // The door off-centre on the front, its seam, the sign; a louvre beside it.
  const dx=bx-t[0]*.8,dz=bz-t[1]*.8
  kits.slab(dx,y+.35+1.1,dz,n,1.78,2.28,.04,'#4c5558',{...o,out:S.d})
  kits.slab(dx,y+.35+1.08,dz,n,1.66,2.16,.05,PAINTS.door,{...o,out:S.d})
  kits.slab(dx,y+.35+1.08,dz,n,.03,2.1,.06,'#3b4245',{out:S.d,far:farOf(.06)})
  kits.slab(dx+t[0]*.4,y+1.95,dz+t[1]*.4,n,.3,.3,.07,PAINTS.sign,{out:S.d,far:farOf(.3)})
  const lx=bx+t[0]*1.3,lz=bz+t[1]*1.3
  louvreAt(kits,[lx,lz],n,y+2.15,S.d)
  // And one high in each end wall.
  for(const s of [-1,1]){
    const m=[q.x+t[0]*s*S.w/2,q.z+t[1]*s*S.w/2],e=[t[0]*s,t[1]*s]
    louvreAt(kits,m,e,y+2.15,0)
  }
}
function louvreAt(kits,[x,z],n,yy,out){
  kits.slab(x,yy,z,n,.9,.6,.04,PAINTS.louvre,{out,far:0})
  for(const k of [-1,0,1])kits.slab(x,yy+k*.17,z,n,.86,.05,.08,PAINTS.plinth,{out:out+.02,far:farOf(.05)})
}
