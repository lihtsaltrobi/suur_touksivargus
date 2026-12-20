// B1500: an OSM bridge over water (no measured deck) had only its road strips at the deck height, so a village
// footbridge looked like a path on the water. Now a slab under the deck and a railing along each side, in pieces
// that follow its hump (streets.js overWater), drawn by the tile that holds each piece.
// B1539: every other OSM bridge without a measured deck too (over a road, a railway or a dip): a slab where the deck
// stands clear of the ground, a concrete parapet with a steel rail on top along a carriageway's sides (a footbridge
// keeps its railing) and a pillar every 16 m where it stands high, never on a road or track under it
// (markings-rules.js bridgePieces). Boxes, so they join the tile's batched shapes and cost no draw calls.
import {group,box} from './art.js'
import {deck,overWater,terrain} from './streets.js'
import {look} from './road-surface.js'
import {carrier} from './grades.js'
import {bridgePieces} from './markings-rules.js'
import {distance} from './shapes.js'

const concrete=0x9c9a92,steel=0x6f7378,wood=0x8a6a48,plank=0x9b7b55,slab=.3,piece=1,parapet=0x8f8d86
// Where the railing stands, metres from the middle: past the pavements of a wide paved street, else at the edge.
export const railAt=w=>w.width>=6&&look(w).paved?w.width/2+2.1:w.width/2+.15
export function waterBridges(t,fitted){
  const here=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  for(const w of t.ways||[]){
    if(!w.bridge)continue
    if(!overWater(t,w).over){overland(t,w,here,fitted?.has(w));continue}
    const foot=w.width<4,rail=railAt(w),wide=2*rail+.2
    for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],l=Math.hypot(bx-ax,bz-az)
      if(l<.1)continue
      const ux=(bx-ax)/l,uz=(bz-az)/l,n=Math.max(1,Math.round(l/piece)),long=l/n,a=Math.atan2(ux,uz)
      for(let k=0;k<n;k++){
        const s=(k+.5)*long,x=ax+ux*s,z=az+uz*s
        if(!here(x,z))continue
        const at=e=>deck(t,ax+ux*(s+e),az+uz*(s+e),w),y=at(0)
        if(y==null)continue
        const o=group(t.g,x,y,z,a)
        o.rotation.set(-Math.atan((at(long/2)-at(-long/2))/long),a,0,'YXZ')
        box(o,foot?plank:concrete,0,-slab/2-.04,0,wide,slab,long+.04) // its top just under the road
        if(fitted?.has(w))continue // B1534: the city model supplies the railing
        for(const side of [-1,1]){
          const u=side*rail
          box(o,foot?wood:steel,u,1,0,.07,.07,long+.04) // the handrail
          if(!foot)box(o,steel,u,.55,0,.04,.04,long+.04)
          if(k%2===0)box(o,foot?wood:steel,u,.5,0,.08,1,.08) // a post every other piece
        }
      }
    }
  }
}
// B1539: a bridge over land. Not one that rides a measured deck: road-deck.js draws those.
function overland(t,w,here,fitted){
  if(t.grid&&t.grades?.length&&carrier(t.grades,w))return
  const foot=w.width<4,rail=railAt(w),wide=2*rail+.2,under=(t.ways||[]).filter(o=>o!==w&&!o.bridge&&o.width>=2)
  const blocked=(x,z)=>under.some(o=>distance(o.line,x,z,o.width/2+1.2)<o.width/2+1.2)||(t.rails||[]).some(l=>distance(l,x,z,2.6)<2.6)
  const at=(x,z)=>deck(t,x,z,w)
  for(const p of bridgePieces(w.line,at,(x,z)=>terrain(t,x,z),blocked)){
    if(!here(p.x,p.z))continue
    const [x0,z0,x1,z1]=p.ends,y0=at(x0,z0)??p.y,y1=at(x1,z1)??p.y
    const o=group(t.g,p.x,p.y,p.z,p.a)
    o.rotation.set(-Math.atan((y1-y0)/p.long),p.a,0,'YXZ')
    // The slab where the deck stands clear of the ground, its top just under the road.
    if(p.gap>.35)box(o,foot?plank:concrete,0,-Math.min(p.gap,.7)/2-.04,0,wide,Math.min(p.gap,.7),p.long+.04)
    if(fitted)continue // B1534: the model supplies the parapets and supports
    for(const side of [-1,1]){
      const u=side*rail
      if(foot){box(o,wood,u,1,0,.07,.07,p.long+.04);box(o,wood,u,.5,0,.08,1,.08);continue}
      box(o,parapet,u,.45,0,.28,.9,p.long+.04) // the parapet
      box(o,steel,u,1.08,0,.06,.06,p.long+.04) // and its rail
      box(o,steel,u,.97,0,.05,.22,.05)
    }
    // A pillar under the middle, from the slab down into the ground.
    if(p.pillar)box(o,parapet,0,-(p.gap+.3)/2,0,Math.min(2.4,wide*.3),p.gap+.3,1.2)
  }
}
