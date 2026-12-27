// B1284 (M228), B1212 (M147): how things meet the ground. The sun's shadow map is 1536 px over 68 m, so under a
// bench, a bin, a car's sills or a walker's feet it leaves a light gap, and far off or in the shade there is no shadow
// at all. A soft dark contact shadow fills it: under every standing thing of a tile (contact-pads.js, one mesh a tile)
// and under the walkers, cars, buses and trams round the camera (contact.js, one mesh for all, placed every frame).
// Its strength follows the light: by day sharp and dark, at dusk wider and softer, at night only a faint ambient
// darkening, a little more under a lit street lamp. A tight crease darkens the foot of walls and the asphalt along a
// kerb (grime.js, winter.js). A house on sloping ground stands on its uphill side with a plinth down to the ground on
// the other (city.js, facades.js), and a bench's or shelter's feet reach down to the ground (verges.js, buses.js).
// Pure, for those and the tests.

const clamp=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}

// The shadow under each kind of thing: how dark at its foot (alpha), the full-dark radius in metres (core, round
// ones; a box pad is dark over its footprint) and how far it fades out at most, at dusk (fade, metres).
// B1674 (rob: "tumedad plönnid"): half as dark as they were. They only close the gap to the sun's shadow, so none is
// darker than that shadow itself; the foot ring adds to them.
export const KINDS={
  lamp:{dark:.2},sign:{dark:.18},stop:{dark:.18},pole:{dark:.19},bench:{dark:.28},bin:{dark:.27},bollard:{dark:.2},
  trafficLight:{dark:.19},walkLight:{dark:.18},wirePost:{dark:.2}, // B1808
  shelter:{dark:.26},adBig:{dark:.24},adSmall:{dark:.24},
  cabinet:{dark:.28},substation:{dark:.26}, // B1279: the street's utilities (street-utilities.js)
  tree:{dark:.24,core:.2},
  person:{dark:.3,core:.14,fade:.26},
  body:{dark:.42,fade:.55}, // under a vehicle's body, past its sills
  wheel:{dark:.52,fade:.32} // where a tyre stands on the road
}
// The farthest a pad fades out (at dusk); by day it ends at DAY_END of that, see profile().
export const FADE=.42,DAY_END=.5,MOST=.75
// A ring of ambient occlusion right at the foot of a post or trunk, whatever the light (off on the low setting).
export const RING={dark:.14,width:.16}

// The light the contact shadows follow. day: daylight 0..1 (clock.js daylightAt), cloud 0..1 (weather.js today.cloud).
// strength: the share of each kind's dark; soft: 0 a sharp, tight edge .. 1 the widest, softest fade; lamp: the extra
// strength right under a lit street lamp (lamps 0..1 how far they are lit, night-rules.js lampLevel).
export const LIGHT={night:.3,lamp:.25}
export function lightOf({day=1,cloud=0,lamps=0}={}){
  const d=clamp(day),c=clamp(cloud)
  // Direct sun: full from daylight .55 up, less under a cloud cover.
  const sun=smooth(.12,.9,d)*(1-.55*c)
  const strength=LIGHT.night+(1-LIGHT.night)*smooth(0,.7,d)*(1-.25*c)
  const soft=clamp(1-smooth(.5,.97,d)*(1-.8*c))
  const night=1-smooth(0,.35,d)
  return {strength,soft,sun,lamp:LIGHT.lamp*clamp(lamps)*night}
}
// The share of a pad's dark at r, 0 at its foot (the edge of what stands there) to 1 at FADE metres out. By day the
// edge is sharp and ends halfway; at dusk it fades out softly over all of it. GLSL: contactProfile below.
export function profile(r,soft){
  const end=DAY_END+(1-DAY_END)*clamp(soft),start=end*.5*(1-clamp(soft))
  return 1-smooth(start,end,clamp(r))
}
export const glsl=`float contactProfile(float r,float soft){
  float end=${DAY_END.toFixed(3)}+${(1-DAY_END).toFixed(3)}*soft,start=end*.5*(1.-soft);
  return 1.-smoothstep(start,end,clamp(r,0.,1.));
}`
// How much more a pad darkens near a street lamp: 1 within near metres of the lamp's foot, none past far.
export const LAMP={near:2,far:9}
export const lampNear=d=>1-smooth(LAMP.near,LAMP.far,d)
// The nearest of lamps ([[x,y,z]], their heads) to x,z, in metres along the ground.
export function nearestLamp(lamps,x,z){
  let best=Infinity
  if(lamps)for(let i=0;i<lamps.length;i++){const dx=lamps[i][0]-x,dz=lamps[i][2]-z,d=dx*dx+dz*dz;if(d<best)best=d}
  return Math.sqrt(best)
}

