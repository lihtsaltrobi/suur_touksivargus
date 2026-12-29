// B2258: where in the towns somebody asks for help, when, who it is and what the trouble is. The places are fixed
// (helper-places.js, chosen by tools/place-helpers.mjs): each by something that fits its troubles, so far apart that no two
// people can be in sight at once, and away from every stop, platform and station. At a place there is nobody for a while
// after somebody, then another person with another trouble. All of it follows from the shared clock and the place, so every
// page and the server have the same. Pure. Distances in metres.
import {dice} from './gang-rules.js'
import {rows} from './helper-places.js'
import {names,guests,wayOf,lookOf,fill} from './helper-folk.js'

// What there may be by each kind of place, the most fitting first.
export const themes={
  park:['phone','cat','bags','home'],shop:['bags','queue','gossip','push','cross'],site:['coffee','ladder','parked','push'],
  shore:['hat','scooter','gulls','photo','phone'],sight:['photo','phone','gulls','queue','ladder'],
  flats:['home','gossip','parked','door','ladder','bags'],gardens:['cat','door','ladder','push','bags'],road:['cross','push','bags','phone'],
}
// apart: between two places at least; stray: how far from the place somebody may stand; stop, station: from those at least to
// whoever asks; calm: the street in front of Toompuiestee 35 stays quiet (B1758), and this much round it.
export const apart=330,stray=42,offStop=60,offStation=200,calm={x:0,z:0,r:140}
const cellOf=v=>Math.floor((v+150)/100)
const byCell=new Map()
export const places=rows.map(([x,z,theme,kinds],i)=>({i,x,z,theme,kinds,cx:cellOf(x),cz:cellOf(z)}))
for(const q of places)byCell.set(q.cx+','+q.cz,q)
export const placeAt=(cx,cz)=>byCell.get(cx+','+cz)||null

// ---- The time: half a city day each. One person comes in the morning, between 7.30 and 11.30, and stays eight hours of the
// city's clock (15 minutes); another in the evening. In between nobody is there for as long again as half of that.
export const slot=1350e3,stay=900e3
const first=506.25e3,spread=450e3 // from 7.30 to noon, when the clock's days begin; how much later the last ones come
export const shiftOf=q=>first-Math.floor(dice(q.i,77)*spread)
export const byDay=n=>n%2===0 // the epoch is a whole and even number of slots (clock.js)

// ---- Who. Place i has in its nth time the name i+n·step of the list: with more than twice as many names as places no two
// places have the same one, also while some have changed already and others not, and a name comes back after days.
const step=Math.ceil((names.length+1)/2)
export const nameAt=(q,n)=>names[(q.i+n*step)%size]
const size=names.length%2?names.length:names.length-1
const abroad=places.filter(q=>q.kinds.includes('photo')).map(q=>q.i),stepAbroad=15
export const guestAt=(q,n)=>guests[(abroad.indexOf(q.i)+n*stepAbroad)%29]
// The troubles of a place in the order they are tried in its nth time: another one first each time.
export function troublesAt(q,n){
  const l=q.kinds,day=Math.floor(n/2),from=byDay(n)?day:day+Math.ceil(l.length/2)
  return l.map((_,i)=>l[(from+i)%l.length])
}
// The one who asks for this there and then: {who, title, n, g, p, sex, age, look, way}, or null when it does not suit them.
export function personAt(q,n,kind){
  const name=kind==='photo'?guestAt(q,n):nameAt(q,n),way=name&&wayOf(kind,name)
  if(!way)return null
  const fit=way.title.filter(t=>!(t==='Vanaproua'&&name.age!=='o'||t==='Üliõpilane'&&name.age!=='y')),title=fit[(q.i+n)%fit.length],texts=t=>typeof t==='string'?fill(t,name):Array.isArray(t)?t.map(texts):t
  return {...name,title,who:title+' '+name.n,look:lookOf(name),way:{...way,lines:texts(way.lines),later:texts(way.later),thanks:texts(way.thanks),say:Object.fromEntries(Object.entries(way.say).map(([k,v])=>[k,texts(v)]))}}
}
