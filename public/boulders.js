// B2006: a bank of boulders along the water (boulders-rules.js), of the same faceted ball as the other round things of a tile, so
// they go into its one instanced mesh (prims-art.js batch) and are no draw of their own. In winter a cap of snow on each that is
// out of the waves' reach.
import {orb} from './art.js'
import {late} from './build-steps.js'
import {now} from './season.js'
import {SNOW} from './tree-rules.js'
import {boulders,BANK} from './boulders-rules.js'
import {shoreAt} from './shore-rules.js'
import {shoreOf,waterLevel} from './sea.js'
import {halfAt} from './street-edge-rules.js'

export function* bank(t,ground,distance){
  const field=shoreOf(t)
  if(!field)return
  const ways=t.ways.filter(w=>w.line?.length>1)
  const open=(x,z,r)=>!ways.some(w=>{const m=halfAt(w,x,z)+r+.4;return distance(w.line,x,z,m)<m})
  for(const {x,z,size,flat,tone,turn} of boulders(t.x-150,t.z-150,(x,z)=>shoreAt(field,x,z),open)){
    if(late())yield
    const y=ground(x,z),high=size*flat,o=orb(t.g,BANK.tones[tone],x,y+high*.22,z,size,high,size*.82)
    o.rotation.y=turn
    if(now.season==='winter'&&shoreAt(field,x,z)>.6)orb(t.g,SNOW,x,y+high*.36,z,size*.86,high*.86,size*.7).rotation.y=turn
  }
}
