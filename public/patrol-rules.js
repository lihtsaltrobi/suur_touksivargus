// B1820: the patrol car and the MUPO car made in Blender (tools/blender/patrol.py), one estate body, 'Patrol'. Pure, for
// patrol.js, mupo.js, vehicles-art.js, acts.js, far-cars-rules.js and the tests.
// The body one of these rides in, or null for the police van and everything else. q: {type or ride, police or patrol, mupo}.
export const officialBody=q=>(q.type??q.ride)!=='Car'?null:q.police||q.patrol?'Patrol':q.mupo?'Mupo':null
// Its width and twice the distance from the middle to its ends, for the dents (vehicles-art.js).
const size=[1.82,4.5]
export const officialSizes={Patrol:size,Mupo:size}
// The blue bar on the roof, where its lamps flash (patrol.js flash): x, y, z.
export const bar=[.33,1.565,.2]
// Lettering: [centre, half of the width, half of the height, part of the picture] (patrol.js letters): 1 the word over the
// stripes (MUPO: over the squares) on both flanks, 0 the word alone on the bonnet and the tailgate.
export const plates=[
  [[.913,.53,.03],[0,0,-.87],[0,.2,0],1],[[-.913,.53,.03],[0,0,.87],[0,.2,0],1],
  [[0,.94,-1.55],[-.52,0,0],[0,.022,.15],0],[[0,.868,2.262],[.40,0,0],[0,.072,-.012],0]
]
