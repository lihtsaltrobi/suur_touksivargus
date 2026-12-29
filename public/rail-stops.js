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
// B2160: the halts of the stopping trains: Tallinn to Keila and Turba, to Aegviidu and to Männiku. Each platform stands where
// it does in OpenStreetMap, by its own track: tools/lay-halts.mjs worked these rows out and prints them again. After the
// stations, so stops[0] stays Balti jaam. long: the platform's mapped length, at most 120 m as every platform; deep: an
// island between two tracks reaches as far behind the point as the other track lets it. Rows of a second platform, by the
// other track, begin with its own name and the halt's.
const laid=[
  ['Lilleküla',24.7286316,59.4242211,1.93112,120],
  ['Lilleküla 2','Lilleküla',24.7272406,59.4256758,-1.12815,120],
  ['Tondi',24.7334336,59.4106496,1.27142,120],
  ['Tondi 2','Tondi',24.7332074,59.4106316,-1.87965,120],
  ['Järve',24.7246201,59.4007497,-1.98042,120],
  ['Järve 2','Järve',24.724824,59.4007011,1.15997,120],
  ['Rahumäe',24.7037688,59.3888582,-2.80761,120],
  ['Rahumäe 2','Rahumäe',24.7013089,59.3883628,0.30472,120],
  ['Nõmme',24.6879353,59.3864015,-2.83491,120],
  ['Nõmme 2','Nõmme',24.6851828,59.3858642,0.30143,120],
  ['Hiiu',24.6698176,59.38291,-2.59581,120],
  ['Hiiu 2','Hiiu',24.6699163,59.3828143,0.54196,120],
  ['Kivimäe',24.6578141,59.3777181,-2.36525,120],
  ['Kivimäe 2','Kivimäe',24.6553525,59.3763692,0.77701,120],
  ['Pääsküla',24.6411088,59.3695136,-2.36309,120],
  ['Pääsküla 2','Pääsküla',24.641261,59.3694296,0.77706,120],
  ['Laagri',24.6275853,59.3543968,-1.68528,120],
  ['Laagri 2','Laagri',24.6277706,59.354375,1.465,120],
  ['Urda',24.6113056,59.3432212,0.52382,120],
  ['Urda 2','Urda',24.6111976,59.3433125,-2.62103,120],
  ['Padula',24.5926628,59.337807,0.52765,36],
  ['Padula 2','Padula',24.5915105,59.3375889,-2.61545,35],
  ['Saue',24.5476843,59.3248015,-2.6139,120,5.8],
  ['Valingu',24.4853495,59.3115825,-3.04865,120],
  ['Valingu 2','Valingu',24.4823958,59.3113524,0.09185,120],
  ['Vasalemma',24.2987739,59.238138,-1.98913,99,4.9],
  ['Kibuna',24.2936985,59.2142887,-1.05316,100],
  ['Laitse',24.3149478,59.1951311,2.08954,100],
  ['Jaanika',24.3173749,59.1577968,-1.63972,30],
  ['Riisipere',24.3120426,59.119179,1.50746,99,4.2],
  ['Kitseküla',24.7384643,59.4204354,-0.57759,120],
  ['Kitseküla 2','Kitseküla',24.7412389,59.4196004,2.55404,120],
  ['Ülemiste',24.7984239,59.4235276,-3.13519,120,9.6],
  ['Vesse',24.8196012,59.4229764,3.00267,35,5.3],
  ['Lagedi',24.9324708,59.3992703,-0.77147,120,6.1],
  ['Kulli',25.004212,59.3834552,2.95713,35],
  ['Kulli 2','Kulli',25.0033103,59.3834442,-0.17613,35],
  ['Aruküla',25.0774647,59.3720764,-0.1686,120],
  ['Aruküla 2','Aruküla',25.0808838,59.3720038,3.1058,120],
  ['Raasiku',25.1748413,59.3655514,-0.15202,120],
  ['Raasiku 2','Raasiku',25.1748804,59.3656602,2.98888,120],
  ['Parila',25.266405,59.3569028,-0.38129,34],
  ['Parila 2','Parila',25.2677188,59.3567227,2.7088,33],
  ['Kehra',25.3351467,59.3368719,2.6173,120],
  ['Kehra 2','Kehra',25.3350514,59.3367731,-0.52922,120],
  ['Lahinguvälja',25.4112206,59.3142687,2.63553,35],
  ['Lahinguvälja 2','Lahinguvälja',25.4102799,59.3144294,-0.50529,34],
  ['Mustjõe',25.4653999,59.2981506,2.63637,35],
  ['Mustjõe 2','Mustjõe',25.4645506,59.2982863,-0.50543,35],
  ['Tallinn-Väike',24.7457588,59.4126067,1.24813,120,5],
  ['Liiva',24.7229115,59.3874163,-1.94338,120,4.8],
  ['Valdeku',24.7202598,59.3761146,-1.48522,120],
  ['Männiku',24.7014541,59.3386972,-1.88353,120]
]
const row=([name,lon,lat,a,long,deep],label)=>{const [x,z]=project([lon,lat]);return {x,z,a,name,label,halt:true,long,...deep?{deep}:{}}}
export const halts=laid.filter(r=>typeof r[1]==='number').map(r=>row(r,r[0]))
stops.push(...halts)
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
second.push(...laid.filter(r=>typeof r[1]==='string').map(([name,label,...r])=>row([name,...r],label)))
// The nearest stop within r metres (B2160: in town there may be two), or undefined.
export function nearby(x,z,r,list=stops){
  let best,least=r
  for(const s of list)if(Math.abs(s.x-x)<least&&Math.abs(s.z-z)<least){const d=Math.hypot(s.x-x,s.z-z);if(d<least){least=d;best=s}}
  return best
}
// B2160: the station whose platform is within r metres, the second one too, as a stop to travel from: what the station's
// menu opens at.
export const platformNear=(x,z,r)=>nearby(x,z,r)||nearby(x,z,r,second)
