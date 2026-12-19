// B1140 (M067): each wheel on its own spring. The body of a car leans out of a bend, dips under braking and squats
// as it speeds up (B1138, B1139 lean.js) and is laid on the ground under it (B1142), but its wheels hung in the same
// group and went with it: the outer wheels of a bend rose off the road. Now each wheel moves up or down on its own,
// at most droop down and bump up from where the model has it, so it stays on its own ground while the body moves
// over it. Pure, for parts.js.
import {toward,linearRate} from './frame-rules.js'
export const droop=.12,bump=.12,ease=30
// For each wheel: how high its contact point would be with the body unleaned (still) and as drawn (shown), and the
// ground under it. The wheels keep the height above their own ground that they have on average, so the car rides
// as high as before and only what the lean or an uneven ground puts on one wheel is taken up by its spring.
export function travels(still,shown,ground){
  const n=still.length
  if(!n)return []
  const ride=still.reduce((s,y,i)=>s+y-ground[i],0)/n
  return still.map((_,i)=>Math.max(-droop,Math.min(bump,ground[i]+ride-shown[i])))
}
// Followed quickly, so the step of a kerb is a stroke, not a jump. B1052: exact for any frame time (frame-rules.js);
// min(1,dt*ease) snapped at once at 30 Hz and was a fifth slower at 144 Hz than at 60.
const rate=linearRate(ease)
export const follow=(now,want,dt)=>!Number.isFinite(now)||!(dt>0)?want:now+(want-now)*toward(rate,dt)
