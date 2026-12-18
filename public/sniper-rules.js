// B1511: the sniper rifle on top of Pikk Hermann (rob #20721). E at the foot of the tower takes the stairs up to the
// platform; there a rifle lies on a rack. Taken, it is the arsenal's Snaiper (weapons.js) with its own rounds: the
// right button looks through the scope, the wheel or Z steps through three zoom levels, the scope sways a little and
// Shift holds the breath for a few seconds. Over the park south and west of Toompea float made-up targets, balloons
// on strings, drifting to and fro; a pop scores by distance and pays a little through the server's purse
// (server/msg/sniper.mjs, money.earn), at most dayCap euros per game day. The rifle also hits whatever the arsenal
// hits (weapons-play.js). Not in peaceful mode. Pure rules, so node tests can import them; sniper.js draws and plays.
import {tower} from './flag-rules.js'
import {dayMs,cityEpoch} from './clock.js'

// Directions are compass bearings in radians, clockwise from north (-z): forward is (sin b, -cos b).
export const ahead=b=>({x:Math.sin(b),z:-Math.cos(b)})
const at=(b,d)=>({x:+(tower.x+Math.sin(b)*d).toFixed(2),z:+(tower.z-Math.cos(b)*d).toFixed(2)})
// The tower's crown is 0.2 m above its height; the platform is walked within walk metres of the middle.
export const lift=.2,walk=tower.r-.75
// The targets float over the open ground south and west of the hill, away from the castle (north-east).
export const field={from:3.05,to:4.9,mid:3.93}
// The door at the foot faces the field; up top the hatch is on the castle side and the rack faces the field.
export const door=at(field.mid,tower.r+2.4)
export const hatch=at(field.mid+Math.PI,2.2)
export const rack=at(field.mid,2.6)
// The way the player faces arriving up top: towards the field (a figure faces -sin a, -cos a).
export const face=-field.mid
// E reaches: the door from anywhere round the foot, the rack and the hatch up top.
export const reach={door:tower.r+6,rack:1.9,hatch:1.7}
// Whether x,z (feet at y) is on the platform whose floor is at top.
export const onTop=(x,z,y,top)=>Math.hypot(x-tower.x,z-tower.z)<tower.r+.3&&y>top-2.5
// The server's check: up there one stands inside the tower's footprint, which no one can walk into below.
export const inTower=(x,z,slack=.6)=>Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x-tower.x,z-tower.z)<tower.r+slack
// Keeps a walker on the platform: back inside walk metres of the middle.
export function keepOn(x,z){
  const u=x-tower.x,v=z-tower.z,d=Math.hypot(u,v)
  if(d<=walk)return {x,z}
  return {x:tower.x+u/d*walk,z:tower.z+v/d*walk}
}

// ---- The scope: field of view (degrees; the normal view is 59) and its label.
export const zooms=[{fov:14,label:'4×'},{fov:7,label:'8×'},{fov:3.5,label:'16×'}]
export const zoomStep=(level,step)=>Math.max(0,Math.min(zooms.length-1,level+Math.sign(step||0)))
// Z steps round: 4×, 8×, 16×, back to 4×.
export const zoomCycle=level=>(level+1)%zooms.length
// The scope sways a little, more at the first level (the eye sees it less magnified); holding the breath steadies it
// to a quarter. Radians of yaw and pitch at t seconds; a smooth wander, never more than amp*1.45.
export const swayAmp=[.0036,.0028,.0018]
export function sway(t,level,steady=false){
  const a=(swayAmp[level]??swayAmp[0])*(steady?.25:1)
  return {yaw:a*(Math.sin(t*.83)+.45*Math.sin(t*2.1+.7)),pitch:a*.8*(Math.sin(t*1.17+1.9)+.35*Math.sin(t*2.7))}
}
// The breath: held (Shift) it lasts `hold` seconds, then it has to come back, which takes `recover` seconds from empty.
export const breath={hold:4,recover:3}
export function breathe(left,dt,held){
  if(held&&left>0){const l=Math.max(0,left-dt);return {left:l,steady:l>0}}
  return {left:held?0:Math.min(breath.hold,left+dt*breath.hold/breath.recover),steady:false}
}

// ---- The targets: balloons on strings. Each slot gets a fresh path after every pop (round); the paths are
// deterministic per slot and round, so tests can follow them. Heights are of the string's foot, from the platform.
export const balloons=5
export const balloon={r:.55,string:1.3,colors:[0xe8433a,0xf2c230,0x3a8ee8,0x52c45a,0xf07ad0]}
// A small hash in 0…1.
const rand=(i,k)=>{const s=Math.sin(i*127.1+k*311.7)*43758.5453;return s-Math.floor(s)}
export function path(slot,round=0){
  const r=k=>rand(slot*17+round*3.1+1,k)
  const dist=60+r(1)*115,travel=8+r(2)*17,speed=1.5+r(3)*3.5
  // Each slot keeps to its own share of the field, so the sweep never comes round to the castle.
  const share=(field.to-field.from)/balloons,bearing=field.from+share*(slot+.4+r(4)*.2),amp=Math.min(travel/dist,share*.4)
  return {slot,round,bearing,dist,amp,w:speed/(amp*dist),ph:r(5)*6.28,dy:-5+r(6)*11,color:balloon.colors[(slot+round)%balloon.colors.length]}
}
// Where a balloon's foot is at t seconds: swaying across the field, a little in and out, bobbing up and down.
export function targetAt(s,t,top){
  const b=s.bearing+s.amp*Math.sin(s.w*t+s.ph),d=s.dist+4*Math.sin(s.w*.6*t+s.ph*2)
  return {x:tower.x+Math.sin(b)*d,z:tower.z-Math.cos(b)*d,y:top+s.dy+.8*Math.sin(t*.9+s.ph)}
}
// How long a popped balloon's slot stays empty, in seconds.
export const respawn=2.5

// ---- Score and pay. Points by the distance from the tower; euros per point, capped per game day per identity.
export const points=d=>d<90?1:d<135?2:3
export const perPoint=2,dayCap=40
// The city clock's day number (a game day is dayMs of real time).
export const gameDay=now=>Math.floor((now-cityEpoch)/dayMs)
// What a pop of n points pays, after `paid` euros already today.
export const payFor=(n,paid)=>Number.isInteger(n)&&n>=1&&n<=3?Math.max(0,Math.min(n*perPoint,dayCap-Math.max(0,paid||0))):0
// The least time between two paid pops: the rifle's own delay (1.5 s) less a little lag.
export const popGap=1300

export const lines={
  door:'Roni Pika Hermanni torni',
  hatch:'Mine trepist alla',
  take:'Võta snaipripüss',
  put:'Pane püss tagasi',
  chill:'Rahulik režiim · püssi ei saa võtta (P)',
  taken:'Snaipripüss · parem hiireklahv sihik, ratas või Z suurendus, Shift hoiab hinge',
  dropped:'Püss jäi torni',
  up:'Pika Hermanni tornis · 45 m kõrgusel',
  pop:'Õhupall',
  cap:'Tänane auhinnaraha on otsas',
}
