// B1069: ordered food comes into the hand and is eaten bite by bite. Pure rules without the menus,
// so the server can check what a player holds: k the food's key (foods.js), left the bites in it,
// b when the last bite was taken (shared clock).
export const biteTime=.7 // seconds from the hand to the mouth and back
export const bitesIn=i=>i.heal?Math.max(2,Math.min(6,Math.round(i.heal/9))):3
// 0 with the food before the chest, 1 at the mouth.
export const lift=age=>age>0&&age<biteTime?Math.sin(Math.PI*age/biteTime)**2:0
// What the next bite gives of total, in whole units; all bites together give exactly the total.
export const portion=(total,of,left)=>Math.floor(total*(of-left+1)/of)-Math.floor(total*(of-left)/of)
const key=/^\p{Ll}{2,12}(:[\p{L}\d]{1,14})?$/u
export const validFood=f=>!!f&&typeof f==='object'&&typeof f.k==='string'&&key.test(f.k)&&Number.isInteger(f.left)&&f.left>=1&&f.left<=6?
  {k:f.k,left:f.left,b:Number.isFinite(f.b)?f.b:0}:undefined
// Takes one bite from stats.snack; food is its entry in foods.js. Returns what it gave, or null when it is too soon.
export function takeBite(stats,food,now){
  const s=stats.snack
  if(!s||now-s.b<biteTime*1000)return null
  const of=bitesIn(food),left=Math.min(of,s.left),before=stats.health
  stats.health=Math.min(100,before+portion(food.heal||0,of,left))
  stats.snack=left>1?{k:s.k,left:left-1,b:now}:null
  return {heal:stats.health-before,boost:portion(food.boost||0,of,left),last:left===1}
}
