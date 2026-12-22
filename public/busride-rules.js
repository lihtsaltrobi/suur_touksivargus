// B975: riding a bus, trolleybus or tram past stops. Pure rules, so node tests can import them.
// v is a fleet vehicle (buses.js): v.next is the stop it drives to, or the one past where it waits.
import {point,pose} from './transit.js'
import {cabin} from './buswalk-rules.js'
import {openAt} from './trainride-rules.js'

// Stop names along the route: the named platform within 60 m of each stop (transit.json stops are
// [x,z,name,mode]), else the street there, else a number. Kept on the route once known.
export function stopNames(r,stops,street=()=>''){
  if(r.names)return r.names
  const names=r.stops.map((d,i)=>{
    const q=point(r,d)
    let best=60,name=''
    for(const s of stops){const g=Math.hypot(s[0]-q.x,s[1]-q.z);if(g<best){best=g;name=s[2]}}
    return name||street(q.x,q.z)||'Peatus '+(i+1)
  })
  if(stops.length)r.names=names
  return names
}
// The stop the vehicle stands at, or -1 while it drives.
export const at=v=>v.wait>0?v.next-1:-1
// The stop it reaches next: the one it stands at, or the one ahead.
export const upcoming=v=>v.wait>0?v.next-1:v.next
// Stops a passenger can still choose: every one after where the vehicle is now.
export function ahead(v){
  const list=[]
  for(let i=v.next;i<v.r.stops.length;i++)list.push(i)
  return list
}
// Stops left until dest: 1 when it is the next stop, 0 when the vehicle stands there.
export const left=(v,dest)=>dest==null?null:Math.max(0,v.wait>0?dest-(v.next-1):dest-v.next+1)
// Why the passenger steps out now, or '': at the end of the line, at the chosen stop, at any stop after E.
// The stop where they got on does not count, so the boarding stop never drops them straight away.
export function leave(v){
  if(v.state==='end')return 'end'
  const i=at(v)
  if(i<0)return ''
  if(v.off)return 'asked'
  if(v.next<=v.boarded)return ''
  // B1438: a train opens its doors at the chosen station and lets you step out or ride on.
  return i===v.dest&&!v.k?.rail?'dest':i>=v.r.stops.length-1?'end':''
}
// B999: the stop a fast-forward goes to: the chosen one while it is still ahead, else null.
export const hurryTo=v=>v.dest!=null&&v.dest>=v.next&&v.dest<v.r.stops.length?v.dest:null
// B1490: K (and the touch ⏩) can still fast-forward this ride: a stop is left ahead. Without a chosen
// stop it opens the list first.
export const canHurry=v=>!!v&&v.next<v.r.stops.length
// Where a passenger stands after leaving at stop i, as carry() in rides.js steps them out of a vehicle
// of the given length standing there: beside the front section's doors, facing along the line.
export function stopExit(r,i,length,side){
  // B1438: a train (length: the whole set) lets you out on the platform side by the open door nearest its middle (B1840), near enough for the narrowest island platform (B1813).
  if(r.sides){const c=cabin(r.mode),back=openAt(c,r,i).doorsAt.map(z=>z+c.L/2).reduce((m,b)=>Math.abs(b-length/2)<Math.abs(m-length/2)?b:m),q=point(r,r.stops[i]-back,r.sides[i]*2.55);return {x:q.x,z:q.z,a:Math.atan2(-q.dx,-q.dz)}}
  const c=pose(r,r.stops[i]-length/2+3.5,7,side)
  return {x:c.x+Math.cos(c.a)*2.3,z:c.z-Math.sin(c.a)*2.3,a:c.a}
}
