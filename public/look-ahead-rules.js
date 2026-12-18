// B1118 (M036), B1119 (M037): the camera looks where you are going and settles back by itself. Pure rules for
// look-ahead.js and view.js.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// In a vehicle: a slide turns the view part of the way towards where the vehicle is really going (p.side is the
// sideways speed, p.speed the forward one), and the view lifts a little with the speed to show more of the road.
export const ahead={slide:.6,most:.5,lift:.035,from:5,full:30,step:.06}
export function travel(speed,side){
  const u=Math.abs(speed)
  if(u<ahead.from&&Math.abs(side)<ahead.from)return 0
  return clamp(Math.atan2(side,Math.max(u,1))*ahead.slide,-ahead.most,ahead.most)
}
export const lift=speed=>ahead.lift*clamp((Math.abs(speed)-ahead.from)/(ahead.full-ahead.from),0,1)
// On foot: a sidestep moves the camera a little that way (1 is the full step to the right), a share of its distance
// added to the shoulder offset, so the view keeps its direction and the crosshair stays where the shot goes.
export const sidestep=(side,moving,aiming)=>moving&&!aiming?clamp(side,-1,1)*ahead.step:0
// B1119: the up-and-down view comes back to the usual tilt in a moving vehicle once the mouse or stick has rested
// as long as B1380's sideways return waits; slowly at first, like B1380's.
export const rest=.126,hold=2.5,swing=1.2
export function level(pitch,idle,speed,dt){
  if(idle<=hold||Math.abs(speed)<3)return pitch
  const left=(pitch-rest)*Math.exp(-dt*swing*Math.min(1,idle-hold))
  return Math.abs(left)<.001?rest:rest+left
}
export const ease=(now,want,dt,rate=3)=>now+(want-now)*(1-Math.exp(-dt*rate))
