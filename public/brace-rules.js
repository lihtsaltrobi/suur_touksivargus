// B1097 (M012): stopping looks different by speed. A walker just stops (the upper body's sway, B1288, swings it
// forward a little); a runner shedding speed from above about 5 m/s braces through the slide (B1087): the upper body
// leans back, the leading leg goes out straight in front and the back knee bends, and the sway's forward swing comes
// after. Pure rules for sync.js.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const fast=5,hard=4
// s keeps the figure's lightly smoothed speed and the speed a braking began from; speed: how fast it moved this
// frame (m/s). The sprint is shed in a few hundredths of a second and the slide goes on at walking pace, so the
// brace goes by the speed the braking began from. Returns how far braced, 0 to 1.
export function brace(s,speed,dt,onFoot){
  if(!(dt>0))return s.w||0
  const was=s.speed??speed
  s.speed=was+(Math.min(12,speed)-was)*(1-Math.exp(-dt*20))
  const change=(s.speed-was)/dt
  if(!onFoot||s.speed<.3)s.from=0
  else if(change<-hard)s.from=Math.max(s.from||0,was)
  else if(change>-1)s.from=0
  const want=clamp(((s.from||0)-fast)/2.5,0,1)
  s.w=(s.w||0)+(want-(s.w||0))*(1-Math.exp(-dt*(want>(s.w||0)?30:8)))
  return s.w<.01?0:s.w
}
// The braced pose for weight w: angles to mix the joints towards (legs + forward, torso + back), and how far the
// hips sink (m) so the leading foot stays on the ground.
export const pose={lead:.8,leadShin:-.02,back:-.35,backShin:-.75,torso:.3,drop:.2}
export const mix=(now,to,w)=>now+(to-now)*w
