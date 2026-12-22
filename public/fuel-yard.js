// B1774: lays the paved yards of the tile's petrol stations as the server planned them (fuel-yard-rules.js): asphalt, kerbs
// and painted lines go into the tile's one road mesh with the car parks' (t.lots, road-art.js), so a yard costs no draw
// call; its drives come among the tile's streets (t.ways) and drop the pavement's kerb like any side street.
import {frame} from './fuel-yard-rules.js'
import {terrain} from './streets.js'
import {kept} from './clearings.js'
import {covers as onLandmark} from './landmark-rules.js'

const granite=0xa8a7a2
export function yards(t){
  const own=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z,keep=[]
  for(const y of t.yards||[]){
    // A feature with ground of its own there has laid it already.
    if(kept(t,y.x,y.z)||onLandmark(t.marks||[],y.x,y.z))continue
    for(const ring of y.rings)t.lots.push({ring})
    if(y.lines.length)t.lots.push({lines:y.lines,nose:[Math.sin(y.turn),Math.cos(y.turn)]})
    const blocks=[]
    for(const [[x0,z0],[x1,z1]] of y.kerbs){
      const len=Math.hypot(x1-x0,z1-z0),n=Math.ceil(len/4),a=Math.atan2(x1-x0,z1-z0)
      for(let k=0;k<n;k++){const f=(k+.5)/n,x=x0+(x1-x0)*f,z=z0+(z1-z0)*f;if(own(x,z))blocks.push([x,z,terrain(t,x,z)-.04,.14,.2,len/n+.02,a,granite,.8])}
    }
    if(blocks.length)t.lots.push({blocks})
    // Nothing grows or stands on it (t.keep: clearings.js, verges.js): circles round pieces of at most 4 m.
    const {to}=frame(y)
    for(const [u0,v0,u1,v1] of y.zone){
      const n=Math.ceil((u1-u0)/4),m=Math.ceil((v1-v0)/4)
      for(let i=0;i<n;i++)for(let j=0;j<m;j++)keep.push([...to(u0+(i+.5)*(u1-u0)/n,v0+(j+.5)*(v1-v0)/m),Math.hypot((u1-u0)/n,(v1-v0)/m)/2+.6])
    }
  }
  t.keep.push(...keep)
}
