// B1481: what a measured square lays on its tile (server/vabaduse.mjs): granite paving over its areas and its retaining
// walls, each 2 m piece from below the lower ground to the coping on the higher one, with a railing and a collider
// where the drop is over 1.2 m. B2067: the sunken square and the underpass are vabaduse-art.js.
import {box} from './art.js'
import {datum} from './streets.js'
import {pavement} from './road-mesh.js'
import {solid} from './shapes.js'
import {late} from './build-steps.js'
import {sunken} from './vabaduse-art.js'

// Grey granite setts.
const granite=0x8e8c87,coping=0xb9b6ae,rail=0x3a3f44
export function* plaza(t){
  if(!t.plaza)return
  const s=pavement(t)
  const all=t.plaza.paving
  for(let i=0;i<all.length;i++){s.field(all[i],.03,granite);if(late())yield}
  yield* s.build()
  yield* sunken(t) // B2067: the sunken square and the underpass
  for(const line of t.plaza.walls)for(let k=1;k<line.length;k++){
    if(late())yield
    const [ax,az,al,ah]=line[k-1],[bx,bz,bl,bh]=line[k],l=Math.hypot(bx-ax,bz-az)
    if(l<.05)continue
    const a=-Math.atan2(bz-az,bx-ax),x=(ax+bx)/2,z=(az+bz)/2,low=Math.min(al,bl)-datum-.3,high=Math.max(ah,bh)-datum
    box(t.g,granite,x,(low+high)/2,z,l+.02,high-low,.45).rotation.y=a
    box(t.g,coping,x,high+.06,z,l+.04,.12,.55).rotation.y=a
    if(Math.max(ah-al,bh-bl)<1.2)continue
    box(t.g,rail,x,high+1.05,z,l+.02,.06,.08).rotation.y=a
    box(t.g,rail,ax,high+.6,az,.06,.9,.06)
    t.solids.push(solid(x,z,l,.45,high+1.1,a))
  }
}
