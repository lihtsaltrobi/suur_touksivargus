// B1575: Tallinn airport's timetable by the city clock. Pure rules; airport-rules.js flies it.
//
// AN APPROXIMATION, typed in by hand: a typical 2025–2026 week at Tallinn (TLL) with its real destinations, flight
// times and roughly real departure and arrival times. Kyiv stays closed. The airlines, their names and colours are
// made up. Nothing is fetched, at run time or at build time.
//
// A city day lasts 45 real minutes (clock.js), but planes roll, taxi and climb at their real speeds: taxiing out to the
// far end of the runway takes three city hours. So the day holds fewer flights than the real airport's ~45 departures,
// spread out so that one runway can take them, and a plane's turn at the gate is long.
import {dayMs} from './clock.js'

// Tallinn airport and the airports it flies to: latitude, longitude and flight minutes.
export const home=[59.4133,24.8328]
export const places={
  Helsingi:[60.3172,24.9633,35],Riia:[56.9236,23.9711,55],Vilnius:[54.6341,25.2858,70],Stockholm:[59.6519,17.9186,65],
  Kopenhaagen:[55.618,12.656,100],Oslo:[60.1939,11.1004,95],Varssavi:[52.1657,20.9671,100],Berliin:[52.3667,13.5033,115],
  Frankfurt:[50.0379,8.5622,150],München:[48.3538,11.7861,145],Amsterdam:[52.3105,4.7683,155],Pariis:[49.0097,2.5479,175],
  London:[51.885,.235,175],Istanbul:[41.2753,28.7519,200]
}
// Where the great circle to a place starts from Tallinn, in degrees from north. The map's grid north (L-EST97) lies
// within a degree of true north here.
export function bearing(place){
  const r=Math.PI/180,[a,b]=home,[c,d]=places[place],f1=a*r,f2=c*r,dl=(d-b)*r
  const y=Math.sin(dl)*Math.cos(f2),x=Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl)
  return (Math.atan2(y,x)/r+360)%360
}

// The six planes at the pier, in the order of their stands (airport-rules.js), and their trips there and back:
// ISO weekdays, take-off from Tallinn, the place, landing back in Tallinn. Times are Tallinn's.
export const fleet=[
  {name:'TÕUKS AIR',kind:'jet',look:0,trips:[['1357','06:40','Amsterdam','14:00'],['246','06:40','London','14:00'],['1234567','20:30','Stockholm','23:20']]},
  {name:'LAHEMAA LENNUD',kind:'prop',look:1,trips:[['1234567','07:20','Helsingi','10:20'],['1234567','17:20','Riia','20:40']]},
  {name:'KURELEND',kind:'jet',look:7,trips:[['1357','05:50','Frankfurt','12:00'],['246','05:50','München','12:00'],['1234567','18:10','Varssavi','22:00']]},
  {name:'PILVEVEDU',kind:'jet',look:2,trips:[['1234567','09:40','Riia','13:20']]},
  {name:'PÕHJAKONN',kind:'jet',look:3,trips:[['12345','13:10','Kopenhaagen','17:50'],['67','08:00','Istanbul','15:40']]},
  {name:'LAHEMAA LENNUD',kind:'prop',look:1,trips:[['12345','08:30','Stockholm','11:20'],['67','08:30','Vilnius','11:30'],['1234567','19:00','Helsingi','22:40']]}
]

export const minute=s=>{const [h,m]=s.split(':');return h*60+ +m}
// ---- The city clock in seconds from its fixed start (clock.js cityEpoch, noon of Thursday 1 January 2026).
export const daySeconds=dayMs/1000
export const cityDay=t=>Math.floor(t/daySeconds+.5)
// ISO weekday, 1 Monday … 7 Sunday.
export const weekdayOf=day=>((day+3)%7+7)%7+1
export const midnight=day=>(day-.5)*daySeconds
export const perMinute=daySeconds/1440

// The board for a weekday: every take-off and landing in the order of the clock.
export function board(weekday){
  const out=[]
  fleet.forEach((f,stand)=>f.trips.forEach(([days,off,place,back],trip)=>{
    if(!days.includes(String(weekday)))return
    out.push({stand,trip,way:'out',place,minute:minute(off),bearing:bearing(place)},{stand,trip,way:'in',place,minute:minute(back),bearing:bearing(place)})
  }))
  return out.sort((a,b)=>a.minute-b.minute)
}
