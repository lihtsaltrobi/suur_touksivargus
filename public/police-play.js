import {headingOf,headingTo,faceToward} from './facing.js'
import {stepNpc} from './npc-motion.js'
import {shielded} from './takecover-rules.js' // B1170: cover stops a shot from its far side
// The police in the city: wanted level, officers, squad vans, chases and arrest.
import {T,cyl,orb,group,figure,vehicle,sign,dispose} from './art.js'
import {inside} from './city.js'
import {grabbed,response,escalate,crimes,violent,fire,shoots,closeIn} from './chase.js'
import {enclosed,stance,slide} from './physics.js'
import {knock as knockDown,knockPose,throwTo} from './falls.js' // B1810
import {confiscate} from './weapons.js'
import {toast,busted} from './hud.js'
import {main as station,lineOfSight,approach,nearestPatrol,nearestStation,exitSpot,witnessed,witnessRange} from './police.js'
import {G,onFrame,seldom,testApi,onEvent,p,stats,w,net,town,outside,seats,copter,onSetup,distance,floor,roof,down,cover,witness,deed} from './game.js'
import {dress,flash,patrolCar,patrolPaint,radarUnit} from './patrol.js'
import {hasRadar} from './speed-checks-rules.js' // B1695
import {seatPeople} from './car-shine.js' // B2426
import {peopleOf,personOf,glassOf} from './car-people-rules.js'
import {arrive,away,driver,mayGo,siren} from './callout.js' // B1790
import {units,paced} from './callout-rules.js'
import {homeNear,takeOut,bringBack} from './depots.js'
import {mover} from './overtake-rules.js'
import {officerDown} from './officers.js'
import {dismount} from './dismount.js'
import {damage,placeBody} from './wounds.js'
import {track,remote,tracks} from './interp.js'
import {policy} from './policy.js'
import {pose,apply,pace,awayFrom,LIMP} from './flinch-rules.js'
import {look,target,sight,theRing,sighted} from './police-sight.js'
import {report,known,current,knows as recognise} from './known.js' // B2122
import {watch,gave,over as gaveOver} from './record.js' // B2124
import {any,cameras,visible} from './known-rules.js'
import {inView} from './police-sight-rules.js'
import {posts,lose} from './police-blocks.js' // B2123
import {heli} from './police-heli.js'
import {holdGun} from './guns.js'
import {shotLine} from './shot-line.js'
import * as sound from './sound.js'
import {earn} from './earn.js'
import {tell,arrested} from './wanted.js' // B1628: the server keeps the level too
import {fineOf,seize} from './arrest-rules.js' // B1629: the bail and what is seized, the same rules as the server's
import {gearOf} from './gear-rules.js'
import {arrests,bindNet as bindArrest} from './arrest.js'
import * as cuffs from './cuffs.js' // B1666: the arrest as a struggle
import {gentle,fair,pick,drive,alight,mayPin} from './pursuit-rules.js' // B1696: a calm start
import {STUN} from './police-ram-rules.js' // B1807
import {chaser,careful} from './police-care.js' // B2238
import {runPace} from './cuffs-rules.js' // B1689: a head start after struggling free
import {noticeBy,seekBy} from './fame-effects.js' // B2119
import {repute} from './repute.js'
import {board} from './boards.js'
// Other players' chases, as the chased client reports them a few times a
// second: their officers and van are drawn here as mirrors that expire when
// the reports stop.
const {chases}=G
// B2426: an officer as somebody's number (car-people-rules.js): the one who sat in the car is the one who steps out of it. Without one, as any.
function cop(n){
  const known=Number.isInteger(n)&&n>=0&&n<256,{look,profile}=known?personOf(n,true):{look:3},o=figure(outside,look,profile)
  if(known)o.userData.who=n
  return o
}
const driverOf=car=>peopleOf(car)[0].n
const empty=(car,out=true)=>{seatPeople(car.actor,glassOf(car,out?[]:undefined));car.empty=out}

