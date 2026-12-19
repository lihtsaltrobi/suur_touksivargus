// B1070 (rob): Tervisepunkt Kajakas, a fictional harm-reduction health point in Kopli (service-places.js healthPoint):
// clean needles in exchange for used ones, advice, rapid tests and first aid, free and anonymous. Opening hours, how
// many people are there by the part of the day (daypart-rules.js) and the first aid at the door. Everything from the
// city clock and fixed hashes, so every player sees the same. Pure, for service-art.js, health-point.js and the tests.
import {hourOf,nameOf,slotOf,frac} from './daypart-rules.js'
import {healthPoint} from './service-places.js'

export const {name}=healthPoint
// Every day from noon till two at night (hours past 24 run on after midnight).
export const hours=[12,26]
export const isOpen=minutes=>{const h=hourOf(minutes);return h>=hours[0]||h<hours[1]-24}
export const hoursText='iga päev 12–02'

// The container's parts in the lot's frame (metres, +z towards the footpath, the door side).
export const layout={
  box:{w:6.06,d:2.44,h:2.59,lift:.3},
  door:{u:-1.25,w:.9,h:2.02},
  window:{u:.95,w:1.5,h:.95,y:1.55},
  sharps:{u:-3.95,v:.35},
  bench:{u:3.95,v:.4,w:1.5,top:.47},
}
// Where the people are (u, v and the way they face: 0 towards +z, the footpath; the forward is sin, cos of it). The
// first sits on the left of the bench, the right is left free for a player. The others wait by the door, talking to
// the worker there. Up to four at a time.
export const spots=[
  {u:3.55,v:.35,face:0,sit:true},
  {u:-2.05,v:1.95,face:1.69},
  {u:.35,v:2.15,face:-2.03},
  {u:-.55,v:2.6,face:3.02},
]
export const worker={u:-.45,v:1.75,face:-.35}
// [fewest, most] people by the part of the day while it is open: a few by day, more in the evening and late.
const range={dawn:[0,1],'morning-rush':[0,1],day:[1,2],'evening-rush':[1,3],evening:[2,4],late:[3,4],night:[3,4]}
// How many are there now: 0 while shut, else drawn per half hour (slotOf) from the part's range, the same for all.
export function visitors(minutes,day=3){
  if(!isOpen(minutes))return 0
  const [lo,hi]=range[nameOf(minutes,day)]??[1,2]
  return Math.min(spots.length,lo+Math.floor(frac('b1070',slotOf(minutes)+day*48)*(hi-lo+1)))
}

// What the worker at the door says about the place.
export const info=name+' on tasuta ja anonüümne. Siin saab kasutatud süstlad vahetada puhaste vastu, '+
  'küsida nõu, teha HIV- ja hepatiidi kiirtesti ning saada esmaabi. Avatud '+hoursText+'.'
// First aid at the door: a wound cleaned and bandaged, +heal health up to 100, once per rest seconds.
export const heal=15,rest=180
export function aid(health,now,ready=0){
  if(now<ready)return {health,ready,gained:0,line:'Töötaja: „Side on alles värske. Tule tagasi, kui vaja.“'}
  if(health>=100)return {health,ready,gained:0,line:'Töötaja: „Sinuga on kõik korras. Hoia ennast!“'}
  const next=Math.min(100,health+heal)
  return {health:next,ready:now+rest,gained:next-health,line:'Töötaja puhastab haava ja seob selle kinni · +'+(next-health)+' elu'}
}
