// Passengers ride along in a car, van, motorbike or scooter that another player drives.
// The rules are pure so they can be tested without a browser.
import {validKey,makeKey,driverOf,keep} from './seatkeep-rules.js'

// Seats are [x, z] in metres in the vehicle's frame: +x is the right-hand side,
// +z is towards the back, and the driver sits front left. The front passenger
// comes first, then the rear seats. y and scale fit the seated body under the
// roof; side and back say how far beside or behind the vehicle a passenger steps out.
// Cars, SUVs, estates and vans seat four with the driver, the sports car,
// the motorbike and the scooter two.
// The scooter's pillion stands on the deck behind the rider; everyone else sits.
export const layouts={
  Car:{seats:[[.42,-.05],[-.42,.85],[.42,.85]],y:-.18,scale:.8,side:1.5,back:2.75},
  Van:{seats:[[.52,-1.1],[0,-1.1],[.52,-.25]],y:.03,scale:.9,side:1.55,back:2.95},
  Truck:{seats:[[.6,-3.05]],y:.95,scale:.95,side:1.9,back:4.7},
  Rig:{seats:[[.6,-2]],y:1.1,scale:.95,side:1.9,back:3.6},
  Timber:{seats:[[.6,-3.6]],y:1.1,scale:.95,side:1.9,back:5.2},
  Dozer:{seats:[[.42,.5]],y:1.05,scale:.9,side:2.3,back:3.2},
  Tank:{seats:[[.45,.6]],y:1.45,scale:.9,side:2.4,back:4}, // B1572
  Tractor:{seats:[],y:1.1,scale:.9,side:1.8,back:2.8}, // B1563: one seat in the cab
  Moto:{seats:[[0,.45]],y:.02,scale:1,side:1,back:1.4},
  // B1393: on the carrier of a bicycle; nobody fits on a board.
  Bike:{seats:[[0,.56]],y:-.03,scale:1,side:1,back:1.3},
  // B1448: in the box of a cargo bike; behind the driver of a quad.
  Cargo:{seats:[[0,-.58]],y:0,scale:.92,side:1,back:1.7},
  Quad:{seats:[[0,.62]],y:-.02,scale:1,side:1.1,back:1.6},
  Skate:{seats:[],y:0,scale:1,side:1,back:1},
  Solo:{seats:[],y:0,scale:1,side:1,back:1},
  Bolt:{seats:[[0,.38]],y:.23,scale:1,side:.9,back:1.1,pose:'Bolt'},
  // The traffic's car types: SUVs and estates seat four like the car; the low
  // sports car is a two-seater with one passenger beside the driver.
  SUV:{seats:[[.44,-.05],[-.44,.85],[.44,.85]],y:.08,scale:.85,side:1.55,back:2.9},
  Estate:{seats:[[.42,-.05],[-.42,.85],[.42,.85]],y:-.14,scale:.8,side:1.5,back:2.85},
  Wagon:{seats:[[.42,-.05],[-.42,.85],[.42,.85]],y:-.18,scale:.8,side:1.5,back:2.85},
  Saloon:{seats:[[.42,-.05],[-.42,.85],[.42,.85]],y:-.18,scale:.8,side:1.48,back:2.75},
  Pemm:{seats:[[.42,0],[-.42,.85],[.42,.85]],y:-.18,scale:.8,side:1.5,back:2.85}, // B1884
  Laada:{seats:[[.37,-.02],[-.37,.72],[.37,.72]],y:-.13,scale:.78,side:1.4,back:2.55},
  Aiksamm:{seats:[[.33,.12]],y:-.1,scale:.78,side:1.35,back:2},
  Aukude:{seats:[[.42,-.02],[-.42,.85],[.42,.85]],y:-.18,scale:.8,side:1.5,back:2.85},
  Toidujota:{seats:[[.43,-.12],[-.43,.75],[.43,.75]],y:.02,scale:.83,side:1.52,back:2.8},
  Tosla:{seats:[[.42,-.12],[-.42,.72],[.42,.72]],y:-.19,scale:.79,side:1.5,back:2.8},
  Sport:{seats:[[.4,-.02]],y:-.4,scale:.72,side:1.5,back:2.75}, // B1884: the cabin of the wedge sits low and ahead of the engine
  Hiiluks:{seats:[[.43,-.2],[-.43,.52],[.43,.52]],y:.12,scale:.84,side:1.55,back:3},
  Fantoom:{seats:[[.44,-.1],[-.44,.8],[.44,.8]],y:-.09,scale:.83,side:1.58,back:3.1},
  Coupe:{seats:[[.36,.14]],y:-.27,scale:.75,side:1.5,back:2.75},
  Crossover:{seats:[[.44,-.05],[-.44,.85],[.44,.85]],y:-.04,scale:.83,side:1.55,back:2.95}
}
export const capacity=type=>typeof type==='string'&&Object.hasOwn(layouts,type)?layouts[type].seats.length:0 // B1363: the type may come from the wire
// Nobody boards a vehicle that moves faster than a walk, in metres per second.
export const walkPace=2.5
const reach=type=>layouts[type].back<2?2.55:Math.max(3,layouts[type].back+.2)

