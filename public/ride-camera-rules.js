// B1128 (M046), B1129 (M047), B1130 (M048): the chase camera behind the vehicle the player drives. Pure rules for
// ride-camera.js; view.js places the camera with what they give.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const wrap=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
export const cam={turn:4,lag:.22,back:.05,front:.035,far:.9,near:.55,stiff:55,damp:14,hum:.004}
export const start=a=>({yaw:a,d:0,dv:0,t:0})
// M048: the camera's heading eases after the vehicle's, so in a bend it swings out a little and shows the car's
// side. It is never more than `lag` behind, and a sudden new heading (a respawn, a spin) is taken at once.
export function heading(s,a,dt){
  const off=wrap(s.yaw-a)
  if(Math.abs(off)>1.2){s.yaw=a;return s}
  s.yaw=a+clamp(off*Math.exp(-dt*cam.turn),-cam.lag,cam.lag)
  return s
}
// M047: the camera falls back when the vehicle speeds up and closes in when it brakes, on a spring, and settles
// without a sway (B2133). long: the push along the vehicle in m/s² (lean-rules.js feel). s.d: metres added to the
// distance.
// B2430: fast it hardly does: at 120 km/h every turn of the wheel costs some push and gives it back, and a camera that ran up half a metre and fell
// back made the road go by slower for a moment.
export const calm=speed=>clamp(1-(Math.abs(speed)-10)/14,.12,1)
export function surge(s,long,dt,speed=0){
  const want=calm(speed)*clamp(long>0?long*cam.back:long*cam.front,-cam.near,cam.far)
  for(let left=Math.min(dt,.1);left>0;left-=1/120){
    const h=Math.min(left,1/120)
    s.dv+=((want-s.d)*cam.stiff-s.dv*cam.damp)*h;s.d+=s.dv*h
  }
  return s
}
// M046: how hard the camera trembles: a rough surface from low speeds (rough: road-surface.js rumble, sett .034 at
// 54 km/h), and a fast vehicle a little on smooth asphalt too, from about 50 km/h to the most at about 130.
export const strength=(rough,speed)=>rough+cam.hum*clamp((Math.abs(speed)-14)/22,0,1)
// The tremble at time t: a smooth mix of waves of 5 to 11 a second, slow enough for 60 frames a second to draw
// rather than a jump each frame. [sideways m, up m, roll rad].
export function tremble(amount,t){
  return [amount*.5*(Math.sin(t*41)+.6*Math.sin(t*67+1.3))/1.6,amount*.35*(Math.sin(t*53+.7)+.5*Math.sin(t*71+2.1))/1.5,amount*.25*Math.sin(t*31+.4)]
}
