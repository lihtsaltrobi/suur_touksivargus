// B1563: farm machines. A tractor of the made-up make Vagur (parody-names.js) stands at Lapitalu (farm-rules.js) and
// in four other real farmyards of Harju and Rapla county. It drives and is stolen like any vehicle (rides.js), but
// slowly (motion.js: 6.5 m/s, 23 km/h, under the traffic's 7 m/s so cars queue behind it; less with something hitched), and the traffic queues behind it like behind any
// slow vehicle (spacing.js clearance). At Lapitalu a trailer (Haagis) and a cultivator (Kultivaator) stand by the
// fields: reverse the tractor's hitch up to an implement's drawbar and E hitches it, G unhitches it; it follows behind
// on its drawbar like a lorry's trailer (trucks-rules.js). Pulling the cultivator over your own field beds digs up
// every untilled bed it passes (the farm's own till step on the server, several beds in one message). Round hay bales
// lie on the meadow east of the farm; E by one with the tractor (or its trailer) loads it into the stores (varud) as
// hay, and feeding the animals (farm-animals-rules.js) uses a bale of hay when you have one. The bales are back the
// next game day. A combine harvester is not here yet. Pure rules, so node tests and the server can import them.
import {project} from './projection.js'
import {world,local,bedAt,sets,fieldBeds} from './farm-rules.js'
import {dayOf} from './farm-animals-rules.js'

export const tractor={type:'Tractor',hitch:2.15} // hitch: metres behind the tractor's middle
// Top speed in m/s by what is hitched: bare, with the trailer, with the cultivator working the ground.
export const tops={'':6.5,Haagis:6,Kultivaator:4.5}
export const top=tow=>tops[tow]??tops['']
export const kmh=v=>Math.round(Math.abs(v)*3.6)
export const capSpeed=(speed,tow)=>Math.max(-top(tow),Math.min(top(tow),speed||0))

// ---- The implements (tools). reach: from the drawbar's eye to the axle (or the tines), along the implement; from, to: its
// body behind the eye; wide, high: its size. work: half the cultivator's working width.
export const tools={
  Haagis:{name:'Haagis',reach:3.6,from:1.1,to:5.7,wide:2.2,high:1.35},
  Kultivaator:{name:'Kultivaator',reach:2,from:.6,to:2.6,wide:3,high:1,work:1.4}
}
export const kinds=Object.keys(tools)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),most=1.3
// Where the tractor's hitch is: behind its middle (vehicles face -z at a=0, so behind is +sin, +cos).
export const hookOf=({x,z,a})=>({x:x+Math.sin(a)*tractor.hitch,z:z+Math.cos(a)*tractor.hitch})
// s: {x, z} the drawbar's eye (on the hitch) and a the implement's heading. The axle rolls after the hitch without
// slipping sideways; it cannot fold further than most radians against the tractor.
export function trail(s,kind,t){
  const u=hookOf(t),{reach}=tools[kind]
  if(!s||Math.hypot(u.x-s.x,u.z-s.z)>8)return {x:u.x,z:u.z,a:t.a}
  const X=s.x+Math.sin(s.a)*reach,Z=s.z+Math.cos(s.a)*reach
  let b=Math.atan2(X-u.x,Z-u.z)
  const bent=wrap(b-t.a);if(Math.abs(bent)>most)b=t.a+Math.sign(bent)*most
  return {x:u.x,z:u.z,a:b}
}
// Whether the tractor t can hitch the implement standing at s: its hitch within reach of the drawbar's eye, and the
// two facing roughly the same way (the tractor backed up to it).
export const hitchReach=2.2
export function canHitch(t,s){
  const u=hookOf(t)
  return Math.hypot(u.x-s.x,u.z-s.z)<=hitchReach&&Math.abs(wrap(t.a-s.a))<1.1
}
// Where the tractor stands so its hitch is on the eye of the implement at s (for the test hooks and the tests).
export const before=s=>({x:s.x-Math.sin(s.a)*tractor.hitch,z:s.z-Math.cos(s.a)*tractor.hitch,a:s.a})
// The implement's box on the ground {x, z, a, w, d}, and van-sized pieces of it for the traffic to keep clear of.
export function boxOf(kind,s){
  const {from,to,wide}=tools[kind],m=(from+to)/2
  return {x:s.x+Math.sin(s.a)*m,z:s.z+Math.cos(s.a)*m,a:s.a,w:wide,d:to-from}
}
export function pieces(kind,s,y){
  const {from,to}=tools[kind],n=Math.max(1,Math.round((to-from)/4.4)),step=(to-from)/n
  return Array.from({length:n},(_,i)=>{const m=from+step*(i+.5);return {x:s.x+Math.sin(s.a)*m,y,z:s.z+Math.cos(s.a)*m,a:s.a,ride:true,flow:true,hard:true,half:step/2}})
}
// The cultivator's tines: a bar across its heading, at reach behind the eye; ends [x, z] in the frame given.
export function bar(s){
  const {reach,work}=tools.Kultivaator,cx=s.x+Math.sin(s.a)*reach,cz=s.z+Math.cos(s.a)*reach
  const ux=Math.cos(s.a),uz=-Math.sin(s.a)
  return [[cx-ux*work,cz-uz*work],[cx+ux*work,cz+uz*work]]
}
// How long a piece of the segment [a, b] lies inside the rectangle {x, z, w, d} (axis-aligned), in metres.
export function inside([[ax,az],[bx,bz]],r){
  let t0=0,t1=1
  const dx=bx-ax,dz=bz-az
  for(const [p,q] of [[-dx,ax-(r.x-r.w/2)],[dx,r.x+r.w/2-ax],[-dz,az-(r.z-r.d/2)],[dz,r.z+r.d/2-az]]){
    if(p===0){if(q<0)return 0;continue}
    const t=q/p
    if(p<0)t0=Math.max(t0,t);else t1=Math.min(t1,t)
    if(t0>t1)return 0
  }
  return (t1-t0)*Math.hypot(dx,dz)
}
// The field beds the cultivator at s (in Lapitalu's local frame) works: [set, bed] for each bed at least a metre of
// the tines is over. Glass beds are under the glasshouse roof and never worked.
export const bite=1
export function worked(s){
  const out=[],b=bar(s)
  for(let i=0;i<sets;i++)for(let k=0;k<fieldBeds;k++)if(inside(b,bedAt(i,k))>=bite)out.push([i,k])
  return out
}

