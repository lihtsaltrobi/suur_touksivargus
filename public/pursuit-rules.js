// B1696: a chase starts calmly. At one or two stars (gentle) the police never come from ahead of the player in the
// way they drive, nor from near the view along it, and at speed from further off; the patrol car follows behind
// with its lights on, speeding up bit by bit, waits rather than drive into an oncoming player, and its officers get
// out only once the player has stopped. A crash into the police at that stage is not an arrest: nobody is pinned
// until the player has been back on their feet for getUp seconds. From three stars the police block and ram as
// before. Pure rules for police-play.js and police.js; the player is {x,z,a,speed} (a: 0 looks along -z, m/s).
export const gentleStars=2
export const cone=70*Math.PI/180 // half-angle round the way the player goes that the police keep out of
export const getUp=4 // seconds on their feet after a fall before a gentle chase pins the player
export const follow=9 // metres the following patrol car keeps behind a moving player
export const ramp={from:7,per:1.5,top:18} // the following car's pace: m/s at the start, more each second, at most
export const charge=13 // the old pace, straight at the player, from three stars
export const alightAfter=10 // seconds after which the officers get out anyway, wherever the car is

const starsOf=lv=>Number.isFinite(lv)&&lv>0?Math.ceil(lv/10):0
export const gentle=lv=>{const s=starsOf(lv);return s>0&&s<=gentleStars}
const forward=a=>[-Math.sin(a||0),-Math.cos(a||0)]
const moving=player=>Math.abs(player.speed||0)>2

// Whether (x,z) lies within the cone round the way the player looks and drives.
export function inCone(player,x,z,half=cone){
  const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz)
  if(d<1e-6)return false
  const [fx,fz]=forward(player.a)
  return (dx*fx+dz*fz)/d>=Math.cos(half)
}
// How far off the police start at this speed: 25 m standing, about 150 m at 150 km/h.
export const minGap=speed=>25+3*Math.abs(speed||0)
// Whether the police may start a gentle chase from (x,z); any place will do from three stars.
export function fair(player,x,z,lv){
  if(!gentle(lv))return true
  return !inCone(player,x,z)&&Math.hypot(x-player.x,z-player.z)>=minGap(player.speed)
}
// The nearest of the items whose place (at(item) → {x,z}) is fair, or null.
export function pick(items,at,player,lv){
  let best=null,near=Infinity
  for(const it of items){
    const q=at(it)
    if(!q||!fair(player,q.x,q.z,lv))continue
    const d=Math.hypot(q.x-player.x,q.z-player.z)
    if(d<near){best=it;near=d}
  }
  return best
}
// Where the police come from when nothing else will do: straight behind, far enough at this speed.
export function behind(player,lv){
  const [fx,fz]=forward(player.a),d=gentle(lv)?Math.max(45,minGap(player.speed)):45
  return [player.x-fx*d,player.z-fz*d]
}
// The patrol car's move this frame: where it heads (x,z) and how far it may go (step metres, never past the spot).
// age: seconds since it took up the chase. Gentle: to a spot behind a moving player at a rising pace, and it stops
// when it is ahead of an oncoming player; else straight at the player at the old pace.
export function drive(car,player,lv,age,dt){
  if(!gentle(lv)){
    const d=Math.hypot(car.x-player.x,car.z-player.z)
    return {x:player.x,z:player.z,step:Math.min(d,dt*charge)}
  }
  const go=moving(player)
  if(go&&inCone(player,car.x,car.z)&&(player.speed||0)>0)return {x:car.x,z:car.z,step:0}
  const [fx,fz]=forward(player.a),gap=go?follow*Math.sign(player.speed||1):0
  const x=player.x-fx*gap,z=player.z-fz*gap,d=Math.hypot(car.x-x,car.z-z)
  return {x,z,step:Math.min(d,dt*Math.min(ramp.top,ramp.from+ramp.per*Math.max(0,age)))}
}
// Whether the officers get out of the patrol car d metres from the player.
export function alight(d,age,player,lv){
  if(age>=alightAfter)return true
  return d<=9&&(!gentle(lv)||!moving(player))
}
// Whether the officers in reach may pin the player down (cuffs.js), sinceDown seconds after the player was last
// down (a crash, a fall, a knockout; Infinity if never).
export const mayPin=(lv,sinceDown)=>!gentle(lv)||!(sinceDown<getUp)
