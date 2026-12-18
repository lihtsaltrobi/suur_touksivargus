// B1137 (M058): the keys press the pedals progressively: the throttle opens over about a third of a second, the
// brake a little faster, and letting go is quick. A gamepad's triggers are analog already and pass straight through.
// Pure rules for movement.js. Pedal: 1 full throttle, -1 full brake (or reverse once stopped), 0 neither.
export const rate={gas:3.2,brake:5,release:9}
export function press(now,want,dt,analog=false){
  if(analog)return want
  // Off the other pedal first, then onto this one.
  if(now&&Math.sign(now)!==Math.sign(want)){
    return Math.max(0,Math.abs(now)-rate.release*dt)*Math.sign(now)
  }
  const step=(want>0?rate.gas:rate.brake)*dt,a=Math.abs(now),b=Math.abs(want)
  const next=b>a?Math.min(b,a+step):Math.max(b,a-rate.release*dt)
  return next*Math.sign(want||now)
}
