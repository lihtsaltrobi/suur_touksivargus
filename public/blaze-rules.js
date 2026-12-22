// B1300: smoke and fire from damaged vehicles. Pure, for blaze.js and the tests.
import {hulls} from './thing-rules.js'
import {blow} from './wind-rules.js'
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// A wreck burns some 45 seconds, shorter in the rain, then smoulders and thins out over a few minutes.
export const burn=45
export const fireLife=(rain=0)=>burn*(1-.5*clamp(rain))
// What comes out from under the bonnet, as [kind, puffs a second]. wear 0…3 (3 a wreck); since: seconds since the
// wreck went up here, or null when that was before the player came by; life: how long its fire burns. B1783: front, the
// dents of its nose (crush-rules.js): a folded bonnet smokes however small the rest; haze 0..1, a traffic car's after an
// accident (accident-rules.js smoke), thinning out.
export function fumes(wear,since,life=burn,front=0,haze=0){
  if(wear>=3){
    if(since!=null&&since>=0&&since<life){
      // The fire takes hold over two seconds and dies down over the last eight.
      const k=clamp(since/2)*clamp((life-since)/8)
      return [['flame',16*k],['soot',4+6*k]].filter(([,n])=>n>.3)
    }
    return [['soot',since==null?.8:.8+5*Math.exp(-(since-life)/90)]]
  }
  if(wear>=2||front>=1.5)return [['fume',7]]
  if(haze>0)return [['fume',7*haze]]
  if(wear>=1)return [['steam',1.2]]
  return []
}
// Engines: everything in thing-rules' hulls but the pedalled and kicked ones. Where the smoke comes from, in the
// vehicle's own metres: ahead of its middle (forward is -z) and up.
const pedal=/^(Bolt|Bike|Cargo|Skate|Solo)$/
export const motor=type=>!!hulls[type]&&!pedal.test(type)
export function engine(type){
  const [,length]=hulls[type].size,high=hulls[type].high
  return length>6?{ahead:length*.4,up:high*.55}:{ahead:length*.3,up:high*.62}
}
// The wind at a place, in m/s along x and z: the one way it blows over the whole city (wind-rules' gust), as
// strong as G.wind (about .45 to 2) and breathing with its slow gusts.
const way=[.94,.34],norm=Math.hypot(...way)
export const breeze=(power,x,z,t)=>{const s=1.3*power*blow(x,z,t)/norm;return [way[0]*s,way[1]*s]}
// A fire belongs to the wreck within 4 m of where it went up.
export const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<4