// The shadow quad of a vehicle facing local -z: [halfWidth, halfLength] of the quad and the wheels' patches
// [[u,v]] (u across, v along, metres). spots: tyres.js wheelSpots [track, front, rear, size]; size [w, l]: thing-rules
// hulls. A tram's bogies have no wheelSpots: two pairs at a third of its length from the middle.
export function vehicleShape(size,spots){
  const [w,l]=size
  const reach=KINDS.body.fade+.05
  const wheels=spots?[[-spots[0],spots[1]],[spots[0],spots[1]],[-spots[0],spots[2]],[spots[0],spots[2]]]
    :[[-.72,-l/3],[.72,-l/3],[-.72,l/3],[.72,l/3]]
  return {hw:w/2+reach,hl:l/2+reach,w:w/2,l:l/2,wheels}
}
// The body shadow fades out from inside its sills: the share of half the width and length it is fully dark over.
export const BODY={w:.82,l:.9}

// Weaker devices (quality.js level, 0 the full picture): from LOW up only the cheap blobs remain: the pads of the
// tile and one plain blob a person or vehicle close by; no ring, no crease, no wheels, a shorter reach.
export const LOW=2
export function tierOf(level=0){
  const low=level>=LOW
  return low?{low,range:30,most:120,ring:false,crease:false,wheels:false,parked:false}
    :{low,range:70,most:700,ring:true,crease:true,wheels:true,parked:true}
}

// B1284: a house's base on sloping ground. grounds: the ground's height at its corners (and along long walls). It
// stands on its highest point, so no wall sinks in, as far as cap metres over its lowest; past that the uphill side
// is dug into the slope, as a house built into a bank is. The plinth (facades.js) reaches down from the base to below
// the lowest point, so nothing floats. need: whether the plinth shows at all.
export const PLINTH={cap:1.2,below:.35,least:.15,deep:4}
export function plinthOf(grounds){
  const g=(grounds||[]).filter(Number.isFinite)
  if(!g.length)return {base:0,low:0,need:false,drop:0}
  const low=Math.min(...g),high=Math.max(...g),base=Math.min(high,low+PLINTH.cap)
  return {base,low,need:base-low>PLINTH.least,drop:base-low}
}
// How far down the skirt under a house's walls goes from its base y: as deep as before (deep metres) and always below
// the lowest ground.
export const skirtBottom=(y,low)=>Math.min(y-PLINTH.deep,(Number.isFinite(low)?low:y)-PLINTH.below)
// The points of a footprint (a ring of [x,z]) where its ground is sampled: the corners and every step metres along a
// longer wall.
export function footprintSamples(line,step=8){
  const out=[]
  for(let i=0;i<line.length;i++){
    const a=line[i],b=line[(i+1)%line.length]
    out.push(a)
    const n=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/step)
    for(let k=1;k<=n;k++)out.push([a[0]+(b[0]-a[0])*k/(n+1),a[1]+(b[1]-a[1])*k/(n+1)])
  }
  return out
}

// B1284: a thing with feet on a slope stands level on its highest foot, and each lower foot reaches down to the
// ground. feet: the ground's height under each foot. Returns its base y and how far each foot drops below it.
export function levelOn(feet){
  const g=feet.filter(Number.isFinite)
  if(!g.length)return {y:0,drops:feet.map(()=>0)}
  const y=Math.max(...g)
  return {y,drops:feet.map(h=>Number.isFinite(h)?Math.max(0,y-h):0)}
}
// The least drop worth a foot of its own (metres): below it the foot's own pad hides it.
export const FOOT=.015
// The feet of a bench (verges.js furnish, back at +x) and of a shelter (buses.js, the local +z to the road).
export const benchFeet=[[-.245,-.88],[.245,-.88],[-.245,.88],[.245,.88]] // B1825: under the cast ends
export const shelterFeet=[[-1.55,-1.8],[1.55,-1.8],[-.87,-1.55],[.87,-1.55]]

// The tight crease where a wall or a kerb meets the ground: how dark (share), how high or wide (metres).
export const CREASE={dark:.3,wall:.16,kerb:.11}
// The share a crease darkens at d metres from the corner (GLSL in grime.js and winter.js).
export const crease=(d,size)=>CREASE.dark*(1-smooth(0,size,Math.max(0,d)))
