// B1384, B1398: what the things of the street are made of. Every lamp post, sign, bench and bin has a blow it can
// take, in kilojoules (holds), for fists, bullets and blasts (blows.js). B1546: their weight and what they stand in a
// crash are in the one table of mass-rules.js with the vehicles and people: a lamp post stops a car, a bin gives way.
// No drawing in this file, so the tests can use it (things.js does the drawing).
import {vehicles} from './motion.js'
import {masses,weight,energy} from './mass-rules.js'
export {weight,energy}

export const things={
  lamp:{name:'Laternapost',holds:10,made:'metal',glass:true},
  sign:{name:'Tänavasilt',holds:3,made:'metal'},
  stop:{name:'Peatuse post',holds:4,made:'metal'},
  shelter:{name:'Ootekoda',holds:24,made:'glass',glass:true,apart:true},
  bench:{name:'Pink',holds:5,made:'wood',apart:true},
  bin:{name:'Prügikast',holds:3,made:'tin',litter:true},
  // B1808: the traffic lights' posts (jams-art.js), the walkers' thinner ones, and the posts of the trolley wires (verges.js).
  trafficLight:{name:'Valgusfoor',holds:8,made:'metal'},
  walkLight:{name:'Jalakäijate foor',holds:4,made:'metal'},
  wirePost:{name:'Kontaktliini post',holds:14,made:'metal'},
  bollard:{name:'Põllard',holds:30,made:'metal'}, // B1618: at the town's dropped kerbs (street-bins.js)
  // B1550: the advert boards (ads.js): a big one on two steel legs beside a main road, a pavement board.
  adBig:{name:'Reklaamtahvel',holds:16,made:'metal'},
  adSmall:{name:'Reklaamistend',holds:4,made:'tin'},
  // B1200: loose things (loose): a car knocks them away, one on foot kicks them over or carries and throws them.
  cone:{name:'Liikluskoonus',holds:2,made:'plastic',loose:true},
  box:{name:'Papkast',holds:1,made:'card',litter:true,loose:true},
  crate:{name:'Puukast',holds:3,made:'wood',loose:true},
  chair:{name:'Kohvikutool',holds:2,made:'plastic',loose:true}
}
for(const [kind,q] of Object.entries(things))q.kg=masses[kind].kg
// B1398: the vehicles in the same terms. Their weight is in mass-rules.js, size is width by length in metres. holds is
// what makes a wreck of one that stood whole; damage (wear, 0 to 3) is the share of it that has been used up.
export const hulls={
  Bolt:{name:'Tõukeratas',holds:6,made:'body',size:[.6,1.3],high:1.2},
  Bike:{name:'Jalgratas',holds:5,made:'body',size:[.6,1.75],high:1.1},
  Cargo:{name:'Kastiratas',holds:7,made:'body',size:[.66,2.55],high:1.12},
  Quad:{name:'ATV',holds:17,made:'body',size:[1.17,2.05],high:1.17},
  Skate:{name:'Rula',holds:3,made:'body',size:[.25,.85],high:.2},
  Solo:{name:'Ühe rattaga laud',holds:5,made:'body',size:[.28,.9],high:.35},
  Moto:{name:'Mootorratas',holds:13,made:'body',size:[.8,2.1],high:1.1},
  Car:{name:'Auto',holds:30,made:'body',size:[1.95,4.5],high:1.45},
  Sport:{name:'Huraa',holds:27,made:'body',size:[1.98,4.5],high:1.17},
  Coupe:{name:'Põrsas',holds:29,made:'body',size:[1.78,4.38],high:1.32},
  Crossover:{name:'Põrsa maastur',holds:60,made:'body',size:[1.9,4.66],high:1.6},
  Estate:{name:'Universaal',holds:35,made:'body',size:[1.86,4.78],high:1.44},
  Wagon:{name:'Kombi',holds:36,made:'body',size:[1.86,4.85],high:1.43}, // B1819: this and the Saloon as saloon.glb is
  Saloon:{name:'Sedaan',holds:30,made:'body',size:[1.86,4.72],high:1.42},
  Pemm:{name:'Pemm',holds:36,made:'body',size:[1.86,4.9],high:1.445}, // B1884
  Laada:{name:'Laada',holds:25,made:'body',size:[1.65,4.36],high:1.445},
  Aiksamm:{name:'Ai-Sammas',holds:12,made:'body',size:[1.5,2.92],high:1.51},
  Aukude:{name:'Autu',holds:38,made:'body',size:[1.86,4.76],high:1.42},
  Toidujota:{name:'Toidujota',holds:44,made:'body',size:[1.88,4.56],high:1.68},
  Tosla:{name:'Teeskla',holds:37,made:'body',size:[1.86,4.72],high:1.415},
  Hiiluks:{name:'Hiirelõks',holds:70,made:'body',size:[1.9,4.98],high:1.8},
  Fantoom:{name:'Fantoomvalu',holds:46,made:'body',size:[1.95,5.2],high:1.65},
  SUV:{name:'Maastur',holds:56,made:'body',size:[1.94,4.82],high:1.765},
  Van:{name:'Kaubik',holds:62,made:'body',size:[2,4.9],high:2},
  // B1396
  Truck:{name:'Kaubaauto',holds:260,made:'body',size:[2.5,8.2],high:3.4},
  Rig:{name:'Rekka',holds:430,made:'body',size:[2.5,6.1],high:3.75},
  Timber:{name:'Metsaveoauto',holds:480,made:'body',size:[2.5,9.3],high:3.6},
  Dozer:{name:'Buldooser',holds:900,made:'body',size:[3.4,5.4],high:3},
  Tank:{name:'Tank',holds:2600,made:'body',size:[3.4,7],high:2.5}, // B1572
  Tractor:{name:'Traktor',holds:420,made:'body',size:[2.1,4],high:2.8} // B1563
}
// What works on what: the share of a blow that each material feels, 0 for nothing at all. A crash is felt in full.
export const takes={
  metal:{fist:0,bullet:.6,blast:1},   // posts: no use hitting them
  tin:{fist:3,bullet:1,blast:1},      // a few kicks tip a bin over
  wood:{fist:3,bullet:1,blast:1.2},
  glass:{fist:8,bullet:6,blast:2},
  plastic:{fist:4,bullet:2,blast:1.5}, // B1200: a cone or a café chair
  card:{fist:6,bullet:3,blast:2},
  body:{fist:0,bullet:2,blast:1}      // thin sheet with an engine behind it
}
// How many kilojoules a blow carries, from the damage it would do to a person.
export const force={fist:.012,bullet:.02,blast:.28}
export const spec=kind=>things[kind]||hulls[kind]
export const felt=(kind,by,damage)=>Math.max(0,damage)*force[by]*takes[spec(kind).made][by]
// Wear added to a vehicle. firm: how well it stands a crash next to the ordinary car, which B920 is measured for:
// a heavier one hits harder, so only strength for its weight counts.
export const worn=(type,by,damage)=>3*felt(type,by,damage)/hulls[type].holds
export const firm=type=>hulls[type].holds/weight(type,vehicles[type])/(hulls.Car.holds/vehicles.Car.mass)
export const wearAfter=(wear,more)=>Math.min(3,Math.round(((wear||0)+more)*100)/100)
export const health=(q,kind=q.kind)=>Math.round(100*(hulls[kind]?1-(q.wear||0)/3:(q.left??things[kind].holds)/things[kind].holds))
// Seconds until the city has put a new one in its place.
export const mended=4*60

