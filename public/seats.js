// Passengers ride along in a car, van, motorbike or scooter that another player drives.
// The rules are pure so they can be tested without a browser.
import {table} from './car-types.js'
import {validKey,makeKey,driverOf,keep,grace} from './seatkeep-rules.js'
import {boats} from './boat-rules.js' // B2079
import {AT,boat} from './sidecar-rules.js'
import {fromHull} from './own-place-rules.js'

// Seats are [x, z] in metres in the vehicle's frame: +x is the right-hand side,
// +z is towards the back, and the driver sits front left. The front passenger
// comes first, then the rear seats. y and scale fit the seated body under the
// roof; side and back say how far beside or behind the vehicle a passenger steps out.
// Cars, SUVs, estates and vans seat four with the driver, the people carrier Turist seven (B2188), the sports car,
// the motorbike and the scooter two.
// The scooter's pillion stands on the deck behind the rider; everyone else sits.
export const layouts={
  Van:{seats:[[.52,-1.1],[0,-1.1],[.52,-.25]],y:.03,scale:.9,side:1.55,back:2.95},
  Truck:{seats:[[.6,-3.05]],y:.95,scale:.95,side:1.9,back:4.7},
  Rig:{seats:[[.6,-2]],y:1.1,scale:.95,side:1.9,back:3.6},
  Timber:{seats:[[.6,-3.6]],y:1.1,scale:.95,side:1.9,back:5.2},
  BinLorry:{seats:[[.6,-3.05],[-.98,4.5,1,.6],[.98,4.5,1,.6]],y:.95,scale:.95,side:1.9,back:5.1}, // B2107: two stand on the steps at the back
  // B2443: who rides along in a bus: on the first seats behind the cab. They get out by the front door.
  Bus:{seats:[[.72,-2.6],[-.72,-1.4],[.72,-.2]],y:.35,scale:1,side:1.95,back:6.6},Troll:{seats:[[.72,-2.6],[-.72,-1.4],[.72,-.2]],y:.35,scale:1,side:1.95,back:6.6},
  Dozer:{seats:[[.42,.5]],y:1.05,scale:.9,side:2.3,back:3.2},
  Tank:{seats:[[.45,.6]],y:1.45,scale:.9,side:2.4,back:4}, // B1572
  Tractor:{seats:[],y:1.1,scale:.9,side:1.8,back:2.8}, // B1563: one seat in the cab
  Moto:{seats:[[0,.45]],y:.02,scale:1,side:1,back:1.4},
  // B1393: on the carrier of a bicycle; nobody fits on a board.
  Bike:{seats:[[0,.56]],y:-.03,scale:1,side:1,back:1.3},
  // B1448: in the box of a cargo bike; behind the driver of a quad.
  Cargo:{seats:[[0,-.58]],y:0,scale:.92,side:1,back:1.7},
  Quad:{seats:[[0,.62]],y:-.02,scale:1,side:1.1,back:1.6},
  Sidecar:{seats:[[boat.x,boat.z],[AT,.54]],y:0,scale:1,side:1.5,back:1.9}, // B2276: in the boat; behind the rider (sidecar-rules.js, cycle.js poses them)
  Skate:{seats:[],y:0,scale:1,side:1,back:1},
  Solo:{seats:[],y:0,scale:1,side:1,back:1},
  Bolt:{seats:[[0,.38]],y:.23,scale:1,side:.9,back:1.1,pose:'Bolt'},
  // B2079: the helicopters and the boats. A seat's third and fourth number: 1 when one stands there, and its own height.
  // pilot: where the one who flies it sits.
  kiil:{seats:[[.34,-.7],[-.32,.25],[.32,.25]],pilot:[-.34,-.7],y:.5,scale:.84,side:3.2,back:4.6,craft:'heli'},
  saask:{seats:[[.3,-.5]],pilot:[-.3,-.5],y:.45,scale:.9,side:3,back:4,craft:'heli'},
  kiil5:{seats:[[.45,-1.1],[-.45,.4],[.45,.4]],pilot:[-.45,-1.1],y:.45,scale:.95,side:3.2,back:5,craft:'heli'},
  kotkas:{seats:[[.5,-1.8],[-.55,-.4],[.55,-.4],[-.55,.9],[.55,.9]],pilot:[-.5,-1.8],y:.5,scale:1,side:3.4,back:5.6,craft:'heli'},
  rib:{seats:[[0,.95,0,-.2],[-.45,1.5,1,0],[.45,1.5,1,0]],y:0,scale:1,side:2,back:3.3,craft:'boat'},
  kala:{seats:[[-.75,-.9,1],[.75,-.9,1],[-.55,-2.3,1]],y:0,scale:1,side:2.2,back:4.4,craft:'boat'},
  jaht:{seats:[[-.6,1.6,1],[.6,1.6,1],[0,3.4,1]],y:0,scale:1,side:2.1,back:5.4,craft:'boat'},
  purje:{seats:[[-.8,1.5,1],[.8,1.5,1],[0,2.6,1]],y:0,scale:1,side:2.2,back:4.9,craft:'boat'},
  kaater:{seats:[[.52,.85],[-.52,.85],[0,2.4],[-.62,2.4],[.62,2.4]],y:-.15,scale:1,side:2.1,back:4.6,craft:'boat'},
  // B2092: the submarines: at the surface the crew stands on the deck behind the tower, below they are inside (sub.js).
  vaatleja:{seats:[[.3,1,1,1.7],[-.3,1.7,1,1.7]],y:0,scale:1,side:2.6,back:7.5,craft:'boat'},
  aknalaev:{seats:[[.35,2,1,1.98],[-.35,2.7,1,1.98],[.35,3.4,1,1.98]],y:0,scale:1,side:2.9,back:9.2,craft:'boat'},
  kuldkala:{seats:[[.4,3,1,2.25],[-.4,3.8,1,2.25],[.4,4.6,1,2.25]],y:0,scale:1,side:3.2,back:10.7,craft:'boat'},
  // B2127: the cars, car-types.js: they seat four with the driver, a low sports car two.
  ...table(c=>c.seats)
}
export const capacity=type=>typeof type==='string'&&Object.hasOwn(layouts,type)?layouts[type].seats.length:0 // B1363: the type may come from the wire
// B2079: what a player drives, flies or sails that others may ride in, as layouts names it, or ''. The snapshot's heli.t
// names one of one's own; without it the Kiil K-2.
export const vehicleOf=q=>q?.ride||(q?.boat&&Object.hasOwn(layouts,q.boat)?q.boat:q?.heli&&!q.heli.k?layouts[q.heli.t]?.craft?q.heli.t:'kiil':'')||''
export const craftOf=type=>typeof type==='string'&&Object.hasOwn(layouts,type)&&layouts[type].craft||''
export const mostSeats=6
// Nobody boards a vehicle that moves faster than a walk, in metres per second.
export const walkPace=2.5
const reach=type=>type==='BinLorry'?6.4:layouts[type].back<2?2.55:Math.max(3,layouts[type].back+.2)

