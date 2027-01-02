// B1117, B1138, B1139, B1141: how a car's body leans in a bend, dips when braking, squats when speeding up and gives
// on its springs over a kerb, and how much wider the driver sees at speed. Pure rules for lean.js.
import {table} from './car-types.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// How soft each body stands: a van sways most, the sports car least.
export const soft={...table(c=>c.soft),Van:1.5,Truck:.8,Rig:.6,Timber:.7,BinLorry:.7,Bus:1.3,Troll:1.2,Dozer:.2,Tank:.12,Tractor:.7,Hatch:1,Touring:1.1,Patrol:1,Mupo:1}
const GAIN=60
export const fresh=(x,z,a)=>({x,z,a,v:null,lat:0,long:0,roll:0,pitch:0,dr:0,dp:0,y:null,vy:0,h:0,dh:0})
const turn=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
// The pull on the body in m/s², from where the car was and is: lat to its right, long forwards.
// Cars face -z: forward is (-sin a, -cos a).
export function feel(s,x,z,a,dt){
  const dx=x-s.x,dz=z-s.z,da=turn(a-s.a)
  s.x=x;s.z=z;s.a=a
  // A new place is no acceleration.
  if(Math.hypot(dx,dz)>Math.max(1.5,dt*75)||Math.abs(da)>1){s.v=null;s.lat=s.long=0;return s}
  // B2430: how fast it goes over the ground, not how fast along its nose: a car at 120 km/h that turns slides a few degrees, and along the nose that
  // was a brake and then a throttle: the camera behind it ran up and fell back by half a metre, as if time went slower for a moment.
  const v=Math.sign(-dx*Math.sin(a)-dz*Math.cos(a))*Math.hypot(dx,dz)/dt,ease=1-Math.exp(-dt*10)
  // B2430: by GAIN and not by 1/dt: on a screen of 120 pictures a second the push was twice as strong, and it shook with every uneven picture.
  const long=s.v===null?0:clamp((v-s.v)*GAIN,-14,14)
  // The body is thrown outwards: a left turn (a grows) throws it to the right.
  s.lat+=(clamp(v*da/dt,-12,12)-s.lat)*ease;s.long+=(long-s.long)*ease
  s.v=s.v===null?v:s.v+(v-s.v)*(1-Math.exp(-dt*12))
  return s
}
// The springs under the body. B2133: firm, as in a real car: some 4 degrees of roll at 1 g, there in a quarter of a second and
// still in one swing (dampers at 0.7 of critical). They were at 0.3: the body went a third too far and rocked three times.
export const limit={roll:.085,pitch:.04}
const stiff=260,damp=23
// B2265: one side's wheels lifted by d metres more than the other's (d > 0 the right ones) throw the body to the other side.
export const rockGain=.55
export function rock(s,d,dt){
  if(dt>0&&(d||s.tilt)){s.dr-=clamp(d-(s.tilt||0),-.08,.08)*rockGain*20;s.tilt=d}
  return s
}
export function swing(s,type,dt){
  const k=soft[type]||1,roll=clamp(s.lat*.0072*k,-limit.roll,limit.roll),pitch=clamp(s.long*.0034*k,-limit.pitch,limit.pitch)
  for(let left=Math.min(dt,.1);left>0;left-=1/120){
    const h=Math.min(left,1/120)
    s.dr+=((roll-s.roll)*stiff-s.dr*damp)*h;s.roll+=s.dr*h
    s.dp+=((pitch-s.pitch)*stiff-s.dp*damp)*h;s.pitch+=s.dp*h
  }
  return s
}
// B1141 (M068): the springs up and down too. A sudden change in how fast the car rises or sinks (up a kerb, onto a
// deck, through a hollow taken fast) presses the body down or lets it rise, and the springs bring it back, a
// hair past level (B2133: it used to go nearly as far up again). h > 0 is pressed down, as a share of the body's height. A jump of over a metre in one frame is a new
// place (a deck chosen, a respawn), not a bump.
export const heaveLimit={down:.07,up:.035},heaveGain=.26
// bump (B2265): metres a rough road lifts the wheels over y.
export function heave(s,y,dt,k=1,bump=0){
  y+=bump
  s.h??=0;s.dh??=0
  if(s.y==null||!(dt>0)||Math.abs(y-s.y)>1){s.y=y;s.vy=0;return s}
  const vy=clamp((y-s.y)/dt,-150,150)
  s.dh+=clamp((vy-(s.vy||0))*heaveGain*k,-40,40)
  s.y=y;s.vy=vy
  for(let left=Math.min(dt,.1);left>0;left-=1/120){
    const h=Math.min(left,1/120)
    s.dh+=(-s.h*170-s.dh*14)*h;s.h+=s.dh*h
  }
  if(s.h>heaveLimit.down||s.h<-heaveLimit.up){s.h=clamp(s.h,-heaveLimit.up,heaveLimit.down);s.dh*=.3}
  return s
}
// The body as a 3×3 shape, by rows. roll > 0 leans to the right, pitch > 0 squats on the rear wheels. B2133: it turns whole,
// about the road under its middle; it used to be slanted, the roof sliding aside over a level floor, like jelly. The wheels are
// put back on the road by their own springs (wheel-travel-rules.js). B1141: h presses the whole body down over its wheels
// (or lets it rise), the roof most.
export function shape({roll,pitch,h=0}){
  const c=Math.cos(roll),s=Math.sin(roll),d=Math.cos(pitch),e=Math.sin(pitch),k=1-h
  return [c,s*k,0, -s*d,c*d*k,-e, -s*e,c*e*k,d]
}
// B2133: metres the leaning body rises, so that the arch on its low side clears the tyre, turned in as it is.
export const lift=({roll})=>.3*Math.abs(roll)

// B1982: whether the body is still as it was written last (wrote()), to a hundredth of a degree: one that stands or drives
// straight on needs no new shape.
export const STILL=2e-4
export const settled=s=>Math.abs(s.roll-s.wr)+Math.abs(s.pitch-s.wp)+Math.abs((s.h||0)-s.wh)<STILL
export function wrote(s){s.wr=s.roll;s.wp=s.pitch;s.wh=s.h||0}

// Degrees added to the field of view, by speed in m/s.
export const widest=11
export const widen=speed=>widest*clamp((Math.abs(speed)-8)/30,0,1)**1.15
