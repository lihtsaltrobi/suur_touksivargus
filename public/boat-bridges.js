// B2383: the bridges round a boat as the tiles have drawn them (t.spans, t.railings), and what boat-clear-rules.js makes of them: the water a hull may
// go in, the camera behind it, and where a swimmer swims. Nothing is sent: every page has the same bridges, and the server takes the place as it does any other.
import {stopped,lowest,lens} from './boat-clear-rules.js'
import {boats,hull,ride,surface} from './boat-rules.js'
import {rise} from './water-rules.js'
import {town,testApi} from './game.js'
import {inside} from './shapes.js'

// The height of the water at x,z, under a bridge as beside it: its known level, or the ground there and a little. Without y a deck would be that ground.
export const levelAt=(x,z)=>town.waterAt(x,z)??town.height(x,z,-1e6)+rise

const reach=40,stale=12 // metres round the boat that are kept, and how far it goes until they are gathered again
const maker=()=>({spans:[],piers:[],n:0,m:0,x:NaN,z:NaN,changes:-1})
function gather(at,x,z){
  at.x=x;at.z=z;at.changes=town.changes;at.n=at.m=0
  for(const t of town.tiles.values()){
    if(!t.spans?.length||Math.abs(t.x-x)>150+reach+stale||Math.abs(t.z-z)>150+reach+stale)continue
    for(let k=0;k<t.spans.length;k++){const q=t.spans[k];if(Math.hypot(q.x-x,q.z-z)<reach+stale+q.r)at.spans[at.n++]=q}
  }
  if(at.n)for(const t of town.tiles.values()){
    if(!t.railings?.length||Math.abs(t.x-x)>200||Math.abs(t.z-z)>200)continue
    for(let k=0;k<t.railings.length;k++){const b=t.railings[k];if(Math.hypot(b.x-x,b.z-z)<20+stale&&b.base<levelAt(b.x,b.z)+.3)at.piers[at.m++]=b}
  }
  return at
}
const mine=maker(),other=maker()
const fresh=(at,x,z)=>at.changes===town.changes&&Math.abs(at.x-x)<stale&&Math.abs(at.z-z)<stale?at:gather(at,x,z)
// What is near the player's own boat; a place far from it (another's boat, one on its ropes) has a list of its own.
const near=(x,z)=>Math.abs(mine.x-x)<stale&&Math.abs(mine.z-z)<stale?fresh(mine,x,z):fresh(other,x,z)
export const round=(x,z)=>fresh(mine,x,z)

// The water for the boats of players and those on their ropes: water (boats.js) as it was, and under a bridge up to what stands in it. fits() is asked
// for the whole boat (boat-rules.js afloat()); why: what stopped it last, for the words and the knock.
export function openWater(water,others){
  const open=(x,z,least)=>{
    if(water(x,z,least))return true
    if(!town.waterOpen(x,z,least)||!others(x,z))return false
    const at=near(x,z);if(!at.n)return true
    if(lowest(at.spans,x,z,at.n)===-Infinity)return false
    for(let k=0;k<at.m;k++)if(inside(at.piers[k],x,z,0))return false
    return true
  }
  const why={part:'',free:0,x:0,z:0}
  open.why=why
  open.fits=(type,x,z,a)=>{
    if(boats[type].sub)return hull(type,x,z,a).every(([u,v])=>water(u,v)) // B2092: they stay out of it, as before
    const at=near(x,z);if(!at.n)return true
    const level=levelAt(x,z),met=stopped(type,x,z,a,level,at);if(!met)return true
    why.part=met.part;why.free=met.y-level;why.x=met.x;why.z=met.z;return false
  }
  // For one that is where it does not fit already (a bridge came after it, it lay there): out again, whichever way.
  open.out=(x,z,least)=>water(x,z,least)||town.waterOpen(x,z,least)
  return open
}
// The height the camera behind a boat may have: eye at x,y,z, looking back along dx,dz, d metres off and h higher.
export function eyeUnder(o,dx,dz,d,h){const low=lens(near(o.x,o.z),o.x,o.y,o.z,dx,dz,d,h);return low<h?Math.max(Math.min(h,.9),low):h}
// Which way it looks from there: at the spot over the boat it looked at from h, a little lower the more it had to come down.
export const tiltUnder=(low,h,d)=>-Math.atan((low-Math.max(1,3-(h-low)*.35))/d)

// Whether one at the height y is in the water at x,z: as town.water, and under a bridge whoever is not up on it.
export const wet=(x,z,y,least)=>town.water(x,z,least)||town.waterOpen(x,z,least)&&y<levelAt(x,z)+.5
testApi({boatBridges:{round,levelAt,wet,lowest:(x,z)=>{const at=near(x,z);return lowest(at.spans,x,z,at.n)}}})
