// B1647: what of a car's own model its far stand-in keeps (car-lite.js). Where the stand-in shows, a car is some 40-60
// pixels long, a pixel 7-11 cm: the body, cabin, glass and wheels make its shape, the lamps its face at night; strips,
// badges, handles, wipers and spokes are under a pixel across. Pure, for car-lite.js and the tests.
import {GLASS,HEAD,TAIL} from './car-shine-rules.js'

// A part stays when its middle size (of width, height and depth) is at least this many metres; a lamp a little less.
export const least=.06,lampLeast=.035
export function keeps(size,kind=0){
  const [,mid]=[...size].sort((a,b)=>b-a)
  return mid>=(kind===HEAD||kind===TAIL?lampLeast:kind===GLASS?0:least)
}
// The points round a body's section (prims-art.js form): a round-cornered one (n < -8) becomes the box with cut
// corners (-8); round tubes get `tube` sides.
export const section=n=>n<-8?-8:n
export const tube=6
// A wheel: the tyre a dark drum of `rim` sides, the rim a light disc a little proud of it on both sides.
export const wheel={sides:8,rim:.62,width:.26,proud:.03}