// The broadcast seat field is {with: driver id, at: seat number from 1, key: the driver's ride key}.
// Anything else, including a missing field from an older client, means on foot. The key (B1604,
// seatkeep-rules.js) is optional: it finds the driver again after a reconnect has changed every id.
export function seatOf(q){
  const s=q?.seat
  if(!(s&&Number.isSafeInteger(s.with)&&s.with>0&&Number.isSafeInteger(s.at)&&s.at>=1&&s.at<=mostSeats))return null
  const key=validKey(s.key)
  const out=key?{with:s.with,at:s.at,key}:{with:s.with,at:s.at}
  if(s.roll===true)out.roll=true // B1809: in the car its driver jumped out of, which rolls on
  return out
}
// The vehicle a player is in, named by its driver's id, or 0 on foot.
export const crew=(q,id)=>seatOf(q)?.with||(vehicleOf(q)?id:0)
// Whether q shares a vehicle with the local player p, so neither can shoot or run over the other.
export const together=(q,p,me)=>{const k=crew(p,me);return !!k&&crew(q,q.id)===k}

// Seats are first come, first served, decided from the broadcast player states
// that every client receives in the same order. A passenger keeps a seat unless
// a player with a lower id claims it too; then they take the lowest seat nobody
// else claims, or 0 when the vehicle is full.
export function choose(players,me,driver,type,current=0){
  const claims=players.filter(q=>q.id!==me&&seatOf(q)?.with===driver).map(q=>[q.id,seatOf(q).at])
  // B905: the driver's hitchhiker holds a seat ahead of every player.
  const h=players.find(q=>q.id===driver)?.hitch?.at
  if(Number.isSafeInteger(h))claims.push([0,h])
  if(current>=1&&current<=capacity(type)&&!claims.some(([id,at])=>at===current&&id<me))return current
  // B1953: the driver's co-driver keeps the front seat while another is free, and leaves it to a player who has no other.
  if(players.find(q=>q.id===driver)?.nav)for(let n=2;n<=capacity(type);n++)if(!claims.some(([,at])=>at===n))return n
  for(let n=1;n<=capacity(type);n++)if(!claims.some(([,at])=>at===n))return n
  return 0
}
// B2107: who comes to the back of a bin lorry stands on the free step at that side; 0 for anybody else.
export function stepOf(players,me,q,type,p){
  if(type!=='BinLorry')return 0
  const dx=p.x-q.x,dz=p.z-q.z,c=Math.cos(q.a),s=Math.sin(q.a);if(dx*s+dz*c<2.4)return 0
  const n=dx*c-dz*s<0?2:3;for(const k of [n,5-n])if(!players.some(o=>o.id!==me&&seatOf(o)?.with===q.id&&seatOf(o).at===k))return k
  return 0
}
// The nearest player who drives slowly enough, close enough, with a free seat.
// B2079: pace(q): how fast a helicopter or a boat goes, which its snapshot does not say.
// B2344: free(q): false when nobody is let in beside q (a test flight).
export function offer(players,me,p,pace=()=>0,free=()=>true){
  let best=null
  for(const q of players){
    const type=vehicleOf(q),craft=craftOf(type)
    if(q.id===me||!capacity(type)||seatOf(q)||q.wear===3||q.room!==p.room||!free(q)||Math.abs(craft?pace(q):q.speed||0)>walkPace)continue
    // A boat is boarded over its side: from a quay above it, the shore, or out of the water.
    const d=craft==='boat'?fromHull({type,x:q.x,z:q.z,a:q.a},p.x,p.z)+1:Math.hypot(q.x-p.x,q.z-p.z)
    if(d>(craft==='boat'?4.6:craft?5:reach(type))||Math.abs(q.y-p.y)>(craft==='boat'?3:1.5)||best&&d>=best.d)continue
    const at=stepOf(players,me,q,type,p)||choose(players,me,q.id,type),key=validKey(q.rideKey)
    if(at)best={with:q.id,at,type,d,...key&&{key}}
  }
  return best
}
// Why a passenger has to get out, or '' while the ride goes on.
// B1809: rolls: this passenger sits in the car the driver jumped out of; it carries them until it has come to rest.
export function riding(driver,type,now,rolls=false){
  if(!driver||driver.room!=='city')return 'gone'
  if(rolls||!driver.ride&&driver.roll)return driver.roll?.type===type?driver.roll.wear===3?'wreck':'':'out'
  if(vehicleOf(driver)===type&&driver.wear!==3)return ''
  return driver.wear===3?'wreck':Number.isFinite(driver.fall)&&now-driver.fall<1650?'crash':'out'
}
// A seat in world coordinates for a vehicle pose {x, y, z, a}.
export function seatPose(v,type,n){
  const [x,z]=layouts[type].seats[n-1],c=Math.cos(v.a),s=Math.sin(v.a)
  return {x:v.x+x*c+z*s,y:v.y,z:v.z-x*s+z*c,a:v.a}
}
// Where a passenger may step out, best first: beside the seat on its own side
// (the right for a middle seat), the other side, then behind the vehicle.
export function exits(v,type,n){
  const L=layouts[type],[x,z]=L.seats[n-1],side=x<0?-1:1,c=Math.cos(v.a),s=Math.sin(v.a)
  return [[side*L.side,z],[-side*L.side,z],[0,L.back]].map(([x,z])=>[v.x+x*c+z*s,v.z-x*s+z*c])
}
export const poseOf=o=>({x:o.position.x,y:o.position.y,z:o.position.z,a:o.rotation.y})