// Real police stations from the server's list. The nearest one is where an
// arrested player wakes up and where officers come from and go back to; until
// the list has arrived the one in Kesklinn serves (police.js main).
let stations=[]
onSetup(()=>{
  fetch('/stations').then(r=>r.json()).then(list=>{stations=list.map(([x,z,name])=>({x,z,name,marker:null}))}).catch(()=>{})
})
export function nearestHome(x,z){return nearestStation(stations,x,z,station)}
// A blue light and a sign mark each station near the player.
export function showStations(){
  for(const s of stations){
    const near=distance(s)<700
    if(near&&!s.marker){
      s.marker=group(outside,s.x,0,s.z)
      cyl(s.marker,0x2b3140,0,2,0,.09,4,.09)
      orb(s.marker,0x3d8bff,0,4.5,0,.5,.6,.5)
      board(s.marker,'POLITSEI',0,3.6,0,3,.66,'#1851a9','#ffffff',{post:'',wood:0x2b3140})
    }
    if(!near&&s.marker){dispose(s.marker);s.marker=null}
    if(s.marker)s.marker.position.y=floor(s.x,s.z)
  }
}
// B1696: at one or two stars not from ahead of the player, nor too close at speed (pursuit-rules.js fair).
const me=()=>({x:p.x,z:p.z,a:p.a,speed:p.ride?p.speed||0:0})
// B916: officers and the van from a chase report stamped with the sender's clock
// go through a snapshot track like players do; unstamped ones chase the report.
const follow=(o,u,t)=>{
  if(!Number.isFinite(t))return
  if(o.userData.track&&o.userData.unit!==u.id)o.userData.track=null
  o.userData.unit=u.id;(o.userData.track??=track({behind:200})).push({...u,t})
}
// B1921: at the moment the chased player is drawn at, so both are where they were on that player's own screen.
const place=(o,u,f,dt,by)=>{
  const k=tracks.get(by),at=remote.on&&o.userData.track?.step(k?.time>0?k.time:net.clock()-o.userData.track.behind,dt)
  if(at){o.position.set(at.x,at.y,at.z);o.rotation.y=at.a}
  else{o.position.lerp(new T.Vector3(u.x,u.y,u.z),f);o.rotation.y=u.a}
}
// B1790: cars: the police cars of that chase and those driving home from it, {id,k:'patrol'|'squad',type,x,y,z,a,label,lit,bay}.
// One of this page's own traffic with that id leaves its route and is moved as told, else a car is made for it.
export function showChase(by,units,cars,t){
  let mirror=chases.get(by)
  if(!mirror){mirror={officers:[],cars:new Map(),until:0};chases.set(by,mirror)}
  mirror.until=G.elapsed+1.5
  while(mirror.officers.length>units.length)dispose(mirror.officers.pop())
  units.forEach((u,i)=>{
    let o=mirror.officers[i]
    if(!o||o.userData.label!==u.label||o.userData.who!==u.who){
      if(o)dispose(o)
      o=cop(u.who);o.userData.label=u.label;o.userData.who=u.who
      dress(o,u.label,u.armour)
      o.position.set(u.x,u.y,u.z);mirror.officers[i]=o
    }
    o.userData.target=u;follow(o,u,t)
    const h=u.hit
    if(Array.isArray(h)&&['head','body','leg'].includes(h[0])&&Number.isFinite(h[1])&&h[3]!==o.userData.flinch?.key)
      o.userData.flinch={at:G.elapsed-Math.max(0,Math.min(LIMP,h[1])),part:h[0],side:h[2]<0?-1:1,key:h[3]}
  })
  const told=(Array.isArray(cars)?cars:[]).filter(u=>u&&[u.x,u.y,u.z,u.a].every(Number.isFinite)).slice(0,MOSTCARS)
  for(const [id,m] of mirror.cars)if(!m.o.parent||!told.some(u=>u.id===id))unshow(mirror,id,m)
  for(const u of told){
    let m=mirror.cars.get(u.id)
    if(!m){
      const twin=u.k==='patrol'?trafficCar(u.id):null
      if(twin)ghosts=ghosts.filter(l=>l.twin!==twin||(twin.pursuit=false))
      if(twin?.pursuit||twin?.crash)continue // in this player's own chase, or an accident's
      const o=twin?twin.actor:u.k==='squad'?squadCar(String(u.label).slice(0,20)):patrolCar(outside,0,0,u.type==='Van'?'Van':'Car')
      if(twin)twin.pursuit=true
      else{if(u.k==='patrol'&&hasRadar(u.id))radarUnit(o,u.type);o.userData.hull=u.type==='Car'?'Car':'Van';o.position.set(u.x,u.y,u.z);o.rotation.y=u.a}
      // B1921: from where it stands here now, a moment before the chase's own first word on it, so it does not jump there.
      const k=tracks.get(by),{x,y,z}=o.position
      if(twin&&k?.time>0&&k.time<t){o.userData.unit=u.id;(o.userData.track=track({behind:200})).push({t:k.time,x,y,z,a:o.rotation.y})}
      mirror.cars.set(u.id,m={o,twin})
    }
    if(m.twin)m.twin.homing=!u.lit
    if(m.empty!==!!u.empty&&u.k==='patrol'){m.empty=!!u.empty;const q=m.twin||{id:u.id,type:u.type,police:true};seatPeople(m.o,glassOf(q,m.empty?[]:undefined))}
    if(!m.bay&&Array.isArray(u.bay)&&u.bay.length===2&&u.bay.every(Number.isFinite)){m.bay={x:u.bay[0],z:u.bay[1]};takeOut(m.bay)}
    m.u=u;follow(m.o,u,t);flash(m.o,u.type==='Car'?'Car':'Van',u.lit?G.elapsed:null)
  }
}
const MOSTCARS=6
const trafficCar=id=>{for(const t of town.tiles.values())for(const c of t.cars)if(c.id===id&&!c.stolen&&c.actor.parent)return c;return null}
function unshow(mirror,id,{o,twin,bay}){
  mirror.cars.delete(id);o.userData.track=null;flash(o,'Car',null)
  if(o.parent)ghosts.push({id,o,twin,bay});else if(bay)bringBack(bay)
}
// The chased player's page took them away where it thought nobody saw them, but it does not know this page's camera: here
// they stand until nobody does.
let ghosts=[]
function layGhosts(){
  ghosts=ghosts.filter(l=>{
    const {position:q,rotation:r}=l.o
    if(l.o.parent&&!mayGo(l,{x:q.x,y:q.y,z:q.z,a:r.y},units.patrol))return true
    if(l.twin)backToTraffic(l.twin);else dispose(l.o)
    if(l.bay)bringBack(l.bay)
    return false
  })
}
// On its route again, hidden until that is out of view (road-art.js entering).
function backToTraffic(car){empty(car,false);flash(car.actor,car.type,null);car.homing=false;car.pursuit=false;car.entering=true}
// The dark van of the K-komando and KAPO.
function squadCar(label){
  const o=group(outside);vehicle(o,'Van',0x15171c);o.userData.hull='Van'
  for(const d of [-1,1])sign(o,label,d*1.01,1.5,.4,1.7,.36,'#15171c','#ffffff').rotation.y=d*Math.PI/2
  return o
}
export function tidyChases(dt){
  if(ghosts.length)layGhosts()
  for(const [by,mirror] of chases){
    if(G.elapsed>mirror.until||!w.others.some(q=>q.id===by)){
      mirror.officers.forEach(dispose);for(const [id,m] of mirror.cars)unshow(mirror,id,m);chases.delete(by);continue
    }
    const f=1-Math.exp(-8*dt)
    for(const o of mirror.officers){
      const u=o.userData.target
      place(o,u,f,dt,by)
      if(u.down!=null){
        // B1810: the same fall as on the page whose chase it is, each knock its own.
        const how=Array.isArray(u.fall)&&u.fall.every(Number.isFinite)?u.fall:[0,0],f=o.userData.fall
        if(f?.seed===how[0])f.pose(o,f.age=Math.max(u.down,f.age+dt));else o.userData.fall={seed:how[0],age:u.down,pose:knockPose(o,how,stance(o))}
      }else{o.userData.fall=null;stepNpc(o,G.elapsed);flinching(o)}
    }
    for(const {o,u} of mirror.cars.values()){place(o,u,f,dt,by);if(u.lit)flash(o,u.type==='Car'?'Car':'Van',G.elapsed)}
  }
}
let chaseReport=0,chaseSent=false
const placeOf=b=>b?[b.x,b.z]:undefined // the place in the yard it left empty
const cm=v=>Math.round(v*100)/100,where=({position:q,rotation:r})=>({x:cm(q.x),y:cm(q.y),z:cm(q.z),a:cm(r.y)})
// The chased client tells those near by where its officers and van are, ten times (B1921)
// a second, and once more when they are gone so the mirrors clear at once.
export function reportChase(){
  if(G.elapsed<chaseReport||!net.online)return
  chaseReport=G.elapsed+.1
  const units=[...G.officers,...posts(),...leaving.filter(l=>l.walk).map(l=>l.o),...roadside.officer?[roadside.officer]:[]].map(o=>({...where(o),label:o.userData.label,armour:o.userData.lives>3,id:o.userData.id,who:o.userData.who,down:o.userData.knock?G.elapsed-o.userData.knock.at:undefined,fall:o.userData.knock?.fall,
    hit:o.userData.flinch?[o.userData.flinch.part,G.elapsed-o.userData.flinch.at,o.userData.flinch.side,o.userData.flinch.key]:undefined}))
  const cars=[]
  if(patrol)cars.push({id:patrol.car.id,empty:patrol.car.empty||undefined,k:'patrol',type:patrol.car.type,...where(patrol.car.actor),lit:true,bay:placeOf(patrol.car.bay)})
  if(roadside.car)cars.push({id:roadside.car.id,empty:roadside.car.empty||undefined,k:'patrol',type:roadside.car.type,...where(roadside.car.actor),lit:true})
  if(squadVan)cars.push({id:squadVan.id,k:'squad',type:'Van',...where(squadVan.van),label:squadVan.label,lit:true})
  for(const l of parting)cars.push({id:l.id,empty:l.car?.empty||undefined,k:l.car?'patrol':'squad',type:l.car?.type||'Van',...where(l.o),label:l.label,lit:false,bay:placeOf(l.bay)})
  const active=units.length>0||cars.length>0
  if(!active&&!chaseSent)return
  chaseSent=active
  net.emit({police:units,cars:cars.slice(0,MOSTCARS),t:net.clock()})
}
export const allOfficers=()=>G.officers.concat(posts(),leaving.filter(l=>l.walk).map(l=>l.o),roadside.officer||[])
// B1484: the police vans about, this player's squad van and those of other players' chases, for walkers to bump into.
// B1790: and the police cars of theirs that are not of the traffic here.
export function vans(){
  const list=parting.filter(l=>!l.car).map(l=>l.o)
  if(squadVan)list.push(squadVan.van)
  for(const mirror of chases.values())for(const m of mirror.cars.values())if(!m.twin)list.push(m.o)
  return list
}
// One hit on an officer of this client's chase. An officer takes several
// hits; the fallen one stays on the ground for a while.
export function hitOfficer(hit,mine,knock,power=1,part=null,from=null){
  if(!hit)return
  hit.userData.hp-=power
  if(hit.userData.hp>0){
    // B1046: a bullet that does not drop them makes them flinch by where it landed and
    // knocks them back a step; a leg hit leaves a limp.
    if(knock==null&&part){
      hit.userData.flinch={at:G.elapsed,part,side:++flinchSerial%2?1:-1,key:flinchSerial}
      if(from&&part!=='leg'){
        const end=slide({x:hit.position.x,y:hit.position.y,z:hit.position.z},awayFrom(from,hit.position),.3,G.walls)
        hit.position.x=end.x;hit.position.z=end.z
      }
    }
    // Run over, the officer is thrown a little and lies down before getting up.
    if(knock!=null){
      throwOfficer(hit,knock,2.2)
    }
    if(mine)toast('Tabamus · '+hit.userData.label) // B1651: not the lives left
    return
  }
  const q=hit.position,body={x:q.x,y:q.y,z:q.z,a:hit.rotation.y,look:3,since:net.now(),way:knock??(from?awayFrom(from,q):undefined),how:knock!=null?'car':part?'shot':'blow',vest:[hit.userData.label,hit.userData.lives>3]}
  // B1810: a car or a blow throws the officer, a shot makes the knees give way.
  if(!part&&body.way!=null){const to=throwTo(q,body.way,knock!=null?2.2:.5);body.to=[to.x,to.y,to.z]}
  placeBody(body,stance(hit));net.emit({body});officerDown(hit)
  dispose(hit);lose(hit);G.officers=G.officers.filter(o=>o!==hit);leaving=leaving.filter(l=>l.o!==hit)
  if(mine){earn(stats,3,'police');deed('officer')}
  if(!G.officers.length)policeReturn=G.elapsed+6
}
// B1810: off their feet and along the heading `way` while they fall, not there in one step.
function throwOfficer(o,way,metres){
  const {x,y,z}=o.position,to=throwTo(o.position,way,metres)
  Object.assign(o.position,to)
  o.userData.knock=knockDown(o,way);o.userData.knock.by={x:to.x-x,y:to.y-y,z:to.z-z,left:0}
  tossed(o,o.userData.knock)
}
// One picture of an officer who is down.
function tossed(o,k){
  const age=G.elapsed-k.at,left=(1-Math.min(1,age/.62))**2,d=left-k.by.left
  k.by.left=left;o.position.x-=k.by.x*d;o.position.y-=k.by.y*d;o.position.z-=k.by.z*d
  k.pose(o,age)
}
let lastDown=-Infinity,nextHit=0,policeReturn=0,grab=0,patrol=null,squadVan=null,officerSerial=0,flinchSerial=0,freedAt=-Infinity
// B1046: the flinch on top of the walk cycle, and how much of their pace it leaves them.
// Call it after the step cycle (stepNpc) has set the joints for this frame.
function flinching(o){
  const f=o.userData.flinch
  if(!f)return
  const age=G.elapsed-f.at
  if(age>LIMP){o.userData.flinch=null;return}
  apply(o,pose(f.part,age,f.side))
}
const flinchPace=o=>o.userData.flinch?pace(o.userData.flinch.part,G.elapsed-o.userData.flinch.at):1
// After a chase the officers calm down and walk back to their car, which then drives home; without one they walk to the
// station. B1790: cars and officers are taken away only where nobody sees them (callout.js unwatched).
let leaving=[],parting=[]
const BOARD=20 // seconds a car waits for its officers
export function retire(){
  const ride=squadVan?.van||patrol?.car.actor||null
  for(const o of G.officers)leaving.push({o,speed:o.userData.speed*.6,walk:true,ride,look:0,home:nearestHome(o.position.x,o.position.z)})
  G.officers=[];grab=0;freedAt=-Infinity;cuffs.release()
  if(squadVan){part({o:squadVan.van,id:squadVan.id,label:squadVan.label});squadVan=null}
}
const officer={half:.4,wide:.4,high:1.9}
export function walkHome(dt){
  leaving=leaving.filter(l=>{
    const {o,speed}=l
    if(l.ride&&!parting.some(q=>q.o===l.ride&&!q.trip))l.ride=null
    const q=o.position,to=l.ride?l.ride.position:l.home,left=Math.hypot(to.x-q.x,to.z-q.z),a=headingTo(q,to)
    const knock=o.userData.knock
    if(knock&&G.elapsed-knock.at<1.6){tossed(o,knock);return true}
    o.userData.knock=null
    o.rotation.y=a
    approach(q,a,Math.min(left,dt*speed),G.walls);q.y=floor(q.x,q.z,q.y-.1)+.1
    stepNpc(o,G.elapsed);flinching(o)
    let gone=!!l.ride&&left<2.3 // they get in
    if(!gone)gone=mayGo(l,{x:q.x,y:q.y,z:q.z,a},officer)
    if(gone){const car=l.ride&&left<2.3&&parting.find(q=>q.o===l.ride)?.car;if(car&&(o.userData.who===undefined||o.userData.who===driverOf(car)))empty(car,false);dispose(o)}
    return !gone
  })
  driveHome(dt)
}
// B1790: a police car leaves for its station, once its officers are in: into its yard when it came from there or nobody
// sees the place empty, else towards it as far as the streets here go.
function part(l){siren(l.o,false);Object.assign(l,{since:G.elapsed,look:0,ask:0,trip:null});flash(l.o,l.car?.type||'Van',null);if(l.car)l.car.homing=true;parting.push(l)}
function driveHome(dt){
  if(!parting.length)return
  parting=parting.filter(l=>{
    const {o,car}=l,q=o.position
    if(!o.parent||car?.stolen){done(l);return false}
    if(!l.trip){
      if(G.elapsed-l.since<BOARD&&leaving.some(k=>k.ride===o)||G.elapsed<l.ask)return true
      l.ask=G.elapsed+.5
      const trip=away('police',{x:q.x,z:q.z,a:o.rotation.y},car?l.bay:null,!!car)
      if(trip){if(car?.empty)empty(car,false);l.trip=trip;if(trip.bay)l.bay=trip.bay;l.drive=driver(q,trip.line,o.rotation.y,car?.type||'Van')}
    }else{
      o.rotation.y=l.drive.along(11,dt);q.y=floor(q.x,q.z,q.y)+.08;if(car)car.speed=Math.abs(l.drive.v)
    }
    if(G.elapsed-l.since<2||leaving.some(k=>k.ride===o)||!mayGo(l,{x:q.x,y:q.y,z:q.z,a:o.rotation.y},units.patrol))return true
    done(l);return false
  })
}
function done({o,car,bay}){
  if(bay)bringBack(bay)
  if(!car)return dispose(o)
  if(!car.sent){if(!car.stolen&&o.parent)backToTraffic(car);return}
  for(const t of town.tiles.values()){const i=t.cars.indexOf(car);if(i>=0){t.cars.splice(i,1);t.traffic.splice(t.traffic.indexOf(car.tick),1)}}
  if(!car.stolen&&o.parent)dispose(o)
}
// Fills the squad up to the size the wanted level calls for, beside (x,z).
// K-komando and KAPO wear body armour and a dark label.
// more: only so many officers on top of those already here.
// label: whose officer it is when not the unit's (B1807: a rammed MUPO car's own). car, who: B2426: the car the first of them steps out of,
// or the number of the one it is.
export function spawnSquad(x,z,more=0,label='',car=null,who=car&&!car.empty?driverOf(car):undefined){
  const unit=response(w.wanted),size=more?G.officers.length+more:unit.officers
  for(let i=G.officers.length;i<size;i++){
    const first=who!==undefined,o=cop(who),a=i*2.1,spread=i?1.4:0;who=undefined;if(first&&car)empty(car)
    o.position.set(x+Math.sin(a)*spread,floor(x,z),z+Math.cos(a)*spread)
    Object.assign(o.userData,{id:++officerSerial,hp:unit.hp,lives:unit.hp,speed:unit.speed,label:label||unit.label})
    dress(o,label||unit.label,unit.van)
    G.officers.push(o)
  }
}
// The patrol car goes back to its route once the chase is over.
export const dropPatrol=car=>{
  parting=parting.filter(l=>l.car!==car||(done(l),false))
  if(patrol?.car===car){flash(car.actor,car.type,null);car.pursuit=false;if(car.bay)bringBack(car.bay);patrol=null}
}
export function releasePatrol(){
  if(patrol){const {car}=patrol;part({o:car.actor,car,id:car.id,bay:car.bay||null})}
  patrol=null
}
// B1790: a patrol car sets out from the nearest station, or from its side where nobody sees it (callout.js). It is one of
// the cars of the street it is on meanwhile, so it can be hit, shot at and stolen like any other police car.
const ROUND=1.25 // by the streets it is about so much further than straight
let asked=0,sentSerial=0
function sendPatrol(){
  if(G.elapsed<asked)return null
  asked=G.elapsed+.35
  const home=homeNear('police',p.x,p.z),c=arrive('patrol',p,{home,field:true,ok:(x,z)=>fair(me(),x,z,w.wanted)}),tile=town.current(p.x,p.z)
  if(!c||!tile)return null
  const [x,z]=c.line[0],[u,v]=c.line[1]||[p.x,p.z],type=c.place&&home.bays.indexOf(c.place)===1?'Van':'Car',actor=patrolCar(outside,0,0,type),id='call:'+net.id+':'+ ++sentSerial
  actor.position.set(x,floor(x,z)+.08,z);actor.rotation.y=c.place?c.place.a:headingOf(u-x,v-z)
  const car={actor,type,police:true,mupo:false,speed:0,color:patrolPaint,pursuit:true,stolen:false,id,need:null,cls:'',home:{x,z},mv:mover(sentSerial),tick(){},sent:true,bay:c.place||null}
  if(c.place)takeOut(c.place)
  empty(car,false);tile.cars.push(car);tile.traffic.push(car.tick)
  return {car,since:G.elapsed,pace:paced(c.line,units.patrol,units.patrol.time,!!c.place),drive:driver(actor.position,c.line,actor.rotation.y,type)}
}
// Every officer, police van and patrol car that could see the player,
// including those chasing other players.
// B2123: with the way each looks: {x,y,z,a,k: 'officer'|'car'|'heli'}.
export function eyes(){
  const list=[],add=(o,k)=>list.push({x:o.position.x,y:o.position.y,z:o.position.z,a:o.rotation.y,k})
  for(const o of G.officers)if(!o.userData.knock)add(o,'officer')
  for(const o of posts())add(o,'officer')
  for(const l of leaving)add(l.o,'officer')
  if(squadVan)add(squadVan.van,'car')
  for(const l of parting)if(!l.car)add(l.o,'car')
  for(const m of chases.values()){for(const o of m.officers)add(o,'officer');for(const c of m.cars.values())if(!c.twin)add(c.o,'car')}
  for(const t of town.tiles.values())for(const car of t.cars)if((car.police||car===patrol?.car)&&car.actor.parent&&car.actor.position.y>-50)add(car.actor,'car')
  const h=heli();if(h)list.push(h)
  return list
}
export function watchers(){
  const list=[...G.officers,...posts(),...leaving.map(l=>l.o)].map(o=>o.position)
  if(squadVan)list.push(squadVan.van.position)
  for(const l of parting)if(!l.car)list.push(l.o.position)
  for(const mirror of chases.values())list.push(...mirror.officers.map(o=>o.position),...[...mirror.cars.values()].filter(m=>!m.twin).map(m=>m.o.position))
  for(const t of town.tiles.values())for(const car of t.cars)if((car.police||car===patrol?.car)&&car.actor.parent)list.push(car.actor.position)
  return list
}
// Shooting in the city or running someone over draws the police for a while,
// B851: but only when police nearby see it happen. B875: pedestrians who see it call them.
// B913: what the police see of a small thing where the player's gang holds Põhja-Tallinn is half as far off
// (policy.js notice). Violence is noticed as ever.
// B2119: people who dislike one call sooner, and a known face is known from further off.
const notice=crime=>watch()*(violent.has(crime)?1:policy.notice())*noticeBy(repute())*seekBy(repute())
export function offend(crime,seen=false){
  deed('crime',{crime})
  if(!seen&&!witnessed(p,watchers(),G.walls,witnessRange*notice(crime)))return witness.crime(crime)
  w.wanted=escalate(w.wanted,crime,w.crime);w.crime=crime;tell(crime,'seen');learnt(crime);sighted()
  // B1048: violence makes it an armed response for the rest of the chase.
  if(violent.has(crime)&&!w.armed){w.armed=true;toast('Relvastatud politsei · nad tulistavad')}
}
// B2122: at the deed itself whoever stands by sees what can be seen from there; where a camera hangs, it does too.
function learnt(crime){
  let some=false
  for(const e of eyes()){
    const d=distance(e);if(d>55||!inView(e,p.x,p.z)||!lineOfSight({x:e.x,y:e.k==='heli'?p.y+1:e.y,z:e.z},{x:p.x,y:p.y+1.2,z:p.z},G.walls))continue
    some=true;report(visible(p,current(),{d,front:1}),'patrull')
  }
  if(!some)report(['clothes','car'],'ohver')
  if(cameras.some(k=>crimes[k]===crime))report(visible(p,current(),{d:5,front:1}),'kaamera')
  hot={x:p.x,z:p.z,until:G.elapsed+HOT,crime}
}
// B2123: the place of the deed stays hot for a while: who comes back there looking the same is known again.
const HOT=240
let hot=null,hotLook=0
onFrame(407,()=>{
  if(!hot)return seldom
  if(G.elapsed>hot.until||down()||G.rescue){hot=null;return} // who fell or was caught has paid for it
  if(w.wanted>0||w.game||G.elapsed<hotLook||distance(hot)>80||!any(known()))return
  hotLook=G.elapsed+1
  if(eyes().some(e=>{const d=distance(e);return d<50&&inView(e,p.x,p.z)&&lineOfSight(e,{x:p.x,y:p.y+1.2,z:p.z},G.walls)&&recognise(e,d)})){
    const {crime}=hot;w.wanted=10;w.crime=crime;tell(crime,'seen');toast('Politsei tundis su kuriteopaigal ära')
  }
})
// B1002: the officer thrown out of a patrol car has seen it all. They get up after the fall and give chase.
let robbed=null
// B1807: an officer gets out at (x,z) in so many seconds and gives chase, as from a robbed car.
export const officerAt=(x,z,seconds,label,who)=>{robbed={x,z,at:G.elapsed+seconds,label,who}}
// B1807: the car the player rammed comes after them itself, once accident.js lets go of it. Not when the officers of
// this chase are out already, or a squad van is on its way: then its own officer just gets out.
export function takeUp(car){
  const unit=response(w.wanted)
  if(!(w.wanted>0)||unit.van||G.officers.length>=unit.officers||car.stolen||!car.actor.parent)return false
  if(patrol?.car===car)return true
  releasePatrol();takeCar(car);return true
}
function takeCar(car){
  parting=parting.filter(l=>l.car!==car) // on its way home from the last chase: it turns round
  if(car.empty)empty(car,false)
  car.homing=false;car.pursuit=true;patrol={car,since:G.elapsed,drive:driver(car.actor.position,null,car.actor.rotation.y,car.type)}
}
// B1695: a traffic stop (traffic-stop.js) has a car of the traffic and its officer without a chase: roadside, told to those
// near and hit like the officers of a chase. It ends as they go home like after a chase, or as the chase begins with them.
export const roadside={car:null,officer:null}
export function pullOver(car){
  parting=parting.filter(l=>l.car!==car);car.homing=false;car.pursuit=true;roadside.car=car;siren(car.actor,true)
}
// The officer of the stop, out at (x,z).
export function stepOutAt(x,z){
  const unit=response(10),o=cop(driverOf(roadside.car));empty(roadside.car)
  o.position.set(x,floor(x,z,roadside.car.actor.position.y)+.1,z)
  Object.assign(o.userData,{id:++officerSerial,hp:unit.hp,lives:unit.hp,speed:unit.speed,label:unit.label})
  dress(o,unit.label,false)
  return roadside.officer=o
}
function handOver(){
  const {car,officer}=roadside,there=car&&!car.stolen&&!car.crash&&car.actor.parent
  roadside.car=roadside.officer=null
  if(car){siren(car.actor,false);if(!there&&!car.stolen)car.pursuit=false}
  return {car:there?car:null,officer:officer?.parent?officer:null}
}
export function endRoadside(){
  const {car,officer:o}=handOver()
  if(o){const q=o.position;leaving.push({o,speed:2.2,walk:true,ride:car?.actor||null,look:0,home:nearestHome(q.x,q.z)})}
  if(car)part({o:car.actor,car,id:car.id,bay:car.bay||null})
}
export function chaseFromRoadside(){
  const {car,officer}=handOver(),unit=response(w.wanted)
  if(officer)G.officers.push(officer)
  if(car&&!unit.van){releasePatrol();takeCar(car)}
  else if(car)part({o:car.actor,car,id:car.id,bay:car.bay||null})
}
// B1807: a chasing car that the player drove into stands a moment.
export const stall=car=>{if(patrol?.car===car)patrol.stall=G.elapsed+STUN}
// who: the number of the officer, who gets up in so many seconds.
export function robPatrol(x,z,who,seconds=5){
  offend(crimes.theft,true);offend(crimes.theft,true)
  officerAt(x,z,seconds,undefined,who)
}
// Caught on foot: the fine and the ammunition go, and the player wakes up at the station.
// B1629: with the server's arrest (ARREST_SERVER=on, arrest.js) the catch is a request: the server checks the chase,
// takes the bail from the server purse and the ammunition from its gear record, and answers; the arrest below then
// shows its bail. A refusal (the server has no chase for this player) lets the player go and ends the chase here
// too. Otherwise the page takes them itself as before and tells the server what it did (shadow).
onSetup(()=>bindArrest(net,w))
export function arrest(){
  if(arrests.on){
    if(arrests.ask(o=>o.ok?jail(o.bail,true):letGo(),gave()))grab=0
    return
  }
  const mild=gave(),fine=fineOf(stats.money,mild)
  arrests.told(fine,mild?[]:seize(gearOf(stats))?.took,w.wanted,mild) // before the money and the gear change go out
  stats.money-=fine
  jail(fine,false)
}
function letGo(){
  retire();releasePatrol();policeReturn=G.elapsed+6
  w.wanted=0;w.crime='';w.armed=false;toast('Politsei laskis su minema')
}
// server: the bail is already gone from the server purse and the chase ended there (no {crime:{arrest}}).
function jail(fine,server){
  retire();policeReturn=G.elapsed+6;releasePatrol()
  if(!gave())confiscate(stats) // B2124: who gave themselves up keeps their things
  gaveOver();copter.stop()
  busted(fine);deed('arrest')
  if(p.ride)dismount()
  seats.out()
  const home=nearestHome(p.x,p.z)
  w.warp(home.x,home.z,station.a);town.update(p.x,p.z,net.now()/1000);p.y=floor(p.x,p.z)+.1
  release={home,until:G.elapsed+12,out:false};stepOut()
  toast(home.name);w.wanted=0;w.crime='';w.armed=false;G.vy=0;cover.start();if(!server)arrested()
}
// B850: the station point lies inside the building, so the released player is
// put on the pavement in front of it once the tile's walls are there, and again
// if a late rebuild still traps them, for a few seconds after the arrest.
let release=null
export function stepOut(){
  if(!release||w.game)return
  if(G.elapsed>release.until){release=null;return}
  const {home}=release,t=town.current(home.x,home.z)
  if(!t?.ready)return
  const stuck=G.walls.some(b=>!(b.base>2)&&inside(b,p.x,p.z,.1)&&roof(b,p.x,p.z)>p.y+.32)
  if(release.out&&!stuck)return
  const solids=[...town.tiles.values()].flatMap(t=>t.solids),[x,z]=exitSpot(home,t.ways,solids)
  const a=Math.hypot(x-home.x,z-home.z)>.5?Math.atan2(home.x-x,home.z-z):p.a
  w.warp(x,z,a);p.y=floor(x,z)+.1;G.vy=0;release.out=true;net.update()
}
// B2238: one step of a chasing car (o: patrol or squadVan) at q, facing a, towards `to`, with an eye on the people before it.
// B2388: and it is driven there: no faster than it can still stop KEEP m before who stands, with the speed of who drives away on top.
const KEEP=6.5
function among(o,q,a,half,to,metres,dt,keep=KEEP){
  const s=o.care??=chaser();s.off=o.drive.off;s.v=Math.abs(o.drive.v)
  const step=careful(s,q,a,half,metres,dt,o.drive,to),off=to.x-q.x,z=to.z-q.z,d=Math.hypot(off,z)||1
  const flees=Math.max(0,(-Math.sin(p.a)*off-Math.cos(p.a)*z)/d*(p.speed||0))
  const b=o.drive.step(to,Math.min(step,dt*(flees+Math.sqrt(2*5.5*Math.max(0,d-keep)))),dt,{aside:s.to,on:20})
  s.v=Math.abs(o.drive.v);return b
}
// B2123: where they go: to the player in sight, else to the middle of the ring they search.
const CHASE=75 // seconds a car follows one who drives on before its officers get out anyway
const quarry=()=>theRing()||p,apart=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),fast=()=>!!p.ride&&Math.abs(p.speed||0)>5
const aim=g=>g===p?me():{x:g.x,z:g.z,a:p.a,speed:0}
// Officers left far behind go back to their car, which takes up the chase again.
let behind=0
function regroup(goal,dt){
  behind=G.officers.length&&G.officers.every(o=>apart(o.position,goal)>85)?behind+dt:0
  if(behind<4)return
  behind=0;const car=patrol?.car;retire();if(car&&!car.crash&&!car.stolen&&car.actor.parent)takeCar(car)
}
export function police(dt){
  if(w.game)return
  stepOut()
  if(down())lastDown=G.elapsed // B1696
  walkHome(dt)
  if(patrol)patrol.car.speed=0 // B1807: how fast it goes now, not in the traffic before: who hit whom goes by it
  const chasing=w.wanted>0
  // B1195: slower while the police see the player, faster once it is out of the ring they search (police-sight.js).
  const rate_=look(eyes);w.lastSight=w.sight;w.wanted=Math.max(0,w.wanted-dt*rate_)
  if(w.wanted<=0){
    if(chasing&&!down())toast(w.lastSight==='lost'?'Pääsesid politsei eest':'Politsei lõpetas otsimise')
    retire();releasePatrol();robbed=null;w.armed=false;return
  }
  const unit=response(w.wanted,w.armed),goal=quarry()
  regroup(goal,dt)
  if(robbed&&G.elapsed>=robbed.at){
    if(!unit.van&&G.elapsed<robbed.at+3)spawnSquad(robbed.x,robbed.z,1,robbed.label,null,robbed.who)
    robbed=null
  }
  if(G.officers.length<unit.officers){
    // Fallen officers are replaced only after a pause. Patrol officers step
    // out of the nearest patrol car; a K-komando or KAPO squad arrives in a
    // dark van. Without a patrol car on the streets one is sent from the
    // nearest station (B1790).
    if(G.elapsed<policeReturn)return
    if(unit.van){
      if(!squadVan){
        const back=parting.find(l=>!l.car&&l.label===unit.label) // on its way home from the last chase
        if(back){parting=parting.filter(l=>l!==back);siren(back.o,true);squadVan={van:back.o,id:back.id,label:back.label,since:G.elapsed,pace:units.squad.v,drive:driver(back.o.position,null,back.o.rotation.y,'Van')}}
        else{
          if(G.elapsed<asked)return
          asked=G.elapsed+.35
          // The yard's own cars are patrol cars: the dark van always comes in from the street.
          const home=homeNear('police',p.x,p.z),c=arrive('squad',p,{home:home&&{...home,bays:[]},field:true})
          if(!c)return
          const [x,z]=c.line[0],[u,v]=c.line[1]||[p.x,p.z],van=squadCar(unit.label)
          van.position.set(x,floor(x,z)+.08,z);van.rotation.y=headingOf(u-x,v-z)
          squadVan={van,id:'van:'+ ++sentSerial,label:unit.label,since:G.elapsed,pace:paced(c.line,units.squad),drive:driver(van.position,c.line,van.rotation.y,'Van')}
          siren(van,true)
        }
      }
      const c=squadVan.van.position,d=apart(c,goal)
      const a=squadVan.van.rotation.y=among(squadVan,c,squadVan.van.rotation.y,2.45,goal,d>9?Math.min(d-8.5,dt*squadVan.pace):0,dt)
      flash(squadVan.van,'Van',G.elapsed);c.y=floor(c.x,c.z,c.y)+.08
      if((apart(c,goal)>9||Math.abs(squadVan.drive.v)>1)&&(G.elapsed-squadVan.since<10||goal===p&&fast()&&G.elapsed-squadVan.since<CHASE))return
      spawnSquad(c.x+Math.cos(a)*2.2,c.z-Math.sin(a)*2.2)
    }else{
      if(patrol&&!patrol.car.actor.parent)releasePatrol()
      if(!patrol){
        // Not one between two rounds, which waits half a million metres off (road-art.js).
        const cars=[...town.tiles.values()].flatMap(t=>t.cars).filter(c=>c.actor.position.y>-50),car=gentle(w.wanted)?pick(cars.filter(c=>c.police&&c.actor.parent&&!c.crash&&(!c.pursuit||c.homing&&parting.some(l=>l.car===c))),c=>c.actor.position,me(),w.wanted):nearestPatrol(cars,p)
        if(car)takeCar(car);else patrol=sendPatrol()
      }
      if(patrol?.car.crash){patrol.since=G.elapsed;patrol.hit=true;return} // B1807: rammed, still stunned (accident.js)
      if(patrol?.stall>G.elapsed){patrol.hit=true;return}
      if(patrol){
        if(patrol.hit){patrol.hit=false;patrol.drive.c.at(patrol.car.actor.rotation.y)}
        // B1696: gently at first: behind the player, speeding up, waiting rather than meeting them head-on.
        const c=patrol.car.actor.position,age=G.elapsed-patrol.since,go=drive(c,aim(goal),w.wanted,age,dt)
        // B1807: one that is there already (rammed) lets its officer out where it stands, it does not turn round first.
        const there=alight(apart(c,goal),goal===p&&fast()&&age<CHASE?Math.min(age,9):age,aim(goal),w.wanted)
        if(there)go.step=0
        // B1790: one sent out comes at the pace of its call, unless it follows a player on the move.
        else if(patrol.pace&&go.step>0&&!(gentle(w.wanted)&&goal===p&&Math.abs(me().speed)>2))go.step=Math.min(Math.max(0,apart(c,goal)-8.5),dt*patrol.pace)
        // One of the traffic goes round by the streets, where it once went straight through everything: a little faster, to be there as soon.
        else if(!patrol.pace&&distance(c)>30)go.step*=ROUND
        const a=among(patrol,c,patrol.car.actor.rotation.y,2.3,go,go.step,dt,gentle(w.wanted)&&goal===p&&Math.abs(me().speed)>2?0:KEEP)
        patrol.car.actor.rotation.y=a;flash(patrol.car.actor,patrol.car.type,G.elapsed)
        patrol.car.speed=Math.abs(patrol.drive.v)
        c.y=floor(c.x,c.z,c.y)+.08
        if(!there||Math.abs(patrol.drive.v)>1)return
        spawnSquad(c.x+Math.cos(a)*1.7,c.z-Math.sin(a)*1.7,0,patrol.car.mupo?'MUPO':'',patrol.car)
      }else return // everywhere it could come from somebody looks: asked again a moment later
    }
  }
  let reach=false,n=0,holding=0
  for(const o of G.officers){
    const knock=o.userData.knock
    if(knock){
      if(G.elapsed-knock.at<1.6){tossed(o,knock);continue}
      o.userData.knock=null
    }
    // B1666: an officer holding the pinned player stays over them, facing them.
    if(cuffs.holding()&&distance(o.position)<2.2){
      faceToward(o,p.x,p.z);n++;holding++;reach=true;continue
    }
    // B1195: to the player while in sight, else to search round where they saw it last.
    const q=o.position,to=target(n++),a=headingTo(q,to)
    o.rotation.y=a
    // B1048: armed, an officer who sees the player stops at the stand-off distance and fires.
    const d=distance(q),seen=to===p&&!down()&&Math.abs(p.y-q.y)<3&&lineOfSight(q,p,G.walls)
    const step=closeIn(w.armed&&!gave(),d,seen,Math.min(to===p?distance(q):Math.hypot(q.x-to.x,q.z-to.z),dt*runPace(o.userData.speed+w.wanted*.05,G.elapsed-freedAt)*flinchPace(o)))
    approach(q,a,step,G.walls);q.y=floor(q.x,q.z)+.1
    stepNpc(o,G.elapsed);flinching(o)
    if(w.armed&&!gave())armed(o,d,seen)
    if(to===p&&distance(q)<1.4&&Math.abs(p.y-q.y)<2&&lineOfSight(q,p,G.walls)){reach=true;holding++}
  }
  // In a car the officers only get hits in; on a bike or scooter they pull the rider off.
  if(reach&&enclosed(p.ride||p.seat?.type)&&G.elapsed>nextHit){damage(12,null,'Police');nextHit=G.elapsed+.9}
  else if(reach&&p.ride)dismount(true)
  else if(reach&&p.seat&&!enclosed(p.seat.type))seats.out(true)
  // B2152: nobody is pulled out of an airliner that moves.
  // B1666: the catch is a struggle (cuffs.js): the officers in reach pin the player, the cuffs take time, and
  // Space thrown fast enough throws the officers off. The arrest comes only once the cuffs are on.
  // B1696: a gentle chase pins nobody until they have been on their feet a while after a crash or a fall.
  if(gave()){held=reach?held+dt:0;if(held>2.2){held=0;arrest()}return} // B2124: no struggle with one who holds the hands up
  cuffs.takedown(dt,reach&&!p.ride&&!p.seat&&!down()&&!(G.heli?.air&&Math.abs(G.heli.speed)>.5)&&mayPin(w.wanted,G.elapsed-lastDown)?holding:0)
}
// B1666: the player threw the officers off: those at hand are shoved back and lie a moment, and resisting counts.
// B1689: once, on the frame of the struggle; for a while after it the officers run slower than a sprint (runPace).
function shoved(){
  freedAt=G.elapsed
  for(const o of G.officers){
    if(distance(o.position)>2.4||o.userData.knock)continue
    const angle=awayFrom(p,o.position) // B1830: slide() goes where a figure turned so looks; it was towards the player
    throwOfficer(o,angle,2.4)
  }
  offend(crimes.resist,true)
}
onSetup(()=>cuffs.bind({arrest,resisted:shoved}))
// B1048: an armed officer holds a pistol, raises it at the player in sight and fires every so often; a shot lands by
// chance, and not on a calm or protected player.
function armed(o,d,seen){
  const u=o.userData
  if(!u.pistol)u.pistol=holdGun(o,0)
  const aim=shoots(true,d,seen)
  if(aim){o.userData.joints.arms[1].rotation.x=1.45;o.userData.joints.forearms[1].rotation.x=0} // raised forward at the player
  if(!aim||G.elapsed<(u.nextShot??=G.elapsed+.6+Math.random()*.8))return
  u.nextShot=G.elapsed+fire.gap*(.8+Math.random()*.4)
  const hand=new T.Vector3();o.userData.joints.forearms[1].getWorldPosition(hand)
  shotLine(outside,{x:hand.x,y:hand.y,z:hand.z},{x:p.x,y:(p.y||0)+1.1,z:p.z},90);sound.shot(d)
  shots++
  if(Math.random()<fire.hit&&!shielded(p.hide,p,o.position)&&!p.chill&&!cover.on)damage(fire.dmg[u.label]??fire.dmg.POLITSEI,null,u.label)
}
let shots=0,held=0
// Other players' chase reports, and their hits on this client's officers through its mirrors.
onEvent(160,(e,by)=>{if(Array.isArray(e.police))showChase(by,e.police,e.cars,e.t)})
onEvent(170,e=>{if(e.officerHit?.owner===net.id&&!w.game)hitOfficer(allOfficers().find(o=>o.userData.id===e.officerHit.id),false,e.officerHit.knock,Math.max(.1,Math.min(4,Number(e.officerHit.power)||1)),
  ['head','body','leg'].includes(e.officerHit.part)?e.officerHit.part:null,Array.isArray(e.officerHit.from)&&e.officerHit.from.every(Number.isFinite)?{x:e.officerHit.from[0],z:e.officerHit.from[1]}:null)})
