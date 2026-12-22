// B1475: people at the doors of the city's places (places.js entrances(): cafés, restaurants, clubs, museums, hotels).
// Beside a door one or two look in at the window in the shopping hours, and at a café or restaurant a few queue at the
// door at lunch and dinner time, more of them where and when the street is busy (throng-rules.js). Each door decides
// from a hash of where it is, so every player sees the same. Pure, for shoppers.js and the tests.
import {headingOf} from './facing.js'
import {density,hours} from './throng-rules.js'
import {nightGroup} from './daypart-rules.js'

const frac=n=>(n>>>0)/4294967296
export const hash=(x,z)=>{let h=Math.imul(Math.round(x*2)|0,0x2f6b2d4b)^Math.imul(Math.round(z*2)|0,0x5bd1e995);h=Math.imul(h^h>>>15,0x85ebca6b);return (h^h>>>13)>>>0}
// Built within `near` m of the player, taken away past `gone`; at most so many people a quality tier (quality-rules.js).
export const near=70,gone=85
export const most=[12,10,8,6,4]
export const mostFor=level=>most[Math.max(0,Math.min(most.length-1,level|0))]
// The share of doors with window shoppers and, at food places, with a queue, at a density of 1 in their full hour.
export const share={window:.16,queue:.2}
const meals=m=>{const h=((m/60)%24+24)%24;return h>=11.5&&h<14?1:h>=17.5&&h<20.5?.8:h>=8&&h<10?.35:0}
const food=new Set(['toitlustus'])
// Who stands at a door ({x, z, a: the way out from the wall, places: [{kind}]}) at `at` (throng-rules.js density);
// busy: the spot (throng-rules.js spot) there; blocked(x, z): true inside a house or on the carriageway.
// [{x, z, a, kind: 'window' | 'queue' | 'group', seed}]; a figure faces -z, so `a` turns it to the wall or the door.
export function people(door,at,busy,blocked){
  const out=[],h=hash(door.x,door.z),n=density(busy,at),m=at.minutes??720
  const nx=Math.sin(door.a),nz=Math.cos(door.a),tx=nz,tz=-nx
  const fits=(x,z)=>!blocked(x,z)&&out.every(q=>Math.hypot(q.x-x,q.z-z)>.55)
  if(door.places?.some(q=>food.has(q.kind))&&frac(h)<share.queue*n*meals(m)){
    // A queue out from the door, the first a metre out; it ends where the pavement does.
    const many=2+(h>>>8)%3
    for(let k=0;k<many;k++){
      const s=((h>>>(12+k*2))%3-1)*.12,x=door.x+nx*(.9+k*.75)+tx*s,z=door.z+nz*(.9+k*.75)+tz*s
      if(!fits(x,z))break
      out.push({x,z,a:door.a+s,kind:'queue',seed:h+k})
    }
  }
  // B1197: late at night a group stands talking outside a busy bar or club of the Old Town or Telliskivi
  // (daypart-rules.js nightGroup), in a ring two metres out from the door, each facing its middle.
  const ring=nightGroup(door,m,at.day??3)
  for(let k=0;k<ring;k++){
    const cx=door.x+nx*2.3+tx*(h&1?1.6:-1.6),cz=door.z+nz*2.3+tz*(h&1?1.6:-1.6),b=k/ring*2*Math.PI+(h>>>3)%7,x=cx+Math.sin(b)*.62,z=cz+Math.cos(b)*.62
    if(!fits(x,z))continue
    out.push({x,z,a:headingOf(cx-x,cz-z),kind:'group',seed:h+31+k})
  }
  if(frac(Math.imul(h,0x9e3779b1))<share.window*n*hours.mall(m)){
    // At the window on one side of the door, half a metre from the wall, looking at it; now and then a pair.
    const side=h&1?1:-1,along=1.7+(h>>>4)%3*.4,two=(h>>>6)%3===0
    for(let k=0;k<(two?2:1);k++){
      const u=side*(along+k*.65),x=door.x-nx*.6+tx*u,z=door.z-nz*.6+tz*u
      if(!fits(x,z))break
      out.push({x,z,a:door.a+side*k*.25,kind:'window',seed:h+7+k})
    }
  }
  return out
}