// B1765: what poses the one who stands behind the rider of a scooter (sync.js sets it: this file has no three.js).
let behind=null
export const setBehind=f=>{behind=f}
// Draw a passenger's actor in its seat of the driver's actor, so it moves with
// the interpolated vehicle on every client instead of with a second stream.
export function sit(o,car,type,n,t){
  if(!o||!car||!(n<=capacity(type)))return
  const v=seatPose(poseOf(car),type,n),L=layouts[type],[,,stands,high]=L.seats[n-1]
  const pitch=car.rotation.x||0
  o.position.set(v.x,v.y-L.seats[n-1][1]*Math.sin(pitch),v.z)
  o.rotation.set(pitch,v.a,car.bike?.rotation.z||0,'YXZ')
  if(L.craft){ // B2079: it rocks with the boat; B2332: which is turned whole (boats.js), its height with it
    const roll=car.rotation.z||0,[x,z]=L.seats[n-1]
    o.position.y=v.y+(car.boat?.position.y||0)-z*Math.sin(pitch)+x*Math.sin(roll);o.rotation.z=roll
  }
  if(!o.body)return
  // Relative to the body's own scale (people are 1.8 m), so a seat never resizes the person.
  const base=o.body.userData.base??=o.body.scale.clone()
  o.body.position.y=high??L.y;o.body.scale.copy(base).multiplyScalar(L.scale)
  o.body.userData.animate(t,false,stands?'':L.pose||'Moto')
  if(L.pose)behind?.(o.body,car.body,type,L.seats[n-1]) // B1765: scooter-pose.js
}

