// A measured rail bridge (server/grades.json): a concrete deck under the tracks with edge walls and
// an abutment at each end. The deck is a solid with a base, so traffic passes under and people
// on the embankment can walk across.
import {group,box} from './art.js'
import {bridges} from './grades.js'

const concrete=0x9c9a92,edge=0x7f7d77
export function railBridges(t,solid){
  for(const b of bridges(t.grades||[])){
    const [[ax,az],[bx,bz]]=[b.from,b.to],mx=(ax+bx)/2,mz=(az+bz)/2
    // Drawn by the tile that holds the middle of the deck.
    if(Math.round(mx/300)*300!==t.x||Math.round(mz/300)*300!==t.z)continue
    const length=Math.hypot(bx-ax,bz-az),a=Math.atan2(bx-ax,bz-az),{width,y}=b
    const g=group(t.g,mx,y,mz,a)
    box(g,concrete,0,-.72,0,width,1.4,length)
    for(const side of [-1,1]){
      box(g,edge,side*(width/2-.15),.5,0,.3,1.1,length)
      box(g,concrete,0,-5,side*(length/2+.6),width+1,10,1.2)
    }
    t.solids.push({...solid(mx,mz,width,length,y,a),base:y-1.4})
  }
}
