// B1094 (M009): a figure standing still that turns on the spot steps round on its feet instead of pivoting like a
// statue: from a turn of about 65 degrees a second it takes small steps, until it slows below about 30.
// B1111 (M029): after standing still a few seconds, a figure now and then looks round (the torso, and the head with
// it, turns left and then right) or shifts its weight onto one leg, each figure on its own time, and rests between.
// Pure rules for sync.js.
export const from=1.1,to=.5,shuffle=.45,after=5,every=7
const wrap=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
export const fresh=a=>({a,rate:0,on:false,still:0})
// s: the figure's state; a its heading now; still: on its feet and not moving, riding, sitting or in a pose.
export function idle(s,a,dt,still){
  if(!(dt>0))return s
  const rate=wrap(a-s.a)/dt
  s.a=a;s.rate+=(Math.max(-20,Math.min(20,rate))-s.rate)*(1-Math.exp(-dt*10))
  s.on=still&&(s.on?Math.abs(s.rate)>to:Math.abs(s.rate)>from)
  s.still=still&&!s.on?s.still+dt:0
  return s
}
const bell=(u,d)=>u>0&&u<d?Math.sin(Math.PI*u/d)**2:0
// What the figure does after standing still this long: twist (torso yaw, + to its left), roll (+ to its left),
// knee (how far the knee of leg side bends). Each gesture starts and ends at rest.
export function fidget(still,seed=0){
  const none={twist:0,roll:0,knee:0,side:0},t=still-after-(seed%1)*3
  if(t<0)return none
  const n=Math.floor(t/every),u=t-n*every,kind=(n+Math.floor(seed*13))%3
  if(kind===0)return {...none,twist:u<3.6?.4*Math.sin(2*Math.PI*u/3.6)*Math.sin(Math.PI*u/3.6):0}
  if(kind===1){const e=bell(u,4),side=n%2;return {twist:0,roll:.05*e*(side?1:-1),knee:.28*e,side}}
  return none
}
