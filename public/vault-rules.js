// B1103 (M018): vaulting over low obstacles on foot. Space pressed while running or walking at something low and thin
// ahead (a low wall, a fence, a bin, a railing) plants a hand on it and hops over to the far side, instead of a plain
// jump: quicker at a sprint and keeping the run, slower at a walk. Something taller (up to 1.8 m) is climbed over
// only at a sprint. A sharp turn or a stop just before the press, a sidestep, or no room behind gives a plain jump.
// Pure rules for movement.js, sync.js (the figure), the server (the snapshot's vault field) and the tests.
export const rule={
  low:.5, // lower than this over the feet is a plain hop
  high:1.3, // up to this a hand-plant vault
  tall:1.8, // up to this a climb over at a sprint
  thick:1.2, // thicker than this is something to stand on, not to vault
  reach:1.4, // how far ahead of the middle the near face may be
  land:.5, // the landing's middle this far past the far face
  drop:.6, // the far side's ground at most this far above or below this side's
  speed:1.2, // slower than this (m/s over the last moment) is a stop
  turn:.8, // the heading may have turned at most this much (rad) over the last `recent` seconds
  slip:.75, // and the way the body really goes at most this far off the heading (a sidestep, a skid)
  recent:.25,
  walk:.45, // seconds over, walking
  run:.35, // and at a sprint
  climb:.42, // a sprint's climb over something taller (climb-rules.js vault)
  clear:.15, // the feet go this far over the top
  keep:.95, // a sprint keeps this share of its run
  slow:.55 // a walk this share
}
// Where a ray from x,z going dx,dz (unit) meets an oriented box ({x,z,w,d,a}, shapes.js frame): the distances in
// and out along it, or null when it misses or starts inside.
export function through(b,x,z,dx,dz){
  const c=b.c??Math.cos(b.a||0),s=b.s??Math.sin(b.a||0),X=x-b.x,Z=z-b.z
  const u=X*c-Z*s,v=Z*c+X*s,du=dx*c-dz*s,dv=dz*c+dx*s
  let tin=-Infinity,tout=Infinity
  for(const [o,d,h] of [[u,du,b.w/2],[v,dv,b.d/2]]){
    if(Math.abs(d)<1e-9){if(Math.abs(o)>h)return null;continue}
    let t1=(-h-o)/d,t2=(h-o)/d
    if(t1>t2)[t1,t2]=[t2,t1]
    tin=Math.max(tin,t1);tout=Math.min(tout,t2)
  }
  if(tin>tout||tin<0)return null
  return {tin,tout}
}
// The first thing ahead of a player at x,z, feet at y, facing a (forward is -sin a,-cos a): boxes {x,z,w,d,h,a,base?}
// with h the top's height. {b,tin,tout,height,thick} or null when nothing is within reach.
export function ahead(boxes,x,z,y,a,reach=rule.reach){
  const dx=-Math.sin(a),dz=-Math.cos(a)
  let best=null
  for(const b of boxes){
    if(!(b.w>0&&b.d>0)||b.base>y+.5||!(b.h>y+.2))continue // overhead, flat or under the feet
    const r=through(b,x,z,dx,dz)
    if(!r||r.tin>reach||best&&best.tin<=r.tin)continue
    best={b,tin:r.tin,tout:r.tout,height:b.h-y,thick:r.tout-r.tin}
  }
  return best
}
// How the player was going over the last moment: track is [{t,x,z,a}] oldest first, now the time of the press and a
// the heading then (a mouse flick since the last frame counts). speed in m/s, turn: how far the heading turned,
// slip: the angle between where the body went and the heading now.
// Measured from the newest sample at least `recent` before the last one (or the oldest), so a slow frame rate that
// leaves only a sample or two still sees the run; a track gone stale (no frame for half a second) is a stop.
export function motion(track,now,a,recent=rule.recent){
  const last=track[track.length-1]
  if(!last||now-last.t>.5)return {speed:0,turn:0,slip:0}
  let first=track[0]
  for(const s of track)if(last.t-s.t>=recent)first=s
  const dt=last.t-first.t,dx=last.x-first.x,dz=last.z-first.z,d=Math.hypot(dx,dz)
  const speed=dt>0?d/dt:0
  a??=last.a
  const turn=Math.abs(Math.atan2(Math.sin(a-first.a),Math.cos(a-first.a)))
  const fx=-Math.sin(a),fz=-Math.cos(a)
  const slip=d>1e-6?Math.acos(Math.max(-1,Math.min(1,(dx*fx+dz*fz)/d))):0
  return {speed,turn,slip}
}
// The walk's track: samples kept for half a second, and at least the last three at a slow frame rate. A jump of
// more than 2 m between two samples (a warp, a respawn) starts it again.
export function keep(track,t){
  const n=track.length,q=track[n-1],o=track[n-2]
  if(o&&Math.hypot(q.x-o.x,q.z-o.z)>2)track.splice(0,n-1)
  while(track.length>3&&t-track[0].t>.5||track.length&&t-track[0].t>1.5)track.shift()
  return track
}
// Whether a press of Space vaults: hit from ahead(), go from motion(), sprint, landing: the far side's ground height
// relative to the feet (null when there is no room). {kind:'walk'|'run'|'climb',time} or {no:reason}.
export function decide(hit,go,{sprint=false,landing=null}={}){
  if(!hit)return {no:'none'}
  if(go.speed<rule.speed)return {no:'stopped'}
  if(go.turn>rule.turn)return {no:'turned'}
  if(go.slip>rule.slip)return {no:'sideways'}
  if(hit.height<rule.low)return {no:'low'}
  if(hit.thick>rule.thick)return {no:'thick'}
  if(hit.height>rule.tall||hit.height>rule.high&&!sprint)return {no:'tall'}
  if(landing==null||Math.abs(landing)>rule.drop)return {no:'blocked'}
  if(hit.height>rule.high)return {kind:'climb',time:rule.climb}
  return sprint?{kind:'run',time:rule.run}:{kind:'walk',time:rule.walk}
}
// Where the landing is: from x,z along the heading a, past the far face.
export const landingAt=(hit,x,z,a)=>{
  const d=hit.tout+rule.land
  return {x:x-Math.sin(a)*d,z:z-Math.cos(a)*d}
}
// The forward run kept after landing, from what it was going in at.
export const keptRun=(ahead,kind)=>Math.max(0,ahead)*(kind==='walk'?rule.slow:rule.keep)
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// Along a vault at f (0..1) from `from` over the top at crest to `to`: at a sprint the body goes on at an even pace
// (the momentum), at a walk it eases in and out. The feet rise to clear the top through the middle of the way.
export function vaultAt(from,crest,to,f,kind='walk'){
  f=Math.max(0,Math.min(1,f))
  const on=kind==='walk'?smooth(f):f
  const base=mix(from.y,to.y,on),peak=crest+rule.clear
  const lift=Math.min(1,1.7*Math.sin(Math.PI*f))
  return {x:mix(from.x,to.x,on),y:base+Math.max(0,peak-base)*lift,z:mix(from.z,to.z,on)}
}
// The snapshot's vault field: true for B1105's quick climb, 'walk' or 'run' for a hand-plant vault.
export const validVault=v=>v===true||v==='walk'||v==='run'?v:undefined
export const vaultTime=q=>q?.vault==='walk'?rule.walk:q?.vault==='run'?rule.run:null
// The figure over a hand-plant vault at f: one hand down on the top, the legs tucked and swung to one side, the body
// leaning over the planted arm. joints as in the figures (body, legs, shins, arms, forearms).
export function vaultPose(j,f){
  if(f<=0||f>=1)return false
  const w=smooth(f/.12)*(1-smooth((f-.8)/.2)),hump=Math.sin(Math.PI*f)
  const {body,legs,shins,arms,forearms}=j
  body.rotation.x=mix(body.rotation.x,.35*hump,w)
  arms[0].rotation.x=mix(arms[0].rotation.x,.9,w);forearms[0].rotation.x=mix(forearms[0].rotation.x,.1,w)
  arms[1].rotation.x=mix(arms[1].rotation.x,1.6,w);forearms[1].rotation.x=mix(forearms[1].rotation.x,.6,w)
  for(let i=0;i<2;i++){
    legs[i].rotation.x=mix(legs[i].rotation.x,1.3*hump,w)
    shins[i].rotation.x=mix(shins[i].rotation.x,-1.6*hump,w)
  }
  return true
}
