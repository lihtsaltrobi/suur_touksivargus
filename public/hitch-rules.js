// B905: a hitchhiker on Tartu maantee. The pure rules, so node tests and the
// server (which checks the broadcast hitch field) can use them without Three.js.
import {headingOf} from './facing.js'
import {project} from './projection.js'
import {capacity,seatOf} from './seats.js'

// Real places the hitchhiker wants to go to, as [name, lon, lat].
export const places=[
  ['Viru Keskus',24.7555,59.4362],['Stockmann',24.7586,59.4326],['Rotermanni kvartal',24.7610,59.4385],
  ['Bussijaam',24.7740,59.4277],['Kadrioru loss',24.7907,59.4383],['Kumu',24.7975,59.4357],
  ['T1 Mall of Tallinn',24.7905,59.4255],['Ülemiste keskus',24.7999,59.4216],['Lennujaam',24.8328,59.4165],
  ['Lauluväljak',24.8122,59.4433],['Raekoja plats',24.7453,59.4372],['Vabaduse väljak',24.7445,59.4343],
  ['Balti jaam',24.7377,59.4405],['Kino Kosmos',24.7495,59.4300],['Telliskivi Loomelinnak',24.7286,59.4400]
].map(([name,lon,lat])=>{const [x,z]=project([lon,lat]);return {name,x,z}})

// OSM writes it short; both spellings count.
export const tartu=name=>/^Tartu (mnt|maantee)$/.test(name||'')
export const reach=6,crawl=1.6,arrive=25
// Stop beside them, nearly still.
export const canPick=(speed,gap)=>Math.abs(speed||0)<crawl&&gap<reach
export const arrived=(speed,gap)=>Math.abs(speed||0)<crawl*1.5&&gap<arrive
// A small thank-you, not a fare: €3 plus €1 per 250 m.
export const tip=metres=>3+Math.floor(Math.max(0,metres)/250)

// A place near..far metres away, picked by r, or null.
export function goalFor(x,z,r=Math.random,near=500,far=3000,list=places){
  const fits=list.filter(q=>{const d=Math.hypot(q.x-x,q.z-z);return d>=near&&d<=far})
  return fits.length?fits[Math.floor(r()*fits.length)%fits.length]:null
}
// A roadside spot on Tartu maantee near..far metres from (x,z): beside the
// carriageway, facing the road. r picks among the fitting segment points.
export function roadside(ways,x,z,r=Math.random,near=40,far=160){
  const fits=[]
  for(const w of ways){
    if(!tartu(w.name)||!(w.width>=4))continue
    for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],len=Math.hypot(bx-ax,bz-az)
      if(len<1)continue
      // The right-hand verge, where traffic in this direction stops.
      const nx=-(bz-az)/len,nz=(bx-ax)/len,off=w.width/2+1.4
      for(let s=4;s<len;s+=12){
        const px=ax+(bx-ax)*s/len+nx*off,pz=az+(bz-az)*s/len+nz*off,d=Math.hypot(px-x,pz-z)
        if(d>=near&&d<=far)fits.push({x:px,z:pz,a:headingOf(-nx,-nz)})
      }
    }
  }
  return fits.length?fits[Math.floor(r()*fits.length)%fits.length]:null
}
// The lowest seat no player in the driver's vehicle sits in, or 0 when it is full.
// nav: the co-driver sits in the first one (B1953).
export function freeSeat(players,driver,type,nav=false){
  const taken=players.filter(q=>seatOf(q)?.with===driver).map(q=>seatOf(q).at);if(nav)taken.push(1)
  for(let n=1;n<=capacity(type);n++)if(!taken.includes(n))return n
  return 0
}
// The broadcast field: {at: seat, look: coat 0–3, or a story person of hitch.js special: 4 Kihnu Manni}, only in a vehicle with that seat.
export const MANNI=4 // B2276
export function hitchOf(q){
  const h=q?.hitch
  return h&&Number.isSafeInteger(h.at)&&h.at>=1&&h.at<=capacity(q.ride)&&[0,1,2,3,MANNI].includes(h.look)?{at:h.at,look:h.look}:undefined
}
// Why the hitchhiker gets out with no pay, or '' while the ride goes on.
export function left(p,type){
  return p.ride!==type?'out':(p.wear||0)>=3?'wreck':''
}
