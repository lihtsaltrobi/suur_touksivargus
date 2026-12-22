// B1889: how one gets to the ski slopes (ski.js): by road, or by the local ski bus from the nearest town. Pure data,
// shared by the server (server/ski-access.mjs lays the roads and car parks into the tiles), the tool that builds the bus
// lines (tools/build-ski-bus.mjs) and the browser. Metres, world +z points south.

// Three of the five huts stand by a mapped street. At Nõmme and Kütioru the last stretch was missing, so a gravel road
// leads there: at Nõmme the mapped forest track from Üliõpilaste tee, made wide enough for a car, and at Kütioru a new
// one down into the valley from the farm road, past its houses. Each has a small car park: l its outline,
// row its places as in public/car-parks-rules.js (first place, the way the cars point in degrees, how many).
export const roads=[
  {area:'Nõmme',width:5,line:[[-3541.1,5184.3],[-3546.1,5194.3],[-3548.9,5203.3],[-3553.3,5213.3],[-3555.5,5224.5],[-3557.7,5231.2],[-3560.4,5248],
    [-3562,5260.2],[-3561.8,5275.8],[-3562.3,5284.7],[-3567.2,5308.2],[-3568.2,5319.3],[-3569.3,5324.9],[-3569.2,5331.6],[-3574.1,5351.7],[-3574.1,5357.3],
    [-3571.1,5371.7],[-3566.9,5389.5],[-3565.7,5399.5],[-3563.9,5407.3],[-3561.5,5421.8],[-3557.4,5436.2],[-3551,5448],[-3540.7,5456],[-3527,5461.5],[-3512,5463],[-3488,5463]]},
  {area:'Kütioru',width:5,line:[[145878.5,180118],[145880.5,180104],[145883,180094],[145885.2,180086],[145888.3,180077],[145888.5,180068],[145886.5,180057],[145884.5,180046],[145881.5,180035],[145878,180025],[145874.5,180013],[145871.5,180002],
    [145871.5,179991],[145876,179979],[145883,179967],[145886.5,179955],[145887,179943],[145887,179930]]},
  {area:'Kütioru',width:4,line:[[145886.6,179953.5],[145874,179953.5]]} // into the car park
]
export const lots=[
  {area:'Nõmme',l:[[-3512,5465.4],[-3488,5465.4],[-3488,5478],[-3512,5478]],row:[-3509.5,5475,180,8]},
  {area:'Kütioru',l:[[145861,179934],[145879,179934],[145879,179956],[145861,179956]],row:[145864.2,179952.5,90,7]}
]
// The stop of the ski bus by each hut, the pole tools/build-ski-bus.mjs puts beside the road (server/ski-bus.json). The
// slope's pin and destination on the map are here too, where a car can drive.
export const stops={'Nõmme':[-3504,5458],'Viimsi':[5957.4,-9015],'Väike Munamägi':[106415.5,153326.1],'Kuutsemägi':[95488.7,155321.9],'Kütioru':[145881.9,179945.8]}