// The broadcast seat field is {with: driver id, at: seat number from 1, key: the driver's ride key}.
// Anything else, including a missing field from an older client, means on foot. The key (B1604,
// seatkeep-rules.js) is optional: it finds the driver again after a reconnect has changed every id.
export function seatOf(q){
  const s=q?.seat
  if(!(s&&Number.isSafeInteger(s.with)&&s.with>0&&Number.isSafeInteger(s.at)&&s.at>=1&&s.at<=3))return null
  const key=validKey(s.key)
  const out=key?{with:s.with,at:s.at,key}:{with:s.with,at:s.at}
  if(s.roll===true)out.roll=true // B1809: in the car its driver jumped out of, which rolls on
  return out
}
// The vehicle a player is in, named by its driver's id, or 0 on foot.
export const crew=(q,id)=>seatOf(q)?.with||(q?.ride?id:0)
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
// The nearest player who drives slowly enough, close enough, with a free seat.
export function offer(players,me,p){
  let best=null
  for(const q of players){
    if(q.id===me||!capacity(q.ride)||seatOf(q)||q.wear===3||q.room!==p.room||Math.abs(q.speed||0)>walkPace)continue
    const d=Math.hypot(q.x-p.x,q.z-p.z)
    if(d>reach(q.ride)||Math.abs(q.y-p.y)>1.5||best&&d>=best.d)continue
    const at=choose(players,me,q.id,q.ride),key=validKey(q.rideKey)
    if(at)best={with:q.id,at,type:q.ride,d,...key&&{key}}
  }
  return best
}
// Why a passenger has to get out, or '' while the ride goes on.
// B1809: rolls: this passenger sits in the car the driver jumped out of; it carries them until it has come to rest.
export function riding(driver,type,now,rolls=false){
  if(!driver||driver.room!=='city')return 'gone'
  if(rolls||!driver.ride&&driver.roll)return driver.roll?.type===type?driver.roll.wear===3?'wreck':'':'out'
  if(driver.ride===type&&driver.wear!==3)return ''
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
  const v=seatPose(poseOf(car),type,n),L=layouts[type]
  const pitch=car.rotation.x||0
  o.position.set(v.x,v.y-L.seats[n-1][1]*Math.sin(pitch),v.z)
  o.rotation.set(pitch,v.a,car.bike?.rotation.z||0,'YXZ')
  if(!o.body)return
  // Relative to the body's own scale (people are 1.8 m), so a seat never resizes the person.
  const base=o.body.userData.base??=o.body.scale.clone()
  o.body.position.y=L.y;o.body.scale.copy(base).multiplyScalar(L.scale)
  o.body.userData.animate(t,false,L.pose||'Moto')
  if(L.pose)behind?.(o.body,car.body,type,L.seats[n-1]) // B1765: scooter-pose.js
}