// The local passenger: boarding, following the driver's vehicle, getting out,
// and the driver's notices when someone gets in or out.
// players: everyone online in every room (net.players), so a driver who went through a door is told
// apart from one whose connection dropped. B1604: across a reconnect (a server restart renumbers every
// connection) the passenger stays seated where the vehicle was and finds the driver again by ride key;
// a driver who is not back within the grace leaves them standing beside that spot, never thrown.
// B1809: rolled(id): what is drawn of the car that player jumped out of; jump(v,at): a passenger gets out of one that moves.
export function passengers({p,net,others,players=others,actors,blocked,toast,name,reset,rolled=()=>null,jump=()=>false,alight=()=>null,may=()=>'',free}){
  let aboard=[],link=net.id,hush=0,lost=0,boardedOn=net.id,who='',last=null
  // B2079: how fast the helicopters and boats round here go, from where they are drawn: {x,z,t,v} by player.
  const seen=new Map()
  const pace=q=>{
    const o=actors.get(q.id)?.position||q,t=performance.now(),was=seen.get(q.id)
    if(!was||t-was.t>1500){seen.set(q.id,{x:o.x,z:o.z,t,v:was?was.v:9});return seen.get(q.id).v}
    if(t-was.t>250)seen.set(q.id,{x:o.x,z:o.z,t,v:Math.hypot(o.x-was.x,o.z-was.z)/(t-was.t)*1000})
    return seen.get(q.id).v
  }
  // The key this tab's vehicles go by while it drives (sent with the position, see server/msg/position.mjs).
  p.rideKey??=makeKey()
  const online=()=>net.online!==false
  // B1809: once the car its driver jumped out of stands, that player has no ride key any more: found by the id then.
  // B2079: so is one who got out, crashed or sank: they no longer send the key, and the ride is over at once, not after the wait.
  const driver=()=>p.seat&&(driverOf(p.seat,players(),net.id,net.id===boardedOn)||
    p.seat.with&&net.id===boardedOn&&players().find(q=>q.id===p.seat.with)||null)
  const carOf=s=>s.with?s.roll?rolled(s.with):actors.get(s.with):null
  function out(crash=false,msg=''){
    const s=p.seat
    if(!s)return
    // The vehicle as drawn, else where it last was: a driver who vanished took the actor along.
    const car=carOf(s),v=car?poseOf(car):last||p
    // B2079: out of a helicopter or a boat: onto the ground, the quay or the shore beside it, or into the water; never into the air.
    const safe=craftOf(s.type)&&alight(s.type,v,s)
    const spot=safe?null:exits(v,s.type,s.at).find(([x,z])=>!blocked(x,z,v.y))
    if(spot){p.x=spot[0];p.z=spot[1]}
    if(!car&&last)p.y=v.y
    if(safe){p.x=safe.x;p.y=safe.y;p.z=safe.z}
    p.a=v.a;p.seat=undefined;last=null;lost=0;reset()
    if(crash)p.fall=net.now()
    if(msg)toast(msg)
    net.update()
  }
  return {
    out,
    // B1809: the passenger's own wish (E): from a moving car it is a jump, like the driver's (rollaway.js).
    leave(){
      const s=p.seat,d=s&&driver(),car=s&&carOf(s)
      if(s&&craftOf(s.type)){if(!car||!may(s.type,poseOf(car)))out();return}
      const speed=s?.roll?d?.roll?.v:d?.speed
      if(car&&jump({...poseOf(car),speed:speed||0},s)){last=null;lost=0;return}
      out()
    },
    offer:()=>offer(others(),net.id,p,pace,free),
    // B2079: why one cannot get out now ('' when one can): high in a helicopter.
    held(){const s=p.seat,car=s&&craftOf(s.type)&&carOf(s);return car?may(s.type,poseOf(car)):''},
    board(lift){
      p.seat={with:lift.with,at:lift.at,type:lift.type,...validKey(lift.key)&&{key:lift.key}}
      boardedOn=net.id;who=name(lift.with);last=null;lost=0
      p.moving=false;p.swimming=false;reset();net.update()
    },
    // A passenger hears the engine of the vehicle they sit in.
    heard(){const d=driver();return d&&!p.seat.roll&&!craftOf(p.seat.type)?{...p,ride:p.seat.type,speed:d.speed||0,wear:d.wear||0,moving:false}:p},
    // The line under the map while seated.
    label:()=>p.seat?(p.seat.with?'Naudi sõitu · juhib ':'Oota juhti: ')+who:'',
    // Once a frame, after the actors moved: follow the vehicle or get out.
    update(){
      const list=others(),now=net.now()
      if(online()){
        // After a reconnect every id is new: no notices while the crew finds its seats again.
        if(net.id!==link){link=net.id;hush=now+15000}
        const mine=vehicleOf(p),est=craftOf(mine),ids=mine?list.filter(q=>seatOf(q)?.with===net.id).map(q=>q.id):[]
        if(now>=hush){
          for(const id of ids)if(!aboard.includes(id))toast(name(id)+(est?' tuli kaasa':' tuli kaasa'))
          for(const id of aboard)if(mine&&!ids.includes(id))toast(name(id)+(est?' läks maha':' läks maha'))
        }
        aboard=ids
      }
      const s=p.seat
      if(!s)return
      const d=driver(),k=keep({found:!!d,online:online(),lost,now,limit:craftOf(s.type)?5000:grace})
      lost=k.lost
      if(k.act!=='ride'){
        // Nobody's seat on the wire until the driver is found again: an old id may now be someone else.
        s.with=0
        return k.act==='gone'?out(false,who+(craftOf(s.type)?' läks ära':' läks ära')):undefined
      }
      s.with=d.id;who=name(d.id)
      if(!d.ride&&d.roll?.type===s.type)s.roll=true
      const why=riding(d,s.type,now,s.roll)
      if(why&&craftOf(s.type))return out(why==='crash'&&craftOf(s.type)==='heli',why==='gone'?who+' läks ära':why==='out'?who+' läks maha':'Sõiduk purunes')
      if(why)return out(why==='crash',why==='gone'?who+' läks ära':why==='wreck'?'Auto on romu · kõik välja':why==='crash'?'Kukkusid maha':who+' läks maha')
      const at=choose(list,net.id,s.with,s.type,s.at)
      if(!at)return out(false,craftOf(s.type)?'Kohta pole':'Vaba kohta pole')
      s.at=at
      const car=carOf(s)
      if(car){last=poseOf(car);Object.assign(p,seatPose(last,s.type,s.at))}
    }
  }
}
