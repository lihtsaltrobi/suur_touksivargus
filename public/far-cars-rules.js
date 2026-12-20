// B1543: the far traffic cars in one draw. Far enough off a car's own model (its wheels, mirrors, badges and dents) is a
// few dozen pixels wide, so unseen.js leaves it out of the picture and puts a plain car in its place in far-cars.js: a
// body and roof in its own paint, a band of glass, tyres, and lamps that glow from dusk on like its own (car-shine.js).
// Pure, for far-cars.js, unseen.js and the tests.
import {hulls} from './thing-rules.js'
import {SPECS,range,simpler} from './lod-rules.js'

// The ordinary cars and vans; patrol cars (their light bars), taxis (their roof sign), lorries and whatever is crashed,
// chased or stolen keep their own model at any distance.
export const types=new Set(['Car','Sport','Coupe','Crossover','SUV','Estate','Wagon','Saloon','Van'])
export const stands=car=>types.has(car.type)&&!car.police&&!car.mupo&&!car.taxi&&!car.crash&&!car.pursuit&&!car.stolen
// From how far: B1640, where the car is some 40 pixels long in the picture (lod-rules.js; height: the drawing buffer's,
// fov: the camera's), but never nearer than `far` m, a little nearer on the slower tiers; at least `slack` m either way
// so no car flickers at the edge. Without a picture, the floor.
export const far=SPECS.car.floor,slack=4
export const farFor=(level,height,fov)=>range('car',level,height,fov)
export const simple=(d,was,level,height,fov)=>simpler(d,was,farFor(level,height,fov),SPECS.car.slack,slack)
// The stand-in's size: width, height and length of its hull (thing-rules.js), the unit car below scaled to them.
export const size=type=>{const h=hulls[type]||hulls.Car;return [h.size[0],h.high,h.size[1]]}
// The unit car facing -z, standing on y 0, as boxes [kind, colour, x, y, z, width, height, depth]. kind as car-shine:
// 0 plain, 1 glass, 2 headlamp, 3 tail lamp, 4 paint (the instance's own colour).
export const parts=[
  [0,0x1b1d22,0,.15,-.29,1,.3,.17],[0,0x1b1d22,0,.15,.29,1,.3,.17],
  [4,0xffffff,0,.36,0,.98,.4,1],
  [0,0x2b2e33,0,.22,-.495,.98,.12,.03],[0,0x2b2e33,0,.22,.495,.98,.12,.03],
  [1,0x2a3440,0,.73,.04,.86,.38,.52],
  [4,0xffffff,0,.95,.05,.84,.1,.44],
  [2,0xfff1cf,-.33,.46,-.502,.22,.09,.02],[2,0xfff1cf,.33,.46,-.502,.22,.09,.02],
  [3,0xd11a1a,-.36,.48,.502,.2,.09,.02],[3,0xd11a1a,.36,.48,.502,.2,.09,.02]
]
