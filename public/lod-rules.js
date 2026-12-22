// B1640: where a simpler stand-in may take a model's place. The swap may not show, so it comes where the thing is
// small in the picture: fewer than `px` pixels across `size` metres, from the drawing buffer's height and the camera's
// vertical field of view (a zoom brings the model further out, a small or soft picture nearer). Never nearer than the
// tier's `floor`, so a small window or a slow card (quality.js: 0 the full picture … 4 a slow graphics card) does not
// bring the boxes up to the player, and never further than `cap`, past which the cost would grow for nothing.
// Pure, for unseen.js (traffic cars, walkers, animals, trees), parked-real.js and the tests.
const tierOf=(list,level)=>list[Math.max(0,Math.min(list.length-1,Math.round(level)||0))]
const lens=fov=>2*Math.tan(fov*Math.PI/360)
// How many pixels `size` metres span at d metres, on a picture `height` pixels high seen through `fov` degrees.
export const span=(size,d,height,fov)=>size*height/(Math.max(d,1e-6)*lens(fov))
// The distance at which `size` metres span `px` pixels.
export const reach=(size,px,height,fov)=>size*height/(px*lens(fov))
// size: what is measured (m); px: the most pixels it may span drawn simply, by tier; floor: the nearest switch by
// tier (m); cap: the furthest (m); slack: the share of the distance either way, so nothing flickers at the edge.
// The two cross-fade by time (screen-door, fade-art.js; B1773, B1838, swapShare below), not over a band of distance.
export const SPECS={
  // A traffic car's own model → the plain car of boxes (far-cars.js), by its length. Before: 60 m, 36 m on tier 4.
  car:{size:4.4,px:[40,44,48,54,60],floor:[80,72,64,56,50],cap:160,slack:.05},
  // A standing car's whole body, as a driven one's (parked-cars.js wholeShape) → its close shape, by its length.
  whole:{size:4.4,px:[100,110,120,140,160],floor:[30,28,25,22,20],cap:60,slack:.12},
  // A standing car's close shape (round corners, wheels with hub caps, lamps) → its far one (parked-cars.js). Was 70 m.
  parked:{size:4.4,px:[30,33,36,40,44],floor:[70,70,70,70,70],cap:140,slack:.12},
  // A street walker → the plain standing figure (throng-art.js), by its height. The old distances are the floor.
  walker:{size:1.75,px:[30,32,34,36,38],floor:[44,40,36,32,28],cap:70,slack:.06},
  // B1704: a street animal's six to ten pieces → the same animal in one, its legs still (animals.js wholeOf), by a
  // dog's length.
  animal:{size:.7,px:[12,13,14,16,18],floor:[34,32,30,28,26],cap:70,slack:.08},
  // A quarter's trees → their silhouettes (grove.js), by a tree's height, by the nearest of them.
  tree:{size:7,px:[55,60,66,73,80],floor:[105,105,105,105,105],cap:150,slack:.02}
}
// The switch distance of a kind (a SPECS key or a spec) on this tier and picture. Without a picture, the floor.
export function range(kind,level=0,height=0,fov=59){
  const s=typeof kind==='string'?SPECS[kind]:kind,floor=tierOf(s.floor,level)
  if(!(height>0)||!(fov>0))return floor
  return Math.max(floor,Math.min(s.cap,reach(s.size,tierOf(s.px,level),height,fov)))
}
// Whether a thing d metres off is drawn simply: was, whether it is now; the switch moves by the slack (at least `least`
// metres) away from its present state.
export function simpler(d,was,far,share=.05,least=0){
  const slack=Math.max(least,far*share)
  return d>far+(was?-slack:slack)
}
// B1647: over a cross-fade both models are drawn, each in its share of the pixels: in `steps` even steps (one material
// per step, fade-art.js), 0 and 1 only at its ends.
export const STEPS=16
export const stepped=(f,steps=STEPS)=>f<=0?0:f>=1?1:Math.max(1,Math.min(steps-1,Math.round(f*steps)))/steps
// B1773: a car's two models (B1838: a walker's and the trees' too) swap by time, not by distance: over a band of distance one that stood still in it stayed half
// drawn for good, in dots along every edge the two do not share. Once it is past the switch (simpler, swap: with slack, so
// it does not go back and forth) the cross-fade runs for SWAP seconds and ends, however far the car or the camera is.
// A whole quarter of trees changes at once, so more slowly.
export const SWAP=.25,TREE_SWAP=.6
// The coming model's share of the pixels, in steps, so many seconds after the switch.
export const swapShare=(seconds,time=SWAP)=>seconds>=time?1:Math.max(1/STEPS,stepped(seconds/time))
// The stand-in's share for one thing: s keeps {on: whether it is the stand-in's turn, at: when it last switched}. on:
// whether it is now; now: seconds. fresh: it was not in the picture, so there is nothing to fade from.
export function standInShare(s,on,now,fresh=false,time=SWAP){
  if(fresh||s.on===undefined){s.on=on;s.at=-Infinity}
  else if(s.on!==on){
    // Turned round half way it goes back from where it is.
    const left=Math.max(0,time-(now-s.at))
    s.on=on;s.at=now-left
  }
  const f=swapShare(now-s.at,time)
  return on?f:1-f
}
