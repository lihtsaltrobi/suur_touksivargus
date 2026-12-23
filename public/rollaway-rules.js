// B1809: getting out of a car that moves. Pure rules for rollaway.js, seats.js and the server (msg/position.mjs, hits.mjs):
// from which speed it is a jump, what it costs, how far the body slides, and which rolling cars a page may tell of.
import {vehicles} from './motion.js'
import {wheelSpots,validTyres} from './tyres.js'
import {validCrush} from './crush-rules.js'
import {validGlass,validLamps} from './glass-rules.js'

// from: m/s (15 km/h) up to which leaving is as it always was. mild, deadly: m/s from which it hurts, and at which it
// takes all health.
export const jump={from:15/3.6,mild:15/3.6,deadly:130/3.6,power:1.6}
// Only what one sits in (a car, van, lorry): the riders of open vehicles have falls of their own (physics.js fling).
export const closed=type=>typeof type==='string'&&Object.hasOwn(vehicles,type)&&!!vehicles[type].mass
export const jumps=(type,speed)=>closed(type)&&Math.abs(speed)>jump.from
// Health lost by the speed of the car: a scratch at 30 km/h, a fifth at 50, two fifths at 80, all of it at 130.
export function jumpHurt(speed){
  const f=(Math.abs(speed)-jump.mild)/(jump.deadly-jump.mild)
  return f>0?Math.min(100,Math.round(100*f**jump.power)):0
}
// The slide on the ground: it starts at the car's speed and ends with the fall, before one gets up (physics.js tumble).
// Played out by movement.js contacts(), whose way eases out as 1-(1-f)²: it starts at 2·distance/duration.
export function slideOf(speed){
  const duration=Math.max(.35,Math.min(1.2,Math.abs(speed)/9))
  return {duration,distance:Math.abs(speed)*duration/2}
}
// Speed over the ground and the heading it goes (0 looks along -z) of a vehicle {a,speed,side} as physics.js drives it.
export function going({a,speed=0,side=0}){
  const x=-Math.sin(a)*speed-Math.cos(a)*side,z=-Math.cos(a)*speed+Math.sin(a)*side
  return {speed:Math.hypot(x,z),way:Math.hypot(x,z)>.01?Math.atan2(-x,-z):a}
}
// The heading the body slides: the car's way, turned a little out of its door. dir: the door, -1 left, 1 right.
export const outward=.14
export const slideWay=(way,a,dir)=>way-outward*dir*(Math.cos(way-a)<0?-1:1)
// Which side of the way it slides the body lies out to: -1 left, 1 right.
export const lieSide=(way,a,dir)=>dir*(Math.cos(way-a)<0?-1:1)

// Where one gets out: the first of the doors (own first) with a free way to it, else right behind. v {x,y,z,a}, off
// metres beside its middle, along metres back from it (a seat), back metres behind. free(x,z) says if a body fits.
export function door(v,{dir=-1,off=1.55,along=0,back=2.8,edge=1},free){
  const c=Math.cos(v.a),s=Math.sin(v.a),at=(x,z)=>({x:v.x+x*c+z*s,z:v.z-x*s+z*c})
  for(const d of [dir,-dir]){
    let open=true
    for(let k=edge;open&&k<off+.15;k+=.15){const q=at(d*Math.min(k,off),along);open=free(q.x,q.z)}
    if(open)return {...at(d*off,along),dir:d}
  }
  return {...at(0,back),dir:0}
}
// How far the body slides from q along way, metres at most, and to which side it lies: side, or 0 (along the way) where
// a wall is too near beside it. free(x,z) as above.
export const reach={beside:1.9,ahead:.45,step:.15}
export function slideTo(q,way,metres,side,free){
  const fx=-Math.sin(way),fz=-Math.cos(way),rx=Math.cos(way),rz=-Math.sin(way)
  const run=(lie,ahead)=>{
    let d=0
    for(let k=0;k<=metres+ahead;k+=reach.step){
      const x=q.x+fx*k,z=q.z+fz*k
      if(!free(x,z)||lie&&!(free(x+rx*lie*reach.beside/2,z+rz*lie*reach.beside/2)&&free(x+rx*lie*reach.beside,z+rz*lie*reach.beside)))break
      d=k
    }
    return Math.max(0,Math.min(metres,d-ahead))
  }
  const beside=side?run(side,reach.ahead):0
  if(side&&beside>=Math.min(metres,1))return {distance:beside,side}
  return {distance:run(0,reach.beside),side:0}
}
// p.bail on the wire: [the speed of the jump, the side the body lies out to], and what tumble() makes of it: the head
// goes out to that side and the body rolls over itself along the way, more often the faster it was.
export const validBail=b=>Array.isArray(b)&&b.length===2&&Number.isFinite(b[0])&&b[0]>=0&&b[0]<=90&&[-1,0,1].includes(b[1])
export function spill(b){
  if(!validBail(b))return undefined
  const [speed,side]=b
  return {turn:side*Math.PI/2,rolls:side?speed>12?2:speed>6?1:0:0,soft:.6}
}

