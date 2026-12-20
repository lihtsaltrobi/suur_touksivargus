// B1543: the far traffic cars in a few draws. Far enough off a car's own model (its wheels, mirrors, badges and dents)
// is a few dozen pixels wide, so unseen.js leaves it out of the picture and puts a stand-in in its place in far-cars.js.
// B1647: the stand-in is the car's own model thinned out (car-lite.js), and the two cross-fade over a band round the
// switch (lod-rules.js fade) instead of swapping in one frame. Pure, for far-cars.js, unseen.js and the tests.
import {SPECS,range,simpler,fade} from './lod-rules.js'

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
// B1647: the stand-in's share of the car's pixels d m off (0 the car alone, 1 the stand-in alone), in steps.
export const share=(d,level,height,fov)=>fade('car',d,level,height,fov)
