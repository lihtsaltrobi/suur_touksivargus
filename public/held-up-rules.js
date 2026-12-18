// B1179 (M111): passers-by react to a gun aimed at them. One a player aims at, within reach metres, stops, turns to
// the gun, puts its hands up and says so; aimed at for flee seconds, or with the gun nearer than close, it runs off
// (B1180's run) and remembers that player (B1181); let go sooner, it waits letGo seconds and walks on. Pure rules
// for held-up.js.
import {bearing} from './assist-rules.js'
export const reach=14,close=2.5,flee=3,letGo=.8
export const lines=['Ära tulista!','Ei, palun!','Rahu, rahu!','Mul pole midagi!','Ära tee seda!']
// Whether one facing a (heading as p.a) aims at a walker dx,dz away: on the line within about a body's width.
export function aimedAt(a,dx,dz){
  const d=Math.hypot(dx,dz)
  if(!(d>=.5&&d<=reach))return false
  return Math.abs(bearing(a,dx,dz))<Math.max(.06,Math.atan2(.6,d))
}
// s: {since, lost} of the walker, kept between frames. Returns 'hold' (hands up), 'run' or 'free'.
export function next(s,aimed,d,now){
  if(aimed){
    s.lost=null;s.since??=now
    return now-s.since>=flee||d<close?'run':'hold'
  }
  if(s.since==null)return 'free'
  s.lost??=now
  if(now-s.lost>=letGo){s.since=s.lost=null;return 'free'}
  return 'hold'
}
const pick=id=>{let n=0;for(const c of String(id))n=(n*31+c.charCodeAt(0))>>>0;return n}
export const line=id=>lines[pick(id)%lines.length]
// The arms of a figure (person-art.js joints, arms[0] on its left at -x) with the hands up beside the head.
export const up=[{arm:[-.1,0,-2.75],fore:[-.35,0,.3]},{arm:[-.1,0,2.75],fore:[-.35,0,-.3]}]
