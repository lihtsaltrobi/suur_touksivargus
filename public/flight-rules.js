// B1581: a holiday flight from Tallinn airport (karl.s wanted to really fly away; rob: "you can buy a ticket to
// anywhere, but at the state border the plane always crashes and you wake up in the nearest hospital"). A ticket desk
// by the terminal sells a seat on one of the next departures of the timetable (flights-rules.js), the passenger rides
// that plane out (airport-rules.js departure()), and where its course leaves Estonia something always goes comically
// wrong. Pure rules; flight.js plays them.
import {places,fleet,cityDay,weekdayOf} from './flights-rules.js'
import {plan,departure,away} from './airport-rules.js'
import {inverse} from './projection.js'
import {hospitals,nearest} from './hospital-rules.js'

// The ticket desk on the pavement in front of the terminal's west front, facing the street (forward is -sin a, -cos a).
export const desk={x:3577,z:2410,a:Math.PI/2}

// ---- Tickets: by the flight time, €40 for Helsinki up to €150 for Istanbul, in steps of five.
export const price=place=>Math.max(40,Math.min(150,Math.round((25+places[place][2]*.62)/5)*5))
// Into the place (illative), for "Lend Londonisse jäi seekord ära".
export const into={Helsingi:'Helsingisse',Riia:'Riiga',Vilnius:'Vilniusesse',Stockholm:'Stockholmi',Kopenhaagen:'Kopenhaagenisse',
  Oslo:'Oslosse',Varssavi:'Varssavisse',Berliin:'Berliini',Frankfurt:'Frankfurti',München:'Münchenisse',Amsterdam:'Amsterdami',
  Pariis:'Pariisi',London:'Londonisse',Istanbul:'Istanbuli'}
// The next n departures still on the ground at `time` (seconds of the city clock), today's and tomorrow's, in the order
// they take off: the airline, the place, the timetable's take-off time and the price. A plane already taxiing may
// still be boarded until a few seconds before its take-off run.
// B2152: cancelled: that plane was taken from its gate (taken: when, by stand).
export function departures(time,n=6,taken={}){
  const out=[]
  for(const day of [cityDay(time),cityDay(time)+1]){
    const wd=weekdayOf(day)
    for(const q of plan(wd)){
      const d=departure(day,q.stand,q.place)
      if(!d||d.roll<time+5)continue
      const trip=fleet[q.stand].trips.find(([days,,place])=>place===q.place&&days.includes(String(wd)))
      out.push({...d,day,off:trip[1],price:price(q.place),cancelled:away(q.stand,taken[q.stand],d.start)})
    }
  }
  return out.sort((a,b)=>a.roll-b.roll).slice(0,n)
}
export const label=d=>d.off+' '+d.place+' · '+d.name+' · €'+d.price
// Whole city minutes until the take-off.
export const wait=(d,time)=>Math.max(0,Math.round((d.roll-time)/(2700/1440)))

// ---- Where a course leaves Estonia. The land is the county outline of the country map (server/country.json.gz,
// Maa- ja Ruumiamet, simplified by 130 m). Over the sea the border is `sea` metres off the nearest coast, about the
// territorial sea (12 nautical miles, less in the Gulf of Finland); over the land border to Latvia and Russia it is the
// outline itself. Lake Peipus counts as sea here: no flight goes that way.
export const sea=20000
// The outline's edges in the south, east of Ikla, are the land border (south of 57.95° N, east of 24.42° E).
const southern=(x,z)=>{const [lon,lat]=inverse(x,z);return lat<57.95&&lon>24.42}
export const unpack=flat=>{const line=[];let x=0,z=0;for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]]);return line}
// land: the rings as /country sends them (deltas) or as [[x,z],…]. Each ring keeps its box and which edges are coast.
export function shapes(land){
  return land.map(r=>{
    const ring=typeof r[0]==='number'?unpack(r):r,coast=[]
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity,south=ring.map(([x,z])=>southern(x,z))
    for(const [x,z] of ring){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
    for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length;coast.push(!(south[i]&&south[j]))}
    return {ring,coast,box:[x0,z0,x1,z1]}
  })
}
function within(ring,x,z){
  let odd=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[u,v]=ring[j]
    if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))odd=!odd
  }
  return odd
}
const gap=(x,z,[a,b],[u,v])=>{const dx=u-a,dz=v-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a-f*dx,z-b-f*dz)}
// Is x,z Estonian: on the land, or at sea within `sea` metres of its coast?
export function estonian(all,x,z){
  for(const s of all){
    const [x0,z0,x1,z1]=s.box
    if(x<x0-sea||x>x1+sea||z<z0-sea||z>z1+sea)continue
    if(x>=x0&&x<=x1&&z>=z0&&z<=z1&&within(s.ring,x,z))return true
    const r=s.ring
    for(let i=0;i<r.length;i++)if(s.coast[i]&&gap(x,z,r[i],r[(i+1)%r.length])<sea)return true
  }
  return false
}
// How far a course from x,z on the heading a (the game's: forward is -sin a, -cos a) stays Estonian, to within ~10 m,
// and the point where it leaves; null if not within `far` metres.
export function crossing(all,x,z,a,far=400000,step=500){
  const dx=-Math.sin(a),dz=-Math.cos(a),out=s=>!estonian(all,x+dx*s,z+dz*s)
  let s=0
  while(s<far&&!out(s+step))s+=step
  if(s>=far)return null
  let lo=s,hi=s+step
  while(hi-lo>10){const m=(lo+hi)/2;if(out(m))hi=m;else lo=m}
  return {d:hi,x:x+dx*hi,z:z+dz*hi}
}

