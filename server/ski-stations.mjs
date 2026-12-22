// B1888: the map's own lift houses stand right on the lift line at a few stations. The game draws its stations there
// itself (public/ski-hills.js), so a house under a cable is left out of the tiles, as is the one the Viimsi T-bar runs into.
import {areas} from '../public/ski.js'
import {beside,typeOf} from '../public/ski-lift-rules.js'

// Both sides of every cable, each 3 m.
const under=areas.flatMap(a=>a.lifts.flatMap(q=>Array.from({length:Math.ceil(q.length/3)+1},(_,k)=>Math.min(q.length,k*3)).flatMap(d=>[0,2*typeOf(q).radius].map(s=>beside(q,d,s)))))
const inside=(line,x,z)=>{
  let k=false
  line.forEach(([ax,az],n)=>{const [bx,bz]=line[(n+1)%line.length];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)k=!k})
  return k
}
export function withoutStations(i,j,blocks){
  const own=under.filter(p=>Math.abs(p.x-i*300)<200&&Math.abs(p.z-j*300)<200)
  return own.length&&blocks?blocks.filter(b=>!own.some(p=>inside(b.line,p.x,p.z))):blocks
}
