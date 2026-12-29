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
  ['Männiku',24.7014541,59.3386972,-1.88353,120],
  // B2161: the rest of the country, line by line: to Paldiski and Kloogaranna, to Tapa, Narva, Tartu, Valga, Koidula and Viljandi.
  ['Kulna',24.3543031,59.2862037,0.70274,30],
  ['Niitvälja',24.320588,59.3140558,2.95049,98],
  ['Klooga',24.2580828,59.3205025,2.94698,120,5.5],
  ['Klooga-Aedlinn',24.2173157,59.3245618,-0.19557,120],
  ['Põllküla',24.174444,59.3290386,2.94548,30],
  ['Laoküla',24.133624,59.3332599,-0.20656,29],
  ['Kloogaranna',24.2460462,59.3439627,-1.88553,100],
  ['Nelijärve',25.6531313,59.2702686,2.30674,36],
  ['Nelijärve 2','Nelijärve',25.6523704,59.2705689,-0.83209,35],
  ['Jäneda',25.7085093,59.254934,3.13233,36],
  ['Jäneda 2','Jäneda',25.7076249,59.2548493,-0.01866,34],
  ['Lehtse',25.8253609,59.2544858,-2.95363,99],
  ['Lehtse 2','Lehtse',25.8234095,59.2542098,0.1908,99],
  ['Kadrina',26.1452029,59.3380622,0.13578,101],
  ['Kabala',26.6755951,59.3448734,0.01738,34],
  ['Sonda',26.8427829,59.3494891,-3.04013,34,4.3],
  ['Kiviõli',26.965316,59.3531728,-3.03796,120],
  ['Püssi',27.0486448,59.3585942,-3.03165,99],
  ['Kohtla-Nõmme',27.1893872,59.3618322,-0.00887,35],
  ['Oru',27.575374,59.3745854,-2.88011,70,5.3],
  ['Vaivara',27.7674752,59.3729546,-0.18084,32,5.1],
  ['Tamsalu',26.1123625,59.159665,2.34533,120,4.4],
  ['Kiltsi',26.1768293,59.0876682,-1.10409,99,4.9],
  ['Rakke',26.2427233,58.990065,-1.47048,99,4.8],
  ['Vägeva',26.2791168,58.9085019,-1.12227,34,6],
  ['Pedja',26.3458265,58.8265906,-1.07667,41,4.8],
  ['Kaarepere',26.5199182,58.6623803,2.29213,99,1.9],
  ['Tabivere',26.5917849,58.5515437,1.83236,100,4.8],
  ['Kärkna',26.6591056,58.4576662,-1.42232,35],
  ['Aardla',26.7143728,58.3575751,-2.14131,99],
  ['Ropka',26.6286149,58.3147624,0.79521,98,4.9],
  ['Nõo',26.5366013,58.2814872,0.30639,101,4.3],
  ['Tõravere',26.4816254,58.2602864,-2.19078,100],
  ['Peedu',26.4482311,58.2371496,-2.71148,101],
  ['Palupera',26.3253191,58.1267359,-2.02592,29,5.1],
  ['Puka',26.2397956,58.0549657,-1.64181,99],
  ['Mägiste',26.2311505,58.0103541,1.49998,30],
  ['Keeni',26.2390042,57.9468077,-1.82383,29],
  ['Sangaste',26.1888393,57.8639519,1.14295,100,4.5],
  ['Kirsi',26.7153049,58.3572965,1.30641,106],
  ['Ülenurme',26.7215119,58.3098461,1.76383,35],
  ['Uhti',26.7290681,58.2888007,-1.25962,34],
  ['Reola',26.7713934,58.2715181,1.90713,34,4.8],
  ['Vana-Kuuste',26.7841123,58.2549195,-1.08386,35],
  ['Rebase',26.8093443,58.2384954,-0.7374,35],
  ['Vastse-Kuuste',26.9322527,58.1737846,2.24467,35],
  ['Valgemetsa',26.9674459,58.1482237,2.24596,35],
  ['Kiidjärve',26.9941658,58.1288538,2.24371,34],
  ['Taevaskoja',27.0285417,58.101353,2.145,35],
  ['Holvandi',27.1954475,58.0548638,2.89961,35],
  ['Ruusa',27.2735302,58.0423829,-0.24389,35],
  ['Veriora',27.3537832,58.0060832,2.33868,100],
  ['Ilumetsa',27.4109442,57.9678002,2.22853,35],
  ['Orava',27.473637,57.9197894,2.22865,35],
  ['Piusa',27.4675477,57.8400416,2.91936,35],
  ['Saku',24.6765321,59.3009653,-1.89756,120],
  ['Kasemetsa',24.676963,59.2730775,-1.26657,120],
  ['Kiisa',24.6856049,59.2388362,-1.61436,120,4.7],
  ['Roobuka',24.6957718,59.2211154,-1.16923,120],
  ['Vilivere',24.7134828,59.2008168,-1.08352,120],
  ['Kohila',24.743574,59.1710575,2.059,120],
  ['Kohila 2','Kohila',24.7433393,59.1710232,-1.08124,120],
  ['Lohu',24.7876221,59.1148497,1.9636,120],
  ['Hagudi',24.8133158,59.0653981,-0.55897,120],
  ['Keava',24.8994447,58.9421326,-1.03839,120],
  ['Lelle',25.0066115,58.8680056,-0.80785,120,3.8],
  ['Käru',25.1445716,58.8340699,-0.0923,34],
  ['Taikse',25.4727754,58.7711956,2.06603,24],
  ['Kärevere',25.5183037,58.7250311,-1.07199,35],
  ['Ollepa',25.5411277,58.6656376,-1.21841,35],
  ['Võhma',25.5617822,58.6291404,-1.33347,120],
  ['Olustvere',25.5465848,58.5450132,1.44798,120],
  ['Sürgavere',25.5371344,58.4874204,-1.36811,36]
]
const row=([name,lon,lat,a,long,deep],label)=>{const [x,z]=project([lon,lat]);return {x,z,a,name,label,halt:true,long,...deep?{deep}:{}}}
export const halts=laid.filter(r=>typeof r[1]==='number').map(r=>row(r,r[0]))
stops.push(...halts)
// B1813: here the platform is an island between two tracks, narrower than half the usual one: people stand v metres from
// the stop's point, in its middle (platform-rules.js plan()).
for(const name of ['Narva','Viljandi','Jõgeva','Rapla','Valga','Paldiski','Aegviidu'])stops.find(s=>s.name===name).v=-1.2
// B2161: and here an island as broad as the room between its two tracks (deep, as at the halts), so trains meet at it.
for(const [name,deep] of [['Põlva',4.5],['Rakvere',4.2]])stops.find(s=>s.name===name).deep=deep
// B1875: a station's second platform, where some lines have no rails to the first one. At Tapa the house stands between
// two pairs of tracks: Tartu trains call south of it, Narva trains at this platform on track 2 (OSM way 203295851, stop
// 5990022-1), and no points join track 2 to the first platform. long: the mapped length, at most 120 m. You still arrive
// by fast travel at the first platform. B2161: at Türi and Keila (OSM ways 320376011 and 884468163) trains meet: they
// take either platform.
export const second=[['Tapa 2','Tapa',25.9609625,59.2657523,-2.95118,120],['Türi 2','Türi',25.4221018,58.8050864,3.08831,120],
  ['Keila 2','Keila',24.4176739,59.3062399,-3.11105,120]].map(([name,at,lon,lat,a,long])=>{
  const [x,z]=project([lon,lat]);return {x,z,a,name,label:at,long,...at==='Tapa'?{apart:true}:{}}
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
