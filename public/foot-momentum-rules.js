// B1086 (M001), B1087 (M002), B1088 (M003): the player's velocity on foot, in their own frame [ahead, across] in
// m/s, eases towards what the keys or the stick ask for, tick by tick on the 120 Hz foot clock (foot-clock.js).
// Starting answers on the very first tick and reaches walking pace in about a tenth of a second; building up to a
// sprint takes longer; a sprinter carries on for about half a metre when they let go or turn about, a walker for
// about a fifth; in the air the run carries on. Pure rules for movement.js.
const len=(f,l)=>Math.hypot(f,l)
export const rate={start:18,build:6,stop:22,shed:7,air:.35}
export const walk=4.7,still=.05,stale=.25
// start: picking up to walking pace; build: from there to a sprint; stop: easing down at walking pace or below;
// shed: losing speed above it, the momentum; air: the share of all of them left off the ground.
// B1090: also how motion-match-rules.js knows where the player will be.
export const easing=(now,aim,grounded=true)=>(aim>now?(now<walk*.95?rate.start:rate.build):(now>walk*1.15?rate.shed:rate.stop))*(grounded?1:rate.air)
export function glide([f,l],[wf,wl],dt,grounded=true){
  const k=easing(len(f,l),len(wf,wl),grounded)
  const u=1-Math.exp(-k*dt)
  const nf=f+(wf-f)*u,nl=l+(wl-l)*u
  return len(nf-wf,nl-wl)<still?[wf,wl]:[nf,nl]
}
// A wall that stops the player dead stops that part of their velocity too, so they turn away from it at once.
// moved: how far they really went this tick, in the same frame, over the tick's length. A slope or a glancing slide
// that only slows them keeps it (B956: up to some 70° from along the wall; .25 stopped a player at 60).
export function stopped(v,moved){
  return v.map((c,i)=>!c||Math.sign(c)*moved[i]>=.1*Math.abs(c)?c:Math.sign(c)*Math.max(0,Math.sign(c)*moved[i]))
}
// The velocity kept from the last frame, or standing still after a ride, a seat, a fall or a warp in between.
export const kept=(s,now)=>s&&now-s.at<stale?s.v:[0,0]
// World displacement to the player's own frame (advance() in movement.js moves x by l cos - f sin, z by -l sin - f cos).
export const local=(dx,dz,a)=>[-(dx*Math.sin(a)+dz*Math.cos(a)),dx*Math.cos(a)-dz*Math.sin(a)]
