// B1459, B959: what a standing car is at the moment. 'far': a plain shape in its tile's mesh; 'near': the one with
// wheels and lamps; 'real': a ride that can be taken; 'taken': its place is empty, because the game's shared state
// holds it somewhere (rides.js draws it there). Each step back comes a little later than the step forward.
// B1640: 'real' goes by the player (away: what can be driven off), the shapes by the camera (seen: what is in the
// picture, so a camera away from the player, as a free or a far one, shows them where it looks). 'whole': the body a
// driven car has, up to `wholeTo` m (lod-rules.js range('whole'), none when 0); 'near' up to `upTo` m (range('parked'):
// where a car is still some 30 pixels long, 70 m at least).
import {SPECS,blend,stepped} from './lod-rules.js'
export const real=[16,22],near=[70,80]
// How far a shape stays once it is on: 10 m or the spec's share past where it comes, whichever is more.
export const leave=upTo=>upTo+Math.max(near[1]-near[0],upTo*SPECS.parked.slack)
export function swap(is,away,taken,seen=away,upTo=near[0],wholeTo=0){
  if(taken)return 'taken'
  if(away<real[+(is==='real')])return 'real'
  const held=is==='whole'||is==='real'
  if(wholeTo>0&&seen<(held?leave(wholeTo):wholeTo))return 'whole'
  return seen<(held||is==='near'?leave(upTo):upTo)?'near':'far'
}
// B1647: the shapes a standing car `seen` m from the camera is drawn in, each with its share of the pixels (fade-art.js:
// 0 all of them, > 0 going, < 0 coming): the whole body up to `wholeTo`, the close shape up to `upTo`, the far one
// beyond, each pair cross-fading over its band (lod-rules.js SPECS) round the switch, so no shape swaps in one frame.
export function layers(seen,upTo=near[0],wholeTo=0){
  const a=wholeTo>0?stepped(blend(seen,wholeTo,SPECS.whole.band)):1
  if(a<1)return a>0?{whole:a,near:-a}:{whole:0}
  const b=stepped(blend(seen,upTo,SPECS.parked.band))
  if(b<1)return b>0?{near:b,far:-b}:{near:0}
  return {far:0}
}
