// B1289, B1290 (M233, M234): what hangs loose on a figure, a coat's tails, a skirt, a ponytail, a bag, stays behind when
// its owner starts, turns or stops, swings on and settles within about a second, and stirs in the wind. One damped
// spring for each kind, of three angles about the place it is fastened at, so nothing ever gets longer. Pure rules for
// loose-art.js (the joints) and loose.js (who, when). Angles as the limbs' own: p + forward, r + to the figure's right
// (+x), t + turned left about the upright.
export const most=10,near=14 // figures that move so, the nearest to the camera, and how far that goes (m)
// How many of `size` figures are looked at in a frame, so that all of them are in a dozen, however few there are.
export const portion=size=>Math.max(16,Math.ceil((size+1)/12))
// w: how quick (radians a second), z: how damped; push: radians a second for each m/s of a change of speed; turn: how much of
// a turn it stays behind; arm: metres it hangs behind the axis it turns about; drag: radians back for each m/s of going;
// wind: radians in a wind of strength 1; max, side, spin: the limits.
export const kinds={
  cloth:{w:9,z:.38,push:1.45,turn:.5,arm:0,drag:.026,wind:.11,max:.42,side:.15,spin:.24},
  hair:{w:10.5,z:.32,push:2.1,turn:.35,arm:.2,drag:.05,wind:.15,max:.8,side:.42,spin:.3},
  bag:{w:9.5,z:.4,push:1.1,turn:.15,arm:.2,drag:0,wind:.02,max:.35,side:.22,spin:.12}
}
export const still=()=>({p:0,pv:0,r:0,rv:0,t:0,tv:0})
export function rest(s){s.p=s.pv=s.r=s.rv=s.t=s.tv=0;return s}
const clamp=(v,a)=>v<-a?-a:v>a?a:v
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// --- how the owner moves ------------------------------------------------------------------------------------------------
// m keeps where they were and how fast; the changes since the last look: ahead, right (m/s, in the figure's own frame), yaw
// (radians) and spin (radians a second). False when they are somewhere else at once: a teleport, a respawn, a seat.
export const motion=()=>({x:0,z:0,yaw:0,vx:0,vz:0,rate:0,fresh:true,ahead:0,right:0,turned:0,spin:0,speed:0,side:0})
export const JUMP=10,FAST=45
export function follow(m,x,z,yaw,dt){
  m.ahead=m.right=m.turned=m.spin=0
  if(!(dt>1e-4))return true
  const ix=(x-m.x)/dt,iz=(z-m.z)/dt,first=m.fresh
  const jumped=!first&&(Math.hypot(ix-m.vx,iz-m.vz)>JUMP||Math.hypot(ix,iz)>FAST)
  const turned=wrap(yaw-m.yaw),spun=!first&&Math.abs(turned)>Math.max(.7,14*dt)
  m.x=x;m.z=z;m.yaw=yaw
  if(first){m.fresh=false;m.vx=m.vz=m.rate=m.speed=m.side=0;return false}
  if(jumped||spun){m.rate=0;if(jumped)m.vx=m.vz=m.speed=m.side=0;return false}
  // Positions that come over the network jitter: the speed is that of the last few hundredths.
  const k=1-Math.exp(-dt/.05),dx=(ix-m.vx)*k,dz=(iz-m.vz)*k,s=Math.sin(yaw),c=Math.cos(yaw)
  m.vx+=dx;m.vz+=dz
  m.ahead=-dx*s-dz*c;m.right=dx*c-dz*s;m.speed=-m.vx*s-m.vz*c;m.side=m.vx*c-m.vz*s
  const rate=(turned/dt-m.rate)*(1-Math.exp(-dt/.03));m.rate+=rate;m.spin=rate;m.turned=turned
  return true
}
// --- the spring ---------------------------------------------------------------------------------------------------------
// s: still(), k: one of kinds, m: motion(), ahead, right: the wind along the figure's own ways, 0 to 2. Alike at any frame rate.
export function swing(s,k,m,ahead,right,dt){
  if(!(dt>0))return s
  s.pv-=k.push*clamp(m.ahead,4);s.rv-=k.push*clamp(m.right+k.arm*m.spin,4);s.t-=k.turn*m.turned
  const p=clamp(k.wind*ahead-k.drag*clamp(m.speed,7),k.max*.8),r=clamp(k.wind*right-k.drag*clamp(m.side,7),k.side*.8)
  const n=Math.max(1,Math.ceil(Math.min(dt,.25)*120-1e-6)),h=Math.min(dt,.25)/n,w=k.w*k.w,d=2*k.z*k.w
  for(let i=0;i<n;i++){
    s.pv+=(w*(p-s.p)-d*s.pv)*h;s.p+=s.pv*h
    s.rv+=(w*(r-s.r)-d*s.rv)*h;s.r+=s.rv*h
    s.tv+=(-w*s.t-d*s.tv)*h;s.t+=s.tv*h
  }
  if(Math.abs(s.p)>k.max){s.p=clamp(s.p,k.max);s.pv*=.5}
  if(Math.abs(s.r)>k.side){s.r=clamp(s.r,k.side);s.rv*=.5}
  if(Math.abs(s.t)>k.spin){s.t=clamp(s.t,k.spin);s.tv*=.5}
  return s
}
// The wind at a figure, along its own way (0) and to its right (1): it comes and goes with the gusts and flutters.
export function draught(out,way,power,gust,yaw,t,seed){
  const s=Math.sin(yaw),c=Math.cos(yaw),f=power*gust*(.8+.3*Math.sin(t*5.3+seed)+.2*Math.sin(t*8.9+seed*2.1))
  out[0]=(-way.x*s-way.z*c)*f;out[1]=(way.x*c-way.z*s)*f+.18*power*gust*Math.sin(t*4.1+seed*1.3)
  return out
}
// --- cloth round two legs -----------------------------------------------------------------------------------------------
// How far the front or the back of a skirt or coat swings: only away from the legs, which are inside, and both a little out
// in a turn. free: 1 standing, 0 with both thighs up (a seat, a bike, a car).
export const flare=s=>Math.min(.1,.45*Math.abs(s.t))
export const lift=(s,front,free)=>free*(front?Math.max(0,s.p)+flare(s):Math.min(0,s.p)-flare(s))
export const freeOf=(a,b)=>{const t=Math.max(0,Math.min(1,(1-Math.min(a,b))/.4));return t*t*(3-2*t)}
