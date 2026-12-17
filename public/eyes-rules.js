// B1292: blinking and looking around. Pure rules for art.js and eyes.js, so node tests can check them.
// Every figure blinks once in each slot at a moment of its own, now and then twice.
export const slot=3.4,shut=.13
const noise=(n,seed)=>{const v=Math.sin(n*127.1+seed*311.7)*43758.5453;return v-Math.floor(v)}
export function closed(t,seed=0){
  const n=Math.floor(t/slot),u=t-n*slot,at=.3+noise(n,seed)*(slot-1)
  return u>=at&&u<at+shut||noise(n+.5,seed)>.8&&u>=at+.28&&u<at+.28+shut
}
// Where the eyes rest when nobody is near: mostly ahead, then a glance to a side. x to the figure's right
// and y up, both -1..1, held for a while as real eyes do.
export function glance(t,seed=0){
  const n=Math.floor(t/1.7+noise(1,seed)),k=noise(n,seed+7)
  return k<.55?[0,0]:[(noise(n,seed+3)*2-1)*.9,(noise(n,seed+5)*2-1)*.5]
}
// Looking at somebody: dx to the figure's right, dy up and ahead in front, in metres. Null when they are too
// far, behind or too far to a side to see without turning the head.
export const notice=7
export function gaze(dx,dy,ahead){
  const d=Math.hypot(dx,ahead)
  if(d<.2||d>notice||ahead<=0||Math.abs(dx)>ahead*1.7)return null
  return [Math.max(-1,Math.min(1,dx/d*1.35)),Math.max(-1,Math.min(1,dy/d*1.6))]
}
// The pupils jump quickly to a new place.
export const follow=(now,to,dt)=>now+(to-now)*(1-Math.exp(-dt*22))
