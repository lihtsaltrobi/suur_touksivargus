// B2222: how far one has gone and by what (travel.js counts, stats.js keeps and shows). Pure.
// [key, its name in the statistics window, the most metres a second that still count: more is a teleport]
export const ways=[['jala','Jala',14],['ujudes','Ujudes',8],['ratas','Tõuks ja ratas',45],['auto','Auto ja mootorratas',130],
  ['uhis','Ühistransport ja takso',90],['paat','Paat',60],['ohk','Lennuk ja kopter',400]]
const most=Object.fromEntries(ways.map(([key,,v])=>[key,v]))
export const small=new Set(['Bolt','Bike','Cargo','Skate','Solo'])

// The way one goes now, or '' when what moves is not a journey of one's own (a room, a scene, the ambulance).
// s: {out, still, passenger, cab, flight, heli, boat, seat, ride, swimming, moving, deck}
export function wayOf(s){
  if(s.out||s.still)return ''
  if(s.passenger||s.cab)return 'uhis'
  if(s.flight||s.heli)return 'ohk'
  if(s.boat)return 'paat'
  const on=s.ride||s.seat // riding with another player counts by the vehicle
  if(on)return small.has(on)?'ratas':'auto'
  if(s.deck||!s.moving)return ''
  return s.swimming?'ujudes':'jala'
}

// step(way, x, z, dt): the metres that count since the last call. The first picture of a new way counts none (one is
// put beside the car or into the seat), nor does a leap no vehicle makes.
export function meter(){
  let last='',X=0,Z=0
  return (way,x,z,dt)=>{
    const d=way&&way===last?Math.hypot(x-X,z-Z):0
    last=way;X=x;Z=z
    return d<=most[way]*Math.max(dt,.016)+.5?d:0
  }
}

// Kilometres as they are shown: metres until the first kilometre, then with a decimal, whole from a hundred on.
export const far=m=>m<1000?Math.round(m)+' m':(m<1e5?(Math.floor(m/100)/10).toFixed(1).replace('.',','):String(Math.floor(m/1000)).replace(/\B(?=(\d{3})+$)/g,' '))+' km'
export const MOST=1e10
// A saved {way: metres}, checked field by field.
export function reviveFar(o){
  const out={}
  if(o&&typeof o==='object')for(const [key] of ways)if(Number.isSafeInteger(o[key])&&o[key]>0&&o[key]<=MOST)out[key]=o[key]
  return out
}
