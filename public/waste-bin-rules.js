// B2107: how a rubbish bin on two wheels behaves in the hand (waste-bins.js draws and moves it, server/waste.mjs asks it for weights).
// Pure. A bin is {x, z: the axle, a: the way its handle points, roll, rv: how far it leans to a side and how fast, v: its speed}.
// Pulled it follows the hand like a trailer and swings out in a turn; pushed it is steered by both hands, slowly when heavy.
import {clamp} from './plain-math.js'

export const own=13,most=78,LONG=.72,ARM=.62 // kg empty and brim-full; axle to handle, hand to body (m)
export const sizes=[.58,.74,1.07] // wide, deep, high
export const tip={at:.62,shown:.3} // the lean at which it goes over, rad
export const weight=fill=>Math.round(own+(most-own)*clamp(fill,0,1))
// How much slower one walks with it: an empty one hardly, a full one by half, on ice or snow a bit more.
export const pace=(kg,ground='')=>clamp(1.02-.0068*kg-(ground==='ice'?.1:ground==='snow'?.06:0),.4,1)
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const handleOf=b=>[b.x-Math.sin(b.a)*LONG,b.z-Math.cos(b.a)*LONG]
// Taken: the hand at the handle, the bin where it stood.
export const take=b=>({x:b.x,z:b.z,a:b.a,roll:0,rv:0,v:0,sway:0,push:false})
// One step of the bin in the hand of somebody at (x,z) who walks towards `head` (radians) when moving. kerb: the ground changed
// under the wheels (0..1, how hard); ground: '', 'ice', 'snow'. Gives '' or 'tip' when it goes over.
export function drag(b,{x,z,head=0,moving=false},dt,kg,{kerb=0,ground=''}={}){
  if(!(dt>0))return ''
  dt=Math.min(dt,.05)
  const heavy=clamp((kg-own)/(most-own),0,1),dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz)||1e-6
  // Where the hand is seen from the axle, and how far the axle has to roll for the handle to stay within the arm's reach.
  const to=Math.atan2(-dx,-dz),reach=LONG+ARM,off=d-reach,was=b.a
  b.push=moving&&off<0&&Math.cos(turn(head,to))<-.2
  if(b.push){
    // Pushed: it turns towards where one walks, and rolls away from the hand along its own axis only.
    b.a+=clamp(turn(b.a,head+Math.PI),-1,1)*Math.min(1,dt*(4.2-2.4*heavy))
    const go=Math.min(-off,dt*4);b.x+=Math.sin(b.a)*go;b.z+=Math.cos(b.a)*go;b.v+=(go/dt-b.v)*Math.min(1,dt*10)
  }else{
    const grip=ground==='ice'?2.6:9,follow=Math.min(1,dt*grip)
    b.a+=turn(b.a,to)*follow
    const go=clamp(off,-dt*2,dt*7);b.x-=Math.sin(b.a)*go;b.z-=Math.cos(b.a)*go;b.v+=(go/dt-b.v)*Math.min(1,dt*10)
    // On ice the wheels also slide sideways after the hand.
    const left=Math.hypot(x-b.x,z-b.z)-reach;if(left>.02){const k=Math.min(1,dt*(ground==='ice'?3:10))*left/d;b.x+=dx*k;b.z+=dz*k}
  }
  // The turn throws it outwards; a kerb and ice shake it; a heavy one leans slower and further.
  const rate=clamp(turn(was,b.a)/dt,-7,7),speed=Math.abs(b.v)
  b.sway+=(rate*speed-b.sway)*Math.min(1,dt*8)
  b.rv+=(b.sway*(.85+.75*heavy)*(ground==='ice'?1.25:1)-b.roll*(30-13*heavy)-b.rv*(3.4-1.3*heavy))*dt
  if(kerb)b.rv+=kerb*clamp(speed-1.1,0,4)*(.34+.3*heavy)*(b.roll<0?-1:1)
  b.roll+=b.rv*dt
  return Math.abs(b.roll)>tip.at?'tip':''
}
// Let go: it stands up on its wheels where it is.
export function settle(b,dt){const k=Math.max(0,1-dt*6);b.roll*=k;b.rv=0;b.v*=k;b.sway=0;return Math.abs(b.roll)>.01}
// How the squeak and the rumble of the wheels are heard, 0..1.
export const noise=(b,kg)=>clamp(Math.abs(b.v)/3.4,0,1)*(1-.45*clamp((kg-own)/(most-own),0,1))
