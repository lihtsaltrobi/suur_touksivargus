// B1163 (M095): aim assist (assist-rules.js) for a finger or a gamepad stick, on foot with a gun. input.js asks
// lookAssist for each look step from those; the setting is a row in the settings (H), like the hit effects.
import {levels,labels,known,bearing,closeness,assist} from './assist-rules.js'
import {setting} from './settings-list.js' // B2040
import {targetsNow,gun} from './weapons-play.js'
import {p,w,copter,G,testApi} from './game.js'

let level='weak'
try{level=known(localStorage.getItem('assist'))}catch{}
export function choose(l){
  level=known(l)
  try{localStorage.setItem('assist',level)}catch{}
}
// The target nearest the crosshair: how far off it is and how much it pulls.
export function nearest(){
  const range=gun().range
  let best={off:0,c:0}
  for(const t of targetsNow(range)){
    const dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz)
    if(d<1)continue
    const off=bearing(p.a,dx,dz),c=closeness(off,d,range)
    if(c>best.c)best={off,c,d}
  }
  return best
}
// One look step from a finger or a stick: unit is radians per step unit (input.js turns p.a by dx*unit).
export function lookAssist(dx,unit){
  // Only in a fight: aiming, or within two seconds of a shot, so looking round the street does not stick to people.
  if(!(G.aimHeld||G.elapsed-G.lastShot<2))return dx
  if(level==='off'||!dx||p.ride||p.seat||G.passenger||G.heli||G.boat||copter.flying||w.fists&&!w.game)return dx
  const {off,c}=nearest()
  return c?assist(level,dx,off,c,unit):dx
}
setting({id:'assist',tab:'pult',order:20,name:'Sihtimisabi',help:'Vaade pöörab vastase kohal aeglasemalt, puldiga ja puuteekraanil.',
  items:levels.map(l=>[l,labels[l]]),now:()=>level,pick:choose,reset:()=>choose(null)})
testApi({assist:{get level(){return level},choose,nearest,lookAssist}})
