// B1543: the far traffic cars in a few draws. Far enough off a car's own model (its wheels, mirrors, badges and dents)
// is a few dozen pixels wide, so unseen.js leaves it out of the picture and puts a stand-in in its place in far-cars.js.
// B1647: the stand-in is the car's own model thinned out (car-lite.js), and the two cross-fade over a band round the
// switch instead of swapping in one frame. B1773: over a quarter of a second, so none stays half drawn. Pure, for far-cars.js, unseen.js and the tests.
import {SPECS,range,simpler,standInShare} from './lod-rules.js'
import {isBolt} from './bolt-rules.js'
import {cabBody} from './cab-body.js'
import {officialBody} from './patrol-rules.js'
import {firm} from './trucks-rules.js'

// The ordinary cars and vans; taxis (their roof sign) and whatever is crashed,
// chased or stolen keep their own model at any distance. B1616: a ride-hailing taxi has no roof sign, only door
// lettering too small to see from there, so far off it is a plain car in its paint like the others, in the shape of its own body.
export const types=new Set(['Car','Sport','Coupe','Crossover','SUV','Estate','Wagon','Saloon','Pemm','Laada','Aiksamm','Aukude','Toidujota','Tosla','Hiiluks','Fantoom','Van','Truck','Rig','Timber']) // B1820: the lorries too; a trailer is always drawn itself
// B1820: the patrol car, the police van and the MUPO car have stand-ins of their own with the bar and the livery's
// colours: made in Blender they are too heavy to be drawn whole far off. In a chase (the lamps flash) they are.
const official=car=>officialBody(car)||(car.police?'PatrolVan':null)
export const stands=car=>types.has(car.type)&&(!car.taxi||isBolt(car.taxi,car.color))&&!car.crash&&!car.pursuit&&!car.stolen
// The shape that stands in for a car: its type's, or a taxi's own body.
export const standIn=car=>car.taxi&&cabBody(car.color)||official(car)||(car.type==='Truck'&&car.color===firm?'TruckTeal':car.type)
// From how far: B1640, where the car is some 40 pixels long in the picture (lod-rules.js; height: the drawing buffer's,
// fov: the camera's), but never nearer than `far` m, a little nearer on the slower tiers; at least `slack` m either way
// so no car flickers at the edge. Without a picture, the floor.
export const far=SPECS.car.floor,slack=4
export const farFor=(level,height,fov)=>range('car',level,height,fov)
export const simple=(d,was,level,height,fov)=>simpler(d,was,farFor(level,height,fov),SPECS.car.slack,slack)
// B1647: the stand-in's share of the car's pixels d m off (0 the car alone, 1 the stand-in alone), in steps. B1773: s keeps
// where this car's swap is (lod-rules.js standInShare), now in seconds; fresh: it was not in the picture before.
export const share=(s,d,now,fresh,level,height,fov)=>standInShare(s,simple(d,!fresh&&!!s.on,level,height,fov),now,fresh)
