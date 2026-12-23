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
// B1813: here the platform is an island between two tracks, narrower than half the usual one: people stand v metres from
// the stop's point, in its middle (platform-rules.js plan()).
for(const name of ['Narva','Viljandi','Jõgeva','Rapla','Valga','Paldiski','Aegviidu'])stops.find(s=>s.name===name).v=-1.2
// B1875: a station's second platform, where some lines have no rails to the first one. At Tapa the house stands between
// two pairs of tracks: Tartu trains call south of it, Narva trains at this platform on track 2 (OSM way 203295851, stop
// 5990022-1), and no points join track 2 to the first platform. long: the mapped length, at most 120 m. You still arrive
// by fast travel at the first platform.
export const second=[['Tapa 2','Tapa',25.9609625,59.2657523,-2.95118,120]].map(([name,at,lon,lat,a,long])=>{
  const [x,z]=project([lon,lat]);return {x,z,a,name,label:at,long}
})
export function nearby(x,z,r){
  return stops.find(s=>Math.abs(s.x-x)<r&&Math.abs(s.z-z)<r&&Math.hypot(s.x-x,s.z-z)<r)
}
