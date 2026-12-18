// B1610: the order of everything laid flat on the ground in a tile's road surface mesh (streets.js), so that no two
// layers ever fight for the same pixels. Each piece is lifted a few centimetres over what it lies on, which is enough
// close by, but the depth buffer's step grows with the square of the distance (about 1 cm at 100 m and 11 cm at 300 m
// with the camera's 5 cm near plane), so further off the lifts alone left the ground, the road, the tracks and the
// paint flickering through each other. So each layer also has a rank: the road shader (winter.js) pulls a piece
// `rank * bias` depth steps towards the camera, as a polygon offset would, but per vertex, inside the one mesh and its
// one draw call. A step is a step at any distance, so the order holds from the kerb to the fog.
// Pure, for streets.js, winter.js, lamps.js and the tests.

// From the bottom up: [name, lift in metres over the ground, rank]. Lifts and ranks both rise.
// surface: carriageways, junction patches, pavements, kerbstones, paths, car parks and cycle lanes. They share a
// plane set, and where two overlap the lower one is cut away (lay() in streets.js), so one rank is enough; the lift is
// the asphalt's, the highest of them but the red cycle lane's coat (.081), which is cut into it.
export const ladder=[
  ['ground',0,0], // the tile's ground mesh, the decks' slabs and everything else drawn without a rank
  ['bed',.033,1], // the rail bed, a plaza's paving
  ['sleepers',.053,2], // and an airfield's aprons
  ['apron',.06,3], // an airfield's taxiways
  ['rails',.069,4], // and a runway
  ['surface',.074,5],
  ['tram',.079,6], // a street track's paved band, a ski piste
  ['stripe',.084,7], // the runway's gold centre line
  ['paint',.089,8], // kerb lines, car park bays, the line of a divided cycle path, tram and airfield rails and paint
  ['line',.092,9], // lane lines, cycle lane lines, the line between a fork's branches
  ['symbol',.095,10], // turn arrows, zebra crossings, stop lines, painted bicycles
]
export const lift=Object.fromEntries(ladder.map(([name,h])=>[name,h]))
export const rankOf=Object.fromEntries(ladder.map(([name,,r])=>[name,r]))
// Depth steps (of 2^-24, a 24-bit depth buffer) a rank is pulled forward; the shader works in clip space, where the
// depth range is 2, so a step there is 2^-23.
export const steps=2
export const bias=steps*2**-23
// The rank of a piece at height h: a surface (cut against its neighbours), paint (markings, laid on a surface) or a
// bare strip on the ground (tracks, pistes, aprons, paving), whose own lift tells where it lies in the ladder.
export function rank(h,kind){
  if(kind==='surface')return rankOf.surface
  if(kind==='paint')return h<lift.paint+.0015?rankOf.paint:h<lift.line+.0005?rankOf.line:rankOf.symbol
  let r=0
  for(const [name,at,n] of ladder)if(name!=='surface'&&h>=at-.0015)r=n // within 1.5 mm under a step counts as on it
  return Math.max(1,r)
}
// The polygon offset (in depth steps) a flat decal over the road needs, such as a lamp's pool of light: past the top
// rank, with a margin.
export const decal=-(rankOf.symbol*steps+8)
