// B1787 (Kristiina): when it rains or snows the player may open an umbrella of their own. Pure: which umbrellas there
// are, when one is in the hand, when it folds by itself and what the server lets through. umbrella.js holds and draws
// it, umbrella-art.js paints it; tests: umbrella.test.mjs.

// The id is what goes over the network and into the browser's memory: never renumber, only add.
export const kinds=[
  {id:1,name:'Must'},{id:2,name:'Kollane'},{id:3,name:'Punane'},{id:4,name:'Läbipaistev'},
  {id:5,name:'Täpiline'},{id:6,name:'Vikerkaar'},{id:7,name:'Rukkilill'},{id:8,name:'Konn'}
]
export const known=n=>Number.isInteger(n)&&n>0&&n<=kinds.length?n:undefined
// What the browser kept (text), or the first one.
export const stored=text=>known(Number(text||NaN))||kinds[0].id

// What one can ride with an umbrella in the hand: an electric scooter or a bicycle, one hand on the bar.
export const rides=['Bolt','Bike','Cargo']
// Is the right hand free for it and the sky above? q: a player's snapshot, the same on every page and on the server.
// Not in a vehicle or a seat, in the air, on the water, climbing, down on the ground or with something else in hand.
// p.act is a blow, a guard, a dodge or the cuffs; a pistol (weapon 0) counts from when it is aimed. now: the synced time;
// p.fall and p.mantle say when, and stay after.
const lately=(t,ms,now)=>t>0&&now-t<ms
export const fits=(q,now)=>!!q&&q.room==='city'&&(!q.ride||rides.includes(q.ride))
  &&!q.seat&&!q.bus&&!q.stand&&!q.heli&&!q.boat&&q.glide==null&&!q.swimming
  &&!q.climb&&!q.hang&&!q.hide&&!q.dead&&!lately(q.fall,1700,now)&&!lately(q.mantle,900,now)
  &&!q.aim&&!(q.weapon>0)&&!q.act&&!q.carry&&!q.food&&!q.drone
// The server's word: a known id, and only where one can be held.
export const allowed=(n,q,now)=>fits(q,now)?known(n):undefined

// The player's own umbrella. s: {open: wanted open, dry: seconds without rain, wait: seconds until the hand takes it again}.
export const fresh=()=>({open:false,dry:0,wait:0})
export const falling=.05 // the rain (or snowfall) of weather-npc-rules.js mood() that counts as such
export const over=25 // it folds this long after the last drop
export const pause={hands:.5,fight:3} // seconds until it is up again: after a ride or a room, and after a blow or a shot
// One look. fall: how hard it rains or snows; free: fits() and no roof overhead; fight: a blow or a gun just now.
// Returns whether it is up.
export function step(s,{fall,free,fight},dt){
  s.dry=fall>falling?0:s.dry+dt
  if(s.dry>=over)s.open=false
  if(!free)s.wait=Math.max(fight?pause.fight:pause.hands,s.wait-dt)
  else s.wait=Math.max(0,s.wait-dt)
  return s.open&&free&&s.wait===0
}
// What a short press does: 'close', 'open', or why not: 'dry' (it does not rain), 'inside' (nowhere to hold it).
export const press=(s,{fall,place})=>s.open?'close':!(fall>falling)?'dry':!place?'inside':'open'
// Held this long the key opens the choice instead.
export const HOLD=.4
// B1962: where the palm is held, from the right shoulder in the way the body faces, how the stick leans (back over the head, to the
// left). The palm is as high as the tallest hat and the fullest hair need. When it is open by k (0..1): raised, how far the hand
// has come up, and spread, how wide the canopy is. The hand comes up first with the canopy folded, at its full height; it used to
// grow up from the hand beside the head and came through the hat each time.
export const held={palm:[.2,-.1,-.31],lean:[.16,.12]},folded=.12
const eased=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export const raised=k=>eased(k/.6),spread=k=>folded+(1-folded)*eased((k-.5)/.5)
// How opaque one is drawn. mine: the player's own, over their head and so in the way when the camera looks down on them;
// d: metres from the camera to the canopy; down: how steeply the camera looks down on it (0 level .. 1 straight down).
export const LEVELS=8 // one shared material for each level
const ramp=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export function opacity(mine,d,down){
  const near=.12+.88*ramp(.9,2.2,d)
  return Math.min(near,mine?1-.72*ramp(.3,.62,down):1)
}
export const levelOf=k=>Math.max(1,Math.min(LEVELS,Math.round(k*LEVELS)))
// The soft patter on the canopy for who holds it, 0..1: rain by its strength, snow barely.
export const patter=(rain,snow,open)=>open*Math.min(1,.9*Math.sqrt(Math.max(0,rain))+.12*Math.max(0,snow))
