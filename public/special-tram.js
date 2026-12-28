// B2014: trams that run for a story or a job alone, outside the timetable: the same track, the same body, the same shared
// clock, so every player sees one at the same place, but it is there only while somebody rides it (p.bus names it, and
// fleet.ride() in buses.js builds it). Pure: the server uses it too (state.mjs standOf, geo.mjs nearLine).
//   lineAt(routes, index)        a line of the timetable, or one of these (index 9000 and up)
//   idOf(index, ms)              the vehicle that starts now; always the new tram, whose inside is long enough to fight in
// A special line: {base: [mode, ref, to], from: metres along the base line, stops: [{at: metres from there, wait: s, jolt?}], top}.
//   jolt: Helve brakes for something there: tram-fight.js throws whoever does not hold on.
import {timetable} from './transit.js'
const at=(m,wait,jolt)=>({at:m,wait,...jolt&&{jolt}})
export const specials={
  // From Balti jaam to Kopli by night. Between the stops there is always somebody on the track.
  9000:{base:[4,'T1','Kopli'],from:3738,to:8545,top:7.5,night:true,
    stops:[at(40,9),at(190,1.5,'kass'),at(370,12),at(500,1.5,'tuvi'),at(700,12),at(860,1.5,'pudel'),at(1010,1.5,'kass'),at(1150,12),at(1330,1.5,'jalgrattur'),at(1500,12),at(1700,1.5,'siil'),at(1900,12),
      at(2060,1.5,'kass'),at(2220,12),at(2400,1.5,'tuvi'),at(2560,12),at(2700,1.5,'pudel'),at(2850,12),at(3030,1.5,'kass'),at(3200,12),at(3400,1.5,'siil'),at(3560,12),at(3760,1.5,'tuvi'),at(3940,12),at(4100,1.5,'kass'),at(4300,12),at(4520,1.5,'pudel'),at(4773,7200)]},
  9002:{base:[4,'T1','Kopli'],from:3738,to:3900,top:7.5,night:true,stops:[at(40,7200)]}, // waits at Balti jaam
  // At the end of the line, where it stands for the night.
  9001:{base:[4,'T1','Kopli'],from:8505,to:8546,top:7.5,night:true,stops:[at(6,7200)]}
}
const made=new Map() // the routes' array => index => line
export const isSpecial=index=>Object.hasOwn(specials,index)
export function lineAt(routes,index){
  if(!isSpecial(index))return routes[index]
  let l=made.get(routes);if(!l)made.set(routes,l={})
  if(l[index])return l[index]
  const o=specials[index],base=routes.find(r=>r&&r.mode===o.base[0]&&String(r.ref)===o.base[1]&&r.to===o.base[2])
  return base?l[index]=cut(base,o,index):undefined
}
// The stretch of the base line with stops of its own; before the first stop there is room for the whole tram.
function cut(base,o,index){
  const from=o.from-60,to=Math.min(o.to,base.length),line=[],put=d=>{let i=1;while(i<base.lengths.length-1&&base.lengths[i]<d)i++;const a=base.lengths[i-1],f=(d-a)/(base.lengths[i]-a||1),p=base.line[i-1],q=base.line[i];line.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}
  put(from);base.lengths.forEach((d,i)=>{if(d>from+.01&&d<to-.01)line.push([...base.line[i]])});put(to)
  const lengths=[0];for(let i=1;i<line.length;i++)lengths.push(lengths[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  return {mode:base.mode,ref:base.ref,to:base.to,company:base.company,index,offset:0,headway:1,free:true,special:true,night:!!o.night,line,lengths,length:lengths.at(-1),
    stops:o.stops.map(s=>Math.min(lengths.at(-1)-.5,s.at+60)),waits:o.stops.map(s=>s.wait),tops:o.stops.map(()=>o.top),jolts:o.stops.map(s=>s.jolt||''),layover:60}
}
// bodyOf (transit-kinds-rules.js) gives the new tram for an even sum of line and departure.
export const idOf=(index,ms)=>{const k=Math.ceil(ms/1000)+1;return index+':'+(k+(index+k)%2)}
// When, in seconds after its start, the tram begins to brake for stop i, when it stands and when it goes again.
export function braking(r,i){const {arrive,legs}=timetable(r),l=legs[i-1];return {from:i?arrive[i]-l.v/1.2:0,stands:arrive[i],goes:arrive[i]+r.waits[i]}}
