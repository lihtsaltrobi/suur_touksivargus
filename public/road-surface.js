// B1411: what a road is made of, from its OSM surface, tracktype and smoothness, as one of a few classes.
// The archives and live ways carry it as way.surface (left out for asphalt). Pure, for the server, tools and tests.
import {cells} from './near-cells.js'
import {OnKey} from './on-key.js'
export const classes=['asphalt','concrete','paving_stones','sett','compacted','gravel','dirt','grass']
const tagged={asphalt:'asphalt',chipseal:'asphalt',paved:'asphalt',metal:'asphalt',tartan:'asphalt',
  concrete:'concrete',paving_stones:'paving_stones',bricks:'paving_stones',brick:'paving_stones',stone:'paving_stones',
  sett:'sett',cobblestone:'sett',unhewn_cobblestone:'sett',compacted:'compacted',fine_gravel:'compacted',
  gravel:'gravel',pebblestone:'gravel',rock:'gravel',shells:'gravel',
  unpaved:'dirt',ground:'dirt',dirt:'dirt',earth:'dirt',mud:'dirt',sand:'dirt',woodchips:'dirt',clay:'dirt',
  grass:'grass',grass_paver:'grass'}
// A track without a surface: grade1 is hard, grade5 a grassy pair of ruts.
const grades={grade1:'asphalt',grade2:'gravel',grade3:'gravel',grade4:'dirt',grade5:'grass'}
// Only a rough way without any other hint says something: a "bad" street is still asphalt.
const rough={very_bad:'dirt',horrible:'dirt',very_horrible:'grass',impassable:'grass'}
export function surfaceClass(tags={}){
  // "paving_stones:30", "concrete:plates", "sett;asphalt": the first value and its stem.
  const s=String(tags.surface||'').split(';')[0].trim()
  const known=tagged[s]||tagged[s.split(':')[0]]
  if(known)return known
  if(grades[tags.tracktype])return grades[tags.tracktype]
  if(rough[tags.smoothness])return rough[tags.smoothness]
  return tags.highway==='track'?'dirt':'asphalt'
}
// The look, grip and feel of each class. color: carriageway, path: a footway or cycleway of it, grip: share of
// the dry asphalt grip, shake: camera rumble in metres at 15 m/s and over (view.js G.shake), sound: the tyre and
// step kind (surface-rules.js, whoosh-rules.js), lined: lane and edge markings, paved: kerbs and pavements beside it.
// B1712: asphalt a warm neutral grey (docs/art-direction.md palette), not the old blue-grey 0x454b60 of the same
// lightness; worn: what the most worn street pales to (asphalt-rules.js PALE). Day and night alike; rain darkens it.
export const surfaces={
  asphalt:{color:0x4d4c4a,worn:0x62605b,path:0xd9cdb6,grip:1,shake:0,sound:'asphalt',lined:true,paved:true},
  concrete:{color:0x8b8c88,path:0xc4c2ba,grip:1,shake:0,sound:'asphalt',lined:true,paved:true},
  paving_stones:{color:0x7a7775,path:0xb9aea4,grip:.95,shake:.012,sound:'asphalt',lined:false,paved:true},
  sett:{color:0x6f6862,path:0x8a827a,grip:.85,shake:.034,sound:'cobbles',lined:false,paved:true},
  compacted:{color:0x9c8c70,path:0xb6a587,grip:.85,shake:.012,sound:'gravel',lined:false,paved:false},
  gravel:{color:0x8e8472,path:0xa69c8a,grip:.72,shake:.022,sound:'gravel',lined:false,paved:false},
  dirt:{color:0x7a6148,path:0x87705a,grip:.65,shake:.026,sound:'dirt',lined:false,paved:false},
  grass:{color:0x5f7040,path:0x6d7d4a,grip:.55,shake:.02,sound:'grass',lined:false,paved:false},
}
export const look=way=>surfaces[way?.surface]||surfaces.asphalt
// The shader's pattern number (winter.js road patch): the index in classes.
export const pattern=way=>Math.max(0,classes.indexOf(way?.surface||'asphalt'))
// Loose ground: dust when dry, mud when wet, no slush.
export const loose=kind=>!!surfaces[kind]&&!surfaces[kind].paved
// Grip and rumble for a vehicle at speed v (m/s) on a class.
// B2265: an unpaved road's tracks, loose stones and washboard have their own (gravel-rules.js holdOn); this is a rough mean.
export const grip=kind=>(surfaces[kind]||surfaces.asphalt).grip
export const rumble=(kind,v)=>(surfaces[kind]||surfaces.asphalt).shake*Math.min(1,Math.abs(v||0)/15)
// The class under (x,z): the way whose edge (plus its pavement on a carriageway) is closest, or null off them all.
// B1735: only the pieces of line near the point are measured (near-cells.js), found once for a tile's list of ways: a
// rebuilt tile brings a new list.
const pieces=new OnKey(),WIDEST=6
function near(ways,x,z){
  let find=pieces.get(ways)
  if(!find){
    const list=[]
    for(const w of ways)for(let k=1,s=0;k<w.line.length;k++){const p=w.line[k-1],q=w.line[k];list.push({w,p,q,s,reach:w.width/2+(w.width>=4?3.5:.1)});s+=Math.hypot(q[0]-p[0],q[1]-p[1])}
    // (WIDEST: the widest pavement, kerb-rules.js WALK.max, for hardAt.)
    pieces.set(ways,find=cells(list,({w,p,q,reach})=>{const r=Math.max(reach,w.width>=6?w.width/2+WIDEST:0);return [Math.min(p[0],q[0])-r,Math.max(p[0],q[0])+r,Math.min(p[1],q[1])-r,Math.max(p[1],q[1])+r]}))
  }
  return find(x,z)
}
// B2265: the same with where on it the point lies, into out: kind, m metres off its middle, half its width, and its way (dx, dz) there.
export function roadAt(ways,x,z,out={}){
  let best=Infinity;out.kind=null
  if(!ways)return out
  const list=near(ways,x,z)
  for(let i=0;i<list.length;i++){
    const {w,p,q,reach}=list[i],a=p[0],b=p[1],dx=q[0]-a,dz=q[1]-b,l=dx*dx+dz*dz||1
    const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l)),d=Math.hypot(x-a-dx*f,z-b-dz*f),half=w.width/2,gap=d-half
    if(gap<best&&gap<reach-half){best=gap;out.kind=w.surface||'asphalt';out.m=d;out.half=half;const n=Math.sqrt(l);out.dx=dx/n;out.dz=dz/n;if((x-a)*dz-(z-b)*dx>0)out.m=-d}
  }
  return out
}
// B2432: whether asphalt, stone or concrete is drawn at (x,z): a way's own width and, beside(way, s, side) metres past it, the street's pavement there (side -1 its
// right, +1 its left, s metres along it). roadAt() counts some metres beside any street as the street, whatever lies there: a green strip too. inset: this far inside it.
export function hardAt(ways,x,z,beside=()=>0,inset=0){
  if(!ways)return false
  const list=near(ways,x,z)
  for(let i=0;i<list.length;i++){
    const {w,p,q,s}=list[i];if(w.tunnel||loose(w.surface))continue
    const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.sqrt(dx*dx+dz*dz)||1,ux=x-p[0],uz=z-p[1],f=Math.max(0,Math.min(l,(ux*dx+uz*dz)/l)),past=Math.hypot(ux-dx*f/l,uz-dz*f/l)+inset-w.width/2
    if(past<=0||past<=WIDEST+1&&past<=beside(w,s+f,ux*dz-uz*dx>0?1:-1))return true
  }
  return false
}
const found={}
export const surfaceAt=(ways,x,z)=>roadAt(ways,x,z,found).kind
