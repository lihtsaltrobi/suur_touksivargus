// B2088: the room of the café: sizes, places and who comes when, pure, for the room (room.js, life.js) and the tests. x to the right, z towards
// the street, metres from the middle; a person looks along -sin a, -cos a, a chair stands the other way round (its front is its +z).
// The customers follow from the shared clock and the café's seed, so everybody in the room sees the same people and nothing is sent.
const R=Math.PI/2
export const hall={X:7.6,Z:5.2,H:3.5,door:{half:.85,top:2.6},window:{from:1.7,to:7,sill:.5,top:2.9},
  counter:{x:-1.3,z:-2.45,w:8.6,d:.75,h:1.08},shelf:{x:-1.3,z:-4.9,w:8.6},spawn:{x:0,z:3.6,a:0},
  till:{x:1.6,z:-1.55},own:{x:2.5,z:-3.25},ask:{x:2.5,z:-1.6},menu:{x:-1.3,y:2.68,w:7.6,h:1.35},guest:{x:4.9,z:-1.5,a:R},list:{x:2.1,z:4.2}}
// Behind the counter: where each thing is taken from, and where the staff stand.
export const stationAt=i=>({x:-5.1+i*1.1,z:-4.3})
export const staffAt=(i,owner)=>[{x:owner?.7:1.6,z:-3.3,a:Math.PI},{x:-1.7,z:-3.3,a:Math.PI},{x:-4.3,z:-3.9,a:0}][i%3]
// Tables of two, the chairs on both sides; more: how many times the owner bought two more.
const rows=[.6,2.95],sides=[3.1,-3.1,-5.9,5.9]
export const tablesOf=more=>sides.slice(0,2+more).flatMap(x=>rows.map(z=>({x,z})))
export const seatsOf=more=>tablesOf(more).flatMap(t=>[-1,1].map(s=>({x:t.x+s*.72,z:t.z,a:s*R,table:t})))
export const regularSeat={x:6.75,z:-1.1,a:R,table:{x:6,z:-1.1}}
const lane=1.8,tail=-1.15,queueAt=i=>({x:hall.till.x-i*.78,z:i?hall.till.z+.12*(i%2):hall.till.z})

// ---- Who comes. The time goes in groups of 20 beats; the last ones of a group stay empty and the groups take turns with the seats, so
// that a group can be worked out alone.
export const BEAT=9,GROUP=20,SERVE=8,PACE=1.35
const mix=(a,b)=>{let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x3c6ef372,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return (h^h>>>15)>>>0}
const long=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
export const lengthOf=path=>{let s=0;for(let i=1;i<path.length;i++)s+=long(path[i-1],path[i]);return s}
const door={x:0,z:hall.Z-.1}
const toSeat=s=>{const side=Math.sign(s.x);return [{x:hall.till.x,z:tail},{x:side*.9,z:tail+.4},{x:side*.9,z:lane},{x:s.x,z:lane},{x:s.x,z:s.z}]}
const home=s=>[{x:s.x,z:s.z},{x:s.x,z:lane},{x:0,z:lane},door]
// share: 0..1, how full it is (life.js from the rules' flow); goods: what is on the shelf; more: tables. Each: {at, queue: [[from, place]],
// serve: when their turn begins, till: when it ends, food (null: they left without), seat | null: takes it along, up: when they get up, gone}.
export function comers(seed,group,share,goods,more){
  const out=[],mine=seatsOf(more).filter((_,i)=>(i+(i>>1))%2===(group&1)),free=mine.map(()=>0),t0=group*GROUP*BEAT;let busy=0
  for(let i=0;i<GROUP-4;i++){
    const h=mix(seed*31+group,i);if((h%1000)/1000>=share)continue
    const at=t0+i*BEAT+(h>>>10)%5,ahead=out.filter(q=>q.till>at+3.4).length;if(ahead>4)continue // a full queue: they turn round at the door
    const come=lengthOf([door,{x:-1.6,z:2},queueAt(ahead)])/PACE,serve=Math.max(at+come,busy),till=serve+SERVE;busy=till
    const food=goods.length?goods[(h>>>13)%goods.length]:null,q={id:group*GROUP+i,at,ahead,serve,till,food,seat:null,look:h>>>4}
    if(food&&h%10<8){const k=free.findIndex((f,j)=>f<till&&((h>>>17)+j)%3!==0),n=k<0?free.findIndex(f=>f<till):k;if(n>=0){q.seat=mine[n];q.up=till+lengthOf(toSeat(q.seat))/PACE+55+(h>>>20)%50;free[n]=q.up+4}}
    q.out=q.seat?home(q.seat):[hall.till,{x:.9,z:tail+.4},{x:0,z:lane},door];q.leave=q.seat?q.up:till;q.gone=q.leave+lengthOf(q.out)/PACE;q.go=q.seat?toSeat(q.seat):null
    if(q.go)q.go[0]=hall.till
    q.wait=out.filter(o=>o.till>at).map(o=>o.till);out.push(q)
  }
  return out
}
// Where along a path after d metres; o gets x, z, a and end.
function along(path,d,o){
  for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],l=long(p,q);if(d<=l||i===path.length-1){const k=l?Math.min(1,d/l):1;o.x=p.x+(q.x-p.x)*k;o.z=p.z+(q.z-p.z)*k;o.dx=q.x-p.x;o.dz=q.z-p.z;o.end=k>=1&&i===path.length-1;return o}
    d-=l
  }
  return o
}
const comeIn=[door,{x:-1.6,z:2},{x:0,z:0}]
// What one does at time t: how 'walk' (dx, dz: the way), 'queue', 'ask', 'sit'; false: not there. No garbage. When the queue moves up the
// place is the next one at once: the figure walks there (life.js).
export function stateAt(q,t,o){
  if(t<q.at||t>=q.gone)return false
  o.how='walk';o.holds=false
  if(t<q.till){
    let place=0;for(const e of q.wait)if(e>t)place++
    const s=t-q.at;comeIn[2]=spots[place];along(comeIn,s*PACE,o)
    if(o.end){o.how=t>=q.serve?'ask':'queue';o.a=t>=q.serve?0:-R}
    return true
  }
  o.holds=!!q.food
  if(t>=q.leave){o.holds=!!q.food&&!q.seat;along(q.out,(t-q.leave)*PACE,o);return true}
  along(q.go,(t-q.till)*PACE,o);if(o.end){o.how='sit';o.a=q.seat.a;o.x=q.seat.x;o.z=q.seat.z}
  return true
}
const spots=[0,1,2,3,4,5].map(queueAt)
export const groupOf=t=>Math.floor(t/(GROUP*BEAT))