// The local passenger: boarding, following the driver's vehicle, getting out,
// and the driver's notices when someone gets in or out.
// players: everyone online in every room (net.players), so a driver who went through a door is told
// apart from one whose connection dropped. B1604: across a reconnect (a server restart renumbers every
// connection) the passenger stays seated where the vehicle was and finds the driver again by ride key;
// a driver who is not back within the grace leaves them standing beside that spot, never thrown.
// B1809: rolled(id): what is drawn of the car that player jumped out of; jump(v,at): a passenger gets out of one that moves.
export function passengers({p,net,others,players=others,actors,blocked,toast,name,reset,rolled=()=>null,jump=()=>false}){
  let aboard=[],link=net.id,hush=0,lost=0,boardedOn=net.id,who='',last=null
  // The key this tab's vehicles go by while it drives (sent with the position, see server/msg/position.mjs).
  p.rideKey??=makeKey()
  const online=()=>net.online!==false
  // B1809: once the car its driver jumped out of stands, that player has no ride key any more: found by the id then.
  const driver=()=>p.seat&&(driverOf(p.seat,players(),net.id,net.id===boardedOn)||
    p.seat.roll&&net.id===boardedOn&&players().find(q=>q.id===p.seat.with)||null)
  const carOf=s=>s.with?s.roll?rolled(s.with):actors.get(s.with):null
  function out(crash=false,msg=''){
    const s=p.seat
    if(!s)return
    // The vehicle as drawn, else where it last was: a driver who vanished took the actor along.
    const car=carOf(s),v=car?poseOf(car):last||p
    const spot=exits(v,s.type,s.at).find(([x,z])=>!blocked(x,z,v.y))
    if(spot){p.x=spot[0];p.z=spot[1]}
    if(!car&&last)p.y=v.y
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
      const speed=s?.roll?d?.roll?.v:d?.speed
      if(car&&jump({...poseOf(car),speed:speed||0},s)){last=null;lost=0;return}
      out()
    },
    offer:()=>offer(others(),net.id,p),
    board(lift){
      p.seat={with:lift.with,at:lift.at,type:lift.type,...validKey(lift.key)&&{key:lift.key}}
      boardedOn=net.id;who=name(lift.with);last=null;lost=0
      p.moving=false;reset();net.update()
    },
    // A passenger hears the engine of the vehicle they sit in.
    heard(){const d=driver();return d&&!p.seat.roll?{...p,ride:p.seat.type,speed:d.speed||0,wear:d.wear||0,moving:false}:p},
    // The line under the map while seated.
    label:()=>p.seat?(p.seat.with?'Riding with ':'Waiting for ')+who:'',
    // Once a frame, after the actors moved: follow the vehicle or get out.
    update(){
      const list=others(),now=net.now()
      if(online()){
        // After a reconnect every id is new: no notices while the crew finds its seats again.
        if(net.id!==link){link=net.id;hush=now+15000}
        const ids=p.ride?list.filter(q=>seatOf(q)?.with===net.id).map(q=>q.id):[]
        if(now>=hush){
          for(const id of ids)if(!aboard.includes(id))toast(name(id)+' got in')
          for(const id of aboard)if(p.ride&&!ids.includes(id))toast(name(id)+' got out')
        }
        aboard=ids
      }
      const s=p.seat
      if(!s)return
      const d=driver(),k=keep({found:!!d,online:online(),lost,now})
      lost=k.lost
      if(k.act!=='ride'){
        // Nobody's seat on the wire until the driver is found again: an old id may now be someone else.
        s.with=0
        return k.act==='gone'?out(false,who+' left'):undefined
      }
      s.with=d.id;who=name(d.id)
      if(!d.ride&&d.roll?.type===s.type)s.roll=true
      const why=riding(d,s.type,now,s.roll)
      if(why)return out(why==='crash',why==='gone'?who+' left':why==='wreck'?'Wrecked · everyone out':why==='crash'?'Thrown off':who+' got out')
      const at=choose(list,net.id,s.with,s.type,s.at)
      if(!at)return out(false,'No free seat')
      s.at=at
      const car=carOf(s)
      if(car){last=poseOf(car);Object.assign(p,seatPose(last,s.type,s.at))}
    }
  }
}
