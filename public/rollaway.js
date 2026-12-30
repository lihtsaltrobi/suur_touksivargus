// B1809: getting out of a car on the move. Above 15 km/h (rollaway-rules.js) E is a jump: the player keeps the car's
// speed, falls out on the side of their door, rolls and slides along the road, is hurt by the speed and gets up. The car
// rolls on without a driver, nobody steering or braking, meets things and people like any car, and when it has come to
// rest it is an ordinary empty car. A passenger can jump too, and those who stay in ride along to the end.
//
// The page of who jumped moves the car (physics.js drive(), as it did while they drove) and tells it with its own
// position (p.roll, about 16 times a second); the others draw it at the time they draw that player (interp.js), carrying
// on from where they saw the car drive. The room state's entry keeps its owner until the car stands, so nobody sees a
// second one or gets into it while it rolls. If the page goes away first, the server leaves the car where it was.
import {G,onFrame,onSetup,testApi,p,w,net,town,distance,floor,everybody,seldom} from './game.js'
import {dispose} from './art.js'
import {inside} from './city.js'
import {drive} from './physics.js'
import {vehicles,roadPitch,offRoad} from './motion.js'
import {roadRoll} from './ground-contact-rules.js'
import {hulls} from './thing-rules.js'
import {layouts} from './seats.js'
import {nearby} from './shoulder.js'
import {onGetOut} from './dismount.js'
import {deckOf} from './ferry-rules.js'
import {damage} from './wounds.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {knock} from './things.js'
import {rammed} from './fuel.js'
import {fuelBlast} from './weapons-play.js'
import {track,alongside} from './interp.js'
import {tracks} from './sync.js'
import {entryOf,unseat,bodyOf,around,standingRides,reporting,struck,battered,bump,shove,vehicleSolids,footingAt} from './rides.js'
import {stony} from './surface.js'
import {jumps,jumpHurt,slideOf,going,slideWay,lieSide,door,slideTo,pack} from './rollaway-rules.js'

// How long a car rolls at most before its brakes are on (a long way downhill), and how long it has to stand.
const longest=45,stood=.5
let car=null // the car rolling on without this player: what physics.js drives, by the names p has
const jumped={count:0,last:null}

