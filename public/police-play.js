import {headingTo,faceToward} from './facing.js'
import {stepNpc} from './npc-motion.js'
import {shielded} from './takecover-rules.js' // B1170: cover stops a shot from its far side
// The police in the city: wanted level, officers, squad vans, chases and arrest.
import {T,cyl,orb,group,figure,vehicle,sign,dispose} from './art.js'
import {inside,station} from './city.js'
import {grabbed,response,escalate,crimes,violent,fire,shoots,closeIn} from './chase.js'
import {enclosed,stance,slide} from './physics.js'
import {knock as knockDown,knockPose,throwTo} from './falls.js' // B1810
import {confiscate} from './weapons.js'
import {toast,busted} from './hud.js'
import {arrivalSpot,lineOfSight,approach,nearestPatrol,nearestStation,exitSpot,witnessed} from './police.js'
import {G,onFrame,testApi,onEvent,p,stats,w,net,town,outside,seats,copter,onSetup,distance,floor,roof,down,cover,witness,deed} from './game.js'
import {dress,flash} from './patrol.js'
import {officerDown} from './officers.js'
import {dismount} from './dismount.js'
import {damage,placeBody} from './wounds.js'
import {track,remote} from './interp.js'
import {pose,apply,pace,awayFrom,LIMP} from './flinch-rules.js'
import {look,target} from './police-sight.js'
import {holdGun} from './guns.js'
import {shotLine} from './shot-line.js'
import * as sound from './sound.js'
import {earn} from './earn.js'
import {tell,arrested} from './wanted.js' // B1628: the server keeps the level too
import {fineOf,seize} from './arrest-rules.js' // B1629: the bail and what is seized, the same rules as the server's
import {gearOf} from './gear-rules.js'
import {arrests,bindNet as bindArrest} from './arrest.js'
import * as cuffs from './cuffs.js' // B1666: the arrest as a struggle
import {gentle,fair,pick,behind,drive,alight,mayPin} from './pursuit-rules.js' // B1696: a calm start
import {STUN} from './police-ram-rules.js' // B1807
import {runPace} from './cuffs-rules.js' // B1689: a head start after struggling free
// Other players' chases, as the chased client reports them a few times a
// second: their officers and van are drawn here as mirrors that expire when
// the reports stop.
const {chases}=G

