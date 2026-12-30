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
// B2322 (Rob: a far car's simple model shows, and so does the change): on the two sharpest tiers it comes where the thing is some 14 pixels
// long, not 40: since our own renderer (B2299) the models' own parts cost a third of what they did.
export const SPECS={
  // A traffic car's own model → the plain car of boxes (far-cars.js), by its length. Before: 60 m, 36 m on tier 4.
  car:{size:4.4,px:[14,18,34,50,60],floor:[80,72,64,56,50],cap:320,slack:.05},
  // A standing car's whole body, as a driven one's (parked-cars.js wholeShape) → its close shape, by its length.
  whole:{size:4.4,px:[48,60,100,140,160],floor:[30,28,25,22,20],cap:110,slack:.12},
  // A standing car's close shape (round corners, wheels with hub caps, lamps) → its far one (parked-cars.js). Was 70 m.
  parked:{size:4.4,px:[14,18,30,40,44],floor:[70,70,70,70,70],cap:280,slack:.12},
  // A street walker → the plain standing figure (throng-art.js), by its height. The old distances are the floor.
  walker:{size:1.75,px:[14,17,28,36,38],floor:[44,40,36,32,28],cap:140,slack:.06},
  // B1704: a street animal's six to ten pieces → the same animal in one, its legs still (animals.js wholeOf), by a
  // dog's length.
  animal:{size:.7,px:[7,8,12,16,18],floor:[34,32,30,28,26],cap:110,slack:.08},
  // A quarter's trees → their silhouettes (grove.js), by a tree's height, by the nearest of them.
  tree:{size:7,px:[34,40,58,73,80],floor:[105,105,105,105,105],cap:240,slack:.02}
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

// B1837: on the lower tiers what is only a few pixels across is not drawn at all (tiny.js): each thing drawn by itself
// costs the processor the same whatever its size. px: a single mesh's ball spans fewer pixels than this, by tier (0:
// everything is drawn). cast: the least radius (m) of a moving thing's part that casts into the near shadow map (a
// wheel's shadow lies in the car's).
export const TINY={px:[0,0,3,4,5],cast:[0,0,0,.3,.4]}
export const tinyPx=level=>tierOf(TINY.px,level)
export const castLeast=level=>tierOf(TINY.cast,level)
// Whether a ball of radius r at d metres is left out; per: pixels a metre spans at one metre (span(1,1,…)); was: whether
// it is out now (it comes back a little nearer than it went, so nothing flickers at the edge).
export const tiny=(r,d,per,px,was=false)=>2*r*per<px*d*(was?1.08:.92)
// The small things of a tile that are one mesh for the tile (by its name): how near the tile's mesh must come (m) to be
// drawn, by tier. Stickers, leaves and pads under things are a pixel or two there; posters, plates and signs a few more.
const always=Infinity
export const LAYERS={
  'Kleebised maas':[always,always,140,100,75],'Kleebised seintel':[always,always,140,100,75],'Langenud lehed':[always,always,140,110,90],
  Kontaktvarjud:[always,always,160,120,90],Plakatid:[always,always,180,130,95],Reklaamid:[always,always,300,220,170],
  'Liiklusmärgid':[always,always,260,200,160],'Ülekäigurajamärgid':[always,always,260,200,160],signs:[always,always,260,200,160],'street#signs':[always,always,240,170,130]
}
export const layerOf=name=>LAYERS[name]||(/^street.*signs$/.test(name)?LAYERS['street#signs']:null)
export const layerRange=(list,level)=>tierOf(list,level)
// Whether a car or walker out of the picture waits a few frames before it is moved on along its way (road-art.js): on every
// tier, since nobody sees it, never one near the player (d2: metres squared), and at most `REST` seconds by tier (every
// fifth frame of 60, every third of 40 (B1674: the sharp ones too), every second of 25 (B1982), so that one coming into the picture is no more than a step late; under the 0.1 s
// a step may take on all) and RESTS frames (skipped: how many it has waited), so none waits for ever where the clock
// hardly moves. slow (B1982, G.halved): a picture's work takes several frames, so they are 0.05 to 0.07 s apart and REST never
// left one out where it was needed most: there every second picture, on every tier.
export const REST=[.07,.07,.07,.07,.07],SLOWREST=.09,RESTFAR=45,RESTS=4
// turn (B1982): whether this is its own turn to move on (traffic-turns.js myTurn), where there are turns: by the time alone all
// of them had come to wait for the same picture, and every third one took 3 to 4 ms longer than the two before it. Then its
// turn ends the wait, and the time only where the turns are late (SLOWREST).
export const rests=(level,unseen,d2,since,skipped=0,slow=false,turn)=>unseen===true&&turn!==true&&skipped<RESTS&&since>=0&&since<(slow||turn===false?SLOWREST:tierOf(REST,level))&&d2>RESTFAR*RESTFAR
// How many pictures those out of sight share their turns over, at `ms` a picture: as many as REST let one wait. was: how many
// now: fewer are kept until the pictures come clearly faster, never more than the pace asks for, so none waits longer.
export function restTurns(ms,was=0){
  const n=k=>Math.max(1,Math.min(RESTS+1,Math.ceil(REST[0]*1000/(ms*k))))
  return was&&was>=n(1.16)&&was<=n(1)?was:n(1)
}
// B1982: a walker's way round the houses costs more than all else the traffic does in a picture (some 3 ms of a console's time), and is
// looked for again whenever houses near it come. It can wait while the walker's street (x,z) is over LATER metres from the
// player (px,pz) and out of the picture (seen(x,z)): many a one is never come near to.
export const LATER=200
export const planLater=(x,z,px,pz,seen)=>px!==undefined&&(x-px)*(x-px)+(z-pz)*(z-pz)>LATER*LATER&&!seen(x,z)
// How often (ms) the prompts are looked for (main.js): a little oftener than the HUD shows them (every 90 ms).
// B1982: at a car's speed half as often: there is nothing to press E for but to get out, and a key or getting in or out of
// something asks at once. The same on every computer: a fast one asked every 50 ms, and nobody saw it.
export const FAST=12
export const promptEvery=(speed=0)=>Math.abs(speed)>FAST?170:85
// B1982: and over how many pictures, dt s each, one round of them goes: over within 50 ms or so, all at once where that is one picture.
export const promptParts=dt=>dt<.022?3:dt<.04?2:1
// B1982: whether a new tile's thing is drawn as soon as its tile is shown, and so is to be made ready before that (unseen.js readying). d: how far
// it is, deep: where the mist ends, kits: how far walls have their parts, spare: metres of room. The mist takes only what stands there in many
// copies out of the picture (fogged): the roads and the ground are drawn behind it too. Left out here, a rainy evening's roads came unprepared.
export const soonDrawn=(copies,kit,d,deep,kits,spare)=>!(copies&&d>deep+spare)&&!(kit&&d>kits+spare)