// Whether a body fits at x,z beside a car that stands at height y: no wall, thing or other vehicle, no edge to fall off.
function clear(y,own){
  const near=nearby(G.walls,p.x,p.z,45),things=(G.props||[]).filter(b=>Math.abs(b.x-p.x)<45&&Math.abs(b.z-p.z)<45),cars=vehicleSolids().filter(b=>b.ref!==own)
  const high=b=>b.h>y+.3&&!(b.base>y+1.8)
  return {
    free(x,z){
      if(near.some(b=>high(b)&&inside(b,x,z,.32))||things.some(b=>high(b)&&inside(b,x,z,.25))||cars.some(b=>high(b)&&inside(b,x,z,.32)))return false
      const h=floor(x,z,y+.3)
      return Math.abs(h-y)<Math.max(.6,Math.hypot(x-p.x,z-p.z)*.35)&&!town.water(x,z)
    }
  }
}
// The player leaves the vehicle v {x,y,z,a,speed,side} by the door d of rollaway-rules.js door() and goes down.
function throwOut(v,d,own){
  const {speed,way}=going(v),{free}=clear(v.y,own)
  const out=door(v,d,free),dir=out.dir
  p.x=out.x;p.z=out.z;p.y=floor(p.x,p.z,v.y+.3)+.09;p.a=v.a
  G.vy=G.air=G.kick=0;G.grounded=true;G.wall=null
  // A little away from the car, or along it where a wall is in that way.
  const run=slideOf(speed),side=dir?lieSide(way,v.a,dir):0
  let a=dir?slideWay(way,v.a,dir):way,to=slideTo(p,a,run.distance,side,free)
  if(dir&&to.distance<run.distance*.8){const by=slideTo(p,way,run.distance,side,free);if(by.distance>to.distance){to=by;a=way}}
  p.fall=net.now();p.fallAngle=a;p.bail=[Math.round(speed*10)/10,to.side]
  // It leaves at the speed of the car either way; a wall ends it sooner.
  G.push=to.distance>.05?{angle:a,at:p.fall,duration:Math.max(.1,run.duration*to.distance/run.distance),distance:to.distance,used:0}:null
  jumped.count++;jumped.last={speed,way,door:dir,side:to.side,slide:to.distance,want:run.distance,x:p.x,y:p.y,z:p.z,a:v.a,hurt:jumpHurt(speed),health:w.stats?.health}
  sound.thud(Math.min(6,1+speed*.2))
  net.update()
  damage(jumpHurt(speed),null,'Kukkumine')
}
// E at the wheel (dismount.js getOut): true when it was a jump, false leaves it to the ordinary way out.
function leap(){
  const type=p.ride,{speed}=going(p)
  if(type&&G.grounded===false)return true // B1996: not in the middle of a flight
  if(w.game||p.room!=='city'||!jumps(type,speed)||!(p.wear<3||!p.wear)||p.tow||p.dead>0)return false
  if(!net.online){toast('Praegu ei saa väljuda · proovi uuesti');return true}
  if(car)park(car) // one at a time: the one before stops where it is
  const v=entryOf(),pose={x:p.x,y:p.y,z:p.z,a:p.a,speed:p.speed,side:p.side||0}
  const {id,taxi,police,mupo,turbo}=v
  car={...pose,id,ride:type,yaw:p.yaw||0,steer:p.steer||0,gear:p.gear,color:p.color,wear:p.wear||0,crush:p.crush,glass:p.glass||0,lamps:p.lamps||0,
    tyres:p.tyres||0,dirt:p.dirt||0,taxi,police,mupo,turbo,vy:0,since:G.elapsed,still:0,by:net.id}
  // Still this player's, where it is now: what is left of it if everything ends here.
  net.change({['ride:'+id]:{...v,owner:net.id}},null,()=>{})
  unseat()
  p.roll=pack(car);rolling()
  throwOut(pose,{dir:-1,off:Math.max(1.5,hulls[type].size[0]/2+.6),back:hulls[type].size[1]/2+.9,edge:hulls[type].size[0]/2+.35},'ride:'+id)
  return true
}
onGetOut(leap)
// A passenger's E (seats.js leave): v the car as drawn with its speed, s the seat.
export function seatJump(v,s){
  if(w.game||p.room!=='city'||!jumps(s.type,v.speed)||p.dead>0)return false
  const L=layouts[s.type],[x,z]=L.seats[s.at-1],with_=s.with
  const own=s.roll?'ride:'+G.rolled.get(with_)?.r.id:'player:'+with_
  p.seat=undefined;G.vehicleLook=0
  throwOut(v,{dir:x<0?-1:1,off:Math.max(1.5,L.side),along:z,back:L.back,edge:hulls[s.type].size[0]/2+.35},own)
  return true
}
// The car as it is left for everybody. Tried again until the room has it: another change may have come first.
function park(c,tries=12){
  const v={type:c.ride,id:c.id,x:c.x,z:c.z,a:c.a,wear:c.wear||0,...c.crush&&{crush:c.crush},...c.glass&&{glass:c.glass},...c.lamps&&{lamps:c.lamps},
    tyres:c.tyres||0,color:c.color,turbo:!!c.turbo,...c.taxi&&{taxi:true},...c.police&&{police:true},...c.mupo&&{mupo:true},...c.dirt&&{dirt:c.dirt},...c.sank&&{sank:c.sank}}
  const deck=!c.sank&&deckOf(c.x,c.z,c.a,net.now()/1000)
  if(deck)v.deck=deck
  c.parked=true
  net.change({['ride:'+c.id]:v},()=>{if(car===c){car=null;delete p.roll}},()=>{
    if(tries>1&&net.online&&net.id===c.by&&!w.game)setTimeout(()=>park(c,tries-1),200+Math.random()*200)
    else if(car===c){car=null;delete p.roll}
  })
}
// One step of the car without its driver, right after the player's own (movement.js, 220).
function roll(dt){
  const c=car
  if(!c)return
  // A lost connection or a room: the server has set it down where it was last (server/msg/position.mjs park).
  if(!net.online||net.id!==c.by||w.game||p.room!=='city'){car=null;delete p.roll;return}
  if(c.parked)return
  const height=(x,z)=>floor(x,z,c.y),road=town.onRoad(c.x,c.z)||stony(c.x,c.z),{traffic,walkers}=around(c,p.chill)
  const grade=height(c.x-Math.sin(c.a),c.z-Math.cos(c.a))-height(c.x,c.z)
  const walls=nearby(G.solids,c.x,c.z,12).filter(b=>!b.base||c.y+1.9>b.base).concat(G.props||[])
  const loud=Math.max(0,1-distance(c)/90)
  const foot=footingAt(c,road)
  const impact=drive(c,0,dt,walls,standingRides().concat(traffic),{steer:0,brake:G.elapsed-c.since>longest,grade,
    surface:road?1:vehicles[c.ride].offRoad||offRoad,hold:foot.hold,loose:foot.loose,pace:foot.pace,walkers:reporting()?walkers:[],
    knock:(thing,speed,angle)=>knock(thing,speed,angle,dt,c),bump:(v,o,angle)=>bump(v,o,angle,true),shove,
    onContact:(who,hit)=>struck(c,who,hit,true)})
  if(impact&&loud)sound.thud(impact*loud)
  const pump=rammed(c,[...town.tiles.values()].flatMap(t=>t.pumps),impact,town.burned,net.now()/1000)
  if(impact>6)battered(c,impact)
  if(pump)fuelBlast(pump,net.id)
  // Onto the ground under it, down a slope with it, off an edge in a fall.
  const y=height(c.x,c.z)+.09
  c.vy-=dt*19;c.y+=c.vy*dt
  if(c.y<=y||c.vy<=0&&c.vy>-1&&c.y<y+.25){c.y=y;c.vy=0}
  if(c.y<y+.1&&town.water(c.x,c.z,.5)){c.speed=0;c.sank=net.now()}
  c.still=Math.hypot(c.speed||0,c.side||0)<.12&&!c.vy?c.still+dt:0
  p.roll=pack(c)
  if(c.sank||c.still>stood)park(c)
}
const rolling=onFrame(225,dt=>car?roll(dt):seldom)
// ---- What everybody sees of them.
const looks=r=>[r.type,r.color,r.wear,r.crush,r.glass,r.lamps,r.tyres,!!r.taxi,!!r.police,!!r.mupo].join()
const seen=new Set()
function draw(dt){
  seen.clear()
  if(!w.game&&p.room==='city')for(const q of everybody()){
    const r=q.roll,me=q===p,id=me?'me':q.id
    if(!r||!Number.isFinite(r.x))continue
    let rec=G.rolled.get(id)
    if(rec&&rec.r.id!==r.id){dispose(rec.o);rec=null}
    const look=looks(r)
    if(!rec||rec.look!==look){
      const was=rec;if(was)dispose(was.o)
      rec={look,o:bodyOf(r),k:was?.k}
      if(was)rec.o.position.copy(was.o.position)
      if(!me&&!rec.k){
        // The way the car was driven up to here, so it goes on where it is drawn and does not hop ahead.
        rec.k=track()
        for(const s of tracks.get(id)?.list||[])if(s.t<q.t)rec.k.push(s)
      }
      G.rolled.set(id,rec)
    }
    rec.r=r;seen.add(id)
    const at=me?car||r:alongside(tracks.get(id),rec.k,Number.isFinite(q.t)?{t:q.t,x:r.x,y:r.y,z:r.z,a:r.a}:null,dt)||r
    const h=(x,z)=>floor(x,z,at.y)
    rec.o.position.set(at.x,at.y,at.z)
    rec.o.rotation.set(roadPitch(r.type,at.x,at.z,at.a,h),at.a,roadRoll(r.type,at.x,at.z,at.a,h)+(r.wear===3?.103:0),'YXZ')
  }
  for(const [id,rec] of G.rolled)if(!seen.has(id)){dispose(rec.o);G.rolled.delete(id)}
}
onFrame(465,draw)
// The traffic waits behind one or goes round it.
onSetup(()=>{town.movers.push(()=>[...G.rolled.values()].map(({o,r})=>({x:o.position.x,y:o.position.y,z:o.position.z,a:o.rotation.y,speed:r.v,ride:r.type,type:r.type})))})
testApi({rollaway:{get car(){return car&&{...car}},get last(){return jumped.last},get count(){return jumped.count},
  get drawn(){return [...G.rolled].map(([id,{o,r}])=>({id,ride:r.id,x:o.position.x,y:o.position.y,z:o.position.z,a:o.rotation.y,v:r.v}))}}})
