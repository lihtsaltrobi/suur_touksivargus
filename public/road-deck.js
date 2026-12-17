// B1421: the body of a measured road deck (server/grades.json kind deck): a concrete slab under the road
// with piers where traffic fits under it, and a solid wall down to the ground on the low ramps.
import {group,box} from './art.js'
import {deckLevel} from './grades.js'
import {terrain} from './streets.js'

const concrete=0x9c9a92,edge=0x7f7d77,piece=4,slab=1.2,clear=4.5,every=32
// Whether a road or track of the tile passes within r of a point, so a pier never stands on it
// (B1420: the Pärnu mnt viaduct spans four tracks).
const near=(line,width,x,z,r)=>line.some(([ax,az],i)=>{
  const [bx,bz]=line[i+1]||line[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
  const f=len2?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2)):0
  return Math.hypot(x-ax-dx*f,z-az-dz*f)<r+width/2
})
const onRoad=(t,x,z,r)=>t.ways.some(w=>near(w.line,w.width,x,z,r))||(t.rails||[]).some(l=>near(l,3.3,x,z,r))
export function roadDecks(t){
  for(const g of (t.grades||[]).filter(g=>g.kind==='deck'))for(let i=1;i<g.line.length;i++){
    const [ax,az,,as]=g.line[i-1],[bx,bz,,bs]=g.line[i],len=bs-as
    if(len<.1)continue
    const a=Math.atan2(bx-ax,bz-az)
    for(let d=piece/2;d<len;d+=piece){
      const x=ax+(bx-ax)*d/len,z=az+(bz-az)*d/len
      // Drawn by the tile that holds the piece, so the tiles a line reaches draw it once.
      if(Math.round(x/300)*300!==t.x||Math.round(z/300)*300!==t.z)continue
      const ground=terrain(t,x,z),at=e=>deckLevel(g,x+(bx-ax)*e/len,z+(bz-az)*e/len,ground,Infinity)
      const top=at(0)-.2,gap=top-ground
      if(gap<.2)continue
      // Tilted with the deck, so the pieces of a ramp meet without steps.
      const o=group(t.g,x,0,z,a),long=Math.min(piece,len-d+piece/2)+.3
      o.position.y=top;o.rotation.set(-Math.atan((at(1)-at(-1))/2),a,0,'YXZ')
      const fill=(y,h)=>y-top+h/2 // a box's middle, from its bottom y and height h, in the tilted piece
      // Too low to pass under: a ramp on a retaining wall, filled to the ground.
      if(gap<clear+slab){box(o,concrete,0,fill(ground-.5,gap+.5),0,g.width-1,gap+.5,long);continue}
      box(o,concrete,0,-slab/2,0,g.width-1,slab,long)
      for(const side of [-1,1])box(o,edge,side*(g.width/2-.6),.55,0,.3,1.1,long)
      // A pier every so often under the middle, off the roads below.
      const s=as+d
      if(Math.floor(s/every)!==Math.floor((s-piece)/every)&&!onRoad(t,x,z,2))box(o,edge,0,fill(ground-.3,gap-slab+.3),0,2.2,gap-slab+.3,1.4)
    }
  }
}
