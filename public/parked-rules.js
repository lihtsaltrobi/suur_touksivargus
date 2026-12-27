// B1459, B959: what a standing car is at the moment. 'far': a plain shape in its tile's mesh; 'near': the one with
// wheels and lamps; 'real': a ride that can be taken; 'taken': its place is empty, because the game's shared state
// holds it somewhere (rides.js draws it there). Each step back comes a little later than the step forward.
// B1640: 'real' goes by the player (away: what can be driven off), the shapes by the camera (seen: what is in the
// picture, so a camera away from the player, as a free or a far one, shows them where it looks). 'whole': the body a
// driven car has, up to `wholeTo` m (lod-rules.js range('whole'), none when 0); 'near' up to `upTo` m (range('parked'):
// where a car is still some 30 pixels long, 70 m at least).
import {SPECS,swapShare} from './lod-rules.js'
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
// B1647, B1773: a standing car is in one shape, and for a quarter of a second after it changes also in the one before, the
// two cross-fading (lod-rules.js swapShare, fade-art.js). It used to go by the distance, over a band of 10 or 24 m: a car
// one stood near kept two shapes, and dots along its edges, as long as one stood there.
export const shapes=['whole','near','far']
// Whether the change from one state to another can fade: both are shapes, and the camera has not jumped (`moved`, m).
export const fades=(was,is,moved)=>was!==is&&shapes.includes(was)&&shapes.includes(is)&&moved<jump
export const jump=15
// The share of its pixels (fade-art.js: 0 all of them, > 0 going, < 0 coming) a shape draws `seconds` after the car
// changed from `was` (null: long ago) to `is`; undefined: it is not drawn in it.
export function shapeShare(shape,is,was,seconds){
  if(shape!==is&&shape!==was)return undefined
  const f=was?swapShare(seconds):1
  return shape===is?(f<1?-f:0):f<1?f:undefined
}
// B1982: a parked ride (rides.js) that stands where it stood, on the same ground, needs not be laid on it again: the ground was
// asked for under each of its wheels in every picture. All the same it is laid anew once a second.
export const stoodAt=(v,ground,indoor,at)=>({x:v.x,z:v.z,a:v.a,wear:v.wear,dirt:v.dirt,ground,indoor,at})
export const stays=(s,v,ground,indoor,now)=>!!s&&s.x===v.x&&s.z===v.z&&s.a===v.a&&s.wear===v.wear&&s.dirt===v.dirt&&s.ground===ground&&s.indoor===indoor&&now>=s.at&&now-s.at<1