// Real police stations from the server's list. The nearest one is where an
// arrested player wakes up and where officers come from and go back to; until
// the list has arrived the office station serves.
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
      sign(s.marker,'POLITSEI',0,3.6,0,3,.66,'#1851a9','#ffffff',true)
    }
    if(!near&&s.marker){dispose(s.marker);s.marker=null}
    if(s.marker)s.marker.position.y=floor(s.x,s.z)
  }
}
// Officers come out of the nearest station's door when it is close by,
// otherwise from a street point out of the player's sight.
// B1696: at one or two stars not from ahead of the player, nor too close at speed (pursuit-rules.js fair).
const me=()=>({x:p.x,z:p.z,a:p.a,speed:p.ride?p.speed||0:0})
export function fromStation(){
  const home=nearestHome(p.x,p.z),lv=w.wanted,ok=(x,z)=>fair(me(),x,z,lv)
  if(distance(home)<260&&distance(home)>30){
    const spot=exitSpot(home,town.current(home.x,home.z)?.ways||[],G.walls)
    if(ok(...spot))return spot
  }
  const spot=arrivalSpot(town.current(p.x,p.z)?.ways||[],p,G.walls,gentle(lv)?ok:null)
  return ok(...spot)?spot:behind(me(),lv)
}
// B916: officers and the van from a chase report stamped with the sender's clock
// go through a snapshot track like players do; unstamped ones chase the report.
const follow=(o,u,t)=>{
  if(!Number.isFinite(t))return
  if(o.userData.track&&o.userData.unit!==u.id)o.userData.track=null
  o.userData.unit=u.id;(o.userData.track??=track({behind:150})).push({...u,t})
}
const place=(o,u,f,dt)=>{
  const at=remote.on&&o.userData.track?.step(net.clock()-o.userData.track.behind,dt)
  if(at){o.position.set(at.x,at.y,at.z);o.rotation.y=at.a}
  else{o.position.lerp(new T.Vector3(u.x,u.y,u.z),f);o.rotation.y=u.a}
}
export function showChase(by,units,van,t){
  let mirror=chases.get(by)
  if(!mirror){mirror={officers:[],van:null,until:0};chases.set(by,mirror)}
  mirror.until=G.elapsed+1.5
  while(mirror.officers.length>units.length)dispose(mirror.officers.pop())
  units.forEach((u,i)=>{
    let o=mirror.officers[i]
    if(!o||o.userData.label!==u.label){
      if(o)dispose(o)
      o=figure(outside,3);o.userData.label=u.label
      dress(o,u.label,u.armour)
      o.position.set(u.x,u.y,u.z);mirror.officers[i]=o
    }
    o.userData.target=u;follow(o,u,t)
    const h=u.hit
    if(Array.isArray(h)&&['head','body','leg'].includes(h[0])&&Number.isFinite(h[1])&&h[3]!==o.userData.flinch?.key)
      o.userData.flinch={at:G.elapsed-Math.max(0,Math.min(LIMP,h[1])),part:h[0],side:h[2]<0?-1:1,key:h[3]}
  })
  if(van&&!mirror.van){
    const o=group(outside);vehicle(o,'Van',0x15171c)
    sign(o,van.label,0,2.6,0,2,.45,'#15171c','#ffffff',true)
    o.position.set(van.x,van.y,van.z);mirror.van=o
  }
  if(!van&&mirror.van){dispose(mirror.van);mirror.van=null}
  if(mirror.van){mirror.van.userData.target=van;follow(mirror.van,{...van,id:'van'},t)}
}
export function tidyChases(dt){
  for(const [by,mirror] of chases){
    if(G.elapsed>mirror.until||!w.others.some(q=>q.id===by)){
      mirror.officers.forEach(dispose);if(mirror.van)dispose(mirror.van);chases.delete(by);continue
    }
    const f=1-Math.exp(-8*dt)
    for(const o of mirror.officers){
      const u=o.userData.target
      place(o,u,f,dt)
      if(u.down!=null){
        // B1810: the same fall as on the page whose chase it is, each knock its own.
        const how=Array.isArray(u.fall)&&u.fall.every(Number.isFinite)?u.fall:[0,0],f=o.userData.fall
        if(f?.seed===how[0])f.pose(o,f.age=Math.max(u.down,f.age+dt));else o.userData.fall={seed:how[0],age:u.down,pose:knockPose(o,how,stance(o))}
      }else{o.userData.fall=null;stepNpc(o,G.elapsed);flinching(o)}
    }
    if(mirror.van)place(mirror.van,mirror.van.userData.target,f,dt)
  }
}
let chaseReport=0,chaseSent=false
// The chased client tells the room where its officers and van are, five times
// a second, and once more when they are gone so the mirrors clear at once.
export function reportChase(){
  if(G.elapsed<chaseReport||!net.online)return
  chaseReport=G.elapsed+.2
  const units=[...G.officers,...leaving.filter(l=>l.walk).map(l=>l.o)].map(o=>({x:o.position.x,y:o.position.y,z:o.position.z,a:o.rotation.y,label:o.userData.label,armour:o.userData.lives>3,id:o.userData.id,down:o.userData.knock?G.elapsed-o.userData.knock.at:undefined,fall:o.userData.knock?.fall,
    hit:o.userData.flinch?[o.userData.flinch.part,G.elapsed-o.userData.flinch.at,o.userData.flinch.side,o.userData.flinch.key]:undefined}))
  const van=squadVan?{x:squadVan.van.position.x,y:squadVan.van.position.y,z:squadVan.van.position.z,a:squadVan.van.rotation.y,label:response(w.wanted).label}:null
  const active=units.length>0||!!van
  if(!active&&!chaseSent)return
  chaseSent=active
  net.emit({police:units,van,t:net.clock()})
}
export const allOfficers=()=>G.officers.concat(leaving.filter(l=>l.walk).map(l=>l.o))
// B1484: the police vans about, this player's squad van and those of other players' chases, for walkers to bump into.
export function vans(){
  const list=leaving.filter(l=>!l.walk).map(l=>l.o)
  if(squadVan)list.push(squadVan.van)
  for(const mirror of chases.values())if(mirror.van)list.push(mirror.van)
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
  dispose(hit);G.officers=G.officers.filter(o=>o!==hit);leaving=leaving.filter(l=>l.o!==hit)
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
// After a chase the officers calm down and walk back to the station and the
// squad van drives there. They vanish at the station or once out of sight.
let leaving=[]
export function retire(){
  for(const o of G.officers)leaving.push({o,speed:o.userData.speed*.6,walk:true,home:nearestHome(o.position.x,o.position.z)})
  G.officers=[];grab=0;freedAt=-Infinity;cuffs.release()
  if(squadVan){leaving.push({o:squadVan.van,speed:9,walk:false,home:nearestHome(squadVan.van.position.x,squadVan.van.position.z)});squadVan=null}
}
export function walkHome(dt){
  leaving=leaving.filter(({o,speed,walk,home})=>{
    const q=o.position,left=Math.hypot(home.x-q.x,home.z-q.z),a=headingTo(q,home)
    const knock=o.userData.knock
    if(knock&&G.elapsed-knock.at<1.6){tossed(o,knock);return true}
    o.userData.knock=null
    o.rotation.y=a
    approach(q,a,Math.min(left,dt*speed),G.walls);q.y=floor(q.x,q.z,q.y-(walk?.1:.08))+(walk?.1:.08)
    if(walk){stepNpc(o,G.elapsed);flinching(o)}
    if(left>2.5&&distance(q)<90)return true
    dispose(o);return false
  })
}
// Fills the squad up to the size the wanted level calls for, beside (x,z).
// K-komando and KAPO wear body armour and a dark label.
// more: only so many officers on top of those already here.
// label: whose officer it is when not the unit's (B1807: a rammed MUPO car's own).
export function spawnSquad(x,z,more=0,label=''){
  const unit=response(w.wanted),size=more?G.officers.length+more:unit.officers
  for(let i=G.officers.length;i<size;i++){
    const o=figure(outside,3),a=i*2.1,spread=i?1.4:0
    o.position.set(x+Math.sin(a)*spread,floor(x,z),z+Math.cos(a)*spread)
    Object.assign(o.userData,{id:++officerSerial,hp:unit.hp,lives:unit.hp,speed:unit.speed,label:label||unit.label})
    dress(o,label||unit.label,unit.van)
    G.officers.push(o)
  }
}
// The patrol car goes back to its route once the chase is over.
export const dropPatrol=car=>{if(patrol?.car===car)releasePatrol()}
export function releasePatrol(){
  if(patrol){patrol.car.pursuit=false;flash(patrol.car.actor,patrol.car.type,null)}
  patrol=null
}
// Every officer, police van and patrol car that could see the player,
// including those chasing other players.
export function watchers(){
  const list=[...G.officers,...leaving.map(l=>l.o)].map(o=>o.position)
  if(squadVan)list.push(squadVan.van.position)
  for(const mirror of chases.values())list.push(...mirror.officers.map(o=>o.position),...mirror.van?[mirror.van.position]:[])
  for(const t of town.tiles.values())for(const car of t.cars)if((car.police||car===patrol?.car)&&car.actor.parent)list.push(car.actor.position)
  return list
}
// Shooting in the city or running someone over draws the police for a while,
// B851: but only when police nearby see it happen. B875: pedestrians who see it call them.
export function offend(crime,seen=false){
  deed('crime',{crime})
  if(!seen&&!witnessed(p,watchers(),G.walls))return witness.crime(crime)
  w.wanted=escalate(w.wanted,crime,w.crime);w.crime=crime;tell(crime,'seen')
  // B1048: violence makes it an armed response for the rest of the chase.
  if(violent.has(crime)&&!w.armed){w.armed=true;toast('Armed police · they will shoot')}
}
// B1002: the officer thrown out of a patrol car has seen it all. They get up after the fall and give chase.
let robbed=null
// B1807: an officer gets out at (x,z) in so many seconds and gives chase, as from a robbed car.
export const officerAt=(x,z,seconds,label)=>{robbed={x,z,at:G.elapsed+seconds,label}}
// B1807: the car the player rammed comes after them itself, once accident.js lets go of it. Not when the officers of
// this chase are out already, or a squad van is on its way: then its own officer just gets out.
export function takeUp(car){
  const unit=response(w.wanted)
  if(!(w.wanted>0)||unit.van||G.officers.length>=unit.officers||car.stolen||!car.actor.parent)return false
  if(patrol?.car===car)return true
  releasePatrol();car.pursuit=true;patrol={car,since:G.elapsed};return true
}
// B1807: a chasing car that the player drove into stands a moment.
export const stall=car=>{if(patrol?.car===car)patrol.stall=G.elapsed+STUN}
export function robPatrol(x,z){
  offend(crimes.theft,true);offend(crimes.theft,true)
  robbed={x,z,at:G.elapsed+5}
}
// Caught on foot: the fine and the ammunition go, and the player wakes up at the station.
// B1629: with the server's arrest (ARREST_SERVER=on, arrest.js) the catch is a request: the server checks the chase,
// takes the bail from the server purse and the ammunition from its gear record, and answers; the arrest below then
// shows its bail. A refusal (the server has no chase for this player) lets the player go and ends the chase here
// too. Otherwise the page takes them itself as before and tells the server what it did (shadow).
onSetup(()=>bindArrest(net,w))
export function arrest(){
  if(arrests.on){
    if(arrests.ask(o=>o.ok?jail(o.bail,true):letGo()))grab=0
    return
  }
  const fine=fineOf(stats.money)
  arrests.told(fine,seize(gearOf(stats))?.took,w.wanted) // before the money and the gear change go out
  stats.money-=fine
  jail(fine,false)
}
function letGo(){
  retire();releasePatrol();policeReturn=G.elapsed+6
  w.wanted=0;w.crime='';w.armed=false;toast('The police let you go')
}
// server: the bail is already gone from the server purse and the chase ended there (no {crime:{arrest}}).
function jail(fine,server){
  retire();policeReturn=G.elapsed+6;releasePatrol()
  confiscate(stats);copter.stop()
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
export function police(dt){
  if(w.game)return
  stepOut()
  if(down())lastDown=G.elapsed // B1696
  walkHome(dt)
  if(patrol)patrol.car.speed=0 // B1807: how fast it goes now, not in the traffic before: who hit whom goes by it
  const chasing=w.wanted>0
  // B1195: slower while the police see the player, faster once it is out of the ring they search (police-sight.js).
  w.wanted=Math.max(0,w.wanted-dt*look(watchers))
  if(w.wanted<=0){
    if(chasing&&!down())toast('The police gave up')
    retire();releasePatrol();robbed=null;w.armed=false;return
  }
  const unit=response(w.wanted)
  if(robbed&&G.elapsed>=robbed.at){
    if(!unit.van&&G.elapsed<robbed.at+3)spawnSquad(robbed.x,robbed.z,1,robbed.label)
    robbed=null
  }
  if(G.officers.length<unit.officers){
    // Fallen officers are replaced only after a pause. Patrol officers step
    // out of the nearest patrol car; a K-komando or KAPO squad arrives in a
    // dark van. Without a patrol car on the streets an officer arrives on
    // foot from a nearby street point.
    if(G.elapsed<policeReturn)return
    if(unit.van){
      if(!squadVan){
        const [x,z]=fromStation()
        const van=group(outside);vehicle(van,'Van',0x15171c)
        sign(van,unit.label,0,2.6,0,2,.45,'#15171c','#ffffff',true)
        van.position.set(x,floor(x,z),z);squadVan={van,since:G.elapsed}
      }
      const c=squadVan.van.position,a=Math.atan2(c.x-p.x,c.z-p.z)
      squadVan.van.rotation.y=a
      approach(c,a,Math.min(distance(c),dt*14),G.walls);c.y=floor(c.x,c.z)+.08
      if(distance(c)>9&&G.elapsed-squadVan.since<10)return
      spawnSquad(c.x+Math.cos(a)*2.2,c.z-Math.sin(a)*2.2)
    }else{
      if(patrol&&!patrol.car.actor.parent)releasePatrol()
      if(!patrol){
        const cars=[...town.tiles.values()].flatMap(t=>t.cars),car=gentle(w.wanted)?pick(cars.filter(c=>c.police&&c.actor.parent&&!c.crash),c=>c.actor.position,me(),w.wanted):nearestPatrol(cars,p)
        if(car){car.pursuit=true;patrol={car,since:G.elapsed}}
      }
      if(patrol?.car.crash){patrol.since=G.elapsed;return} // B1807: rammed, still stunned (accident.js)
      if(patrol?.stall>G.elapsed)return
      if(patrol){
        // B1696: gently at first: behind the player, speeding up, waiting rather than meeting them head-on.
        const c=patrol.car.actor.position,age=G.elapsed-patrol.since,go=drive(c,me(),w.wanted,age,dt)
        // B1807: one that is there already (rammed) lets its officer out where it stands, it does not turn round first.
        const there=alight(distance(c),age,me(),w.wanted)
        if(there)go.step=0
        const a=go.step>0?Math.atan2(c.x-go.x,c.z-go.z):patrol.car.actor.rotation.y
        patrol.car.actor.rotation.y=a;flash(patrol.car.actor,patrol.car.type,G.elapsed)
        if(go.step>0){approach(c,a,go.step,G.walls);patrol.car.speed=go.step/Math.max(dt,.001)}c.y=floor(c.x,c.z)+.08
        if(!there)return
        spawnSquad(c.x+Math.cos(a)*1.7,c.z-Math.sin(a)*1.7,0,patrol.car.mupo?'MUPO':'')
      }else{
        const [x,z]=fromStation()
        spawnSquad(x,z)
      }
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
    const step=closeIn(w.armed,d,seen,Math.min(to===p?distance(q):Math.hypot(q.x-to.x,q.z-to.z),dt*runPace(o.userData.speed+w.wanted*.05,G.elapsed-freedAt)*flinchPace(o)))
    approach(q,a,step,G.walls);q.y=floor(q.x,q.z)+.1
    stepNpc(o,G.elapsed);flinching(o)
    if(w.armed)armed(o,d,seen)
    if(distance(q)<1.4&&Math.abs(p.y-q.y)<2&&lineOfSight(q,p,G.walls)){reach=true;holding++}
  }
  // In a car the officers only get hits in; on a bike or scooter they pull the rider off.
  if(reach&&enclosed(p.ride||p.seat?.type)&&G.elapsed>nextHit){damage(12,null,'Police');nextHit=G.elapsed+.9}
  else if(reach&&p.ride)dismount(true)
  else if(reach&&p.seat&&!enclosed(p.seat.type))seats.out(true)
  // B1666: the catch is a struggle (cuffs.js): the officers in reach pin the player, the cuffs take time, and
  // Space thrown fast enough throws the officers off. The arrest comes only once the cuffs are on.
  // B1696: a gentle chase pins nobody until they have been on their feet a while after a crash or a fall.
  cuffs.takedown(dt,reach&&!p.ride&&!p.seat&&!down()&&mayPin(w.wanted,G.elapsed-lastDown)?holding:0)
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
let shots=0
// Other players' chase reports, and their hits on this client's officers through its mirrors.
onEvent(160,(e,by)=>{if(Array.isArray(e.police))showChase(by,e.police,e.van,e.t)})
onEvent(170,e=>{if(e.officerHit?.owner===net.id&&!w.game)hitOfficer(allOfficers().find(o=>o.userData.id===e.officerHit.id),false,e.officerHit.knock,Math.max(.1,Math.min(4,Number(e.officerHit.power)||1)),
  ['head','body','leg'].includes(e.officerHit.part)?e.officerHit.part:null,Array.isArray(e.officerHit.from)&&e.officerHit.from.every(Number.isFinite)?{x:e.officerHit.from[0],z:e.officerHit.from[1]}:null)})
onFrame(400,dt=>police(dt))
onFrame(410,dt=>tidyChases(dt))
onFrame(430,()=>reportChase())
onFrame(460,()=>showStations())
testApi({arrest,offend,watchers,armedPolice:{get shots(){return shots},get armed(){return !!w.armed}},
  // B1666: the officers on the ground, for a browser probe (a nested object keeps the getter live).
  police:{get officers(){return G.officers.map(o=>({x:o.position.x,z:o.position.z,hp:o.userData.hp,knocked:!!o.userData.knock}))}}})
onEvent(125,e=>{if(e.witness&&!w.game)witness.receive(e.witness)})
