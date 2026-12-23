// B1919: a bus, trolleybus or coach that drives over a street thing (a sign, a post, a bin) knocks it down as a car of its
// weight would (breakables-rules.js breakSpeed). Pure rules, so node tests can import them.
import {breakSpeed} from './breakables-rules.js'

export const BUS_KG=12000
// Whether a thing at x,z is under body b ({x,z,a,hl,hw}: centre, yaw facing -z at zero, half length and width).
export function under(b,x,z){
  const dx=x-b.x,dz=z-b.z,s=Math.sin(b.a),c=Math.cos(b.a)
  return Math.abs(dx*s+dz*c)<b.hl&&Math.abs(dx*c-dz*s)<b.hw
}
// Whether a vehicle of kg at speed breaks a thing of kind.
export const breaks=(kind,speed,kg=BUS_KG)=>speed>1&&breakSpeed(kind,kg)<=speed
