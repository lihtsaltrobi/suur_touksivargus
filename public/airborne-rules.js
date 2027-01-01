// B1996: when a vehicle leaves the ground, how it flies and what its landing does. Pure rules for movement.js (the
// height), physics.js drive() (the way), rides.js (the landing) and sync.js (how it is drawn, the player's own and others').
//
// The body is a weight that wants to go on as it went: along the slope it drives on, pulled down by gravity. The ground
// carries it wherever it would sink in. Where the ground falls away faster than that, the wheels first follow it down on
// their springs (droop); only once the body is higher than the springs reach do they leave the road. So a kerb, a joint
// of a bridge and the facets of the terrain are taken by the springs, and a crest at speed is a jump: the vehicle takes
// off exactly at the slope it drove up, whatever the frame rate.
import {vehicles} from './motion.js'

export const gravity=9.81 // as the tyres (motion.js), not the player's own jump
// How far (m) the wheels follow the ground down before they leave it.
export const droop={car:.3,heavy:.35,moto:.25,light:.16}
const open=new Set(['Moto','Quad','Sidecar'])
export const droopOf=type=>{const m=vehicles[type]?.mass;return m>=5000?droop.heavy:m?droop.car:open.has(type)?droop.moto:droop.light}
// The slope it drives on is what the ground did over the last metres: about its wheelbase, so that a kerb is not a ramp.
export const memory=type=>Math.max(1.6,Math.min(3.2,vehicles[type]?.wheelbase||2))
export const steepest=.4
// A step of more than this over what a slope may do is another level (onto a deck, off a roof), not a part of a slope.
export const ledge=.25

// The state of one vehicle: y and v the body's height (its wheels hanging free) and climb, slope of the ground gone
// over, ground the height under it, up whether it flies, time and top how long and how high the flight has been,
// hit the speed into the ground of the landing in this step, 0 without one.
export const aloft=()=>({y:0,v:0,slope:0,ground:NaN,up:false,time:0,top:0,hit:0})
export function settle(s,ground){s.y=s.ground=ground;s.v=s.slope=s.time=s.top=s.hit=0;s.up=false;return s}

// One step of dt seconds over `far` metres along the ground to where it is `ground` high. Answers the height of the
// wheels: the ground's, or over it in the air.
export function hover(s,type,ground,far,dt){
  s.hit=0
  if(!Number.isFinite(s.ground))settle(s,ground)
  if(!(dt>0))return s.up?Math.max(ground,s.y-droopOf(type)):ground
  const hang=droopOf(type),length=memory(type)
  if(far>1e-6){
    const k=Math.exp(-far/length),rise=ground-s.ground
    s.slope=Math.max(-steepest,Math.min(steepest,s.slope*k+(Math.abs(rise)>steepest*far+ledge?0:rise/far*(1-k))))
  }
  const climb=s.slope*far/dt
  s.ground=ground
  s.y+=s.v*dt-gravity*dt*dt/2;s.v-=gravity*dt
  if(s.up){
    s.time+=dt;s.top=Math.max(s.top,s.y-hang-ground)
    if(s.y-hang>ground)return s.y-hang
    s.hit=Math.max(0,climb-s.v);s.up=false;s.y=ground;s.v=climb
    return ground
  }
  if(s.y<=ground){s.y=ground;s.v=climb}
  else if(s.y-hang>ground){s.up=true;s.time=dt;s.top=s.y-hang-ground;return s.y-hang}
  return ground
}

// In the air nothing pushes it: it keeps its speed over the ground and goes on turning as it was. The nose may turn away
// from the way it flies, so the same speed is now partly sideways.
export function drift(p,throttle,steer,dt){
  const w=vehicles[p.ride].mass?p.yaw||0:0,turn=w*dt,v=p.speed||0,side=p.side||0,c=Math.cos(turn),s=Math.sin(turn)
  if(!Array.isArray(p.move))p.move=[0,0]
  p.move[0]=v*dt;p.move[1]=side*dt
  p.speed=v*c+side*s;p.side=side*c-v*s
  p.ax=p.skid=0
  // The front wheels still turn with the wheel, and with the throttle open the engine revs up free.
  p.steer=(p.steer||0)+(Math.max(-1,Math.min(1,steer||0))-(p.steer||0))*(1-Math.exp(-9*dt))
  if(p.rpm>0)p.rpm+=((throttle>0?1:.25)-p.rpm)*(1-Math.exp(-3*dt))
  return turn
}

// A landing at `hit` m/s into the ground: the springs and tyres take `soft` of it, the rest does what a wall does at that
// speed (rides.js: from 6 m/s a car is dented and a rider thrown). So a car stands a fall of four metres onto level
// ground, a motorbike as much, a scooter or a bicycle under three; onto a falling slope any of them more.
export const soft={car:3,moto:3,light:1.5}
export const landed=(type,hit)=>Math.max(0,hit-(vehicles[type]?.mass?soft.car:open.has(type)?soft.moto:soft.light))

// The pitch of the ground under it (roadPitch: from the axles' heights), but where one axle is already over an edge the
// body stands on the other one and the middle, instead of dropping its nose at the lip of a ramp or a quay.
export function standing(type,x,z,yaw,height,road){
  if(Math.abs(road)<.2)return road
  const half=vehicles[type].wheelbase/2,dx=Math.sin(yaw)*half,dz=Math.cos(yaw)*half
  const mid=height(x,z),front=height(x-dx,z-dz),back=height(x+dx,z+dz),edge=steepest*half+ledge
  if(mid-front>edge&&mid-back<edge)return Math.atan2(mid-back,half)
  if(mid-back>edge&&mid-front<edge)return Math.atan2(front-mid,half)
  return road
}
// How it is drawn. In the air the nose follows the way it flies, a little late and not all of it, and drops: the front
// wheels leave the road first. After the landing it comes down onto its wheels within a moment.
export const nose={follow:.75,drop:.05,rate:3.5,back:11,most:.55}
// s: {pitch: drawn, up}; road: the pitch of the ground; climb, speed in m/s. Forward up is positive, as roadPitch.
export function pitching(s,up,road,climb,speed,dt){
  if(!up&&!s.up)return s.pitch=road
  if(!Number.isFinite(s.pitch))s.pitch=road
  const want=up?Math.max(-nose.most,Math.min(nose.most,Math.atan2(climb,Math.max(4,Math.abs(speed)))*(speed<0?-1:1)*nose.follow-nose.drop)):road
  s.pitch+=(want-s.pitch)*(1-Math.exp(-(up?nose.rate:nose.back)*dt))
  s.up=up||Math.abs(s.pitch-road)>.004
  return s.up?s.pitch:road
}

// Another player's vehicle, by the height it is drawn at: off the ground when that is well over it (between two snapshots
// it is drawn along a straight line, so over a bump or a kerb it is a little off), and how fast it climbs.
export const above=over=>over>.32
export function climbing(s,y,dt){
  if(dt>0){const v=(y-s.y)/dt;s.climb=Math.abs(v)>40?0:s.climb+(v-s.climb)*(1-Math.exp(-15*dt))}
  s.y=y
  return s.climb
}