onFrame(400,dt=>{if(!G.filming)police(dt)}) // B2013: they wait while the party watches a scene
onFrame(410,dt=>tidyChases(dt))
onFrame(430,()=>reportChase())
onFrame(460,()=>showStations(),{turn:true})
testApi({arrest,offend,watchers,armedPolice:{get shots(){return shots},get armed(){return !!w.armed}},
  // B1666: the officers on the ground, for a browser probe (a nested object keeps the getter live).
  police:{get patrol(){return patrol&&{id:patrol.car.id,sent:!!patrol.car.sent,x:patrol.car.actor.position.x,z:patrol.car.actor.position.z}},get squad(){return squadVan&&{x:squadVan.van.position.x,z:squadVan.van.position.z}},get parting(){return parting.map(l=>({id:l.id,x:l.o.position.x,y:l.o.position.y,z:l.o.position.z,a:l.o.rotation.y,trip:!!l.trip}))},get ghosts(){return ghosts.map(l=>({id:l.id.startsWith('van:')?'squad':l.id,x:l.o.position.x,y:l.o.position.y,z:l.o.position.z,a:l.o.rotation.y}))},get mirrors(){return [...chases].flatMap(([by,m])=>[...m.cars].map(([id,c])=>({by,id,x:c.o.position.x,y:c.o.position.y,z:c.o.position.z,a:c.o.rotation.y,twin:!!c.twin})))},get officers(){return G.officers.map(o=>({x:o.position.x,z:o.position.z,hp:o.userData.hp,knocked:!!o.userData.knock}))}}})
onEvent(125,e=>{if(e.witness&&!w.game)witness.receive(e.witness)})
