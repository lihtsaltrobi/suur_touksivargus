// B2434: the cars in the yards of one-family houses. Where one may stand comes with the yard (country-yard-rules.js cars), here is which
// house has one, or two, and what kind. Pure: everything from the place, so that all players see the same cars.
import {carAt,rankOf} from './car-parks-rules.js'
import {hash} from './country-yard-rules.js'

// The share of homes with a car at all, and of those with room for a second the share that have it.
export const FIRST=.82,SECOND=.34
// On a farm or by an old log house every other car is one of these. One kind to a tile, so that a village draws one style more, not nine.
export const rustic=['Hiiluks','Laada','Nirvana','Uisapaisa','Moskiito','Berliiner','Metsavaht','Maaristleja','Turist','Kopikas','Estate','Tolmulapp']
export const RUSTIC=.5,old=new Set(['taluhoone','palkmaja'])
export const rusticOf=(X,Z)=>rustic[Math.floor(hash(X,Z,41)*rustic.length)]

// A one-family house in a big city: {kind: its type (housing-rules.js), high, area, use: what its address says it is}.
const dwelling=new Set(['','house','detached','semidetached_house','residential','bungalow','cabin','farm']),looks=new Set(['eramu','talumaja','woodhouse','functionalist','newbuild'])
export const family=({kind,high,area,use})=>area>=45&&area<=240&&high>=3&&high<=10.5&&dwelling.has(use)&&looks.has(kind)
export const areaOf=line=>Math.abs(line.reduce((s,p,k)=>k?s+line[k-1][0]*p[1]-p[0]*line[k-1][1]:0,0)/2)

// slots: [x, z, heading, k-th of its yard, which kind of home, …] of a tile (country-yard-job.js); homes: the names of the kinds. colours(type):
// the paints of a style. Returns cars as car parks have them (car-parks.js), use 'yard': they come and go with the hour (parked-hours.js).
export function carsOf(slots,{x:X,z:Z},homes,colours){
  const out=[];let first=false
  for(let i=0;i<slots.length;i+=5){
    const [x,z,a,k,kind]=slots.subarray(i,i+5),r=n=>hash(x,z,n)
    if(!k)first=r(42)<FIRST;if(!first||k&&r(43)>=SECOND)continue
    const car=carAt(x,z,a+(r(44)-.5)*.07)
    if(old.has(homes[kind])&&r(45)<RUSTIC){car.type=rusticOf(X,Z);const l=colours(car.type);car.color=l[Math.floor(r(46)*l.length)]}
    out.push(Object.assign(car,{use:'yard',rank:rankOf(x,z)}))
  }
  return out
}