// ---- At Lapitalu, in its local frame (x east, z south): where the tractor and the implements stand, east of the
// glasshouse, facing north towards the meadow; the meadow with its round bales north-east of the fields.
export const park={x:21.5,z:1.5,a:0}
export const yard={Haagis:{x:26,z:7.5,a:0},Kultivaator:{x:17.5,z:7.5,a:0}}
export const ids={Haagis:'lapitalu-haagis',Kultivaator:'lapitalu-kultivaator'}
export const meadow={x0:17,x1:35,z0:-22,z1:-7}
export const bales=6
export const baleAt=j=>({x:20+6*(j%3),z:-18+7*Math.floor(j/3),a:(j*1.3)%Math.PI})
export const baleSize={r:.75,l:1.2}
// Loading a bale: the tractor's middle or the trailer's box this close to it.
export function baleNear(t,trailer,taken=[]){
  let best=-1,bd=1e9
  for(let j=0;j<bales;j++){
    if(taken.includes(j))continue
    const q=baleAt(j),d=Math.min(Math.hypot(t.x-q.x,t.z-q.z)-3.4,trailer?Math.hypot(trailer.x-q.x,trailer.z-q.z)-3:1e9)
    if(d<=0&&d<bd){bd=d;best=j}
  }
  return best
}
// The server's check: the driver's tractor within this many metres of the bale (the trailer reaches further back).
export const baleReach=12
export const baleWorld=j=>{const q=baleAt(j);return world(q.x,q.z)}
// The bales of a game day: those taken stay gone until the next one (06:00).
export const balesOf=(state,t)=>state&&state.day===dayOf(t)?state:{day:dayOf(t),taken:[]}
export function take(state,j){
  if(!Number.isInteger(j)||j<0||j>=bales||state.taken.includes(j))return false
  state.taken.push(j);return true
}
// What one bale gives in the stores, and what one feeding of a set's animals takes.
export const hay={item:'hein',perBale:1,perMeal:1}

// ---- Where the other tractors stand: real farmyards (Puhka Eesti places, server/places.json.gz), on clear ground
// beside them found when the tile is built (quad-rules.js beside). [name, lon, lat, heading, colour].
export const paints=[0x3f8f3a,0xc8392f,0x2f6db3,0xe0a21a]
export const farmyards=[
  ['Toomani talumuuseum, Muuksi küla, Kuusalu vald',25.51766,59.50284,1.2,0x3f8f3a],
  ['Mahtra Talurahvamuuseum, Juuru',24.96565,59.05722,2.6,0xc8392f],
  ['Kuke talu, Kata küla, Kose vald',24.94732,59.19211,.4,0x2f6db3],
  ['Kooli talu, Aila küla, Saue vald',24.50269,59.29701,4.1,0xe0a21a]
].map(([name,lon,lat,a,color])=>{const [x,z]=project([lon,lat]);return {name,x,z,a,color}})
export const lapitaluTractor=()=>({...world(park.x,park.z),a:park.a,color:paints[0],id:'traktor-lapitalu'})
export const tractorId=q=>'traktor'+q.x.toFixed(0)+':'+q.z.toFixed(0)

// ---- The shared state of a parked implement: net.state['tow:<id>'] = {id, kind, x, z, a, by?} (by: the player
// whose tractor pulls it). The server checks it (server/state.mjs).
export const towKey=id=>'tow:'+id
export function validTow(key,o){
  return !!o&&typeof o==='object'&&typeof o.id==='string'&&key===towKey(o.id)&&Object.values(ids).includes(o.id)&&
    kinds.includes(o.kind)&&ids[o.kind]===o.id&&[o.x,o.z,o.a].every(Number.isFinite)&&(o.by===undefined||Number.isSafeInteger(o.by))
}
// The implement a player's tractor pulls, as the position message carries it (p.tow).
export const towOf=(ride,tow)=>ride===tractor.type&&kinds.includes(tow)?tow:undefined
// Where an implement stands when nobody has moved it: its place in the Lapitalu yard, in world metres.
export const home=kind=>{const q=yard[kind],o=world(q.x,q.z);return {id:ids[kind],kind,x:o.x,z:o.z,a:q.a}}
export {local}
