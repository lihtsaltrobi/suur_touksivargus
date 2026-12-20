// B1459, B959: what a standing car is at the moment. 'far': a plain shape in its tile's mesh; 'near': the one with
// wheels and lamps; 'real': a ride that can be taken; 'taken': its place is empty, because the game's shared state
// holds it somewhere (rides.js draws it there). Each step back comes a little later than the step forward.
// B1640: 'real' goes by the player (away: what can be driven off), 'near' by the camera (seen: what is in the picture,
// so a camera away from the player, as a free or a far one, shows the close shape where it looks), up to `upTo` m
// (lod-rules.js range('parked'): where a car is still some 30 pixels long, 70 m at least).
import {SPECS} from './lod-rules.js'
export const real=[16,22],near=[70,80]
// How far the close shape stays once it is on: 10 m or the spec's share past where it comes, whichever is more.
export const leave=upTo=>upTo+Math.max(near[1]-near[0],upTo*SPECS.parked.slack)
export function swap(is,away,taken,seen=away,upTo=near[0]){
  if(taken)return 'taken'
  if(away<real[+(is==='real')])return 'real'
  return seen<(is==='near'||is==='real'?leave(upTo):upTo)?'near':'far'
}
