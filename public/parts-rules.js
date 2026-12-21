// B1381, B1302: how wheels roll and steer and how the wipers go. Pure rules for parts.js.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// B1343: split the moving parts while a typical 70 cm wheel spans
// about ten rendered pixels. Keep a floor for phones and cap long zooms.
export const detailRange=(height,fov)=>clamp(.7*height/(20*Math.tan(fov*Math.PI/360)),22,72)

const turn=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
// The front wheels turn this far at most, in radians, so they stay within the wings.
export const most=.5
// What the wheels need to know: where the vehicle was, its speed (pace: an even one) and how they are turned.
export const start=(x,z,a)=>({x,z,a,v:0,pace:0,turn:0,wipe:0})
// The wheels follow the road the vehicle really covers, so they look right on every screen without being sent.
// Vehicles face -z: forward is (-sin a, -cos a). base: metres between the axles.
export function follow(s,x,z,a,dt,base){
  const dx=x-s.x,dz=z-s.z,da=turn(a-s.a)
  s.x=x;s.z=z;s.a=a;s.moved=0
  // A new place is no driving.
  if(Math.hypot(dx,dz)>Math.max(1.5,dt*75)||Math.abs(da)>1)return s
  const along=-dx*Math.sin(a)-dz*Math.cos(a)
  s.moved=along;s.v+=(along/dt-s.v)*(1-Math.exp(-dt*12));s.pace+=(s.v-s.pace)*(1-Math.exp(-dt*4))
  // Standing still the wheels stay as they were left; a left turn (a grows) turns them to the left, also in reverse.
  if(Math.abs(along)>dt)s.turn+=(clamp(Math.atan(base*da/along),-most,most)-s.turn)*(1-Math.exp(-dt*8))
  return s
}
// The driver's own wheel: full lock when parking, less at speed, as the car itself steers (motion.js).
export const steered=(steer,speed,lock)=>clamp(steer*Math.min(lock,.14+25/Math.max(1,speed*speed)),-most,most)
// Spokes repeat every `gap` radians. A wheel may not turn half of that between two pictures, or it seems to run
// backwards; a fast one shows a blurred rim instead of spokes.
export const roll=(moved,radius,gap)=>clamp(moved/radius,-.4*gap,.4*gap)
export const blurred=(speed,radius,gap,was=false)=>Math.abs(speed)/radius/60>(was?.38:.46)*gap
// Wipers: one stroke up and back, then a pause that gets shorter the harder it rains. Phase 0..1 of a round;
// when the rain ends the arm finishes its stroke and rests.
export const stroke=.62
// Whether it rains enough for them to start.
export const wipes=wet=>wet>.04
export function wipe(phase,wet,dt,own=1){
  if(!wipes(wet)&&(phase===0||phase>=stroke))return 0
  const next=phase+dt*own/(wet>.55?1.15:wet>.2?1.7:2.6)
  return next>=1||!wipes(wet)&&next>=stroke?(wipes(wet)?next%1:0):next
}
// How far the arm is from rest, in radians.
export const sweep=phase=>phase>=stroke?0:1.5*Math.sin(Math.PI*phase/stroke)**2
