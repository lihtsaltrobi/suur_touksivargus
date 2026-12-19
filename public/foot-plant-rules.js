// B1098 (M013): the feet stand on the ground under them. A figure stood at the height of the ground under its middle,
// so on a slope the foot uphill went into the ground and the one downhill hung in the air. Now the figure is let down
// until the lower foot reaches its ground, and the leg on the higher ground bends at the hip and the knee by as much
// as its ground is higher, up to most metres. Pure, for foot-plant.js and the tests.
export const thigh=.415,shin=.495,hip=.116,most=.25,still=.01
// Where the sole of a leg is under a figure facing local -z (side -1 left, +1 right), from the leg's swing at the hip
// and the knee (rotation.x, + forwards) and its spread out to the side (rotation.z).
export const footAt=(side,leg,knee,spread=0)=>({x:side*hip+(thigh+shin)*Math.sin(spread),z:-(thigh*Math.sin(leg)+shin*Math.sin(leg+knee))})
// rise: how much higher the ground under each foot is than under the figure. drop: how far the figure goes down;
// bend: the angle the hip swings forward by for each leg, the knee bending back twice as far, so the foot comes up by
// (thigh+shin)(1-cos) and stays under the hip.
export function plant(rise){
  if(rise.every(h=>Math.abs(h)<still))return null
  const drop=Math.min(most,Math.max(0,-Math.min(...rise)))
  const bend=rise.map(h=>{const s=Math.min(most,Math.max(0,h+drop));return s>.004?Math.acos(1-s/(thigh+shin)):0})
  return {drop,bend}
}
// A leg pose that the bend may go on: standing or walking, not sitting, riding or lying.
export const upright=(legs,shins)=>legs.every(l=>Math.abs(l.rotation.x)<.9)&&shins.every(s=>s.rotation.x<.1&&s.rotation.x>-1.2)
