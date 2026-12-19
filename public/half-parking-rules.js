// B1618: cars half up on the pavement along the narrow two-way streets of the old districts (Kalamaja's 7-8 m
// streets), as Tallinn parks there: one side of the street, the near wheels up on the kerb. B964 (kerb-parking-rules.js)
// leaves these streets bare, for a car at the kerb would stand in the moving lane. Here the car stands HALF.onto past
// the kerb line and the lane along that side moves over to keep HALF.clear from it (laneOffset in traffic.js reads a
// leg's park, as it reads its cycle lanes), and the walkers on that pavement keep HALF.walk further out (walkerPath).
// The side is the same for the whole street, whichever way its pieces were drawn: the one facing east-north-east, or
// the other by the street's name. Pure, imported by traffic.js, so nothing here imports it back.
import {look} from './road-surface.js'

// Metres. from/to: the carriageway widths it applies to (wider ones park at the kerb, B964); onto: the car's middle past
// the kerb line; half: half a car's width; clear: from the moving car's side to the parked one; walk: how much further
// out the walkers keep on that pavement; fast/loud: the most km/h and dB of a street that parks so.
export const HALF={from:6.5,to:10,onto:.15,half:1,clear:.3,walk:.85,fast:50,loud:60}
// How far the parked car reaches into the carriageway from its kerb, with the room the moving lane keeps from it.
export const reserve=HALF.half-HALF.onto+HALF.clear
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}

// Whether a way is a street that parks half on the pavement (before any room along it is measured).
export function halfStreet(way){
  if(!way?.name||way.oneway||!(way.width>=HALF.from&&way.width<HALF.to))return false
  if(way.bridge||way.tunnel||way.passage||way.bike||!look(way).paved)return false
  if((way.limits||[]).some(l=>l[2]>HALF.fast)||way.noise>HALF.loud)return false
  return !way.cycle?.some(Boolean)
}
// The side of a piece heading from a to b ([x,z]) its cars stand on: +1 its right, -1 its left, 0 none.
export function halfSide(way,a,b){
  if(!halfStreet(way))return 0
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
  if(len<1e-6)return 0
  // Right of the heading is (-dz, dx) (traffic.js beside()); the street's side faces (.8, .6), or away by its name.
  const east=(-dz*.8+dx*.6)/len>=0?1:-1
  return hash(way.name)&1?east:-east
}
// The room a leg of the traffic (heading from `from` along edge e of traffic.js network()) leaves for the parked cars:
// [right, left] metres from its kerbs, or undefined.
export function parkSeen(e,from){
  const way=e?.way
  if(!way||!halfStreet(way))return undefined
  const ahead=from[0]===e.a[0]&&from[1]===e.a[1],side=ahead?halfSide(way,e.a,e.b):halfSide(way,e.b,e.a)
  return side>0?[reserve,0]:side<0?[0,reserve]:undefined
}
// A single lane each way, the one with parked cars on its right moved over to keep clear of them.
export function narrowed(width,park,base){
  const p=park?.[0]||0
  return p>0?Math.min(base,Math.max(1.05,(width/2-p)/2)):base
}
