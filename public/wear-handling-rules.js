// B1150 (M081): the knocks a car has taken (p.wear, 0 to 3 where 3 is a wreck; crash.js) tell in how it drives,
// beyond the top speed it already loses in motion.js: a bent track pulls it to one side, a loose front end shakes
// the wheel above town speeds, and the brakes and the engine lose a little. Pure rules for motion.js.
export const scrape=.3,shimmy=7,shakeFrom=14
// The side the track bends to follows the knocks taken (the hundredths of the wear), so it stays put between crashes.
export function knocks(wear){
  const w=Math.max(0,Math.min(3,wear||0))
  if(w<scrape)return null
  return {pull:(Math.round(w*100)%2?1:-1)*.008*w,shake:.004*w,brake:1-.1*w,power:1-.08*w}
}
// How much of the shake comes through at speed u (m/s): none in town, all of it from about 85 km/h.
export const shaking=u=>Math.max(0,Math.min(1,(Math.abs(u)-shakeFrom)/10))
