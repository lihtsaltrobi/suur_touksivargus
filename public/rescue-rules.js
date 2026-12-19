// B1194 (M127): the rescue service. A wreck burning within reach metres of the player gets a fire engine after
// dispatch seconds: it comes along a street with a clear way to the fire (start) at speed m/s, stops stopAt metres
// from the fire, sprays water on it for spray seconds, after which the flames die down within out seconds
// (blaze.js douse) instead of burning their full time, waits linger seconds and drives back the way it came.
// Pure rules for rescue.js.
export const reach=130,dispatch=6,speed=11,stopAt=8,spray=4,out=2,linger=5,most=2,gone=9
// Where it comes from: a point of a street (ways, width 3 m or more) some 40 m from the fire, nearer 20 or 70 at
// most, from which the way to the fire is clear (clear(x,z), no wall between); null if there is none.
export function start(ways,fx,fz,clear){
  let best=null,score=Infinity
  for(const {line,width} of ways){
    if(!(width>=3))continue
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i],len=Math.hypot(u-x,v-z)
      for(let d=0;d<=len;d+=6){
        const X=x+(u-x)*d/(len||1),Z=z+(v-z)*d/(len||1),away=Math.hypot(X-fx,Z-fz),s=Math.abs(away-40)
        if(away<20||away>70||s>=score||!clear(X,Z))continue
        best=[X,Z];score=s
      }
    }
  }
  return best
}
// What the engine does next: 'come' until it is there, then 'spray', 'wait', 'leave' and 'gone'.
export function next(s,d,now){
  if(s.phase==='come')return d<=stopAt+.5||now-s.since>25?'spray':'come'
  if(s.phase==='spray')return now-s.since>=spray?'wait':'spray'
  if(s.phase==='wait')return now-s.since>=linger?'leave':'wait'
  if(s.phase==='leave')return now-s.since>=gone?'gone':'leave'
  return 'gone'
}
// Whether a fire wants an engine: still in flames, near the player, burning for dispatch seconds, none sent yet.
export const wants=(f,px,pz,now)=>!f.engine&&now-f.time>=dispatch&&now-f.time<f.life&&Math.hypot(f.x-px,f.z-pz)<=reach
// The water: puffs a second, each born at a point s (0 the nozzle, 1 the fire) of the jet's arc, which rises lift
// metres above the straight line at its middle (a puff cannot fall below where it is born, puffs.js).
export const jet=70,lift=1.1,drift=2.5
export function along(s,x0,y0,z0,x1,y1,z1){
  return [x0+(x1-x0)*s,y0+(y1-y0)*s+4*lift*s*(1-s),z0+(z1-z0)*s]
}
// The blue lights take turns, twice a second.
export const flash=(t,i)=>Math.floor(t*4+i*2)%4===0
