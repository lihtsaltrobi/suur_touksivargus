// B1695: the fixed speed cameras of a tile: a grey cabinet on a post by the road's edge, looking at the traffic it
// measures (speed-checks-rules.js boxSpot). Plain boxes and a cylinder, so the tile's batch() draws them with its other posts;
// a thing of the street like a sign, so a car knocks one over, and one that lies takes no pictures. t.cams keeps them for speed-cameras.js.
import {box,cyl,group} from './art.js'
import {thing,stand} from './thing-rules.js'
import {post} from './props-rules.js'
import {boxSpot} from './speed-checks-rules.js'

export const HIGH=2.45 // the lens over the ground
export function cameraArt(t,covered,inside,ground){
  const own=(t.cameras||[]).filter(c=>Math.round(c[1]/300)*300===t.x&&Math.round(c[2]/300)*300===t.z)
  if(!own.length)return
  t.cams=[]
  const free=(x,z,way)=>!covered(x,z,way,-.2)&&!t.solids?.some(b=>inside(b,x,z,.4))
  for(const c of own){
    const q=boxSpot(c,t.ways||[],free)
    if(!q)continue
    const {x,z,a}=q,y=ground(x,z),g=group(t.g,x,y,z,a)
    box(g,0x8b9095,0,.06,0,.5,.12,.5);cyl(g,0x8d9196,0,1.1,0,.13,2.1,.13)
    box(g,0xa7adb1,0,2.5,0,.5,.78,.5);box(g,0x7a8085,0,2.92,0,.58,.06,.6)
    for(const d of q.both?[1,-1]:[1]){
      box(g,0x191d22,0,HIGH+.13,d*.252,.38,.28,.02);box(g,0x59636d,-.06,HIGH+.13,d*.264,.13,.13,.02)
      box(g,0xe9eef2,0,HIGH-.16,d*.252,.38,.17,.02)
    }
    const o=stand(t,thing('sign',x,y,z),[g],post(x,z,.25,y+2.95))
    t.cams.push({i:c[0],x,z,y,a,limit:c[3],heads:q.heads,reach:q.reach,both:q.both,thing:o})
  }
}
