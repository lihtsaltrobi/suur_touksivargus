import {notice} from './eyes-rules.js'
// B1185 (M117): passers-by meet the player's eye. With the player in front within eyes-rules notice they look at them
// for a moment (hold, its length by the walker's seed), then ahead again, and only once more after the player has
// been further off (rearm). A walker's pupils are baked into its head (B1385), so it looks by turning head and
// shoulders together, the more the nearer. One who has a grudge (B1181) turns away instead, as long as the player is
// near. Pure rules for eyes.js.
export const hold=[1.1,2.2],rearm=9,most=.5,ease=6
// s: {at, done} of the walker, kept between frames. seen: the player is in sight now (eyes-rules gaze), d metres off.
// Returns 1 while it looks at the player, else 0.
export function contact(s,seen,d,now,seed=0){
  if(!seen||d>rearm){if(d>rearm){s.at=null;s.done=false}return 0}
  if(s.done)return 0
  s.at??=now
  if(now-s.at>hold[0]+(hold[1]-hold[0])*(((seed%1)+1)%1)){s.done=true;return 0}
  return 1
}
// The shoulders' yaw towards one right and ahead (metres), d off, at weight w (+ turns left); away the other way.
export function twist(right,ahead,d,w,away=false){
  if(!w||!(d<notice))return 0
  const t=Math.max(-most,Math.min(most,-Math.atan2(right,Math.max(.1,ahead))*.8))*w*(1-.4*d/notice)
  return away?-(Math.sign(t)||1)*most*.6*(1-.4*d/notice):t
}
// The pupils of one who looks away: to the other side and down.
export const aside=x=>[-(Math.sign(x)||1)*.8,-.4]
export const toward=(now,to,dt)=>now+(to-now)*(1-Math.exp(-dt*ease))