// One thing on the street: where it stands, what is drawn of it and what of it is in the way.
export const thing=(kind,x,y,z)=>({kind,x,y,z,meshes:[],parts:[],solids:[],lists:[]})
// Puts it on a tile. drawn: its groups and meshes. solids: posts and slabs (props-rules.js).
export function stand(t,q,drawn,...solids){
  for(const o of drawn)o.traverse(m=>{if(m.isMesh){m.userData.thing=q;q.meshes.push(m)}})
  for(const b of solids){b.thing=q;q.solids.push(b);if(t.props)keep(q,t.props,b)}
  t.things?.push(q)
  return q
}
// An entry of some list of the tile that goes when the thing breaks: its light, the seat on it.
export function keep(q,list,item){list.push(item);q.lists.push([list,item])}
export function clear(q){
  for(const [list,item] of q.lists){
    const i=list.indexOf(item)
    if(i>=0)list.splice(i,1)
    list.version=(list.version||0)+1
  }
}
export function restore(q){
  for(const [list,item] of q.lists){
    if(!list.includes(item))list.push(item)
    list.version=(list.version||0)+1
  }
  delete q.left
}
// Where along a shot [x,y,z,X,Y,Z] (0 to 1) it enters an upright box from height base to b.h, or Infinity.
export function crossing(b,base,[x,y,z,X,Y,Z],pad=.04){
  const local=(u,v)=>[(u-b.x)*b.c-(v-b.z)*b.s,(v-b.z)*b.c+(u-b.x)*b.s],[ax,az]=local(x,z),[bx,bz]=local(X,Z)
  let t0=0,t1=1
  for(const [from,to,min,max] of [[ax,bx,-b.w/2-pad,b.w/2+pad],[az,bz,-b.d/2-pad,b.d/2+pad],[y,Y,base,b.h]]){
    const d=to-from
    if(Math.abs(d)<1e-9){if(from<min||from>max)return Infinity;continue}
    const a=(min-from)/d,c=(max-from)/d
    t0=Math.max(t0,Math.min(a,c));t1=Math.min(t1,Math.max(a,c))
    if(t0>t1)return Infinity
  }
  return t0
}
// The point of the box nearest to x,z: what a fist can reach of it.
export function nearest(b,x,z){
  const dx=x-b.x,dz=z-b.z,u=Math.max(-b.w/2,Math.min(b.w/2,dx*b.c-dz*b.s)),v=Math.max(-b.d/2,Math.min(b.d/2,dz*b.c+dx*b.s))
  return {x:b.x+u*b.c+v*b.s,z:b.z-u*b.s+v*b.c}
}
// B1808: .5 m, as two lights or signs may stand .8 m apart; everybody has the same places, to the centimetre.
export const same=(q,k,x,z)=>q.kind===k&&Math.hypot(q.x-x,q.z-z)<.5

