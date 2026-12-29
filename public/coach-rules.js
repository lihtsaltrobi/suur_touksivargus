// B1039: the Kiirtigu coach between Tallinn and Tartu bus stations (B1404: and Rannakajakas to Pärnu). Pure rules, so node tests can
// import them; the line itself is in server/coach.json (tools/build-coach.mjs) and runs on the
// shared timetable in transit.js like the city buses.
import {project} from './projection.js'
import {timetable} from './transit.js'
import {stopTimes} from './transit-late.js'

// The cabin floor over the luggage hold, and the window seat the passenger's camera sits in.
export const floor=1.3,seat={x:.8,y:floor+1.2,z:-1}

// The bays the coaches leave from, as tools/build-coach.mjs puts them (Tallinn: bays 4–9, B1083), and who calls.
export const terminals=[['Tallinna bussijaam',24.77365,59.42727,'Kaugbussid'],['Tartu bussijaam',26.73215,58.37822,'Kiirtigu'],
  ['Pärnu bussijaam',24.50505,58.3859,'Rannakajakas'],['Narva bussijaam',28.19747,59.36937,'Idatuul'],['Haapsalu bussijaam',23.53317,58.93842,'Valge Daam'],
  ['Rakvere bussijaam',26.36478,59.34653,'Sarvekiir'],['Viljandi bussijaam',25.59914,58.36934,'Viisuratas']].map(([name,lon,lat,company])=>{
  const [x,z]=project([lon,lat])
  return {name,x,z,company}
})
// B1404: the made-up operators by line ref, their colours for the coach, the map and the boards, and the
// Tallinn bay. Kiirtigu runs to Tartu, Rannakajakas ("beach gull") to Pärnu. B1406: Idatuul ("east wind") to Narva,
// Valge Daam (the White Lady of the castle) to Haapsalu, Sarvekiir ("horn flash", after the aurochs on the hill) to
// Rakvere and Viisuratas ("wheel of tunes", after the folk music) to Viljandi. rest is the cloth on the headrests.
export const operators={
  KT:{company:'Kiirtigu',body:0x3a2563,stripe:0xb6e03a,rest:0x8fae2c,map:'#7a4fc4',icon:'🐌',bay:9,via:'Tallinn  ·  Tartu  ·  iga poole tunni tagant'},
  RK:{company:'Rannakajakas',body:0x0d5568,stripe:0xf2c14e,rest:0xd9a53a,map:'#1f8fb0',icon:'🌊',bay:8,via:'Tallinn  ·  Pärnu  ·  iga tund'},
  IT:{company:'Idatuul',body:0x8f2733,stripe:0xffd166,rest:0xe0a93f,map:'#c8404f',icon:'🌬️',bay:7,via:'Tallinn  ·  Narva  ·  iga tund'},
  VD:{company:'Valge Daam',body:0x35406f,stripe:0xeef1fb,rest:0xc9d0ec,map:'#5a6cc0',icon:'👻',bay:6,via:'Tallinn  ·  Haapsalu  ·  iga tund'},
  SK:{company:'Sarvekiir',body:0x1f4d36,stripe:0xf08a3c,rest:0xd97a32,map:'#2f8a5c',icon:'🐂',bay:5,via:'Tallinn  ·  Rakvere  ·  iga kahe tunni tagant'},
  VR:{company:'Viisuratas',body:0xb8521c,stripe:0xfff0c9,rest:0xefd9a0,map:'#d9732f',icon:'🎻',bay:4,via:'Tallinn  ·  Viljandi  ·  iga kolme tunni tagant'},
  // B1889: the ski bus between a slope and its town (server/ski-bus.json): local, free, from no bay of the bus stations.
  SB:{company:'Suusabuss',body:0xe8762c,stripe:0xf5fbff,rest:0x172233,map:'#ff912e',icon:'⛷',via:'linnast suusamäele ja tagasi  ·  tasuta',local:true}
}
export const operator=r=>operators[r?.ref]||operators.KT
export const isCoach=r=>r?.mode===8
// Seconds until departure dep of line r reaches stop i (negative once it has passed).
export const until=(r,dep,i,now)=>stopTimes(r,dep,i).came-now
// The whole trip, from leaving the first bay to the last, in seconds.
export function duration(r){const {arrive}=timetable(r);return arrive.at(-1)-(r.waits?.[0]??0)}
// B1085: a moment in server seconds as Tallinn wall-clock HH:MM. The coach keeps real time, not the
// fast city clock in the HUD, and the server clock, not the browser's, says when it really comes.
const tallinn=new Intl.DateTimeFormat('et-EE',{timeZone:'Europe/Tallinn',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
export const realTime=s=>tallinn.format(new Date(s*1000))
// "2 h 05 min" or "38 min".
export function span(s){
  const m=Math.max(0,Math.round(s/60))
  return m>=60?Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min':m+' min'
}
// The passenger's eye in the window seat: v is a placed vehicle (x,y,z,a), look the free look
// from ride-look.js and pitch the camera tilt (G.pitch, .126 at rest). Turned to the window.
export function seatView(v,look=0,pitch=.126){
  const c=Math.cos(v.a),s=Math.sin(v.a)
  return {x:v.x+seat.x*c+seat.z*s,y:v.y+.02+seat.y,z:v.z-seat.x*s+seat.z*c,yaw:v.a+look-.75,pitch:-(pitch-.126)*.9-.1}
}
