// B1543: the far traffic cars in one draw. Past some 60 m a car's own model (its wheels, mirrors, badges and dents) is a
// few dozen pixels wide, so unseen.js leaves it out of the picture and puts a plain car in its place in far-cars.js: a
// body and roof in its own paint, a band of glass, tyres, and lamps that glow from dusk on like its own (car-shine.js).
// Pure, for far-cars.js, unseen.js and the tests.
import {hulls} from './thing-rules.js'
import {isBolt} from './bolt-rules.js'

// The ordinary cars and vans; patrol cars (their light bars), taxis (their roof sign), lorries and whatever is crashed,
// chased or stolen keep their own model at any distance. B1616: a ride-hailing taxi has no roof sign, only door
// lettering too small to see from there, so far off it is a plain car in its paint like the others.
export const types=new Set(['Car','Sport','Coupe','Crossover','SUV','Estate','Wagon','Saloon','Van'])
export const stands=car=>types.has(car.type)&&!car.police&&!car.mupo&&(!car.taxi||isBolt(car.taxi,car.color))&&!car.crash&&!car.pursuit&&!car.stolen
// From how far, a little nearer on the slower tiers; `slack` m either way so no car flickers at the edge.
const tier=(list,level)=>list[Math.max(0,Math.min(list.length-1,level|0))]
export const far=[60,54,48,42,36],slack=4
export const farFor=level=>tier(far,level)
export const simple=(d,was,level)=>d>farFor(level)+(was?-slack:slack)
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
