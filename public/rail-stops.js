// The railway stations: boarding points 3.6 m beside the nearest OSM rail, and platform heading. Pure (B1438: tools/build-trains.mjs reads them).
import {project} from './projection.js'

export const stops=[
  ['Tallinn',24.7369256,59.4402697,0.57954],
  ['Tartu',26.7066249,58.3736865,2.3076],
  ['Narva',28.1990496,59.3684526,-0.36083],
  ['Viljandi',25.5735887,58.3575062,-2.03132],
  ['Aegviidu',25.612795,59.2853405,2.55543],
  ['Elva',26.4222749,58.2248388,-1.87119],
  ['Jõgeva',26.3998236,58.7476313,-1.16029],
  ['Jõhvi',27.4036796,59.3556758,3.13397],
  ['Keila',24.4159595,59.3060886,-3.11486],
  ['Koidula',27.5720961,57.8369178,-3.00349],
  ['Paldiski',24.0599858,59.344532,2.34979],
  ['Põlva',27.0912359,58.0699998,2.65398],
  ['Rakvere',26.3653597,59.357781,-2.88723],
  ['Rapla',24.8327571,58.9936039,-0.97807],
  ['Tapa',25.9611607,59.2654657,-2.95006],
  ['Turba',24.241447,59.0764423,-2.64421],
  ['Türi',25.4241895,58.8048824,-0.05153],
  ['Valga',26.0530506,57.774184,-2.94072]
].map(([name,lon,lat,a])=>{
  const [x,z]=project([lon,lat])
  return {x,z,a,name,label:name==='Tallinn'?'Balti jaam':name}
})
// B2160: the commuter halts round Tallinn (OSM railway=halt|station nodes), boarding points 3.6 m beside the nearest
// mapped rail on the side of the halt's node, worked out from the tile rails as the station test checks them. After the
// stations, so stops[0] stays Balti jaam and the indices of the stations stay. The stopping commuter trains call at them
// (tools/build-trains.mjs). Keila line (T4), Aegviidu line (T1), Rapla line (T3) within Tallinn. long: the platform's
// mapped length (OSM railway=platform, tools/stations.mjs platformLength), at most 120 m as every platform.
export const halts=[
  ['Lilleküla',24.72797,59.4248175,-1.15594,120], // OSM n27499361
  ['Tondi',24.7332625,59.4107207,-1.86577,120], // OSM n27499369
  ['Järve',24.7246263,59.4007568,-1.98042,120], // OSM n6573243441
  ['Rahumäe',24.7026871,59.3886831,-2.83667,120], // OSM n6572486459
  ['Nõmme',24.6865842,59.3861901,-2.82693,120], // OSM n27471088
  ['Hiiu',24.6703322,59.3830682,-2.58933,120], // OSM n27471086
  ['Kivimäe',24.6565977,59.3771211,-2.36493,120], // OSM n29163110
  ['Pääsküla',24.6410888,59.3695037,-2.36309,120], // OSM n29163112
  ['Laagri',24.6276063,59.3544829,-1.68528,120], // OSM n29163173
  ['Urda',24.6113382,59.3433526,-2.62306,120], // by the track the trains take; OSM n6573243428
  ['Saue',24.5476912,59.3248266,0.52821,120], // OSM n29163264
  ['Padula',24.5921348,59.3377704,-2.61545,36], // OSM n324566863
  ['Valingu',24.4839046,59.3114178,0.09188,120], // OSM n27145891
  ['Kitseküla',24.739747,59.4199941,-0.58191,120], // OSM n629284302
  ['Ülemiste',24.7971706,59.4235312,-3.13519,120], // OSM n27508651
  ['Vesse',24.8196026,59.4229763,3.00267,35], // OSM n645758693
  ['Lagedi',24.9324229,59.3992623,2.38414,120], // OSM n27509230
  ['Kulli',25.0038085,59.3834976,2.95688,24], // a shorter deck than mapped: one plane over the graded rails beside Kulli 2; OSM n344390054
  ['Aruküla',25.0789592,59.3719643,-0.10324,120], // OSM n344390052
  ['Raasiku',25.174834,59.3655521,-0.15202,120], // OSM n344390051
  ['Parila',25.2670554,59.356879,2.73808,34], // OSM n344390045
  ['Kehra',25.3349556,59.336931,2.6173,120], // OSM n344390060
  ['Lahinguvälja',25.4108748,59.3143721,2.62933,35], // OSM n29331126
  ['Mustjõe',25.4649715,59.2981605,-0.50545,35], // OSM n344390056
  ['Tallinn-Väike',24.7458832,59.4127509,-1.89387,120], // OSM n9957029653
  ['Liiva',24.7229912,59.387517,-1.94635,120], // OSM n9957029652
  ['Valdeku',24.7202617,59.3761018,-1.48522,120], // OSM n12122809854
  ['Männiku',24.7014481,59.338688,-1.88359,120], // OSM n12499047922
].map(([name,lon,lat,a,long])=>{const [x,z]=project([lon,lat]);return {x,z,a,name,label:name,halt:true,long}})
stops.push(...halts)
// B1813: here the platform is an island between two tracks, narrower than half the usual one: people stand v metres from
// the stop's point, in its middle (platform-rules.js plan()).
for(const name of ['Narva','Viljandi','Jõgeva','Rapla','Valga','Paldiski','Aegviidu'])stops.find(s=>s.name===name).v=-1.2
// B1875: a station's second platform, where some lines have no rails to the first one. At Tapa the house stands between
// two pairs of tracks: Tartu trains call south of it, Narva trains at this platform on track 2 (OSM way 203295851, stop
// 5990022-1), and no points join track 2 to the first platform. long: the mapped length, at most 120 m. You still arrive
// by fast travel at the first platform.
// B2160: the commuter halts on a double line have a platform by each main track, as they do: a train keeps right and
// calls at the one by its own track (tools/build-trains.mjs placesAt).
// B2160: four halts on a double line, where each way's train keeps to its own track and no points lead to the other,
// have a platform by each track (tools/build-trains.mjs placesAt takes the one by the train's own).
export const second=[['Tapa 2','Tapa',25.9609625,59.2657523,-2.95118,120],
  ['Kulli 2','Kulli',25.0039629,59.3834816,2.95138,39],
  ['Lahinguvälja 2','Lahinguvälja',25.4108057,59.314393,2.63623,35],
  ['Mustjõe 2','Mustjõe',25.4649189,59.2981762,-0.51045,35],
  ['Valingu 2','Valingu',24.4838593,59.3114158,0.09178,120]].map(([name,at,lon,lat,a,long])=>{
  const [x,z]=project([lon,lat]);return {x,z,a,name,label:at,long}
})
export function nearby(x,z,r){
  return stops.find(s=>Math.abs(s.x-x)<r&&Math.abs(s.z-z)<r&&Math.hypot(s.x-x,s.z-z)<r)
}
