// B2331: how far and how long somebody on foot goes who is struck by something at `speed` (m/s), and how high over its bonnet. Pure, so every page
// that has the blow draws the same one. A nudge as before (B1546); from 3 m/s on as far as a body slides at that speed on a street
// (v²/13 m), until it lies still where the fall has it lie (1.1 s).
export const thrown={down:3,far:7,lies:1.1,high:1.1}
export function throwOf(speed){
  const v=Math.max(0,speed)
  if(v<thrown.down)return {hard:false,distance:.23+v*.155,duration:.35,up:0}
  return {hard:true,distance:Math.min(thrown.far,v*v/13),duration:Math.min(thrown.lies,Math.max(.62,v/6.5)),up:Math.min(thrown.high,Math.max(0,(v-6)*.14))}
}
// How high the body is at an age: up and down again within the first two thirds of the way.
export function hopAt({up=0,duration},age){
  const k=age/(duration*.65)
  return up&&k>0&&k<1?4*up*k*(1-k):0
}
// One who gets up walks back to where it was going, no faster than that.
export const backIn=distance=>Math.max(1.35,distance/1.6)
