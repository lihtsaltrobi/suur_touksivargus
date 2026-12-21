// B1096 (M011): smooth 180-degree turns on foot. A sharp change of heading (over 135 degrees, a flick of the view
// or a turn about) is no longer a snap: the drawn figure turns through the shorter side over about 0.2 s at a walk
// and 0.3 s at a sprint, and the feet plant, so the speed dips to about a third and builds up again. Smaller turns
// pass straight through. Time based, so it looks the same at any frame rate. Pure rules for movement.js and sync.js.
export const sharp=135*Math.PI/180
export const dip=.35
export const time={walk:.2,sprint:.3}
// The signed shortest way from one angle to another, in (-PI, PI].
export function arc(from,to){
  const d=Math.atan2(Math.sin(to-from),Math.cos(to-from))
  return d===-Math.PI?Math.PI:d
}
export const isSharp=(from,to)=>Math.abs(arc(from,to))>sharp
// How long a turn about takes, from the figure's speed in m/s (a sprint is over about 6.5).
export const turnTime=speed=>speed>6.5?time.sprint:speed>4.7?time.walk+(time.sprint-time.walk)*(speed-4.7)/1.8:time.walk
// Ease in and out over the turn, 0..1.
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// The angle the figure is drawn at this frame. s: the state kept per figure ({a, to, off, t, dur}, start with {}),
// target: where the player now faces, speed: m/s, on: on foot and free to turn (not riding, aiming or seated).
// The figure lags the target by an offset that shrinks to nothing, so a view still moving after the flick is followed.
export function turn(s,target,dt,speed=0,on=true){
  if(!on||!Number.isFinite(s.a)){s.a=s.to=target;s.off=0;s.t=0;s.dur=0;return target}
  // A new sharp jump of the target (not the lag of a turn already going) starts a turn from where the figure is drawn.
  if(isSharp(s.to??s.a,target)){s.off=arc(target,s.a);s.t=0;s.dur=turnTime(speed)}
  s.to=target
  if(s.dur){
    s.t+=Math.max(0,dt)
    if(s.t>=s.dur){s.dur=0;s.off=0}
  }
  s.a=target+(s.dur?s.off*(1-ease(s.t/s.dur)):0)
  return s.a
}
// B1090: how far the drawn figure will still be off the target h seconds from now, for motion-match.js.
export const lag=(s,h)=>s.dur?s.off*(1-ease((s.t+h)/s.dur)):0
// And how far a turn about by d will have got t seconds after it begins.
export const turned=(d,t,speed)=>d*ease(t/turnTime(speed))
// The velocity kept over a sharp turn of the heading while moving on foot: the feet plant, so it drops to a share.
// v: [ahead, across] in the player's own frame; the momentum rules (foot-momentum-rules.js) build it up again.
export function pivot(v,from,to){
  return Number.isFinite(from)&&isSharp(from,to)?v.map(c=>c*dip):v
}
