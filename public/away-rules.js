// B1081: a player who has done nothing for three minutes is away: the tab sits in the background or
// nobody is at the keyboard. Others see it and cannot hurt or rob them. Pure rules, used by the server,
// which keeps the time of everybody's last own action and decides.
export const away={after:180000,fresh:1500,shield:3000}
export const isAway=(active,now,after=away.after)=>now-active>=after

// The newest sign of the player themselves in a position message: the time of their last key, click or
// touch (input, on the shared clock), or a walk or drive that really got somewhere. Being pushed, carried
// by a bus or left standing with a stale moving flag in a frozen tab is none. last: {x,z} of the previous sign.
export function activity(active,pos,last,now){
  const seen=Number.isFinite(pos.input)?Math.min(now,pos.input):0
  const own=pos.moving===true||!!pos.ride&&Number.isFinite(pos.speed)&&Math.abs(pos.speed)>1
  return Math.max(active,seen,own&&last&&Math.hypot(pos.x-last.x,pos.z-last.z)>1?now:0)
}
// Whether this client may believe the server that it is away: not right after its own input.
export const believes=(said,input,now)=>!!said&&!(now-(input||0)<away.fresh)
