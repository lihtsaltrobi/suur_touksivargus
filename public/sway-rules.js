// B1288: secondary motion of a figure's upper body, on top of its pose. Pure, for sync.js and the tests.
// lean is forward (radians, positive bends forward), roll is into a turn (radians, positive to the figure's left).
// Each follows a spring: the upper body leans forward more the faster the figure runs, lags as it sets off, keeps
// going for a moment when it stops (a kick when moving ends: the flag is steady even for a remote figure, whose
// position comes in small uneven steps), and leans into a turn.
const clamp=(x,a)=>Math.max(-a,Math.min(a,x))
export const spring={hz:1.6,damping:.45}
export const run=.011 // forward lean per m/s of speed
export const kick=.25 // forward swing (rad/s) for each m/s of speed when a figure stops
export const turn=.012 // roll per m/s of speed and rad/s of turning
export const most={lean:.22,roll:.15}
const angle=d=>Math.atan2(Math.sin(d),Math.cos(d))

export function sway(s,x,z,a,dt,onFoot,moving=true){
  if(!(dt>0))return s
  if(!Number.isFinite(s.x)){Object.assign(s,{x,z,a,vx:0,vz:0,lean:0,dlean:0,roll:0,droll:0,spin:0,moving});return s}
  let vx=(x-s.x)/dt,vz=(z-s.z)/dt
  const jump=Math.hypot(vx,vz)>15||!onFoot
  if(jump){vx=0;vz=0}
  // The velocity, the spin and so the push are smoothed over some 0.12 s: a remote figure moves in small steps.
  const k=1-Math.exp(-dt/.12),fx=-Math.sin(a),fz=-Math.cos(a)
  const nvx=s.vx+(vx-s.vx)*k,nvz=s.vz+(vz-s.vz)*k
  const spin=jump?0:s.spin+(angle(a-s.a)/dt-s.spin)*k
  const speed=Math.max(0,nvx*fx+nvz*fz)
  if(s.moving&&!moving&&onFoot)s.dlean+=kick*Math.max(0,s.vx*fx+s.vz*fz)
  Object.assign(s,{x,z,a,vx:nvx,vz:nvz,spin,moving})
  const w=2*Math.PI*spring.hz,c=2*spring.damping*w,steps=Math.ceil(dt/.02),h=dt/steps
  const want=onFoot?{lean:run*speed,roll:clamp(turn*speed*spin,most.roll)}:{lean:0,roll:0}
  for(let i=0;i<steps;i++){
    s.dlean+=(w*w*(want.lean-s.lean)-c*s.dlean)*h;s.lean=clamp(s.lean+s.dlean*h,most.lean)
    s.droll+=(w*w*(want.roll-s.roll)-c*s.droll)*h;s.roll=clamp(s.roll+s.droll*h,most.roll)
  }
  return s
}
