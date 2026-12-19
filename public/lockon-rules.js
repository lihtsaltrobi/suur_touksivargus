// B1164 (M096): lock-on to a target, kept free of the browser so it can be tested. A key (Ö, the pad's R3) locks on
// to the best target near the crosshair (pick), within reach and in sight; the view then follows it, as strongly as
// the player chose in Controls (H): off, soft (a gentle pull the mouse can overrule) or hard (the view stays on the
// target). The lock breaks when the target is gone, too far, out of sight for a moment, (soft) turned away from, or
// with the key again. A flick of the mouse or the stick moves the lock to the next target that way.
// Angles are radians, + to the right of the view (assist-rules.js bearing); distances metres.
export const levels=['off','soft','hard']
export const labels={off:'Väljas',soft:'Pehme',hard:'Kõva'}
export const known=v=>levels.includes(v)?v:'soft'
// How far a lock reaches: with fists a short way, with a gun its range, at most 90 m; it lets go a fifth further on.
export const reachOf=(range,fists=false)=>fists?15:Math.min(range,90)
export const letGo=reach=>reach*1.2
// A target counts when it is at most this far off the crosshair, more for one close by.
export const cone=d=>Math.min(.6,Math.max(.3,Math.atan2(4,Math.max(d,1))))
// The best target for a new lock, from candidates {off, d, seen}: the one nearest the crosshair, a close one a
// little before a far one; seen false (behind a wall) never. The index, or -1.
export function pick(list,reach){
  let best=-1,score=Infinity
  list.forEach((t,i)=>{
    if(!t||t.seen===false||!(t.d>=1)||t.d>reach||Math.abs(t.off)>cone(t.d))return
    const s=Math.abs(t.off)/cone(t.d)+.35*t.d/reach
    if(s<score){score=s;best=i}
  })
  return best
}
// The next target to one side (dir 1 right, -1 left) of the locked one, off by `from`: the nearest that way within a
// quarter turn of the view, in reach and in sight. The index, or -1 (the lock stays).
export function next(list,from,dir,reach,skip=-1){
  let best=-1,score=Infinity
  list.forEach((t,i)=>{
    if(i===skip||!t||t.seen===false||!(t.d>=1)||t.d>reach||Math.abs(t.off)>Math.PI/2)return
    const step=(t.off-from)*dir
    if(step<=.02)return
    const s=step+.2*t.d/reach
    if(s<score){score=s;best=i}
  })
  return best
}
// The locked target again in this frame's candidates {ref, id, x, z}: the same object, else the same player id, else
// whoever stands nearest within 1.5 m of where it was (a game's bot is a new object each call). The index, or -1.
export function track(list,last){
  if(!last)return -1
  let i=list.findIndex(t=>t.ref===last.ref)
  if(i>=0)return i
  if(last.id!=null){i=list.findIndex(t=>t.id===last.id);if(i>=0)return i}
  let best=-1,gap=1.5
  list.forEach((t,j)=>{const g=Math.hypot(t.x-last.x,t.z-last.z);if(g<gap){gap=g;best=j}})
  return best
}
// Why the lock lets go now, or null: 'gone' (not there any more: dead, hidden, left), 'far', 'sight' (out of sight a
// second), 'turned' (soft only: the player looked more than about 70 degrees away).
export const blindFor=1
export const turnedAway=1.2
export function broken({gone=false,d=0,reach=1,blind=0,off=0,level='soft'}={}){
  if(gone)return 'gone'
  if(d>letGo(reach))return 'far'
  if(blind>=blindFor)return 'sight'
  if(known(level)==='soft'&&Math.abs(off)>turnedAway)return 'turned'
  return null
}
export const why={gone:'sihtmärk kadus',far:'liiga kaugel',sight:'ei paista',turned:'vaatasid mujale',key:'lahti',self:'lahti'}
// The turn towards the target this frame: soft eases a third of the way in about half a second and lets a mouse
// win, hard closes most of the gap at once. off: how far the target is off the crosshair; returns the turn, same
// sign. Pitch the same way (hard only).
const rate={off:0,soft:2.5,hard:14}
export const follow=(level,off,dt)=>off*(1-Math.exp(-dt*rate[known(level)]))
export const followPitch=(level,gap,dt)=>known(level)==='hard'?gap*(1-Math.exp(-dt*6)):0
// The view's tilt that puts the crosshair on the target's chest d metres off (weapons-play.js castShot levels a hip
// shot along G.pitch - .126 per metre from 1.25 m up).
export const pitchTo=(fromY,toY,d)=>.126+(fromY+1.25-(toY+1.1))/Math.max(d,1)
// A flick: look input (mouse pixels, the stick in the same units) adding up past a threshold within a quarter
// second switches the target that way, then not again for 0.35 s. Hard takes a small flick; soft a big one, since
// the mouse also turns the view. s: {sum, at, ready}, changed in place; returns 1, -1 or 0.
export const flickAt={off:Infinity,soft:240,hard:80}
export function flick(s,dx,now,level){
  if(now-s.at>.25)s.sum=0
  s.at=now;s.sum+=dx
  if(now<s.ready||Math.abs(s.sum)<flickAt[known(level)])return 0
  const dir=Math.sign(s.sum)
  s.sum=0;s.ready=now+.35
  return dir
}
// Hard lock keeps the view's turn for itself: the mouse's sideways move only flicks. Soft lets it through.
export const lookThrough=(level,dx)=>known(level)==='hard'?0:dx
