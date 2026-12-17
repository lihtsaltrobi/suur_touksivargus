// B885: the three street entrances of Balti jaama tunnel. The tunnel itself is the room
// plugins/tunnel; the Balti jaam entrance is its marker and the other two work through here.
import {group,box,sign} from './art.js'
import {owns,frame} from './venues.js'
import {arms,heading,outside} from './plugins/tunnel/rules.js'

// Drawn by the tile an entrance stands in: walls and a roof around stairs that go down.
export function portals(t,solid){
  for(const a of arms){
    if(!owns(t.x,t.z,a.x,a.z))continue
    const y=t.height(a.x,a.z),turn=heading(a),g=group(t.g,a.x,y,a.z,turn),at=frame(a.x,a.z,turn),front=outside(a)
    const block=(u,v,wide,deep,h,color)=>{box(g,color,u,h/2,v,wide,h,deep);const q=at.world(u,v);t.solids.push(solid(q.x,q.z,wide,deep,y+h,turn))}
    t.keep.push([a.x,a.z,4.6],[front.x,front.z,2.6])
    for(const s of [-1,1])block(s*1.95,0,.25,5,2.7,0xb9b4a6)
    block(0,2.5,4.15,.25,2.7,0xb9b4a6)
    box(g,0x3b4754,0,2.84,-.1,4.6,.24,5.6)
    for(const d of [-1,1]){
      box(g,0x596672,d*1.943,1.401,-2.523,.244,2.61,.068)
      box(g,0xffc33c,d*1.942,.931,-2.563,.211,.366,.032)
      box(g,0xffecca,d*1.15,2.689,-1.493,.238,.091,1.826)
      box(g,0xa6b6bd,d*1.638,.943,-1.471,.073,.073,2.155).rotation.x=.118
      for(const z of [-2.348,-.63])box(g,0x768591,d*1.638,.451,z,.062,z< -2?1.172:.842,.062)
    }
    box(g,0xf0af32,0,2.915,-2.916,4.611,.111,.063)
    // The stairs sink into the dark behind the opening.
    for(let i=0;i<4;i++)box(g,[0x8b8f90,0x6c7072,0x4c4f52,0x313437][i],0,.1-i*.02,-2.2+i*.5,3.6,.06,.5)
    box(g,0x14171b,0,1.35,-.25,3.65,2.7,.1);box(g,0xe3b23c,0,.14,-2.42,3.6,.05,.08)
    const q=at.world(0,1.1);t.solids.push(solid(q.x,q.z,3.6,2.6,y+2.7,turn))
    sign(g,'BALTI JAAMA TUNNEL',0,2.5,-2.62,3.7,.46,'#163c78','#ffffff').rotation.y=Math.PI
    sign(g,arms.filter(b=>b!==a).map(b=>b.name).join(' · '),0,1.95,-.31,3.2,.36,'#14171b','#ffe9a8').rotation.y=Math.PI
  }
}
