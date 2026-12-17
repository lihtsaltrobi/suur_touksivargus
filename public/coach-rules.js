// B1039: the Kiirtigu coach between Tallinn and Tartu bus stations. Pure rules, so node tests can
// import them; the line itself is in server/coach.json (tools/build-coach.mjs) and runs on the
// shared timetable in transit.js like the city buses.
import {project} from './projection.js'
import {timetable,start} from './transit.js'

// The cabin floor over the luggage hold, and the window seat the passenger's camera sits in.
export const floor=1.3,seat={x:.8,y:floor+1.2,z:-1}

// The bays the coach leaves from, as tools/build-coach.mjs puts them (Tallinn: bay 9, B1083).
export const terminals=[['Tallinna bussijaam',24.77365,59.42727],['Tartu bussijaam',26.73215,58.37822]].map(([name,lon,lat])=>{
  const [x,z]=project([lon,lat])
  return {name,x,z}
})
export const isCoach=r=>r?.mode===8
// Seconds until departure dep of line r reaches stop i (negative once it has passed).
export const until=(r,dep,i,now)=>start(r,dep)+timetable(r).arrive[i]-now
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
