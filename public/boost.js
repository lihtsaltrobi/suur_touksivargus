// B746: coffee and an energy drink make sprinting faster for a while.
// Times are in milliseconds of the local clock; the boost is this player's own.
export const WALK=4.7,SPRINT=8,BOOSTED=10.5
export const DRINKS={
  coffee:{label:'Drink coffee',seconds:30,price:0},
  energy:{label:'Energy drink',seconds:45,price:4},
}
const MOST=90 // seconds a boost can be stacked up to
export function moveSpeed(sprint,boostUntil,now){
  return sprint?(now<boostUntil?BOOSTED:SPRINT):WALK
}
// Another drink adds its time to what is left, up to MOST seconds from now.
export function drinkUntil(boostUntil,now,kind){
  return Math.min(now+MOST*1000,Math.max(boostUntil,now)+DRINKS[kind].seconds*1000)
}
export function boostLeft(boostUntil,now){
  return Math.max(0,Math.ceil((boostUntil-now)/1000))
}
