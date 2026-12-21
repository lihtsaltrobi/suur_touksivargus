// B1146: how well tyres hold on a wet road. The weather is the same for everyone and follows the shared clock
// (weather.js), so how wet the road is follows from it too: it soaks as the rain sets in and dries in about two
// minutes after it has stopped. In winter the salted streets stay damp, and falling snow turns them to slush.
import {forecast} from './weather.js'

export const soaked=.42,drying=45,damp=.3
// 0 dry to 1 soaked.
export function wetness(seconds,season){
  let wet=0
  for(let k=0;k<=drying*4;k+=3){
    const left=Math.exp(-k/drying)
    if(left<=wet)break
    wet=Math.max(wet,Math.min(1,forecast(Math.max(0,seconds-k),season).rain/soaked)*left)
  }
  if(wet<.03)wet=0
  return season==='winter'?damp+(1-damp)*wet:wet
}
// The share of the dry grip that is left.
export const hold=wet=>1-.3*Math.max(0,Math.min(1,wet))
// B1700: what lies on the ground in winter (surface-rules.js under()): a share of the grip a tyre has on it. Snow
// packed on an unpaved road or the verge holds well under half, ice a fifth; the salted streets' slush a little less
// than the bare road, on top of their being damp (wetness above). Real friction: dry asphalt ~0.9, packed snow ~0.3–0.4,
// ice ~0.1–0.2.
export const ground={slush:.8,snow:.45,ice:.2}
export const underfoot=kind=>ground[kind]??1
