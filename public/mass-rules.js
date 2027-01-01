// B1546: what everything weighs and what it stands in a crash, one table for the vehicles, the things of the street
// and people, and one rule for every crash (karl.s: no special cases). A lamp post stops a car and dents it; a
// scooter or a skateboard in front of it flies out of the way and the car hardly feels it. thing-rules.js (the
// things of the street), physics.js (driving into them) and rides.js (the damage) all read this file.
// No drawing and no game state here, so the tests can use it.
import {vehicles} from './motion.js'

// kg: the weight; a two-wheeler and a board bare, the rider (person) comes on top while ridden.
// strength: the kilojoules of a crash it stands on its foot before it breaks off; Infinity for what nothing moves.
// fixed: stands on its foot (posts, benches). A free one (a parked scooter, a person) is pushed out of the way by
// one at least four times as heavy, and stops a lighter one like a wall.
// hard: how much of the blow one feels of it when it gives way, 1 for steel and stone, little for a tin bin.
// density (B2357): kg for each m³ that the thing keeps the water out of. Water is 1000: what has less floats, and lies as deep in it as its share
// of that. Only what differs from what it is made of (topple-rules.js stuff): a bin holds air under its lid, a board is wood.
export const density={bin:300,cone:600,Skate:700}
const free=(kg,hard=.8)=>({kg,strength:0,fixed:false,hard})
const post=(kg,strength,hard=1)=>({kg,strength,fixed:true,hard})
export const masses={
  person:free(75,.3),
  // Bare; with the rider they weigh what B1384 counted (a scooter 95 kg, a motorbike 290 kg).
  Bolt:free(20),Bike:free(15),Cargo:free(50),Skate:free(3),Solo:free(13),Quad:free(295),Sidecar:free(345),Moto:free(215),
  // Cars, vans, lorries and the bulldozer: their weight is in motion.js, set below.
  bus:free(12000,1),tram:free(30000,1),
  // A car of 1300 kg carries 125 kJ at 50 km/h: a lamp post stops it, a sign gives way and still dents it.
  lamp:post(90,200),
  sign:post(25,40),
  stop:post(35,50),
  // B1808: the crossing lights' posts, between a sign and a lamp post: a car breaks one from 49 km/h, the walkers' thin
  // one from 35; a trolley wire's post is the strongest, from 77.
  trafficLight:post(80,120),walkLight:post(45,60),wirePost:post(220,300),
  // B1648: a bollard at a crossing gives way like a sign: it bends over and the car hardly feels it (artur #21741).
  bollard:post(40,40,.5),
  shelter:post(420,150,.8),
  bench:post(60,10,.3),
  fence:post(40,25,.5),
  bin:post(30,5,.3),
  // B1550: a big advert board on two steel legs gives way at about town speed and dents the car a little, a pavement
  // board on a light frame hardly at all.
  adBig:post(250,120,.9),
  adSmall:post(40,15,.5),
  // B1200: what stands loose on the street: a traffic cone, a cardboard box, a wooden crate, a plastic café chair. A
  // car knocks them out of the way and hardly slows down; a kick or a throw moves them too (breakables-rules.js).
  cone:free(4,.1),box:free(3,.05),crate:free(9,.35),chair:free(4,.15),barrier:free(16,.2),
  tree:post(800,Infinity),
  wall:post(Infinity,Infinity),
  house:post(Infinity,Infinity)
}
for(const [type,spec] of Object.entries(vehicles))if(spec.mass)masses[type]=free(spec.mass,1)
// What is not in the table (a house, a wall of the town) stands like a wall.
export const massOf=kind=>masses[kind]||masses.wall
// What a vehicle weighs as it moves: a two-wheeler with its rider. ridden=false: one standing parked.
export const weight=(type,ridden=true)=>{
  const m=masses[type]
  if(!m)return 80
  return m.kg+(ridden&&!vehicles[type]?.mass&&Object.hasOwn(vehicles,type)?masses.person.kg:0)
}
export const energy=(kg,speed)=>kg*speed*speed/2000
// How many times heavier the mover has to be to push a free thing out of the way.
export const pushes=4

// The one crash rule. A mover of kg at speed (m/s, into the obstacle) hits one of kind. own: the obstacle's weight
// (a ridden scooter weighs more than a parked one), left: the share of its strength that blows have left.
// Answers in out, one shared object (no garbage in the frame): read it before the next call.
//   gives  'stops'   it stands: the mover stops as against a wall and feels all of its speed,
//          'breaks'  a fixed thing breaks off its foot and flies, the mover drives on slower,
//          'knocked' a free light thing flies out of the way, the mover hardly slows down.
//   blow   the speed of a wall hit that does the same to the mover (crash.js dent, crash-rules.js riderHurt).
//   after  the mover's speed after it, away  the speed the obstacle flies off with,
//   spent  the kilojoules the obstacle took of its strength.
const result={gives:'stops',blow:0,after:0,away:0,spent:0}
export function impact(kg,speed,kind,own=massOf(kind).kg,left=1,out=result){
  const m=massOf(kind),e=energy(kg,speed)
  out.away=0
  if(!m.fixed&&own*pushes<=kg){
    // Momentum shared, and the light one bounces off ahead: it flies faster than the mover came.
    out.gives='knocked';out.after=speed*kg/(kg+own)
    out.away=Math.min(30,1.5*out.after);out.blow=m.hard*(speed-out.after);out.spent=energy(own,out.away)
    return out
  }
  const strength=m.fixed?m.strength*Math.max(0,left):Infinity
  if(e<=strength){out.gives='stops';out.after=0;out.blow=speed;out.spent=e;return out}
  // It breaks: the speed that its strength takes out of the mover is felt in full, of the rest a share by hardness.
  const held=Math.sqrt(2000*strength/kg)
  out.gives='breaks';out.after=Math.sqrt(Math.max(0,speed*speed-held*held))*kg/(kg+own)
  out.blow=held+m.hard*(Math.sqrt(held*speed)-held);out.away=speed;out.spent=strength
  return out
}
