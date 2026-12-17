// B975: riding a bus, trolleybus or tram past stops. Pure rules, so node tests can import them.
// v is a fleet vehicle (buses.js): v.next is the stop it drives to, or the one past where it waits.
import {point} from './transit.js'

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
  return i===v.dest?'dest':i>=v.r.stops.length-1?'end':''
}