// What is left of the thing after a blow. An engine leaning on it counts too: a lamp post gives in after about
// a second, so a car that has stopped against one is never stuck there.
export const lean=power=>(power||0)*.11
export const hurt=(q,blow)=>q.left=Math.max(0,(q.left??things[q.kind].holds)-Math.max(0,blow))
// The share of its strength that the blows have left of it (mass-rules.js impact), and a crash's kilojoules as a
// blow: a crash that takes all of its strength takes all it holds.
export const whole=q=>(q.left??things[q.kind].holds)/things[q.kind].holds
export const crashBlow=(kind,kj)=>kj*things[kind].holds/masses[kind].strength

const g=9.81
// A number from 0 to 1 that is the same on every player's computer.
export const chance=(x,z,n=0)=>{const s=Math.sin(Math.round(x)*12.9898+Math.round(z)*78.233+n*37.719)*43758.5453;return s-Math.floor(s)}
// The way of one piece through the air. kg is its weight, high and lie how far its middle is above the ground
// when it stands and when it has come to rest, tall whether it has to fall over for that.
export function flight({kg,speed,high,lie,tall,luck=.5}){
  const v=Math.min(30,speed*(.95+.4*luck)*Math.min(1.15,(60/kg)**.15)+.8)
  const u=Math.min(9.5,(.6+speed*.3)*(.75+.5*luck)*Math.min(1.2,(60/kg)**.2))
  const fall=(u+Math.sqrt(u*u+2*g*Math.max(0,high-lie)))/g,u2=u*.3,hop=2*u2/g
  // A slow car pushes it over forwards. A fast one kicks the foot away, so the top comes down towards the car.
  const halves=Math.floor(speed/(tall?13:5)+luck*.7)
  const turn=speed<5?(tall?-.5:0):(tall?.5:0)+halves
  return {v,u,fall,hop,u2,high,lie,turn:turn*Math.PI,time:fall+hop+.5}
}
// out: an object to fill instead of a new one, so a frame of many flying things makes no garbage (B1200).
export function pose(f,t,out={}){
  t=Math.max(0,Math.min(f.time,t))
  const air=Math.min(t,f.fall),second=Math.max(0,Math.min(f.hop,t-f.fall)),drag=Math.max(0,t-f.fall-f.hop)/.5
  const go=f.v*air+f.v*.45*second+f.v*.45*.25*(1-(1-drag)**2)
  const up=t<f.fall?f.high+f.u*t-g*t*t/2:f.lie+f.u2*second-g*second*second/2
  const done=Math.min(1,t/(f.fall+f.hop))
  out.go=go;out.up=Math.max(f.lie*.5,up);out.turn=f.turn*(1-(1-done)**1.35)
  return out
}
