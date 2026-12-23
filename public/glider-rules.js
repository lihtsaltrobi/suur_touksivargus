// B1510: paragliding from high places. Pure numbers and steps for glider.js and the tests: where the rental boxes
// stand, when a carried wing may open, one step of the flight (speed, sink, steering, wind) and how it ends.
import {fallDamage} from './fall-rules.js'
import {wayAt,gustAt,phases} from './wind-rules.js'

// A wing at trim flies about 10 m/s and sinks 1.2 m/s (a glide of 8 to 1). W pulls the speed bar (faster, sinks
// more), S the brakes (slower, sinks less). A turn sinks more. turn: radians a second at full bank.
export const wing={speed:10,fast:12.5,slow:7.5,sink:1.2,fastSink:1.9,slowSink:1,turn:.65,turnSink:.8,inflate:1.2}
export const fee=5
// Metres of air under the feet the wing needs to open, and the seconds in the air before it may.
export const openHeight=3.5,openAfter=.25
// After a wall the wing hangs half collapsed this many seconds and then fills again.
export const collapse=2
// The rental boxes: Patkuli viewing platform on Toompea (world x,z from server/patkuli.json, its north edge drops
// about 30 m to Toompark) and the roof of Toompuiestee 35 (office frame u,v, on the roof at its height).
export const spots=[
  {id:'patkuli',name:'Patkuli vaateplatvorm',x:372,z:-8,a:0},
  {id:'office',name:'Toompuiestee 35 katus',u:-4,v:-9,face:[1,0]}
]
// May a carried wing open now? air: seconds off the ground, high: metres over the ground below.
export function canOpen({carried,air,high,ride,seat,swimming,down}){
  return !!carried&&!ride&&!seat&&!swimming&&!down&&air>=openAfter&&high>=openHeight
}
// The wind over the town in m/s: strength 0 to about 2 (wind-rules.js strength, G.wind), blowing the way the trees lean
// at second t of the shared clock (B1258), harder in the gusts that pass over x,z.
export function windAt(strength=0,t=0,x=0,z=0){
  const k=1.2*Math.max(0,strength)*(.45+.55*gustAt(x,z,phases(t))),way=wayAt(t)
  return {x:way.x*k,z:way.z*k}
}
// A fresh wing over a falling pilot: heading a, the speed he already has.
export const open=(a,vy=0,speed=0)=>({a,vy,speed,bank:0,fill:0,limp:0})
const ease=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt))
// One step of dt seconds. s: the wing (open() above); steer -1 (right) to 1 (left), as the arrow keys turn the
// player; trim -1 (brakes) to 1 (speed bar); wind {x,z}. Changes s and returns the move {dx,dy,dz}.
export function fly(s,{steer=0,trim=0}={},wind={x:0,z:0},dt=1/60){
  s.fill=Math.min(1,s.fill+dt/wing.inflate)
  s.limp=Math.max(0,s.limp-dt)
  const t=Math.max(-1,Math.min(1,trim)),f=s.fill*(s.limp>0?.3:1)
  s.bank=ease(s.bank,Math.max(-1,Math.min(1,steer)),3,dt)
  s.a+=s.bank*wing.turn*f*dt
  const speed=s.limp>0?2:t>0?wing.speed+(wing.fast-wing.speed)*t:wing.speed+(wing.speed-wing.slow)*t
  const sink=s.limp>0?6:(t>0?wing.sink+(wing.fastSink-wing.sink)*t:wing.sink+(wing.sink-wing.slowSink)*t)+Math.abs(s.bank)*wing.turnSink*f
  s.speed=ease(s.speed,speed,1.5,dt)
  s.vy=ease(s.vy,-sink,.5+3*f,dt)
  const w=f*(s.limp>0?.5:1)
  return {dx:(-Math.sin(s.a)*s.speed+wind.x*w)*dt,dy:s.vy*dt,dz:(-Math.cos(s.a)*s.speed+wind.z*w)*dt}
}
// Into a wall at speed: it hits like a fall at 1.4 times that speed, at most 30 health, so a wall never kills by
// itself; the wing folds for collapse seconds and swings the pilot round away from the wall.
export function hitWall(s){
  const harm=Math.min(30,fallDamage(s.speed*1.4))
  s.limp=collapse;s.speed=0;s.a+=Math.PI;s.bank=0
  return harm
}
// The end of a flight on ground ('ground', 'roof', 'water' or 'snow') at the wing's speeds: the harm from the
// fall rules, and a stumble when it comes in fast or down hard.
export function land(s,ground='ground'){
  const kind=ground==='roof'||ground==='water'?ground:'ground'
  const harm=fallDamage(s.vy,ground==='water'?'water':ground==='snow'?'snow':'hard')
  const stumble=kind!=='water'&&(s.speed>11.5||s.vy< -5)
  return {kind,harm,stumble}
}
// What other players are told: the bank, rounded, while the wing is open (server/msg/position.mjs keeps it).
export const validGlide=v=>Number.isFinite(v)&&Math.abs(v)<=1?Math.round(v*100)/100:undefined
// The landing line shown to the pilot.
export const said={ground:'Maandusid',roof:'Maandusid katusele',water:'Plärts! Maandusid vette'}
