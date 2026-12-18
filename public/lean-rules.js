// B1117, B1138, B1139: how a car's body leans in a bend, dips when braking and squats when speeding up, and
// how much wider the driver sees at speed. Pure rules for lean.js.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// How soft each body stands: a van sways most, the sports car least.
export const soft={Car:1,Sport:.62,Coupe:.66,Crossover:1.05,SUV:1.35,Estate:1.1,Wagon:1.15,Saloon:.8,Van:1.5,Truck:.8,Rig:.6,Timber:.7,Dozer:.2,Tank:.12,Tractor:.7}
export const fresh=(x,z,a)=>({x,z,a,v:null,lat:0,long:0,roll:0,pitch:0,dr:0,dp:0})
const turn=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
// The pull on the body in m/s², from where the car was and is: lat to its right, long forwards.
// Cars face -z: forward is (-sin a, -cos a).
export function feel(s,x,z,a,dt){
  const dx=x-s.x,dz=z-s.z,da=turn(a-s.a)
  s.x=x;s.z=z;s.a=a
  // A new place is no acceleration.
  if(Math.hypot(dx,dz)>Math.max(1.5,dt*75)||Math.abs(da)>1){s.v=null;s.lat=s.long=0;return s}
  const v=(-dx*Math.sin(a)-dz*Math.cos(a))/dt,ease=1-Math.exp(-dt*10)
  const long=s.v===null?0:clamp((v-s.v)/dt,-14,14)
  // The body is thrown outwards: a left turn (a grows) throws it to the right.
  s.lat+=(clamp(v*da/dt,-12,12)-s.lat)*ease;s.long+=(long-s.long)*ease
  s.v=s.v===null?v:s.v+(v-s.v)*(1-Math.exp(-dt*12))
  return s
}
// The springs under the body: they give way, come back and rock a little once the pull ends.
export const limit={roll:.11,pitch:.05}
const stiff=170,damp=8
export function swing(s,type,dt){
  const k=soft[type]||1,roll=clamp(s.lat*.0105*k,-limit.roll,limit.roll),pitch=clamp(s.long*.0048*k,-limit.pitch,limit.pitch)
  for(let left=Math.min(dt,.1);left>0;left-=1/120){
    const h=Math.min(left,1/120)
    s.dr+=((roll-s.roll)*stiff-s.dr*damp)*h;s.roll+=s.dr*h
    s.dp+=((pitch-s.pitch)*stiff-s.dp*damp)*h;s.pitch+=s.dp*h
  }
  return s
}
// The body as a 3×3 shape, by rows: it slants over the wheels, which keep standing on the road, and one side
// or end goes down a little. roll > 0 leans to the right, pitch > 0 squats on the rear wheels.
export const shape=({roll,pitch})=>[1,roll,0, -roll*.3,1,-pitch*.55, 0,pitch*.9,1]

// Degrees added to the field of view, by speed in m/s.
export const widest=11
export const widen=speed=>widest*clamp((Math.abs(speed)-8)/30,0,1)**1.15
