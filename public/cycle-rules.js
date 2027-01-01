// B1393: bicycles, skateboards and one-wheeled boards. Pure rules: where they stand, who of the street folk rides
// one, and how the rider's legs reach the pedals. The speeds are in motion.js and the sizes in thing-rules.js.
import {sitting,inBoat} from './sidecar-rules.js'
export const cycles=['Bike','Cargo','Skate','Solo'],boards=type=>type==='Skate'||type==='Solo'
// Everything on two wheels or fewer that leans into a bend.
export const leans=type=>type==='Moto'||cycles.includes(type)
export const paints={Cargo:[0x2f6f8f,0x3c7a3f,0xc9a227,0x8f3b2e],Bike:[0xd8352a,0x1f7a5c,0x2b62c4,0xf2b632,0x30343c,0xe9e4d8],Skate:[0xe2572f,0x2f9c95,0x8a4fc8,0xf0c43c],Solo:[0x2f3640,0x3a6ea5,0xb8452f]}
const hash=(x,z)=>{let h=Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663);h=Math.imul(h^h>>>15,0x2c1b3c6d);return (h^h>>>13)>>>0}
// What stands at a scooter's place on the pavement: mostly still a Bolt, every fifth a bicycle
// (and every fifth of those a cargo bike, B1448), now and then a board.
export function parkedAs(x,z){
  const h=hash(x,z),n=h%20,type=n<13?'Bolt':n<17?(h>>>16)%5?'Bike':'Cargo':n<19?'Skate':'Solo'
  return type==='Bolt'?{type}:{type,color:paints[type][(h>>>8)%paints[type].length]}
}
// The walkers who ride, by their number in the tile; the same for everyone. Metres a second.
export function mount(seed){
  const type=seed%9===4?seed%5===2?'Cargo':'Bike':seed%23===10?'Skate':seed%23===17?'Solo':''
  return type&&{type,color:paints[type][(seed*7>>1)%paints[type].length],speed:{Bike:4.3+seed%3*.35,Cargo:3.8,Skate:3.1,Solo:4.4}[type]}
}
// ---- The pedals: the middle of the cranks, their length, and the rolled radius that turns them once.
export const crank={y:.3,z:.0,arm:.165,radius:.93}
// How much higher than standing the cyclist's hips are and how far behind the middle, and the decks of the boards.
// On a cargo bike the cranks, the saddle and the rider are this much further back than on a bicycle.
export const seat={up:.1,back:.2},rear=.42,deck={Skate:.134,Solo:.222}
const thigh=.415,shin=.49,hip=.91
// The angles of hip and knee that bring the sole to f metres ahead of the hip and d below it.
export function reach(f,d){
  const far=Math.min(thigh+shin-.004,Math.hypot(f,d)),cos=v=>Math.acos(Math.max(-1,Math.min(1,v)))
  return [Math.atan2(f,d)+cos((thigh*thigh+far*far-shin*shin)/(2*thigh*far)),cos((thigh*thigh+shin*shin-far*far)/(2*thigh*shin))-Math.PI]
}
// Where the pedal of leg i (0 left, 1 right) is when the cranks have turned by `turn` (forwards is below zero, as the
// wheels turn in parts.js): metres ahead of the hip and below it. B1822: the top one goes forwards with the crank; the
// feet went round the other way.
export function pedal(i,turn){
  const a=turn+(i?Math.PI:0),{up,back}=seat
  return [back-crank.z-Math.sin(a)*crank.arm,hip+up-crank.y-Math.cos(a)*crank.arm-.015]
}
// The joints of one rider. turn: of the cranks; push: seconds since the last kick of the skateboarder, or null.
export function pose(type,{turn=0,push=null,time=0,speed=0,bend:into=0}={}){
  // B1448: on a quad bike one sits low with the feet on the rests and leans into the bend; in the box of a cargo bike
  // one sits with the knees up.
  if(type==='Quad')return {body:[-.2,0,into],up:.03,back:.3,legs:[0,1].map(i=>[...reach(.3,.6),(i?1:-1)*.5]),arms:[1.04,.2,.2]}
  if(type==='Sidecar')return sitting(reach) // B2276
  if(type==='Boat')return inBoat
  if(type==='Box')return {body:[.1,0,0],up:-.31,back:.22,legs:[0,1].map(i=>[2.3,-2.2,(i?1:-1)*.06]),arms:[.95,.5,.1]}
  if(type==='Bike'||type==='Cargo')return {body:[-.34,0,0],up:seat.up,back:seat.back+(type==='Cargo'?rear:0),
    legs:[0,1].map(i=>[...reach(...pedal(i,turn)),(i?1:-1)*.03]),arms:[1.22,.06,.12]}
  // Side on to the way, the knees bent and the arms out for balance; the soles are on the deck.
  const sway=Math.sin(time*2.3)*Math.min(1,speed/3)*.05,bend=type==='Solo'?.42:.36,out=.2
  const high=(thigh*Math.cos(bend)+shin*Math.cos(bend*.9))*Math.cos(out),legs=[0,1].map(i=>[bend,-bend*1.9,(i?1:-1)*out])
  const kick=push===null||push>.75?0:Math.sin(push/.75*Math.PI)
  if(kick)legs[1]=[bend-.2*kick,-bend*1.9+.5*kick,out+.3*kick]
  return {body:[-.16-.1*kick,-1.3,sway],up:deck[type]+high-hip+.005,back:0,legs,arms:[.28,.2,.72+sway*3]}
}
// B2276: what a passenger sits in. Another player's seat comes without the type (server/msg/position.mjs), so their driver tells it.
export const seatedIn=(q,playerOf)=>q.seat?q.seat.type||playerOf(q.seat.with)?.ride||'':''
