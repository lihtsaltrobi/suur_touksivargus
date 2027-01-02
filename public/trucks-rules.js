import {vanPaints} from './van-rules.js'
import {slow,slowEdge} from './car-mix-rules.js'
// B1396: lorries, articulated lorries, timber lorries and bulldozers. Pure rules: which lorry drives where, how a
// trailer follows and what a bulldozer pushes. The weights are in motion.js and the sizes in thing-rules.js.
export const lorries=['Truck','Rig','Timber','BinLorry'],heavy=type=>type==='Dozer'||lorries.includes(type)
// Every eighth traffic car was a van. Now some of those are lorries: long ones only on wide streets, timber mostly
// in the country. country: the tile lies outside the towns.
export const paints={Van:vanPaints, // B1820
  Truck:[0xe9ecef,0x2f6db3,0xc8392f,0x3d7d4c,0xf0b429],Rig:[0xd23b2e,0x1f4e8c,0xf2f3f4,0x2f7d5b,0x3a3f47],Timber:[0x2f7d3c,0xc8392f,0xf2f3f4,0x1f4e8c],BinLorry:[0xe8842a] // B2112
}
export const firm=0xe9ecef // B1820: this box lorry's box is teal, the others' white
export function load(id,width,country,binned=false){
  let h=11
  for(const c of id)h=(Math.imul(h,33)^c.charCodeAt(0))>>>0
  h=Math.imul(h^h>>>15,0x2c1b3c6d)>>>0;h^=h>>>13
  const n=(h>>>0)%16,long=width>=7
  // B2112: of those in town every third collects the bins (bin-lorries.js), one to a tile: binned, when it has its own.
  const type=!country&&!binned&&n>4&&n<10?'BinLorry':n<(country?5:9)?'Van':n<(country?8:13)?'Truck':long?country||n===15?'Timber':'Rig':n%2?'Truck':'Van'
  return {type,color:paints[type][(h>>>8)%paints[type].length]}
}
// The narrowest street each may turn into; B1884: the moped car, its own test of a street: no fast road.
export const least=type=>slow(type)?slowEdge:type==='Rig'||type==='Timber'?7:5

// What is towed: hitch metres behind the middle of the lorry, reach from there to the middle of the trailer's axles,
// and the body from and to behind the hitch, with its width and height.
export const tow={
  Rig:{body:'Trailer',hitch:1.55,reach:8.9,from:-1.25,to:12.3,wide:2.5,high:3.95},
  Timber:{body:'LogTrailer',hitch:4.65,reach:5.4,from:1.5,to:8.8,wide:2.5,high:3.3}
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),most=1.25
export const hook=(type,x,z,a)=>[x+Math.sin(a)*tow[type].hitch,z+Math.cos(a)*tow[type].hitch]
// The axles roll after the hook without slipping sideways. s keeps the hook {x,z} and the trailer's heading a.
export function follow(s,type,x,z,a){
  const [u,v]=hook(type,x,z,a),{reach}=tow[type]
  if(!s||Math.hypot(u-s.x,v-s.z)>12)return {x:u,z:v,a}
  const X=s.x+Math.sin(s.a)*reach,Z=s.z+Math.cos(s.a)*reach
  let b=Math.atan2(X-u,Z-v)
  // It cannot fold up further than against the cab.
  const bent=wrap(b-a);if(Math.abs(bent)>most)b=a+Math.sign(bent)*most
  s.x=u;s.z=v;s.a=b;return s
}
// The trailer's box on the ground: {x, z, a, w, d}; and the same cut into van-sized pieces for the traffic.
export function boxOf(type,s){
  const {from,to,wide}=tow[type],m=(from+to)/2
  return {x:s.x+Math.sin(s.a)*m,z:s.z+Math.cos(s.a)*m,a:s.a,w:wide,d:to-from}
}
export function pieces(type,s,y){
  const {from,to}=tow[type],n=Math.round((to-from)/4.4),step=(to-from)/n
  return Array.from({length:n},(_,i)=>{const m=from+step*(i+.5);return {x:s.x+Math.sin(s.a)*m,y,z:s.z+Math.cos(s.a)*m,a:s.a,ride:true,flow:true,hard:true,type:'Van'}})
}
// ---- The bulldozer pushes parked vehicles with its blade. blade: metres in front of its middle; half its width.
export const blade={ahead:2.75,half:1.75}
// Where a vehicle of the given size is pushed to, or null when the blade does not touch it.
export function shoved({x,z,a},v,[w,l]){
  const c=-Math.sin(a),s=-Math.cos(a),dx=v.x-x,dz=v.z-z,along=dx*c+dz*s,side=dz*c-dx*s
  // How far the vehicle reaches towards the blade and to its sides, turned as it stands.
  const t=v.a-a,far=Math.abs(Math.cos(t))*l/2+Math.abs(Math.sin(t))*w/2,wide=Math.abs(Math.sin(t))*l/2+Math.abs(Math.cos(t))*w/2
  const into=blade.ahead+far-along
  if(along<0||into<=0||into>2.5||Math.abs(side)>blade.half+wide-.25)return null
  // Off-centre it also turns a little, away from the blade's middle.
  return {x:v.x+c*into,z:v.z+s*into,a:v.a-Math.max(-.03,Math.min(.03,side*into*.12))}
}
// Where they stand: [type, x, z, heading, colour].
// B1758: the three that stood round the Industry62 office are at the harbour with the others, and the boards of its front
// lie at the skatepark (plugins/skate).
export const yards=[ // the harbour, the building site in Rapla, the skatepark
  ['Truck',2030,-608,1.9,0x2f6db3],['Dozer',2036,-566,0.2,0xffb21c],['Rig',2040,-586.5,1.17,0xd23b2e],
  ['Skate',692,-499.5,.15,0x2f9c95],['Solo',686,-499.5,-.1,0x3a6ea5],
  ['Rig',2060,-597.9,4.32,0x1f4e8c],['Timber',2101.9,-586.9,2.36,0x2f7d3c],
  ['Dozer',6280,49240,3.93,0xffb21c],['Timber',6320,49245.6,0,0xc8392f]
]
// How much further back the camera stands than behind a car, in metres.
export const bulk=type=>({Truck:3.4,Rig:9,Timber:9,BinLorry:6,Bus:7,Troll:7,Dozer:2.4,Tank:3,Tractor:1.2})[type]||0
