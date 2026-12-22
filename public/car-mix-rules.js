// B1884: which car stands or drives where: the shares of the body styles by place, one table for the traffic (traffic.js
// bodywork) and the cars that stand (car-parks-rules.js carAt). Pure: a car's type is a number (0..31) at a tile or a place,
// the same for everybody.
// Every kind of body in sight costs some draw calls (its near mesh, its far one, the parked ones, their shadows), so more
// kinds may not mean more kinds at once: beside the few that are everywhere, a stretch of the country STRIP metres wide has
// two of the others at most, and the stretch beside it shares one of them. Whoever stands on the border of two sees six
// kinds, as many as there were in all before; nobody sees the third stretch from there.
import {project} from './projection.js'

export const centres=[[24.734286,59.43847],[26.7066249,58.3736865],[28.1990496,59.3684526]].map(project)
export const downtown=1500,city=6500
// The small towns and suburbs: [longitude, latitude, metres].
export const towns=[['Maardu',25.02,59.47,3000],['Keila',24.41,59.304,2000],['Saue',24.55,59.323,1500],['Tabasalu',24.55,59.428,1500],['Viimsi',24.83,59.505,2500],
  ['Pärnu',24.5,58.385,4200],['Kohtla-Järve',27.27,59.4,4200],['Jõhvi',27.41,59.359,1800],['Sillamäe',27.76,59.393,2000],['Viljandi',25.59,58.364,2600],['Rakvere',26.36,59.346,2400],
  ['Haapsalu',23.54,58.943,2000],['Kuressaare',22.485,58.253,2200],['Võru',27.0,57.834,2000],['Valga',26.05,57.777,2000],['Paide',25.557,58.886,1700],['Türi',25.43,58.809,1500],
  ['Rapla',24.79,59.007,1500],['Jõgeva',26.39,58.747,1500],['Põlva',27.07,58.053,1500],['Põltsamaa',25.97,58.652,1500],['Tapa',25.96,59.26,1500],['Kärdla',22.75,58.997,1500],['Otepää',26.5,58.058,1100]
].map(([name,lon,lat,r])=>[name,...project([lon,lat]),r])
export function placeOf(x,z){
  if(Math.hypot(x-600,z)<downtown)return 'downtown'
  if(centres.some(([u,v])=>Math.hypot(x-u,z-v)<city))return 'city'
  return towns.some(([,u,v,r])=>Math.hypot(x-u,z-v)<r)?'town':'country'
}

// ---- The others, by the strip. Strip 0 has the whole of downtown Tallinn. A strip has its own and the next one's.
export const STRIP=3000
const near={'-3':'Aiksamm','-2':'SUV','-1':'Sport',0:'Coupe',1:'Crossover',2:'Sport',3:'SUV',4:'Aiksamm'}
const rare=['Sport','Coupe','Crossover']
export const stripOf=x=>Math.floor((x-600)/STRIP+.5)
export function own(i){
  if(i in near)return near[i]
  const k=((i%6)+6)%6
  return k===0||k===3?'Laada':k===1||k===4?'Aiksamm':k===2?'SUV':rare[((Math.floor(i/6)%3)+3)%3]
}
// The shares in 32 cars, the rest are the ordinary car. The big saloon is everywhere; the old square one keeps to the
// country and the small towns, the moped car to the small towns and the suburbs.
const few={city:{Laada:1,Aiksamm:1},town:{Laada:2,Aiksamm:2}}
export function mixAt(x,z){
  const place=placeOf(x,z),i=stripOf(x),pair=[own(i),own(i+1)]
  // Downtown has them all: the three sporty ones and the saloon, and few estates.
  if(place==='downtown')return {Sport:3,Coupe:5,Crossover:4,Pemm:6,Estate:3}
  if(place==='city')return {Pemm:5,...Object.fromEntries(pair.map(k=>[k,few.city[k]||(k==='Sport'?2:k==='SUV'?4:3)])),Estate:8}
  if(place==='town'){
    const [a,b]=[...pair].sort((p,q)=>(few.town[q]||0)-(few.town[p]||0))
    return {Pemm:3,[a]:2,[b]:1,Estate:18}
  }
  const one=pair.includes('Laada')&&pair[0]!=='SUV'?'Laada':pair.find(k=>k!=='Aiksamm')
  return one==='Laada'?{Pemm:2,Laada:3,Estate:19}:{Pemm:3,[one]:2,Estate:19}
}
// n: 0..31.
export function kindAt(x,z,n){
  let sum=0
  for(const [kind,share] of Object.entries(mixAt(x,z)))if(n<(sum+=share))return kind
  return 'Car'
}

// ---- The moped car goes 45 km/h: it keeps to the streets where that holds nobody up much, none above SLOW km/h.
// A street without a limit of its own on the map counts as fast when it is a main road (its noise: jams-rules.js roadClass).
export const SLOW=60,slow=type=>type==='Aiksamm'
export const slowWay=way=>!!way&&!(way.limits||[]).some(l=>l[2]>SLOW)&&!(way.noise>=70)
// Whether it may take an edge of the street network (traffic.js network): the one function for all, as the ways found with it are kept by it (rounds.js).
export const slowEdge=e=>e.width>=5&&slowWay(e.way)
// One whose own stretch is a main road (cls: jams-rules.js roadClass) or has a limit above SLOW (km/h, null: none on the
// map) stays at home (jams.js): it never comes out there.
export const housed=(type,cls,limit)=>slow(type)&&(cls!=='street'||limit>SLOW)
