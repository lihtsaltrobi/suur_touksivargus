// B1694: cruise control for the motor vehicles. Pure rules for cruise.js and the tests. The controller never sets the
// speed: it presses the throttle of the vehicle's own physics (motion.js controls()) like a driver's foot would.
// Speeds are in m/s inside, km/h on the dial. A set speed is held until the driver brakes, hits something, gets out,
// takes a bend too tightly or the vehicle can no longer keep going.
export const KMH=3.6
export const step=5 // km/h a press of + or − changes the set speed
export const least=10 // km/h: slower than this it does not switch on
export const tight=5 // m/s² sideways: a bend taken harder than this switches it off, as the stability control would
export const slide=2.5 // m/s sideways slip: a skid switches it off too
export const blow=.5 // m/s into a wall or a car (physics.js drive()): any real hit switches it off
// Motor vehicles only: a car, van, lorry or the tank, a motorbike, quad, Bolt scooter or the electric one-wheel board.
// A bicycle, cargo bike or skateboard has no engine to hold.
const motorised=new Set(['Bolt','Quad','Sidecar','Solo','Moto'])
export const fits=(type,spec)=>!!spec&&(!!spec.mass||motorised.has(type))
// The most a vehicle can be set to: its top speed, down to a whole step.
export const most=spec=>Math.max(least,Math.floor(spec.speed*KMH/step)*step)
// Switching on keeps the speed it goes now, rounded to a whole km/h; null when too slow (or backwards).
export function engage(speed,spec){
  const kmh=Math.round(speed*KMH)
  if(!(kmh>=least))return null
  return {set:Math.min(kmh,most(spec))/KMH,i:0}
}
// + or −: one step up or down, to the next whole step first (52 → 55, 52 → 50), within least..most.
export function adjust(set,dir,spec){
  const kmh=set*KMH,next=dir>0?Math.floor(kmh/step+1e-6)*step+step:Math.ceil(kmh/step-1e-6)*step-step
  return Math.min(most(spec),Math.max(least,next))/KMH
}
export const label=set=>'⟳ '+Math.round(set*KMH)+' km/h'
// Proportional and integral: the integral finds the throttle that holds the speed against drag and grade.
export const gain={p:.35,i:.12}
// One frame. state: {set, i}; speed: m/s now; pedal: the driver's own (-1 brake .. 1 throttle); brake: the handbrake
// key; dt: seconds. Returns {throttle, i} to drive with, or {off: reason} (then the driver's pedal goes through).
// The driver's throttle passes when it asks for more: the car speeds up and comes back to the set speed after.
export function control(state,{speed,pedal=0,brake=false,dt}){
  if(brake)return {off:'brake'}
  if(pedal<0)return {off:'brake'}
  const err=state.set-speed
  let i=state.i||0
  const raw=gain.p*err+i
  // No wind-up: the integral grows only while the throttle is not already pinned at either end.
  if(!(raw>=1&&err>0)&&!(raw<=0&&err<0))i=Math.min(1,Math.max(0,i+gain.i*err*dt))
  const own=Math.min(1,Math.max(0,gain.p*err+i))
  return {throttle:Math.max(own,pedal),i}
}
// After the frame: what it hit (m/s), the speed, the turn it made (rad) and the sideways slip. A reason to switch off,
// or null. turnRate·speed is the sideways pull of the bend.
export function after({impact=0,speed,turn=0,dt,side=0,wrecked=false}){
  if(wrecked)return 'crash'
  if(impact>blow)return 'crash'
  if(dt>0&&Math.abs(speed*turn/dt)>tight)return 'curve'
  if(Math.abs(side)>slide)return 'curve'
  if(speed<least/KMH/2)return 'slow'
  return null
}
// What the driver is told when it switches off by itself.
export const why={brake:'Püsikiirus väljas · pidur',crash:'Püsikiirus väljas · kokkupõrge',curve:'Püsikiirus väljas · liiga järsk kurv',
  slow:'Püsikiirus väljas · liiga aeglane',left:'Püsikiirus väljas',off:'Püsikiirus väljas'}
