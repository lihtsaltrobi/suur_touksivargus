// B1337: one clock for the walk of a figure and its footsteps. Pure, for footfall.js, sync.js and the tests.
// person-art.js poses a walking figure by phase = clock*11 radians: a leg swings forward with its knee bent while
// cos(stride) > 0, and its heel comes down as the knee straightens, at stride = π/2; the other leg half a turn
// later. So a foot lands each time the phase passes π/2 + kπ.
import {stride} from './sound.js'

export const rate=11
// Whether the phase passed a landing between from and to (both in radians).
export const lands=(from,to)=>Math.floor((to-Math.PI/2)/Math.PI)>Math.floor((from-Math.PI/2)/Math.PI)
// Moves the clock on by one frame: on the move, half a turn (one step) for every stride's length of ground, so
// the legs keep pace with it at any speed and the step is heard as the heel comes down; standing, stuck against
// a wall, warped or in flight, as time passes (the eyes still blink). True when a foot lands.
export function advance(s,moved,dt,walking){
  const was=s.clock
  if(!walking||!(moved>=.002&&moved<=2.5)||!(dt>0)){s.clock+=Math.max(0,dt||0);return false}
  s.clock+=Math.PI*moved/stride(moved/dt)/rate
  return lands(was*rate,s.clock*rate)
}
