// B1500: an OSM bridge over water (no measured deck) had only its road strips at the deck height, so a village
// footbridge looked like a path on the water. Now a slab under the deck and a railing along each side, in pieces
// that follow its hump (streets.js overWater), drawn by the tile that holds each piece.
import {group,box} from './art.js'
import {deck,overWater} from './streets.js'
import {look} from './road-surface.js'

const concrete=0x9c9a92,steel=0x6f7378,wood=0x8a6a48,plank=0x9b7b55,slab=.3,piece=1
// Where the railing stands, metres from the middle: past the pavements of a wide paved street, else at the edge.
export const railAt=w=>w.width>=6&&look(w).paved?w.width/2+2.1:w.width/2+.15
export function waterBridges(t){
  const here=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  for(const w of t.ways||[]){
    if(!w.bridge||!overWater(t,w).over)continue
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