// The rolling car on the wire (p.roll): what a parked one has in the room state, its height y and its speed v.
const r2=n=>Math.round(n*100)/100
export const pack=c=>({id:c.id,type:c.ride,x:r2(c.x),y:r2(c.y),z:r2(c.z),a:Math.round(c.a*1000)/1000,v:r2(c.speed||0),wear:c.wear||0,
  ...c.color!==undefined&&{color:c.color},...c.crush&&{crush:c.crush},...c.glass&&{glass:c.glass},...c.lamps&&{lamps:c.lamps},
  ...c.tyres&&{tyres:c.tyres},...c.dirt&&{dirt:r2(c.dirt)},...c.taxi&&{taxi:true},...c.police&&{police:true},...c.mupo&&{mupo:true}})
const color=c=>Number.isSafeInteger(c)&&c>=0&&c<=0xffffff
// Server: the rolling car a page tells of, cleaned, or undefined. It has to be the car this player drove (entry: its ride
// in the room state, still owned by the connection id), and to go on from where it was: near its player at first, then
// no further than it can have rolled since (was: the last one let through, dt seconds ago).
export function rollOf(o,{id,x,z},entry,was,dt){
  if(!o||typeof o!=='object'||typeof o.id!=='string'||o.id.length>80||!closed(o.type))return undefined
  if(![o.x,o.y,o.z,o.a,o.v].every(n=>Number.isFinite(n)&&Math.abs(n)<500000))return undefined
  if(!entry||entry.owner!==id||entry.type!==o.type)return undefined
  const from=was?.id===o.id?was:null,top=vehicles[o.type].speed*1.6
  if(from?Math.hypot(o.x-from.x,o.z-from.z)>8+top*Math.max(0,Math.min(dt,5)):Math.hypot(o.x-x,o.z-z)>30)return from||undefined
  const spots=Object.hasOwn(wheelSpots,o.type)
  return {id:o.id,type:o.type,x:o.x,y:o.y,z:o.z,a:o.a,v:Math.max(-top,Math.min(top,o.v)),
    wear:Number.isFinite(o.wear)?Math.max(0,Math.min(3,o.wear)):0,
    ...color(o.color)&&{color:o.color},...spots&&validCrush(o.crush)&&{crush:o.crush},...spots&&validGlass(o.glass)&&o.glass&&{glass:o.glass},
    ...spots&&validLamps(o.lamps)&&o.lamps&&{lamps:o.lamps},...spots&&validTyres(o.tyres)&&o.tyres&&{tyres:o.tyres},
    ...Number.isFinite(o.dirt)&&o.dirt>0&&{dirt:Math.min(1,o.dirt)},...o.taxi===true&&{taxi:true},...o.police===true&&{police:true},...o.mupo===true&&{mupo:true}}
}
// Server: the car stands for everybody where it was last, when its player is gone (closed the game, went into a room).
// values: the city's room state; true when it changed something.
export function left(values,roll){
  const key='ride:'+roll?.id,v=roll&&values[key]
  if(!v||v.owner==null)return false
  const {owner,...rest}=v,{id,type,x,z,a,wear,crush,glass,lamps,tyres}=roll
  values[key]={...rest,id,type,x,z,a,wear,...crush&&{crush},...glass&&{glass},...lamps&&{lamps},...tyres&&{tyres}}
  return true
}