// ---- What goes wrong. Every flight crashes at the border; how varies. smoke: the puffs from the engines (null: none),
// stop: the engines stop, turn: the plane swings round towards home first (radians), feathers: a goose's.
export const failures=[
  {id:'hani',smoke:0x5b5f66,feathers:true,line:'Head reisijad, meil on väike tehniline hani. Täpsemalt pool hane, teine pool on paremas mootoris.'},
  {id:'kütus',smoke:null,stop:true,line:'Head reisijad, meil on väike tehniline kütus. Täpsemalt seda, et kütust pole. Keegi tankis meid ainult Tallinnani.'},
  {id:'tualett',smoke:0x8a8f96,line:'Head reisijad, siin räägib kapten. Tualetist. Uks läks lukku ja kaaspiloot magab. Kas kellelgi on kruvikeerajat?'},
  {id:'koduigatsus',smoke:0xb9bec4,turn:2.6,line:'Head reisijad, lennuk märkas, et lahkume Eestist, ja tal hakkas koduigatsus. Ta tahab tagasi verivorsti ja kama juurde.'},
  {id:'kohv',smoke:0x2b2b2b,line:'Head reisijad, kaaspiloot kallas kohvi juhtpaneelile. Paneel on nüüd väga ärkvel, meie mitte nii väga.'},
  {id:'kilu',smoke:0x6d7178,line:'Head reisijad, pagasiruumis läks kilukarbikast lahti ja lennuk kaldub nüüd kala poole. Palun nõjatuge vasakule.'}
]
// The captains (made up) and what they say: a hello after take-off, a word before the border, and the last one.
export const captains=['Kalju Kõrv','Tiiu Tuulik','Ants Allakukk','Malle Pilvik','Jaak Jõnks','Helju Hõljuv']
const hellos=[
  (c,to,m)=>'Head reisijad, siin räägib kapten '+c+'. Lendame '+to+', lennuaeg umbes '+m+' minutit. Kohv on lahja, aga soe.',
  (c,to,m)=>'Tere pardal! Kapten '+c+' siin. '+m+' minutit ja oleme kohal. Vähemalt plaani järgi.',
  (c,to)=>'Kapten '+c+' tervitab. Suund '+to+', ilm on hea ja tiivad on mõlemad alles.'
]
const warns=['Kohe lahkume Eesti õhuruumist. Palun lehvitage hüvastijätuks.','Varsti oleme piiri peal. Seni on kõik läinud väga hästi, mis on natuke kahtlane.',
  'All paistab veel Eesti. Viimane võimalus mõelda, kas pliit jäi koju sisse.']
const lasts=['Palun võtke sisse turvaasend ja mõelge millelegi ilusale.','Ärge muretsege, see on kõik plaanis. Kellegi plaanis.','Stjuardess, palun koristage kohvitassid ära. Kiiresti.']
// A failure other than the last one (r in 0…1).
export function failure(r,last){
  const list=failures.filter(f=>f.id!==last)
  return list[Math.min(list.length-1,Math.floor(r*list.length))]
}
// Everything said on one flight, from one number r in 0…1.
export function script(place,f,r){
  const pick=(list,k)=>list[Math.floor(((r*7919*(k+1))%1)*list.length)]
  const captain=pick(captains,0)
  return {captain,hello:pick(hellos,1)(captain,into[place],places[place][2]),warn:pick(warns,2),fail:f.line,last:pick(lasts,3)}
}

// ---- Waking up: in the hospital (not a health centre) nearest the crash; the ticket is not refunded.
export const wards=hospitals.filter(h=>h.kind==='hospital')
export const hospitalFor=(x,z)=>nearest(x,z,wards)
export const woke=(h,place)=>'Ärkasid haiglas · '+h.name+'. Lend '+into[place]+' jäi seekord ära. Raha tagasi ei saa, vaata tingimusi.'
