// B1137 (M058): the keys press the pedals progressively: the throttle opens over about a third of a second, the
// brake a little faster, and letting go is quick. A gamepad's triggers are analog already and pass straight through.
// Pure rules for movement.js. Pedal: 1 full throttle, -1 full brake (or reverse once stopped), 0 neither.
// B1700: with both pedals down the brake wins, as in a real car (and as its brake light would say): the gamepad's
// R2 and L2 or W and S together brake instead of cancelling out into a coast. gas and brake 0..1.
export const pedals=(gas,brake)=>brake>.02?-Math.min(1,brake):Math.min(1,Math.max(0,gas))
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
