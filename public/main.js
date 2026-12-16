import {T,box,cyl,orb,group,person,vehicle,flats,crate,sign,dispose,batch,ink,white,mint} from './art.js'
import {wheelSpots,wheelHit} from './tyres.js'
import {city,inside,distance as lineDistance,solid,local,station,hospital,barber} from './city.js'
import {crimes,grabbed,bail,threatAngle,response,escalate} from './chase.js'
import {keepRecent,sweep} from './bodies.js'
import {nearby,arrival} from './rail.js'
import {DRINKS,moveSpeed,drinkUntil} from './boost.js'
import {contact,offRoad,roadPitch} from './motion.js'
import {drive,enclosed,tumble,vehicles,slide,stride} from './physics.js'
import {frameShoulder,measureRoom,missDistance,traceShot} from './shoulder.js'
import {zoomed,heatUp,coolDown,shotSpread,recoil,settle,hitsBody} from './aim.js'
import {weapons,grenade,armory,arm,roundsOf,addRounds,buyRounds,buyWeapon,buyGrenade,buyDrone,buyBomb,cycle,confiscate,hitDamage,blastDamage} from './weapons.js'
import {grenades} from './grenade.js'
import {drones} from './drone.js'
import {holdGun,raiseArms} from './guns.js'
import {watchCheats,applyCheat,applyMotherlode} from './cheat.js'
import {acting} from './acts.js'
import {dish,serve,statue,quips} from './dish.js'
import {join} from './join.js'
import {connect} from './net.js'
import {entrances,visit} from './places.js'
import {airlift} from './airlift.js'
import {pops} from './pop.js'
import {recharge} from './pop-rules.js'
import {carefulTrip,parkedAside} from './courtesy.js'
import {swim} from './sea.js'
import {mayor} from './mayors.js'
import {salonReactions} from './reactions.js'
import {scars} from './cracks.js'
import {phone} from './phone.js'
import {wallSpot,paintWalls} from './graffiti.js'
import {hud,toast,knockout,feed,busted,hurt,ko} from './hud.js'
import {moves,guard,dodge,dodgeTurn,doubleTap,evading,reach,guarded,strikeDamage,fightPose,dodgeSlack} from './fists.js'
import {headshot} from './feed.js'
import {arrivalSpot,lineOfSight,approach,nearestPatrol,nearestStation,exitSpot,witnessed} from './police.js'
import {courier,workshop} from './jobs.js'
import {wrecks} from './wreck.js'
import {rammed,harm,reach as blastReach,burnSeconds} from './fuel.js'
import {weather} from './weather.js'
import {separate} from './spacing.js'
import {cityMinutes,daylightAt,sunWay} from './clock.js'
import * as sound from './sound.js'
import {skidMarks} from './skids.js'
import {taxis,cab as taxiCar,green} from './taxi.js'
import {fares as taxiJob} from './fares.js'
import {passengers,seatOf,together,sit} from './seats.js'
import {talker} from './talk.js'
import {witnesses} from './witness.js'
import {covers} from './cover.js'
import {shopping} from './market.js'
import {hoisting} from './flag.js'
import {covered} from './cover-rules.js'
import {load,restore,watch,holding} from './resume.js'
import {touchControls} from './touch.js'
import {slopes} from './slopes.js'
import {skiing} from './ski.js'

const canvas=document.querySelector('#game')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.05,1100)
scene.background=new T.Color(0x86d6ff);scene.fog=new T.Fog(0xcce6eb,58,365)
const sky=new T.HemisphereLight(0xfffaff,0xcac9ff,1.85)
const sun=new T.DirectionalLight(0xfff0cc,2.1)
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:160})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035
scene.add(sky,sun,sun.target)
function size(){
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
window.onresize=size;size()
const domeGeo=new T.SphereGeometry(680,32,36)
const tints=[],horizon=new T.Color(0xd0eeff),blue=new T.Color(0x219eff)
for(let i=0;i<domeGeo.attributes.position.count;i++){
  const y=domeGeo.attributes.position.getY(i)
  horizon.clone().lerp(blue,T.MathUtils.smoothstep(y,-42,305)).toArray(tints,tints.length)
}
domeGeo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
const dome=new T.Mesh(domeGeo,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,fog:false,depthWrite:false}))
dome.renderOrder=-1;scene.add(dome)
// Clouds stand still over the whole playable area and drift with the wind,
// so moving players pass under them instead of carrying them along.
const clouds=group(scene)
for(let i=0;i<10;i++)for(let j=0;j<10;j++){
  // The pattern repeats every five cells (cloudPeriod in weather.js).
  const u=i%5,v=j%5,x=-2300+i*340+(u*37+v*13)%97,z=-1500+j*340+(u*11+v*29)%83,k=u+v*3
  // Above the tallest landmark, Oleviste at 124 m, so no tower pokes through a cloud.
  for(let n=-2;n<=2;n++)orb(clouds,white,x+n*9,150+k%7*12-Math.abs(n)*3,z,26,20-Math.abs(n)*4,21)
}
batch(clouds)
const updateWeather=weather(scene,sky,sun,dome,clouds,sound.thunder)
await document.fonts.load('900 18px DM')
const plugins=await Promise.all((await (await fetch('/plugins')).json()).map(async id=>({id,...await import('./plugins/'+id+'/index.js')})))
const spawn={...local(10.65,6.1),a:-Math.PI/4-.18,y:.1}
const stats=arm({health:100,money:250,ammo:90})
const p={...spawn,room:'city',look:0,name:'',ride:'',carry:false,moving:false,meal:0,get health(){return stats.health}}
const outside=group(scene),town=city(outside,plugins)
const wreck=wrecks(outside,sound.thud,sound.boom)
const saved=load()
const skipped=await join({p,scene,town,renderer,camera,sun,skip:!!saved})
const net=connect(p,receive,receiveContact,toast)
const bubbles=pops(outside)
let popReady=0
const drawTags=paintWalls(outside,net)
const damageMarks=scars(outside),comments=salonReactions(),skids=skidMarks(outside)
let leader,venueDoor
const keys=new Set(),actors=new Map(),parked=new Map(),blocks=new Map()
let walls=[],rides=[],officers=[],rideId='',held='',vy=0,grounded=true,air=0,pitch=.126,wall=null,kick=0,elapsed=0,lastShot=-1,action
// Camera offset to the right: per metre of camera distance, and in metres at the crosshair.
let shoulder=.135,aimSide=0
// Holding the right button: zoom eases between 0 and 1, sight is the line under the crosshair.
let aimHeld=false,zoom=0,heat=0,kicked=0,sight={y:0,drop:0},shake=0
const aiming=()=>aimHeld&&!copter.flying&&!ui.modal&&!p.ride&&!p.carry&&!down()&&!rescue&&!w.game?.manifest.peaceful
const steady=()=>aiming()&&zoom>.5
// How far up the view tilts. Aiming allows more, so a drone overhead can be shot down.
const highest=()=>-.48-.6*zoom
// The chosen weapon counts in the city. Minigames always use the pistol.
let selected=0,fireHeld=false,lastThrow=-9
const armed=()=>w.game?0:selected
const gun=()=>weapons[armed()]
const restless=()=>p.ride?Math.abs(p.speed||0)>1:p.moving
const roof=(b,x,z)=>b.roofAt?.(x,z)??b.h
const floor=(x,z)=>p.room==='city'?town.height(x,z):0
const distance=(q,u=p)=>Math.hypot(q.x-u.x,q.z-u.z)
const w={outside,p,stats,ground:({x,z})=>floor(x,z),boostUntil:0,fists:false,net,toast,keys,scene,root:outside,game:null,wanted:0,crime:'',back:null,solids:[],distance,
  get others(){return net.players.filter(q=>q.id!==net.id&&q.room===p.room&&!this.game?.hidden?.(q))},
  get members(){return [net.id,...this.others.map(q=>q.id)].sort((a,b)=>a-b)},
  get state(){return net.state},
  change:(...args)=>net.change(...args),emit:e=>net.emit(e),now:net.now,
  prompt(key,label,fn){action={key,label,fn}},
  wall(x,z,width,depth,h,c){box(this.root,c,x,h/2,z,width,h,depth);this.solids.push(solid(x,z,width,depth,h))},
  get rounds(){return copter.flying?stats.bombs:roundsOf(stats,armed())},
  get weapon(){return copter.flying?'Droon · pommid':w.game?.manifest.peaceful?'':w.fists&&!w.game?'0 · Fists':(armed()+1)+' · '+gun().name+(w.game||!stats.grenades?'':' · Q granaat '+stats.grenades)+(w.game||!stats.drone?'':' · 6 droon')},
  warp(x,z,a=0){Object.assign(p,{x,z,a,y:0});vy=kick=0;pitch=.126},
  name:id=>net.players.find(q=>q.id===id)?.name||'P'+id,
  damage,shoot,events:new EventTarget()}
const cab=w.taxi=taxis({p,stats,town,floor,root:outside,toast,
  ready:()=>w.game?'Taxis drive only in the city':p.ride||p.seat?'Get out of the vehicle first':p.carry?'Place your crate first':down()||rescue?'Not now':''})
const ui=hud(w,town,plugins)
const help=airlift(w)
const jobs=courier(w)
// A stolen Takso can take fares (fares.js). p.cab draws it green for everyone.
const fares=w.fares=taxiJob({p,stats,town,root:outside,toast,street:town.street,
  driving:()=>!w.game&&p.ride==='Car'&&!!p.cab&&!cab.riding&&!p.seat})
const skillKey=()=> 'schoolSprint:'+p.name.trim().toLowerCase()
let trained=false,student
function learnSprint(){
  trained=true
  try{localStorage.setItem(skillKey(),'1')}catch{}
  toast('Kool läbitud · jooks +10%')
}
const deeds=new Set()
function visitHome(game){
  const key='apartment:'+p.name.trim().toLowerCase()
  try{if(localStorage.getItem(key)==='1')deeds.add(key)}catch{}
  if(deeds.has(key))return enter(game)
  releaseMouse()
  const price=game.manifest.price
  ui.purchase(price,()=>{
    if(w.game||p.ride||p.seat||p.carry||distance(local(...game.manifest.at))>=2.1||deeds.has(key))return
    if(stats.money<price)return toast('Korteri jaoks on vaja €'+price)
    stats.money-=price;deeds.add(key)
    try{localStorage.setItem(key,'1')}catch{toast('Võti kehtib selle mängukorra lõpuni')}
    enter(game)
  })
}
const phoneApp=phone(w)
const seats=passengers({p,net,actors,toast,name:w.name,others:()=>w.others,
  blocked:(x,z,y)=>walls.some(b=>inside(b,x,z)&&b.h>y+.3),reset:()=>{vehicleLook=vy=0}})
// Ski slopes (slopes.js): the hut, lifts and bus stop, and gliding on skis or a snowboard.
const slope=slopes({p,w,net,toast,floor,solids:()=>walls,inside,travel})
// Session resume (resume.js): a reload of this tab continues from the saved spot and stats.
const tilt={get:()=>pitch,set:v=>{pitch=v}},weapon={get:()=>selected,set:v=>{selected=v}}
if(skipped)restore(saved,{p,stats,w,net,spawn,pitch:tilt,weapon,toast})
watch({p,stats,w,pitch:tilt,weapon,exit,dismount:()=>p.seat?seats.out():dismount()})
function enter(game){
  if(p.ride||p.seat||p.carry)return toast('Dismount or place your crate first')
  w.back={x:p.x,y:p.y,z:p.z,a:p.a}
  w.game=game;outside.visible=false;w.root=group(scene);w.solids=[];p.room=game.id
  net.update();game.enter(w);net.update();w.events.dispatchEvent(new Event('enter'))
}
function exit(){
  if(!w.game)return
  w.game.exit();dispose(w.root);w.root=outside;outside.visible=true
  // The room's fallen bodies went with its root; the city ones stay.
  bodies=bodies.filter(b=>b.room==='city')
  Object.assign(p,w.back,{room:'city'});w.game=null;w.solids=[];vy=kick=0;pitch=.126
  net.update();w.events.dispatchEvent(new Event('exit'))
}
function receive(e,by){
  if(by===null&&e.pop){bubbles.add(e.pop);return}
  if(e.hit===net.id&&(w.game||!p.chill))damage(hitDamage(w.game?0:e.w,e.n,e.head===true),by,'Environment',e.head===true)
  if(!w.game&&Array.isArray(e.grenade))thrown.add(e.grenade,by,false)
  if(!w.game&&Array.isArray(e.bomb))thrown.add(e.bomb,by,false,true)
  if(e.droneHit?.id===net.id&&!w.game){const at=copter.hit(e.droneHit.power,w.name(by));if(at){wreck.burst(at,p,elapsed);net.emit({wreck:at})}}
  if(!w.game&&Array.isArray(e.boom)){thrown.clear(by);blast(e.boom,by)}
  if(e.feed){
    feed(w.name(e.feed.by),w.name(by),e.feed.head===true)
    if(e.feed.fists===true&&e.feed.by===net.id){ko();toast('KO · '+w.name(by))}
  }
  if(e.dodged===net.id)toast(w.name(by)+' dodged')
  if(e.tyre?.to===net.id&&!w.game&&wheelSpots[p.ride]&&!cab.riding&&[0,1,2,3].includes(e.tyre.wheel)&&!(p.tyres>>e.tyre.wheel&1)){
    p.tyres=(p.tyres||0)|1<<e.tyre.wheel;sound.pop(0);net.update()
    toast('Flat tyre · '+w.name(by))
  }
  if(e.body)placeBody(e.body)
  if(!w.game&&e.wreck)wreck.burst(e.wreck,p,elapsed)
  if(!w.game&&e.fuel&&typeof e.fuel.id==='string'&&[e.fuel.x,e.fuel.y,e.fuel.z].every(Number.isFinite))fuelBlast(e.fuel,by)
  if(e.witness&&!w.game)witness.receive(e.witness)
  if(typeof e.stolen==='string'){town.steal(e.stolen);if(!w.game)acts.theft(by,e.stolen,elapsed)}
  if(e.act==='spray'&&!w.game)acts.spray(actors.get(by),elapsed)
  if(e.market&&!w.game)market.receive(e.market,by)
  if(e.eat===1)toast(w.name(by)+' sööb seapraadi')
  if(Array.isArray(e.police))showChase(by,e.police,e.van)
  // Another player shot one of this client's officers through its mirror.
  if(e.officerHit?.owner===net.id&&!w.game)hitOfficer(allOfficers().find(o=>o.userData.id===e.officerHit.id),false,e.officerHit.knock,Math.max(.1,Math.min(4,Number(e.officerHit.power)||1)))
  if(e.npc&&!w.game){placeBody(e.npc.body);town.fell(e.npc.id,e.npc.until)}
  if(Array.isArray(e.trace))trace([e.trace,...e.traces||[]],weapons[e.w]?.tone)
  w.game?.receive?.(e,by)
}
// B878: no player can hurt another who has just joined or woken up, or who is
// still waiting for the ambulance.
const cover=covers({p,net,toast,w,resumed:skipped})
function damage(amount,by,source='Environment',head=false){
  if(!(amount>0)||by!=null&&!w.game&&(cover.on||rescue))return
  const from=by!=null?w.others.find(q=>q.id===by):source==='Police'?nearestOfficer()?.position:null
  hurt(from?threatAngle(p,from):NaN)
  stats.health=Math.max(0,stats.health-amount)
  if(stats.health)return
  knockout(by==null?source:w.name(by))
  if(source==='Fists')ko()
  // The knocked-out player tells the room, so everyone's feed shows the same line.
  if(by!=null){feed(w.name(by),w.name(net.id),head);net.emit({feed:{by,head,fists:source==='Fists'}})}
  stats.health=100;stats.money=Math.max(0,stats.money-15);w.boostUntil=0
  if(w.game){leaveBody();w.game.defeat?.(by);return}
  if(p.ride)dismount()
  seats.out()
  // In the city the player lies where they fell until the ambulance arrives.
  p.fall=net.now();w.wanted=0;w.crime='';vy=0
  callAmbulance()
}
let bodies=[],rescue=null
// Other players' chases, as the chased client reports them a few times a
// second: their officers and van are drawn here as mirrors that expire when
// the reports stop.
const chases=new Map()
// Real police stations from the server's list. The nearest one is where an
// arrested player wakes up and where officers come from and go back to; until
// the list has arrived the office station serves.
let stations=[]
fetch('/stations').then(r=>r.json()).then(list=>{stations=list.map(([x,z,name])=>({x,z,name,marker:null}))}).catch(()=>{})
function nearestHome(x,z){return nearestStation(stations,x,z,station)}
// A blue light and a sign mark each station near the player.
function showStations(){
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
function fromStation(){
  const home=nearestHome(p.x,p.z)
  if(distance(home)<260&&distance(home)>30)return exitSpot(home,town.current(home.x,home.z)?.ways||[],walls)
  return arrivalSpot(town.current(p.x,p.z)?.ways||[],p,walls)
}
function showChase(by,units,van){
  let mirror=chases.get(by)
  if(!mirror){mirror={officers:[],van:null,until:0};chases.set(by,mirror)}
  mirror.until=elapsed+1.5
  while(mirror.officers.length>units.length)dispose(mirror.officers.pop())
  units.forEach((u,i)=>{
    let o=mirror.officers[i]
    if(!o||o.userData.label!==u.label){
      if(o)dispose(o)
      o=person(outside,3);o.userData.label=u.label
      dress(o,u.label,u.armour)
      o.position.set(u.x,u.y,u.z);mirror.officers[i]=o
    }
    o.userData.target=u
  })
  if(van&&!mirror.van){
    const o=group(outside);vehicle(o,'Van',0x15171c)
    sign(o,van.label,0,2.6,0,2,.45,'#15171c','#ffffff',true)
    o.position.set(van.x,van.y,van.z);mirror.van=o
  }
  if(!van&&mirror.van){dispose(mirror.van);mirror.van=null}
  if(mirror.van)mirror.van.userData.target=van
}
function tidyChases(dt){
  for(const [by,mirror] of chases){
    if(elapsed>mirror.until||!w.others.some(q=>q.id===by)){
      mirror.officers.forEach(dispose);if(mirror.van)dispose(mirror.van);chases.delete(by);continue
    }
    const f=1-Math.exp(-8*dt)
    for(const o of mirror.officers){
      const u=o.userData.target
      o.position.lerp(new T.Vector3(u.x,u.y,u.z),f);o.rotation.y=u.a
      if(u.down!=null)(o.userData.fall??=tumble())(o,u.down);else o.userData.animate(elapsed,true)
    }
    if(mirror.van){const v=mirror.van.userData.target;mirror.van.position.lerp(new T.Vector3(v.x,v.y,v.z),f);mirror.van.rotation.y=v.a}
  }
}
let chaseReport=0,chaseSent=false
// The chased client tells the room where its officers and van are, five times
// a second, and once more when they are gone so the mirrors clear at once.
function reportChase(){
  if(elapsed<chaseReport||!net.online)return
  chaseReport=elapsed+.2
  const units=[...officers,...leaving.filter(l=>l.walk).map(l=>l.o)].map(o=>({x:o.position.x,y:o.position.y,z:o.position.z,a:o.rotation.y,label:o.userData.label,armour:o.userData.lives>3,id:o.userData.id,down:o.userData.knock?elapsed-o.userData.knock.at:undefined}))
  const van=squadVan?{x:squadVan.van.position.x,y:squadVan.van.position.y,z:squadVan.van.position.z,a:squadVan.van.rotation.y,label:response(w.wanted).label}:null
  const active=units.length>0||!!van
  if(!active&&!chaseSent)return
  chaseSent=active
  net.emit({police:units,van})
}
// A fallen copy of a character stays where they went down, newest few only.
function placeBody({x,y,z,a,look,profile}){
  const o=group(w.root),body=person(o,look,profile)
  body.userData.outline?.()
  o.position.set(x,y,z);o.rotation.y=a
  tumble()(body,1.1)
  const {kept,dropped}=keepRecent(bodies,{o,at:elapsed,room:p.room})
  bodies=kept
  for(const b of dropped)dispose(b.o)
}
function leaveBody(){
  const body={x:p.x,y:p.y,z:p.z,a:p.a,look:p.look,profile:p.profile}
  placeBody(body);net.emit({body})
}
function tidyBodies(){
  const {kept,gone}=sweep(bodies,elapsed)
  bodies=kept
  for(const b of gone)dispose(b.o)
}
// The ambulance is local to this player's session, like the police.
function callAmbulance(){
  const [x,z]=arrivalSpot(town.current(p.x,p.z)?.ways||[],p,walls)
  const van=group(outside)
  vehicle(van,'Van',0xf4f4f4)
  box(van,0xd5262b,0,1.55,-.3,.9,.22,.08);box(van,0xd5262b,0,1.55,-.3,.22,.9,.08)
  orb(van,0x3d8bff,0,2.12,.3,.3,.22,.3)
  sign(van,'KIIRABI',0,2.6,0,1.9,.45,'#ffffff','#d5262b',true)
  van.position.set(x,floor(x,z),z)
  rescue={van,since:elapsed}
  toast('Ambulance on its way')
}
function ambulance(dt){
  if(!rescue)return
  const q=rescue.van.position,a=Math.atan2(q.x-p.x,q.z-p.z)
  rescue.van.rotation.y=a
  approach(q,a,Math.min(distance(q),dt*12),walls);q.y=floor(q.x,q.z)
  if(distance(q)>4&&elapsed-rescue.since<5)return
  dispose(rescue.van);rescue=null
  leaveBody()
  Object.assign(p,hospital);vy=0;cover.start(true);toast('Hospital · −€15')
}
function trace(rays,tone){
  if(!w.game)for(const [x,,z,X,Y,Z] of rays)damageMarks.add(elapsed,walls,x,z,X,Y,Z)
  sound.shot(Math.hypot(rays[0][0]-p.x,rays[0][2]-p.z),tone)
  const geom=new T.BufferGeometry().setFromPoints(rays.flatMap(([x,y,z,X,Y,Z])=>[new T.Vector3(x,y,z),new T.Vector3(X,Y,Z)]))
  const o=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xffe26b}));scene.add(o)
  setTimeout(()=>{o.removeFromParent();geom.dispose();o.material.dispose()},100)
}
// How far a shot may stray now. The shotgun's pellets spread on top of this.
const strayNow=exact=>shotSpread(restless(),heat,exact)*gun().spread+(exact?0:gun().hip||0)
const coneNow=exact=>(gun().cone||0)*(exact?.65:1)
// One bullet or pellet. From the hip it is levelled towards a target, an aimed
// one goes exactly where the crosshair points.
function castShot(targets,exact,turn,rise){
  const {range,pellets}=gun(),angle=p.a+turn,dx=-Math.sin(angle),dz=-Math.cos(angle)
  const heightAt=exact?d=>sight.y-(sight.drop-rise)*d:d=>p.y+1.25-(pitch-.126-rise)*d
  let length=range,target
  for(const q of targets){
    if(!q)continue
    const u=q.x-p.x,v=q.z-p.z,d=u*dx+v*dz
    if(d<=0||d>=length)continue
    const miss=missDistance(u,v,dx,dz,aimSide),height=heightAt(d)-q.y
    if(exact?hitsBody(miss,d,height):miss<(pellets?.5:.76+d*.035)&&Math.abs(height-1.25)<3.2){target=q;length=d}
  }
  if(exact&&!target&&sight.drop>0)length=Math.min(length,Math.max(1,(sight.y-p.y)/sight.drop))
  const aim=heightAt(length)
  const head=target?.id!=null&&headshot(aim-target.y)
  const endY=target&&!exact?target.y+(head?1.72:1):aim
  const slope=(endY-p.y-1.25)/length
  const end=traceShot(p,dx,dz,aimSide,length,slope,walls,target)
  const ray=[p.x+dz*.25,p.y+1.25,p.z-dx*.25,end.x,end.y,end.z].map(n=>Math.round(n*100)/100)
  return {target:end.hit?target:null,head,ray}
}
function shoot(){
  if(!w.game&&p.chill)return toast("Rahulik režiim · P")
  const g=gun(),index=armed()
  if(ui.modal||down()||rescue||p.carry||w.game?.manifest.peaceful||elapsed-lastShot<g.delay)return
  if(!roundsOf(stats,index)){fireHeld=false;return toast('R · Buy ammo')}
  addRounds(stats,index,-1);lastShot=elapsed
  if(!w.game)offend(crimes.shooting)
  const targets=w.others.filter(q=>(w.game?(w.game.enemy?.(q.id)??true):!q.chill)&&!together(q,p,net.id))
  if(!w.game){
    targets.push(...copter.targets(),...officers.map(o=>o.position))
    for(const mirror of chases.values())targets.push(...mirror.officers.map(o=>o.position))
    for(const t of town.tiles.values())for(const {actor} of t.walkers)if(actor.visible&&distance(actor.position)<g.range+2)targets.push(actor.position)
  }
  if(w.game?.bot)targets.push(w.game.bot())
  const exact=steady(),either=()=>Math.random()*2-1,spread=strayNow(exact),cone=coneNow(exact)
  const turn=either()*spread,rise=either()*spread*.6,hits=new Map(),rays=[]
  for(let i=0;i<(g.pellets||1);i++){
    const {target,head,ray}=castShot(targets,exact,turn+either()*cone,rise+either()*cone*.6)
    rays.push(ray)
    if(!target)continue
    const hit=hits.get(target)||{n:0,head:false}
    hit.n++;hit.head||=head;hits.set(target,hit)
  }
  heat+=(heatUp(heat)-heat)*g.heat
  trace(rays,g.tone)
  if(!w.game)for(const ray of rays)shootTyre(ray)
  // One message per player hit. The first one also carries the traces.
  const struck=[...hits].filter(([q])=>q.id!=null),shot={trace:rays[0],w:index}
  if(rays.length>1)shot.traces=rays.slice(1)
  const [first,...rest]=struck.map(([q,{n,head}])=>({hit:q.id,head,n,w:index}))
  net.emit({...shot,...first})
  for(const hit of rest)net.emit(hit)
  const kick=recoil(exact)*g.kick
  pitch-=kick;kicked+=kick*.75
  for(const [target,{n,head}] of hits)strike(target,head,hitDamage(index,n,head)/25)
}
// B872: a bullet passing through a tyre flattens it. The first tyre along the
// ray counts: another player's ride (that player's client owns its state), a
// parked ride in the shared room state, a traffic car or a bus (both local).
function tyreTargets(){
  const list=[]
  for(const q of w.others)if(wheelSpots[q.ride]&&!q.chill&&!together(q,p,net.id))list.push({v:{type:q.ride,x:q.x,y:q.y,z:q.z,a:q.a},player:q})
  for(const v of rides)if(wheelSpots[v.type]&&distance(v)<90)list.push({v:{...v,y:floor(v.x,v.z)+.09},ride:v})
  for(const t of town.tiles.values())for(const car of t.cars)if(!car.stolen&&distance(car.actor.position)<90)
    list.push({v:{type:car.type,...car.actor.position,a:car.actor.rotation.y},car})
  for(const bus of town.transit.live)if(bus.kind!==4&&distance(bus)<90)
    list.push({v:{type:'Bus',...bus.parts[0].position,a:bus.parts[0].rotation.y},bus})
  return list
}
function shootTyre(ray){
  let best=null
  for(const target of tyreTargets()){
    const hit=wheelHit(target.v,ray)
    if(hit&&!(best?.t<=hit.t))best={...target,...hit}
  }
  if(!best)return
  const {wheel,player,ride,car,bus}=best,bit=1<<wheel
  sound.pop(distance(best.v))
  if(player){net.emit({tyre:{to:player.id,wheel}});return toast('Tyre · '+w.name(player.id))}
  if(ride){
    if(!(ride.tyres&bit))net.change({['ride:'+ride.id]:{...ride,tyres:(ride.tyres||0)|bit}})
    return toast('Tyre shot flat')
  }
  const held=car||bus
  if(held.tyres&bit)return
  held.tyres=(held.tyres||0)|bit
  flats(car?car.actor:bus.parts[0],car?car.type:'Bus',held.tyres)
  toast('Tyre shot flat')
}
// What the shooter's own client does about a hit. Power 1 is one pistol bullet.
function strike(target,head,power){
  if(!w.game&&covered(target,net.now()))return toast(w.name(target.id)+' on kaitse all · '+Math.ceil((target.safe-net.now())/1000)+' s')
  if(target.id)return toast((head?'Headshot · ':'Hit · ')+w.name(target.id))
  if(target.pilot!=null){net.emit({droneHit:{id:target.pilot,power}});return toast('Hit · Droon')}
  if(w.game)return w.game.hitBot?.()
  // A mirror of another player's officer: the hit goes to the client that
  // runs that chase, and the next chase report shows the result to everyone.
  for(const [owner,mirror] of chases){
    const o=mirror.officers.find(o=>o.position===target)
    if(o){net.emit({officerHit:{owner,id:o.userData.target.id,power}});toast('Hit · '+o.userData.label);return}
  }
  const officer=allOfficers().find(o=>o.position===target)
  if(officer)return hitOfficer(officer,true,null,power)
  for(const t of town.tiles.values())for(const walker of t.walkers)if(walker.actor.position===target)return shootWalker(walker)
}
const thrown=grenades(outside,(x,z)=>floor(x,z),(x,y,z)=>walls.some(b=>b.h>y&&!(b.base>y)&&inside(b,x,z,.1)))
// B841: the bomb drone (drone.js). The body stays where it stood while flying.
const copter=drones({p,stats,net,root:outside,toast,floor,buzz:sound.buzz,others:()=>w.game?[]:w.others,
  walls:()=>walls,hits:(list,x,y,z,r)=>list.some(b=>!(b.base>y+.3)&&b.h>y-r&&inside(b,x,z,r)&&roof(b,x,z)>y-r),
  refuse:flying=>p.chill?'Rahulik režiim · P':w.game||p.ride||p.seat||p.carry||passenger||cab.riding||p.swimming||down()||rescue?flying?'Droon tuli tagasi':'Drooni lennutad jalgsi':!flying&&!grounded?'Drooni lennutad maa pealt':'',
  throwBomb(flight){thrown.add(flight,net.id,true,true);net.emit({bomb:flight})}})
function throwGrenade(){
  if(p.chill)return toast('Rahulik režiim · P')
  if(p.ride||p.carry||down()||rescue||elapsed-lastThrow<grenade.delay)return
  if(!stats.grenades)return toast('Granaate müüb relvapood')
  stats.grenades--;lastThrow=elapsed
  const dx=-Math.sin(p.a),dz=-Math.cos(p.a),speed=13
  const flight=[p.x+dx*.5,p.y+1.5,p.z+dz*.5,dx*speed,5-(pitch-.126)*speed,dz*speed].map(n=>Math.round(n*100)/100)
  thrown.add(flight,net.id,true);net.emit({grenade:flight})
}
// Every client applies the blast to its own player. The thrower's client also
// handles the officers and walkers around it.
function blast([x,y,z],by){
  if(![x,y,z].every(Number.isFinite))return
  // B849: the range check comes first, so only the few people within the
  // radius pay for a line-of-sight walk, not every walker in nine tiles.
  const at={x,y,z},reach=q=>{
    const hurt=blastDamage(Math.hypot(q.x-x,q.y-y,q.z-z))
    return hurt&&lineOfSight(at,q,walls)?hurt:0
  }
  wreck.burst(at,p,elapsed)
  const own=by===net.id,hurtBy=p.chill||down()||rescue?0:reach(p)
  if(own){
    offend(crimes.explosion)
    for(const o of allOfficers()){const hurt=reach(o.position);if(hurt)hitOfficer(o,true,null,hurt/25)}
    for(const [owner,mirror] of chases)for(const o of mirror.officers){const hurt=reach(o.position);if(hurt)net.emit({officerHit:{owner,id:o.userData.target.id,power:hurt/25}})}
    for(const t of town.tiles.values())for(const walker of t.walkers)if(walker.actor.visible&&reach(walker.actor.position))shootWalker(walker)
  }
  if(!hurtBy)return
  // Bodywork takes half of the blast and a dent.
  if(enclosed(p.ride))p.wear=Math.min(3,(p.wear||0)+1)
  damage(enclosed(p.ride)?Math.ceil(hurtBy/2):hurtBy,own?null:by,'Granaat')
}
// A shot walker goes down where they stand: everyone gets the body and the
// walker stays off the street for a while.
function shootWalker({actor,look,profile,id},quiet){
  const q=actor.position,body={x:q.x,y:q.y,z:q.z,a:actor.rotation.y,look,profile},until=net.now()/1000+25
  placeBody(body);town.fell(id,until)
  net.emit({npc:{id,body,until}})
  if(!quiet)toast('Hit · Pedestrian')
}
// A petrol pump rammed at speed goes up. Every client draws the fireball and
// burns the island, and hurts its own player if close. The driver's client
// knocks down its walkers and officers, wrecks the ride and draws the police.
function fuelBlast({x,y,z,id},by){
  const mine=by===net.id,d=Math.hypot(p.x-x,p.z-z)
  town.burn(id,net.now()/1000+burnSeconds)
  wreck.burst({x,y,z},p,elapsed,true)
  shake=Math.max(shake,1.1*(1-d/70))
  if(mine){
    net.emit({fuel:{x,y,z,id}})
    if(enclosed(p.ride)){p.wear=3;p.speed=0;toast('Wrecked · E to get out')}
    else if(p.ride)dismount(true)
  }
  const amount=harm(d)
  if(amount&&(mine||!p.chill)&&!down()){
    if(!p.ride&&d<blastReach*.7)p.fall=net.now()
    damage(Math.round(amount*(enclosed(p.ride)?.5:1)),mine?null:by,'Explosion')
  }
  if(!mine)return
  offend(crimes.arson);offend(crimes.arson)
  const near=q=>Math.hypot(q.x-x,q.z-z)<blastReach
  for(const t of town.tiles.values())for(const walker of t.walkers)if(walker.actor.visible&&near(walker.actor.position))shootWalker(walker,true)
  for(const o of allOfficers())if(near(o.position)){
    const away=Math.atan2(x-o.position.x,z-o.position.z)
    for(let k=0;k<2&&o.userData.hp>0;k++)hitOfficer(o,false,k?null:away)
  }
  for(const [owner,mirror] of chases)for(const o of mirror.officers)if(near(o.position))net.emit({officerHit:{owner,id:o.userData.target.id,knock:Math.atan2(x-o.position.x,z-o.position.z)}})
}
const allOfficers=()=>officers.concat(leaving.filter(l=>l.walk).map(l=>l.o))
// One hit on an officer of this client's chase. An officer takes several
// hits; the fallen one stays on the ground for a while.
function hitOfficer(hit,mine,knock,power=1){
  if(!hit)return
  hit.userData.hp-=power
  if(hit.userData.hp>0){
    // Run over, the officer is thrown a little and lies down before getting up.
    if(knock!=null){
      const end=slide({x:hit.position.x,y:hit.position.y,z:hit.position.z},knock,2.2,walls)
      hit.position.x=end.x;hit.position.z=end.z
      hit.userData.knock={at:elapsed,angle:knock,pose:tumble()}
    }
    if(mine)toast('Hit · '+hit.userData.label+' '+Math.ceil(hit.userData.hp)+'/'+hit.userData.lives)
    return
  }
  const q=hit.position,body={x:q.x,y:q.y,z:q.z,a:hit.rotation.y,look:3}
  placeBody(body);net.emit({body})
  dispose(hit);officers=officers.filter(o=>o!==hit);leaving=leaving.filter(l=>l.o!==hit)
  if(mine)stats.money+=3
  if(!officers.length)policeReturn=elapsed+6
}
// B794: fists in the city. A strike shows at once, lands after its wind-up,
// and the server judges hits on players from its own copy of the positions.
let lastStrike=-1e9,lastHand=0,pending=null
const guarding=()=>!w.game&&!p.ride&&!p.seat&&!p.carry&&!ui.modal&&keys.has('KeyZ')&&!down()&&!rescue&&!copter.flying
function attack(){
  if(copter.flying)return copter.drop()
  if(w.fists&&!w.game)blow('punch')
  else shoot()
}
function blow(kind){
  if(ui.modal||down()||rescue||p.ride||p.seat||p.carry||w.game||pending)return
  if(p.chill)return toast('Rahulik režiim · P')
  const m=moves[kind],now=net.now()
  if(now-lastStrike<m.cooldown||evading(p.act,now))return
  let t=Math.round(now)
  if(kind==='punch'&&t%2===lastHand)t++
  if(kind==='punch')lastHand=t%2
  lastStrike=now;p.act={k:kind,t};pending={kind,at:elapsed+m.windup/1000}
  net.update()
}
// B852: A, D or S tapped twice with fists up steps out of the way of a blow.
const tapped=doubleTap()
let lastDodge=-1e9
function evade(code){
  const turn=dodgeTurn(code),now=net.now()
  if(turn===undefined||!tapped(code,now))return
  if(!grounded||p.swimming||p.seat||p.carry||p.chill||rescue||pending||push||now-lastDodge<dodge.cooldown)return
  lastDodge=now;p.act={k:'dodge',t:Math.round(now),d:code==='KeyA'?-1:code==='KeyD'?1:0}
  push={angle:p.a+turn,at:now,duration:.24,distance:dodge.step,used:0}
  net.update()
}
function land(kind){
  if(down()||rescue||p.ride||w.game)return
  const close=list=>list.sort((a,b)=>distance(a)-distance(b))[0]
  const fighter=close(w.others.filter(q=>!q.ride&&!q.chill&&!(q.fall&&net.now()-q.fall<1650)&&reach(p,q,kind)))
  if(fighter){offend(crimes.assault);return net.send({pos:p,strike:{id:fighter.id,k:kind}})}
  const officer=officers.filter(o=>reach(p,o.position,kind)).sort((a,b)=>distance(a.position)-distance(b.position))[0]
  if(officer){
    offend(crimes.assault);sound.thud(moves[kind].strength*1.5);hitOfficer(officer,true)
    if(kind==='kick'&&officers.includes(officer))hitOfficer(officer,true)
    return
  }
  const walker=close([...town.tiles.values()].flatMap(t=>t.walkers).filter(o=>!reactions.has(o.id)&&reach(p,o.actor.position,kind)).map(o=>({id:o.id,x:o.actor.position.x,y:o.actor.position.y,z:o.actor.position.z})))
  if(walker){offend(crimes.assault);net.send({pos:p,strike:{id:walker.id,k:kind,x:walker.x,y:walker.y,z:walker.z}})}
}
function fight(){
  if(pending&&elapsed>=pending.at){land(pending.kind);pending=null}
  if(w.game||p.ride||p.seat)pending=null
  const k=p.act?.k
  if((moves[k]||k==='dodge')&&net.now()-p.act.t<(moves[k]||dodge).show)return
  p.act=guarding()?{k:'block'}:undefined
}
net.onStrike=s=>{
  if(w.game||!moves[s.k]||net.now()-s.at>1000)return
  if(distance(s)<40)sound.thud(moves[s.k].strength*1.5)
  if(s.id!==net.id||p.chill||cover.on||p.ride||down()||rescue)return
  // A quick step, a step back during the wind-up, or a turn of the attacker is a dodge.
  if(evading(p.act,net.now())||!reach(s,p,s.k,dodgeSlack)){toast('Dodged');return net.emit({dodged:s.by})}
  const blocked=guarded(p,s)
  if(blocked)toast('Blocked')
  push={angle:s.a,at:s.at,duration:.25,distance:moves[s.k].push*(blocked?.4:1),used:0}
  damage(strikeDamage(s.k,blocked),s.by,'Fists')
}
function updateBar(o,hp){
  if(o.hp===hp)return
  o.hp=hp
  const map=o.bar.material.map,canvas=map.image,ctx=canvas.getContext('2d')
  ctx.fillStyle='#122c43'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle=hp>50?'#72f6ad':hp>25?'#ffca28':'#ff5268'
  ctx.fillRect(12,10,(canvas.width-24)*hp/100,canvas.height-20)
  map.needsUpdate=true
}
const acts=acting(outside)
// B848: order Seapraad hapukapsaga at an eatery, Triinu baar or a venue room. The plate and
// the fork show on this player for everyone in the room, through the eat event.
let lastMeal=-9
w.eat=()=>{
  if(elapsed-lastMeal<dish.seconds||p.ride||p.seat||p.carry)return
  const r=serve(stats);toast(r.text)
  if(!r.ok)return
  lastMeal=elapsed;p.meal=net.now();sound.munch();net.update();net.emit({eat:1})
}
function syncActors(){
  const online=new Set()
  for(const q of [p,...w.others]){
    const id=q===p?'me':q.id
    online.add(id)
    let o=actors.get(id)
    const label=q===p?'':(q.chill&&!w.game?'☮ ':'')+(q.name||'P'+id),age=(net.now()-q.fall)/1000,falling=age>=0&&age<1.65&&!q.ride&&q.room==='city'
    const style=[q.look,JSON.stringify(q.profile),q.ride,q.color,q.cab,q.carry,q.wear||0,q.tyres||0,falling?q.fall:0,q.weapon||0,seatOf(q)?.with||0,label].join(',')
    if(o?.style!==style){
      const before=o
      if(o)dispose(o)
      o=group(scene);o.style=style;actors.set(id,o)
      if(q.ride==='Moto')o.bike=group(o)
      if(q.ride)q.cab?taxiCar(o,q.wear,q.tyres):vehicle(o.bike||o,q.ride,q.color,q.wear,q.tyres)
      if(falling)o.pose=tumble()
      if(!enclosed(q.ride)){
        o.body=person(o.bike||o,q.look,q.profile);o.body.userData.outline()
        o.body.position.y=q.ride==='Moto'?-.016:skiing(q.ride)?.05:q.ride?.23:0
      }
      if(o.body&&!q.ride&&!q.carry)o.gun=holdGun(o.body,q.weapon||0)
      if(q.carry){o.load=crate(o);o.load.position.set(0,.76,-.88)}
      // The pill grows with the name up to 2.6 m; sign() squeezes anything longer to fit.
      if(label){
        sign(o,label,0,2.52,0,Math.min(2.6,Math.max(1.1,.4+[...label].length*.19)),.5,'#122c43','#75ffec',true)
        o.bar=sign(o,'',0,2.17,0,1.35,.126,'#122c43','#fff',true)
      }
      o.position.set(q.x,q.y,q.z)
      acts.change(o,q,q===p?net.id:q.id,before,elapsed)
    }
    if(o.bar)updateBar(o,q.health??100)
    if(o.bike)o.bike.rotation.z=T.MathUtils.lerp(o.bike.rotation.z,q.lean||0,q===p?1:.45)
    o.rotation.y=falling&&Number.isFinite(q.fallAngle)?q.fallAngle:q.a
    o.position.lerp(new T.Vector3(q.x,q.y,q.z),q===p||distance(q,o.position)>50?1:.45)
    if(q.ride&&q.room==='city'&&!skiing(q.ride)){
      const pitch=roadPitch(q.ride,o.position.x,o.position.z,q.a,floor)
      o.rotation.set(pitch,q.a,0,'YXZ')
    }
    // A fall or a stunt starts from straight forearms, even straight out of a guard.
    if(o.pose){o.body?.userData.joints.forearms.forEach(f=>f.rotation.set(0,0,0));o.pose(o.body,age)}
    else if(o.body){
      o.body.userData.animate(elapsed,q.moving,q.ride,q.carry)
      if(!w.game&&!q.ride&&q.swimming)swim(o.body,elapsed,q.moving)
      else if(!q.ride){o.body.position.y=0;o.body.rotation.x=0}
      if(q.act&&!q.ride)fightPose(o.body.userData.joints,q.act,(net.now()-q.act.t)/1000)
      // A room may pose its characters after the walk cycle, as Triinu baar does for dancing.
      if(w.game?.pose&&!q.ride)w.game.pose(o.body,q===p?net.id:q.id,q,elapsed)
    }
    if(o.gun){
      // The pistol stays away until it is used. Bigger weapons are always in hand.
      o.gun.visible=!!q.aim||q.weapon>0
      if(q.aim&&!o.pose)raiseArms(o.body,q.weapon>0)
    }
    copter.hold(o,q);cover.draw(o,q)
    // A meal in the snapshot starts the eating act, also on an actor that was just rebuilt.
    const meal=(net.now()-q.meal)/1000
    if(meal>=0&&meal<dish.seconds&&!o.act&&o.body&&!q.ride)acts.eat(o,elapsed-meal)
    acts.play(o,q,elapsed)
    slope.pose(o,q)
  }
  for(const [id,o] of actors)if(!online.has(id)){
    // Someone who is still online has stepped into a minigame's marker.
    if(!w.game&&o.snap?.room==='city'&&net.players.some(q=>q.id===id))acts.depart(o,elapsed)
    else dispose(o)
    actors.delete(id)
  }
  // Passengers sit in the driver's interpolated vehicle on every client.
  for(const q of [p,...w.others]){
    const s=seatOf(q),d=s&&(s.with===net.id?p:w.others.find(u=>u.id===s.with))
    if(d?.ride)sit(actors.get(q===p?'me':q.id),actors.get(d===p?'me':d.id),d.ride,s.at,elapsed)
  }
}
const starter=Object.fromEntries([[8.1,10],[8.1,11.3],[9,-5],[11,-13],[9,-12]].map(([x,z],i)=>['crate'+i,{...local(x,z),y:.1}]))
function objects(){
  const tiles=[...town.tiles.values()]
  walls=w.game?[...w.solids]:tiles.flatMap(t=>t.solids)
  walls=walls.filter(b=>!b.base||p.y+1.9>b.base)
  const live=new Set()
  rides=[]
  if(!w.game){
    const vehicles=new Map(tiles.flatMap(t=>t.rides).map(v=>[v.id,v]))
    for(const [key,v] of Object.entries(net.state))if(key.startsWith('ride:')&&v)vehicles.set(v.id,v)
    for(const v of vehicles.values()){
      if(distance(v)>120||net.players.some(q=>q.id===v.owner)||rideId===v.id)continue
      const depth=v.sank?Math.max(0,(net.now()-v.sank)/700):0
      if(depth>3)continue
      if(!v.sank)rides.push(v)
      live.add(v.id)
      if(parked.get(v.id)?.wear!==(v.wear||0)||parked.get(v.id)?.tyres!==(v.tyres||0)||parked.get(v.id)?.color!==v.color||!!parked.get(v.id)?.taxi!==!!v.taxi){
        if(parked.has(v.id))dispose(parked.get(v.id))
        const ride=v.taxi?taxiCar(outside,v.wear,v.tyres):vehicle(outside,v.type,v.color,v.wear,v.tyres)
        ride.wear=v.wear||0;ride.tyres=v.tyres||0;ride.color=v.color;ride.taxi=!!v.taxi;parked.set(v.id,ride)
      }
      const o=parked.get(v.id);o.position.set(v.x,floor(v.x,v.z)+.09-depth,v.z)
      o.rotation.set(depth?depth*.24:roadPitch(v.type,v.x,v.z,v.a,floor),v.a,o.rotation.z,'YXZ')
    }
    for(const [id,o] of parked)if(!live.has(id)){dispose(o);parked.delete(id)}
    for(const [key,base] of Object.entries(starter)){
      const b=net.state[key]||base
      if(b.owner&&net.players.some(q=>q.id===b.owner)||held===key||distance(b)>150)continue
      live.add(key)
      if(!blocks.has(key))blocks.set(key,crate(outside))
      const o=blocks.get(key);o.position.set(b.x,b.y,b.z)
      walls.push({...solid(b.x,b.z,1.1,1.1,b.y+1.1),key})
    }
    for(const [id,o] of blocks)if(!live.has(id)){dispose(o);blocks.delete(id)}
  }
}
const down=()=>p.fall&&net.now()-p.fall<1650
// Riding along in a bus or tram: stand in the middle until the next stop, then step out of the doors.
let passenger=null
function carry(v){
  p.moving=false
  const out=!town.transit.live.includes(v)||v.state==='end'||v.wait>0&&v.next>v.boarded
  if(out){
    passenger=null;v.rider=false
    p.x=v.x+Math.cos(v.a)*2.3;p.z=v.z-Math.sin(v.a)*2.3;p.y=floor(p.x,p.z)
    return toast(v.state==='end'?'End of the line':'Your stop')
  }
  p.x=v.x;p.z=v.z;p.y=v.y+.35;p.a=v.a
}
let sinking=false,trip
function dismount(crash=false,water=false){
  if(cab.riding)return cab.leave()
  if(skiing(p.ride))return slope.off(crash)
  if(sinking)return
  sinking=water
  const v={type:p.ride,id:rideId,x:p.x,z:p.z,a:p.a,wear:p.wear||0,tyres:p.tyres||0,color:p.color,turbo:!!p.turbo,...p.cab&&{taxi:true}}
  const thanks=!water&&!crash&&trip?.qualifies(p.speed,parkedAside(p,town,lineDistance))
  if(water)v.sank=net.now()
  const leave=()=>{
    sinking=false;trip=null
    if(thanks)toast('Aitäh, et jätsid tee vabaks! · Markus Villig (mängus)')
    p.ride='';rideId='';p.turbo=p.cab=false;p.speed=p.wear=p.tyres=p.steer=p.lean=p.drift=p.side=p.yaw=p.skid=p.rpm=vehicleLook=0;delete p.gear;delete p.move;delete p.color
    if(water){toast('Sõiduk uppus · uju kaldale');return}
    // The driver's door is on the left.
    for(const dir of enclosed(v.type)?[-1,1]:[1,-1]){
      const x=p.x+Math.cos(p.a)*1.5*dir,z=p.z-Math.sin(p.a)*1.5*dir
      if(!walls.some(b=>inside(b,x,z)&&b.h>p.y+.3)){p.x=x;p.z=z;break}
    }
    if(crash)p.fall=net.now()
  }
  net.change({['ride:'+rideId]:v},leave,()=>{sinking=false;toast('Try dismounting again')})
}
// The train, or the ski bus from a slope, to any station or ski slope (ui.train lists both).
function travel(stop){
  releaseMouse()
  ui.train(stop,dest=>{
    if(down()||rescue||p.ride||p.seat||p.carry||w.game||distance(stop)>5)return
    const {x,z,a}=arrival(dest,net.id)
    w.warp(x,z,a)
    town.update(p.x,p.z,net.now()/1000)
    p.y=floor(p.x,p.z)+.13
    grounded=true;wall=null;air=0;push=null;action=null
    retire()
    releasePatrol()
    net.update()
    toast(stop.label+' → '+dest.label)
  })
}
function pickup(){
  if(w.game||p.ride||p.seat)return
  if(held){
    const x=p.x-Math.sin(p.a)*1.7,z=p.z-Math.cos(p.a)*1.7
    let y=floor(x,z)+.1
    for(const b of walls)if(inside(b,x,z,.52)){
      if(!b.key||b.h>p.y+2.35)return toast('No room here')
      y=Math.max(y,b.h)
    }
    net.change({[held]:{x,y,z}},()=>{held='';p.carry=false})
  }else{
    const b=[...blocks].filter(([,o])=>distance(o.position)<2.7&&Math.abs(o.position.y-p.y)<2).sort((a,b)=>distance(a[1].position)-distance(b[1].position))[0]
    if(!b)return toast('Move closer to a crate')
    net.change({[b[0]]:{...b[1].position,owner:net.id}},()=>{held=b[0];p.carry=true})
  }
}
// Taking a car out of the traffic: the driver is thrown out, the car becomes a
// shared ride the player sits in, every client drops it from the traffic, and
// the police take notice, twice over for a patrol car.
function steal(car){
  const {x,z}=car.actor.position,a=car.actor.rotation.y,id='traffic:'+car.id
  const ride={type:car.type,id,x,z,a,wear:0,tyres:car.tyres||0,color:car.taxi?green:car.color,owner:net.id,...car.taxi&&{taxi:true}}
  net.change({['ride:'+id]:ride},()=>{
    if(patrol?.car===car)releasePatrol()
    town.steal(car.id);net.emit({stolen:car.id});acts.theft(net.id,car.id,elapsed)
    p.ride=car.type;rideId=id;Object.assign(p,{x,z,a,wear:0,tyres:ride.tyres,speed:0,turbo:false,color:ride.color,cab:!!car.taxi})
    offend(crimes.theft);if(car.police)offend(crimes.theft)
    toast(car.taxi?'Driver thrown out · L for taxi fares':'Driver thrown out')
  },()=>toast('Could not take the car'))
}
function interact(){
  if(down())return
  if(p.seat)return w.prompt('E','Get out',()=>seats.out())
  if(cab.prompt(w))return
  if(p.ride&&p.wear===3)return w.prompt('E','Wrecked · get out',()=>dismount())
  if(enclosed(p.ride)&&!p.turbo&&distance(workshop)<5&&Math.abs(p.y)<3&&Math.abs(p.speed)<1){
    return w.prompt('U','Turbo · €75 · E välju',()=>{
      if(stats.money<75)return toast('Turbo maksab €75')
      if(!p.ride||p.turbo)return
      p.turbo=true;stats.money-=75;toast('Turbo paigaldatud · kiirendus +35%')
    })
  }
  if(passenger)return w.prompt('E','Passenger · '+passenger.r.ref+' to the next stop',()=>{})
  const bus=!p.carry&&town.transit.live.find(v=>v.wait>1&&distance(v)<7.5&&Math.abs(v.y-p.y)<1.5)
  if(bus)return w.prompt('E','Board '+bus.k.title+' '+bus.r.ref+' → '+bus.r.to,()=>{passenger=bus;bus.rider=true;bus.boarded=bus.next})
  if(slope.prompt())return
  if(p.ride)return w.prompt('E',p.wear?'Get out · damage '+p.wear+'/3':(p.turbo?'Dismount · Turbo':'Dismount'),()=>dismount())
  if(p.carry)return talk.prompt()||w.prompt('F','Place crate',pickup)
  if(help.prompt())return
  if(leader&&distance(leader)<3&&Math.abs(leader.y-p.y)<2)return w.prompt('E','Räägi · '+leader.actor.name,()=>{
    releaseMouse()
    ui.mayor(leader)
  })
  const school=Array.from(town.tiles.values()).find(t=>t.schools.some(d=>distance(d)<2.4&&Math.abs(d.y-p.y)<2))
  if(school)return w.prompt('E',trained?'Kool · harjuta':'Sisene kooli · viktoriin',()=>{
    releaseMouse();ui.school(learnSprint)
  })
  const stop=nearby(p.x,p.z,5)
  if(stop&&grounded&&!rescue)return w.prompt('E','Rong · '+stop.label,()=>travel(stop))
  if(p.y<1&&distance(barber)<2.1)return w.prompt('E','Juuksur 62',()=>{
    releaseMouse()
    ui.barber(()=>comments.changed(elapsed))
  })
  if(p.y<2&&distance(armory)<2.4)return w.prompt('E','Relvapood',()=>{
    releaseMouse()
    ui.arms(i=>{
      const ok=i==='grenade'?buyGrenade(stats):i==='drone'?buyDrone(stats):i==='bomb'?buyBomb(stats):stats.owned.includes(i)?buyRounds(stats,i):buyWeapon(stats,i)
      if(ok&&Number.isInteger(i))selected=i
      return ok
    })
  })
  const game=plugins.find(g=>distance(local(...g.manifest.at))<2.1)
  if(game&&(!game.manifest.door||p.y<1))return w.prompt('E',game.manifest.name,()=>game.manifest.door?visitHome(game):enter(game))
  if(venueDoor&&distance(venueDoor)<2.4)return w.prompt('E',venueDoor.places[0].name,()=>{
    const door=venueDoor
    if(!door)return
    releaseMouse()
    ui.place(door.places,door.info?null:place=>{
      if(!w.game&&distance(door)<2.4)enter(visit(place))
    })
  })
  const v=rides.filter(v=>distance(v)<(enclosed(v.type)?3:2.55)).sort((a,b)=>distance(a)-distance(b))[0]
  // E on a free vehicle drives it; a passenger seat is offered when the occupied one is nearer.
  // Beside another player's vehicle, riding along wins over stealing a traffic car.
  const lift=seats.offer()
  if(lift&&!(v&&distance(v)<lift.d))return w.prompt('E','Ride with '+w.name(lift.with),()=>seats.board(lift))
  // The nearest vehicle counts, so traffic driving past does not replace the parked one beside the player.
  const gap=c=>distance(c.actor.position)
  const passing=[...town.tiles.values()].flatMap(t=>t.cars).filter(c=>!c.stolen&&gap(c)<3).sort((a,b)=>gap(a)-gap(b))[0]
  if(passing&&(!v||gap(passing)<distance(v)))return w.prompt('E','Steal car',()=>steal(passing))
  if(v?.wear===3)return w.prompt('E','Repair · €15',()=>{
    if(stats.money<15)return toast('Need €15')
    net.change({['ride:'+v.id]:{...v,wear:0,tyres:0}},()=>{stats.money-=15})
  })
  if(v)return w.prompt('E',vehicles[v.type].label,()=>{
    net.change({['ride:'+v.id]:{...v,owner:net.id}},()=>{
      trip=v.type==='Bolt'?carefulTrip():null
      p.ride=v.type;rideId=v.id;Object.assign(p,{x:v.x,z:v.z,a:v.a,wear:v.wear||0,tyres:v.tyres||0,speed:0,turbo:!!v.turbo,color:v.color,cab:!!v.taxi})
    },()=>toast('Ride unavailable'))
  })
  // Pet an animal only when no vehicle action applies.
  const friend=[...town.tiles.values()].flatMap(t=>t.animals).find(a=>(a.kind==='cat'||a.kind==='dog')&&distance(a.actor.position)<1.6)
  if(friend)return w.prompt('E','Pet the '+friend.kind,()=>{
    friend.until=net.now()/1000+3
    toast(friend.kind==='cat'?'Purr':'Woof')
  })
  if([...blocks.values()].some(o=>distance(o.position)<2.7))return w.prompt('F','Pick up crate',pickup)
  if(wall&&wall.h-p.y>1.3&&!keys.has('KeyT')){
    const metres=Math.ceil(roof(wall,p.x,p.z)-p.y)
    if(keys.has('Space')||!grounded)return w.prompt('Space','Ronin · '+metres+' m katuseni',()=>{})
  }
  if(market.prompt())return
  const spot=grounded&&net.online&&wallSpot(p,walls)
  if(spot)return w.prompt('T',wall?'Graffiti · hoia Space, et ronida':'Graffiti',()=>{
    releaseMouse()
    ui.graffiti((text,color)=>{
      net.send({pos:p,spray:{...spot,text,color}})
      acts.spray(actors.get('me'),elapsed);net.emit({act:'spray'})
    })
  })
  if(talk.prompt())return
  // B746: the office coffee machine and the KOHV kiosk on the street make sprinting faster for a while
  for(const [kind,x,z,msg] of [['coffee',-6,0,'The coffee machine accepts pull requests.'],['energy',9.3,3.77,'']]){
    const d=DRINKS[kind]
    if(distance(local(x,z))<2.7)return w.prompt('E',d.label+(d.price?' · €'+d.price:''),()=>{
      if(stats.money<d.price)return toast('Need €'+d.price)
      stats.money-=d.price;w.boostUntil=drinkUntil(w.boostUntil,performance.now(),kind)
      toast((msg?msg+' ':'')+'Faster sprint with Shift for '+d.seconds+' s')
    })
  }
  if(!w.game&&distance(statue)<statue.r+2.6)return w.prompt('E','Legendaarne seapraad',()=>toast(quips[Math.floor(Math.random()*quips.length)]+' Tellimiseks astu söögikohta.'))
  for(const [x,z,msg] of [[-14,-2,'KHB has eyes only for the Škoda.'],[0,17,'The last train left at 06:02.']]){
    if(distance(local(x,z))<2.7)return w.prompt('E','Inspect',()=>toast(msg))
  }
}
const market=shopping({w,net,toast,stats,ui,world:outside,height:town.height,release:releaseMouse,offend:()=>offend(crimes.shoplifting),show(id,i){acts.treat(actors.get(id),i,elapsed);if(id==='me')sound.munch()}})
const hermann=hoisting({w,town,toast,world:outside})
let push=null,vehicleLook=0,nextReport=0
const reactions=new Map()
// Street conversations hold a pedestrian locally, like reactions do after a hit.
const talk=talker({w,town,camera,reactions,ui,markers:plugins.map(g=>({name:g.manifest.name,...local(...g.manifest.at)}))})
const witness=witnesses({w,town,net,toast,held:talk.held,reactions,walls:()=>walls,away:()=>down()||!!rescue})
function receiveContact(hit){
  if(w.game||net.now()-hit.at>1000)return
  const hard=hit.strength>=3
  const duration=hard?.62:.35
  const reaction={...hit,hard,duration,distance:Math.min(3.2,.23+hit.strength*.155)}
  if(hit.id===net.id&&!p.chill&&!cover.on&&!p.ride&&!p.seat&&!down()&&distance(hit)<2){
    push={...reaction,used:0}
    sound.thud(hit.strength)
    if(hard){p.fall=hit.at;p.fallAngle=hit.angle;vy=0}
  }else if(typeof hit.id==='string'&&distance(hit)<150){
    const actor=[...town.tiles.values()].flatMap(t=>t.walkers).find(o=>o.id===hit.id)?.actor
    if(!actor||distance(actor.position,hit)>3)return
    const origin={x:hit.x,z:hit.z,y:floor(hit.x,hit.z)}
    const end=slide({...origin},hit.angle,reaction.distance,walls)
    reactions.set(hit.id,{...reaction,origin,end,pose:hard?tumble():null})
  }
}
function progress(age,duration){
  return 1-(1-T.MathUtils.clamp(age/duration,0,1))**2
}
function contacts(){
  const now=net.now()
  if(push){
    const age=(now-push.at)/1000
    const d=progress(age,push.duration)*push.distance
    slide(p,push.angle,d-push.used,walls)
    // On the ground the player stays on it; on a roof they stay up there.
    const y=floor(p.x,p.z)+.09
    if(p.y<y+.6)p.y=y
    push.used=d
    if(age>=push.duration)push=null
  }
  for(const [id,hit] of reactions){
    const age=(now-hit.at)/1000,recover=hit.hard?1.65:.35
    const actor=[...town.tiles.values()].flatMap(t=>t.walkers).find(o=>o.id===id)?.actor
    if(!actor||age>=recover+1.35){reactions.delete(id);continue}
    const f=progress(age,hit.duration),back=T.MathUtils.smoothstep(age,recover,recover+1.35)
    const v=actor.position
    for(const axis of ['x','z'])v[axis]=T.MathUtils.lerp(T.MathUtils.lerp(hit.origin[axis],hit.end[axis],f),v[axis],back)
    v.y=floor(v.x,v.z)+.08
    if(age<recover&&hit.pose){
      actor.rotation.y=hit.angle
      hit.pose(actor,age)
    }
  }
  if(p.ride||p.seat||down()||push)return
  // Ambient traffic is simulated locally. The player's fall then travels
  // through the normal player snapshot, just like a fall from a roof.
  for(const t of town.tiles.values())for(const {actor,type,stolen,speed,pursuit} of t.cars){
    if(stolen)continue
    if(distance(actor.position)>3)continue
    const impact=contact({...actor.position,a:actor.rotation.y,ride:type,speed:pursuit?7:speed},p)
    if(impact){receiveContact({id:net.id,at:now,x:p.x,z:p.z,...impact});return}
  }
  // Buses and trams hit with their front like a van.
  for(const bumper of town.transit.bumpers()){
    if(distance(bumper)>4)continue
    const impact=contact(bumper,p)
    if(impact){receiveContact({id:net.id,at:now,x:p.x,z:p.z,...impact});return}
  }
}
function ride(dt,forward,steer,brake){
  const traffic=[],walkers=[]
  for(const t of town.tiles.values()){
    for(const {actor,type,stolen} of t.cars){
      if(stolen)continue
      if(distance(actor.position)<10)traffic.push({type,...actor.position,a:actor.rotation.y})
    }
    for(const {actor,id} of t.walkers){
      if(distance(actor.position)<9&&!reactions.has(id)&&actor.visible)walkers.push({id,...actor.position})
    }
  }
  for(const piece of town.transit.pieces())if(distance(piece)<10)traffic.push(piece)
  // Officers of this chase and the mirrors of other players' chases can be run over too.
  for(const o of allOfficers())if(distance(o.position)<9&&!o.userData.knock)walkers.push({officer:o,...o.position})
  for(const [owner,mirror] of chases)for(const o of mirror.officers)if(distance(o.position)<9)walkers.push({mirror:{owner,id:o.userData.target.id},...o.position})
  for(const q of w.others){
    if(vehicles[q.ride])traffic.push({...q,type:q.ride})
    else if(!q.ride&&!p.chill&&!q.chill&&!seatOf(q)&&(!q.fall||net.now()-q.fall>=1650))walkers.push(q)
  }
  const grade=floor(p.x-Math.sin(p.a),p.z-Math.cos(p.a))-floor(p.x,p.z)
  const oldX=p.x,oldZ=p.z
  const impact=drive(p,forward,dt,walls,rides.concat(traffic),{
    // Scooters and motorbikes ride pavements too, so only cars and vans slow down off the road.
    steer,brake,grade,surface:w.game||!enclosed(p.ride)||town.onRoad(p.x,p.z)?1:vehicles[p.ride].offRoad||offRoad,walkers:elapsed>=nextReport?walkers:[],
    onContact({id,x,y,z,officer,mirror},hit){
      trip?.contact()
      nextReport=elapsed+.42
      sound.thud(hit.strength)
      if(officer||mirror){
        if(hit.strength<3)return
        offend(crimes.pedestrian)
        if(officer)hitOfficer(officer,true,hit.angle)
        else net.emit({officerHit:{...mirror,knock:hit.angle}})
        return
      }
      net.send({pos:p,contact:{id,x,y,z}})
      if(typeof id==='string'&&hit.strength>=3)offend(crimes.pedestrian)
      if(!enclosed(p.ride)&&hit.strength>5)dismount(true)
    }
  })
  trip?.move(Math.hypot(p.x-oldX,p.z-oldZ),p.speed,impact)
  sound.thud(impact)
  const pump=!w.game&&rammed(p,[...town.tiles.values()].flatMap(t=>t.pumps),impact,town.burned,net.now()/1000)
  if(pump)return fuelBlast(pump,net.id)
  if(impact>6){
    if(!enclosed(p.ride))dismount(true)
    else{
      const previous=p.wear||0
      p.wear=Math.min(3,previous+(impact>19?2:1))
      if(!w.game&&previous<3&&p.wear===3){
        const {x,y,z}=p
        wreck.burst(p,p,elapsed);net.emit({wreck:{x,y,z}})
      }
      toast(p.wear===3?'Wrecked · E to get out':'Crash · damage '+p.wear+'/3')
    }
  }
}
// Footprints of the vehicles, width by length in metres, for a walker to bump into.
const footprint={Bolt:[.6,1.3],Moto:[.8,2.1],Van:[2,4.9],Car:[1.95,4.5],Sport:[1.98,4.5],SUV:[2,4.7],Estate:[1.9,4.7]}
// Boxes of the vehicles a walking player can bump into: parked rides, nearby
// traffic and whatever other players are driving.
function vehicleSolids(){
  const boxes=[]
  const add=(x,z,type,a)=>{const f=footprint[type];if(f)boxes.push(solid(x,z,f[0],f[1],1.5,a))}
  for(const v of rides)add(v.x,v.z,v.type,v.a)
  for(const q of w.others)if(q.ride&&distance(q)<30)add(q.x,q.z,q.ride,q.a)
  for(const t of town.tiles.values())for(const {actor,type,stolen} of t.cars){
    if(stolen)continue
    if(distance(actor.position)<16)add(actor.position.x,actor.position.z,type,actor.rotation.y)
  }
  for(const piece of town.transit.pieces())if(distance(piece)<16)add(piece.x,piece.z,'Van',piece.a)
  return boxes
}
function move(dt){
  p.climb=false
  if(!w.game)contacts()
  else{push=null;reactions.clear()}
  if(down()||rescue||p.seat||holding(town,p)){p.moving=false;return}
  if(passenger)return carry(passenger)
  delete p.fallAngle
  const key=k=>!ui.modal&&keys.has(k)?1:0
  // The touch stick is analog: a light push walks slower, the rim sprints.
  const stick=!ui.modal&&pad.on
  const forward=stick?pad.forward:key('KeyW')-key('KeyS'),side=stick?pad.side:key('KeyD')-key('KeyA')
  const arrow=key('ArrowLeft')-key('ArrowRight')
  if(copter.flying){
    p.moving=false
    copter.look(arrow*dt*2,(key('ArrowDown')-key('ArrowUp'))*dt)
    return copter.steer(dt,{forward,side,rise:key('Space')-(key('ShiftLeft')||key('ShiftRight')||key('KeyZ'))})
  }
  if(!p.ride)p.a+=arrow*dt*2
  pitch=T.MathUtils.clamp(pitch+(key('ArrowDown')-key('ArrowUp'))*dt,highest(),.84)
  const water=!w.game&&town.water(p.x,p.z)&&p.y<floor(p.x,p.z)+.65
  p.swimming=water&&!p.ride
  if(water&&p.ride){p.speed=0;dismount(false,true)}
  if(slope.move(dt,{steer:arrow-side,push:forward>0,brake:forward<0,jump:!!key('Space')},acts.boarding(actors.get('me'),elapsed)))return
  // The vehicle waits until the player has got in.
  if(p.ride&&!water)acts.boarding(actors.get('me'),elapsed)?ride(dt,0,0,1):ride(dt,forward,arrow-side,key('Space')||ui.modal)
  if(student!==p.name){
    student=p.name;trained=false
    try{trained=localStorage.getItem(skillKey())==='1'}catch{}
  }
  const sprint=!aiming()&&!!(key('ShiftLeft')||key('ShiftRight')||stick&&pad.sprint)
  const speed=p.ride?0:(p.swimming?2.7:moveSpeed(sprint,w.boostUntil,performance.now())*(sprint&&trained?1.1:1)*(aiming()?zoomed.walk:1)*(p.act?.k==='block'?guard.speed:1))*(stick?Math.max(.35,pad.amount):1)
  const [ahead,across]=stride(forward,side)
  const f=(ahead*speed-kick)*dt,l=p.ride?0:across*speed*dt
  p.moving=!!(f||l||p.speed);kick=Math.max(0,kick-dt*21)
  const sin=Math.sin(p.a),cos=Math.cos(p.a)
  wall=null
  const cars=p.ride?[]:vehicleSolids()
  // Probe directly ahead before axis separation can slide us sideways
  // along a diagonal facade. Let go of W once attached to the wall.
  if(!w.game&&!p.ride&&kick===0&&forward>=0&&!side){
    const x=p.x-.75*sin,z=p.z-.75*cos
    wall=walls.find(b=>!b.key&&b.h>p.y-.05&&inside(b,x,z,.05)&&!inside(b,p.x,p.z,0))
    if(wall&&key('Space')){
      const top=roof(wall,x,z)
      if(top<=p.y+.62){
        // Narrow facade colliders may share an edge with a separate roof.
        for(const depth of [1.08,.75]){
          const u=p.x-depth*sin,v=p.z-depth*cos
          const landing=walls.find(b=>inside(b,u,v,0)&&Math.abs(roof(b,u,v)-top)<.42)
          if(!landing)continue
          const h=roof(landing,u,v)
          if(walls.some(b=>b!==landing&&inside(b,u,v)&&roof(b,u,v)>h+.32))continue
          Object.assign(p,{x:u,z:v,y:h});vy=0;air=0;grounded=true;wall=null
          return
        }
      }else{
        p.moving=p.climb=true;grounded=false;air+=dt
        vy=5.6;p.y=Math.min(top,p.y+vy*dt)
        return
      }
    }
  }
  for(const [axis,delta] of [['x',l*cos-f*sin],['z',-l*sin-f*cos]]){
    if(!delta)continue
    p[axis]+=delta
    const b=walls.find(b=>b.h>p.y+.32&&inside(b,p.x,p.z,.32)&&roof(b,p.x,p.z)>p.y+.32)||cars.find(b=>b.h>p.y+.32&&inside(b,p.x,p.z,.32))
    if(b){wall=b;p[axis]-=delta}
  }
  let y=floor(p.x,p.z)+.09
  for(const b of walls)if((b.roofAt||b.h<=p.y+.32)&&inside(b,p.x,p.z)){
    const top=roof(b,p.x,p.z)
    if(top<=p.y+.32)y=Math.max(y,top)
  }
  if(wall&&key('Space')&&!p.ride&&kick===0){vy=4.8;p.climb=!w.game&&!p.carry}
  vy-=dt*19;p.y+=vy*dt
  // Stick to floors that drop away faster than one frame of gravity (slopes, kerbs), so sprint+jump works downhill.
  grounded=p.y<=y||grounded&&vy<=0&&p.y<y+.25
  if(grounded){
    if(vy< -12&&!water&&!w.game&&!p.ride&&!p.carry)p.fall=net.now()
    vy=0;p.y=y;air=0
  }else air+=dt
  if(!w.game&&p.y<4&&inside(solid(0,0,14,36, -1,-Math.PI/4),p.x,p.z,0)&&p.y>2){
    p.y=2;vy=Math.min(0,vy)
  }
}
let nextHit=0,policeReturn=0,grab=0,patrol=null,squadVan=null,officerSerial=0
const nearestOfficer=()=>officers.reduce((best,o)=>!best||distance(o.position)<distance(best.position)?o:best,null)
// After a chase the officers calm down and walk back to the station and the
// squad van drives there. They vanish at the station or once out of sight.
let leaving=[]
function retire(){
  for(const o of officers)leaving.push({o,speed:o.userData.speed*.6,walk:true,home:nearestHome(o.position.x,o.position.z)})
  officers=[];grab=0
  if(squadVan){leaving.push({o:squadVan.van,speed:9,walk:false,home:nearestHome(squadVan.van.position.x,squadVan.van.position.z)});squadVan=null}
}
function walkHome(dt){
  leaving=leaving.filter(({o,speed,walk,home})=>{
    const q=o.position,left=Math.hypot(home.x-q.x,home.z-q.z),a=Math.atan2(q.x-home.x,q.z-home.z)
    const knock=o.userData.knock
    if(knock&&elapsed-knock.at<1.6){o.rotation.y=knock.angle;knock.pose(o,elapsed-knock.at);return true}
    o.userData.knock=null
    o.rotation.y=a;if(walk)o.userData.animate(elapsed,true)
    approach(q,a,Math.min(left,dt*speed),walls);q.y=floor(q.x,q.z)+(walk?.1:.08)
    if(left>2.5&&distance(q)<90)return true
    dispose(o);return false
  })
}
// Officers are known by their gear, not by a floating label: a hi-vis vest for
// the patrol, dark body armour for the squads, the unit's name on chest and back.
function dress(o,label,armour){
  box(o,armour?0x1a1c22:0xd9f24a,0,1.32,0,.56,.5,.36)
  for(const side of [-1,1]){
    const patch=sign(o,label,0,1.36,side*.19,.44,.12,armour?'#15171c':'#1851a9','#fff')
    patch.rotation.y=side<0?Math.PI:0
  }
}
// Fills the squad up to the size the wanted level calls for, beside (x,z).
// K-komando and KAPO wear body armour and a dark label.
function spawnSquad(x,z){
  const unit=response(w.wanted)
  for(let i=officers.length;i<unit.officers;i++){
    const o=person(outside,3),a=i*2.1,spread=i?1.4:0
    o.position.set(x+Math.sin(a)*spread,floor(x,z),z+Math.cos(a)*spread)
    Object.assign(o.userData,{id:++officerSerial,hp:unit.hp,lives:unit.hp,speed:unit.speed,label:unit.label})
    dress(o,unit.label,unit.van)
    officers.push(o)
  }
}
// The patrol car goes back to its route once the chase is over.
function releasePatrol(){
  if(patrol)patrol.car.pursuit=false
  patrol=null
}
// Every officer, police van and patrol car that could see the player,
// including those chasing other players.
function watchers(){
  const list=[...officers,...leaving.map(l=>l.o)].map(o=>o.position)
  if(squadVan)list.push(squadVan.van.position)
  for(const mirror of chases.values())list.push(...mirror.officers.map(o=>o.position),...mirror.van?[mirror.van.position]:[])
  for(const t of town.tiles.values())for(const car of t.cars)if(car.police&&car.actor.parent)list.push(car.actor.position)
  return list
}
// Shooting in the city or running someone over draws the police for a while,
// B851: but only when police nearby see it happen. B875: pedestrians who see it call them.
function offend(crime){
  if(!witnessed(p,watchers(),walls))return witness.crime(crime)
  w.wanted=escalate(w.wanted,crime,w.crime);w.crime=crime
}
// Caught on foot: the fine and the ammunition go, and the player wakes up at the station.
function arrest(){
  retire();policeReturn=elapsed+6;releasePatrol()
  const fine=Math.min(bail,stats.money)
  stats.money-=fine;confiscate(stats);copter.stop()
  busted(fine)
  if(p.ride)dismount()
  seats.out()
  const home=nearestHome(p.x,p.z)
  w.warp(home.x,home.z,station.a);town.update(p.x,p.z,net.now()/1000);p.y=floor(p.x,p.z)+.1
  release={home,until:elapsed+12,out:false};stepOut()
  toast(home.name);w.wanted=0;w.crime='';vy=0;cover.start()
}
// B850: the station point lies inside the building, so the released player is
// put on the pavement in front of it once the tile's walls are there, and again
// if a late rebuild still traps them, for a few seconds after the arrest.
let release=null
function stepOut(){
  if(!release||w.game)return
  if(elapsed>release.until){release=null;return}
  const {home}=release,t=town.current(home.x,home.z)
  if(!t?.ready)return
  const stuck=walls.some(b=>!(b.base>2)&&inside(b,p.x,p.z,.1)&&roof(b,p.x,p.z)>p.y+.32)
  if(release.out&&!stuck)return
  const solids=[...town.tiles.values()].flatMap(t=>t.solids),[x,z]=exitSpot(home,t.ways,solids)
  const a=Math.hypot(x-home.x,z-home.z)>.5?Math.atan2(home.x-x,home.z-z):p.a
  w.warp(x,z,a);p.y=floor(x,z)+.1;vy=0;release.out=true;net.update()
}
function police(dt){
  if(w.game)return
  stepOut()
  walkHome(dt)
  const chasing=w.wanted>0
  w.wanted=Math.max(0,w.wanted-dt)
  if(w.wanted<=0){
    if(chasing&&!down())toast('The police gave up')
    retire();releasePatrol();return
  }
  const unit=response(w.wanted)
  if(officers.length<unit.officers){
    // Fallen officers are replaced only after a pause. Patrol officers step
    // out of the nearest patrol car; a K-komando or KAPO squad arrives in a
    // dark van. Without a patrol car on the streets an officer arrives on
    // foot from a nearby street point.
    if(elapsed<policeReturn)return
    if(unit.van){
      if(!squadVan){
        const [x,z]=fromStation()
        const van=group(outside);vehicle(van,'Van',0x15171c)
        sign(van,unit.label,0,2.6,0,2,.45,'#15171c','#ffffff',true)
        van.position.set(x,floor(x,z),z);squadVan={van,since:elapsed}
      }
      const c=squadVan.van.position,a=Math.atan2(c.x-p.x,c.z-p.z)
      squadVan.van.rotation.y=a
      approach(c,a,Math.min(distance(c),dt*14),walls);c.y=floor(c.x,c.z)+.08
      if(distance(c)>9&&elapsed-squadVan.since<10)return
      spawnSquad(c.x+Math.cos(a)*2.2,c.z-Math.sin(a)*2.2)
    }else{
      if(patrol&&!patrol.car.actor.parent)releasePatrol()
      if(!patrol){
        const car=nearestPatrol([...town.tiles.values()].flatMap(t=>t.cars),p)
        if(car){car.pursuit=true;patrol={car,since:elapsed}}
      }
      if(patrol){
        const c=patrol.car.actor.position,a=Math.atan2(c.x-p.x,c.z-p.z)
        patrol.car.actor.rotation.y=a
        approach(c,a,Math.min(distance(c),dt*13),walls);c.y=floor(c.x,c.z)+.08
        if(distance(c)>9&&elapsed-patrol.since<10)return
        spawnSquad(c.x+Math.cos(a)*1.7,c.z-Math.sin(a)*1.7)
      }else{
        const [x,z]=fromStation()
        spawnSquad(x,z)
      }
    }
  }
  let reach=false
  for(const o of officers){
    const knock=o.userData.knock
    if(knock){
      if(elapsed-knock.at<1.6){o.rotation.y=knock.angle;knock.pose(o,elapsed-knock.at);continue}
      o.userData.knock=null
    }
    const q=o.position,a=Math.atan2(q.x-p.x,q.z-p.z)
    o.rotation.y=a;o.userData.animate(elapsed,true)
    const step=Math.min(distance(q),dt*(o.userData.speed+w.wanted*.05))
    approach(q,a,step,walls);q.y=floor(q.x,q.z)+.1
    if(distance(q)<1.4&&Math.abs(p.y-q.y)<2&&lineOfSight(q,p,walls))reach=true
  }
  // In a car the officers only get hits in; on a bike or scooter they pull the rider off.
  if(reach&&enclosed(p.ride||p.seat?.type)&&elapsed>nextHit){damage(12,null,'Police');nextHit=elapsed+.9}
  else if(reach&&p.ride)dismount(true)
  else if(reach&&p.seat&&!enclosed(p.seat.type))seats.out(true)
  const held=grabbed(grab,dt,reach&&!p.ride&&!p.seat&&!down())
  grab=held.grab
  if(held.busted)arrest()
}
const takeCheat=watchCheats({
  hesoyam:()=>{applyCheat(stats,p);toast('HESOYAM · +€250 000')},
  motherlode:()=>{applyMotherlode(stats);toast('MOTHERLODE · +€100 000')}
})
function spacePeople(){
  if(w.game)return
  const others=w.others.filter(q=>!q.ride&&!seatOf(q)&&distance(q)<65)
  for(const chase of chases.values())for(const o of chase.officers)if(distance(o.position)<65)others.push(o.position)
  const people=[]
  for(const o of officers)if(distance(o.position)<65)people.push(o.position)
  for(const t of town.tiles.values())for(const {actor,id} of t.walkers){
    if(!reactions.has(id)&&distance(actor.position)<65)people.push(actor.position)
  }
  const free=q=>(x,z)=>walls.some(b=>b.h>q.y+.32&&inside(b,x,z,.3)&&roof(b,x,z)>q.y+.32)
  if(!p.ride&&!p.seat&&!down()){
    const blocked=free(p)
    for(const q of others)separate(p,q,blocked,net.id<q.id?-1:1)
    others.push(p)
  }
  for(const q of people){
    const blocked=free(q)
    for(const other of others)separate(q,other,blocked)
    others.push(q)
  }
}
window.onkeydown=e=>{
  if(e.repeat)return
  if(e.code==='Escape'&&locked()){releaseMouse();return}
  const plain=!ui.modal&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches?.('input,textarea,select')
  if(plain&&takeCheat(e.key.toLowerCase(),()=>pressKey(e)))return
  pressKey(e)
}
function pressKey(e){
  if(phoneApp.key(e))return
  ui.key(e.code)
  if(ui.modal){releaseMouse();return}
  if(down())return
  if(copter.flying){
    if(e.code==='Digit6'||e.code==='KeyX')return copter.stop('Droon tuli tagasi')
    if(e.code==='KeyQ')return copter.drop()
    if(e.code==='Space')e.preventDefault()
    keys.add(e.code)
    return
  }
  if(!w.game&&!rescue){
    if(e.code==='KeyX'&&skiing(p.ride))return void slope.off()
    if(e.code==='KeyJ')return jobs.press()
    if(e.code==='KeyL')return fares.press()
    if(e.code==='KeyY'&&!p.ride&&!p.seat&&!p.carry&&!passenger&&!p.swimming)return help.call()
    if(e.code==='KeyX'&&!cab.riding)jobs.cancel()
    if(e.code==='KeyE'&&p.ride&&action?.key==='U')return dismount()
  }
  if(e.code==='KeyP'&&!w.game){
    if(!net.online)return toast('Ühendus puudub')
    if(!p.changing)net.send({toggleChill:true})
    return
  }
  if(e.code==='KeyG'&&!w.game&&!p.carry&&!p.ride&&!p.seat&&grounded){p.fall=net.now();net.update();return}
  keys.add(e.code)
  if(e.code==='KeyX')cab.riding?cab.leave():exit()
  if(e.code==='Space'&&!p.ride&&!p.swimming){
    e.preventDefault()
    if(grounded||air<.1&&vy<=0)vy=7.6
    else if(wall){vy=8;kick=9}
  }
  if(e.code==='KeyR'&&!w.game?.manifest.peaceful)buyRounds(stats,armed())
  if(!w.game&&!talk.busy&&/^Digit[1-4]$/.test(e.code)){
    const i=e.code[5]-1
    if(stats.owned.includes(i)){selected=i;w.fists=false}
    else toast(weapons[i].name+' · osta relvapoest')
  }
  if(!w.game&&e.code==='Digit5'&&!e.repeat&&!p.ride&&!p.seat&&!passenger&&!p.carry&&!rescue&&!talk.busy){
    if(p.chill)return toast('Rahulik režiim · P')
    if(!net.online)return toast('Ühendus puudub')
    const left=popReady-net.now()
    if(left>0)return toast('Mullibazooka · '+Math.ceil(left/1000)+' s')
    popReady=net.now()+recharge
    net.send({pos:p,pop:true});toast('Mullibazooka!');return
  }
  if(!w.game&&e.code==='KeyQ')throwGrenade()
  if(!w.game&&e.code==='Digit6'){
    // Movement keys held at launch belong to the walk, not to the drone.
    if(copter.launch()){keys.clear();aimHeld=fireHeld=false}
  }
  if((e.code==='KeyB'||e.code==='Digit0')&&!w.game){
    w.fists=e.code==='Digit0'||!w.fists;aimHeld=fireHeld=false
    toast(w.fists?'Fists · click punch · right click or K kick · hold Z guard':gun().name)
  }
  if(e.code==='KeyK'&&w.fists)blow('kick')
  if(w.fists&&!w.game&&!p.ride)evade(e.code)
  if(action&&e.code==='Key'+action.key){e.preventDefault();action.fn()}
  else if(!w.game&&e.code==='KeyF')pickup()
  else w.game?.key?.(e.code)
}
window.onkeyup=e=>{keys.delete(e.code);w.game?.release?.(e.code)}
const locked=()=>document.pointerLockElement===canvas
const mouseHint=document.querySelector('#mouseHint')
let drag=null, fallback=!canvas.requestPointerLock, everLocked=false
function updateHint(){
  mouseHint.textContent=locked()?'Esc · Release mouse':fallback?'Drag to look':'Click to look around'
}
// Browsers refuse a lock request for a moment after Esc. That is not a reason to
// switch to dragging for good, where a click fires a shot. Only a browser that
// has never locked the pointer falls back.
function lockFailed(){
  if(everLocked)updateHint()
  else useDrag()
}
function releaseMouse(){
  drag=null;aimHeld=fireHeld=false
  keys.clear()
  if(locked())document.exitPointerLock()
}
function look(dx,dy){
  if(copter.flying)return copter.look(-dx*.004,dy*.004)
  const slow=1-(1-zoomed.look*(gun().fov||zoomed.fov)/zoomed.fov)*zoom
  dx*=slow;dy*=slow
  if(p.ride||p.seat)vehicleLook=T.MathUtils.clamp(vehicleLook-dx*.005,-2.8,2.8)
  else p.a-=dx*.005
  pitch=T.MathUtils.clamp(pitch+dy*.004,highest(),.84)
}
function useDrag(){
  fallback=true
  updateHint()
}
document.addEventListener('pointerlockerror',lockFailed)
document.addEventListener('pointerlockchange',()=>{
  drag=null
  if(locked())everLocked=true
  if(locked()&&(ui.modal||document.hidden))releaseMouse()
  updateHint()
})
window.addEventListener('blur',releaseMouse)
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseMouse()})
document.addEventListener('mousemove',e=>{
  if(locked()&&!ui.modal)look(e.movementX,e.movementY)
})
// The mouse buttons and the touch buttons share these. With fists the trigger
// punches and the aim button kicks.
function trigger(on){
  if(!on){fireHeld=false;return}
  if(copter.flying)return copter.drop()
  if(w.fists&&!w.game)blow('punch')
  else{fireHeld=true;shoot()}
}
function aim(on){
  if(copter.flying)return
  if(w.fists&&!w.game){if(on)blow('kick')}
  else aimHeld=on
}
function nextWeapon(step){if(copter.flying)return;selected=cycle(stats,selected,step);w.fists=false}
canvas.onmousedown=e=>{
  if(e.button===2&&(locked()||fallback))aim(true)
  if(e.button===0&&(locked()||fallback&&aimHeld))trigger(true)
}
let nextWheel=0
canvas.addEventListener('wheel',e=>{
  if(!locked()||w.game||ui.modal||!e.deltaY||elapsed<nextWheel)return
  nextWheel=elapsed+.15;nextWeapon(Math.sign(e.deltaY))
},{passive:true})
window.addEventListener('mouseup',e=>{if(e.button===2)aimHeld=false;if(e.button===0)fireHeld=false})
// Unlocked clicks capture the mouse. Dragging remains available on touch and without Pointer Lock.
// A finger on the touch stick or a button is not on the canvas, so any free
// finger may look; one look drag at a time.
canvas.onpointerdown=e=>{
  if(locked()||ui.modal||drag||e.pointerType==='mouse'&&!e.isPrimary)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0}
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(locked()||ui.modal||drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.x=e.clientX;drag.y=e.clientY
  drag.distance+=Math.abs(dx)+Math.abs(dy)
  look(dx,dy)
}
canvas.onpointercancel=()=>{drag=null}
canvas.onpointerup=async e=>{
  if(drag?.id!==e.pointerId)return
  const tap=drag.distance<5&&e.button===0
  drag=null
  if(!tap||ui.modal||locked())return
  // The touch controls have a fire button, so a tap to look around does not shoot.
  if(e.pointerType!=='mouse'&&touch.on)return
  if(e.pointerType!=='mouse'||fallback)return attack()
  try{await canvas.requestPointerLock()}catch{lockFailed()}
}
updateHint()
const pad={on:false,forward:0,side:0,amount:0,sprint:false}
const touch=touchControls({pad,fire:trigger,aim:()=>aim(!aimHeld),next:()=>{if(!w.game)nextWeapon(1)}})
// Rooms read WASD from w.keys themselves (the skateboard), so the stick holds those keys too.
const stickKeys=new Set()
function stickToKeys(){
  for(const [code,on] of [['KeyW',pad.forward>.35],['KeyS',pad.forward<-.35],['KeyD',pad.side>.35],['KeyA',pad.side<-.35]]){
    if(on&&pad.on){if(!stickKeys.has(code)){stickKeys.add(code);keys.add(code)}}
    else if(stickKeys.delete(code))keys.delete(code)
  }
}
// Extra keys a room needs on a phone. Poker brings its own buttons.
const roomKeys={blocks:['F','E'],horse:['E','F'],skate:['Q','F'],home:['E'],poker:[]}
function touchState(objective){
  const city=!w.game,foot=!p.ride&&!p.seat&&!passenger,fists=w.fists&&city
  const extras=w.game?roomKeys[p.room]||['E','F']:copter.flying?['Z']:['J']
  if(city&&p.cab&&p.ride==='Car'&&!cab.riding)extras.push('L')
  if(city&&foot&&stats.grenades&&!copter.flying)extras.push('Q')
  if(city&&foot&&stats.drone&&!copter.flying)extras.push('6')
  if(city&&!fists&&!copter.flying&&!roundsOf(stats,armed()))extras.push('R')
  if(fists&&foot&&!copter.flying)extras.push('Z')
  return {prompt:action?[action.key,action.label]:null,mode:p.ride?'drive':foot?'foot':'seat',game:w.game?p.room:'',fists,aiming:aimHeld,
    armed:!w.game?.manifest.peaceful&&!p.carry,
    exit:p.ride||p.seat?'KeyE':w.game||cab.riding||copter.flying||/^J · /.test(objective||'')?'KeyX':null,
    extras,utility:['KeyM','KeyC','KeyH','KeyO','KeyV']}
}
canvas.oncontextmenu=e=>e.preventDefault()
const daySky=new T.Color(0xffffff),twilightSky=new T.Color(0xff9f90)
const dayFog=new T.Color(0xceebf6),twilightFog=new T.Color(0xd69591)
const twilightSun=new T.Color(0xffad74)
// The ring around the crosshair shows how far a shot may stray. It closes while aiming.
const cross=document.querySelector('#cross')
let ring=-1
function drawCross(){
  const exact=steady(),spread=w.game?.manifest.peaceful?0:strayNow(exact)+coneNow(exact)
  document.body.classList.toggle('flying',copter.flying)
  document.body.classList.toggle('scoped',exact&&!!gun().scope)
  const size=Math.round(spread/Math.tan(camera.fov*Math.PI/360)*innerHeight/2)
  if(size===ring)return
  ring=size
  cross.style.setProperty('--ring',size+'px');cross.classList.toggle('spread',size>0)
}
function view(minutes,dt){
  const day=w.game?1:daylightAt(minutes)
  const twilight=4*day*(1-day)
  const light=.05+.95*day
  sky.intensity=.43+light*1.55;sun.intensity=.22+light*2.48
  sun.color.set(0xfff0cc).lerp(twilightSun,twilight)
  dome.material.color.set(0x132452).lerp(daySky,light).lerp(twilightSky,twilight)
  const eye=copter.at||p
  dome.position.set(eye.x,eye.y,eye.z)
  scene.fog.color.set(0x12244c).lerp(dayFog,light).lerp(twilightFog,twilight)
  const time=net.now(),seconds=Math.max(0,time-(net.epoch??time))/1000
  const sheltered=walls.some(b=>b.base&&b.base>p.y+1.6&&inside(b,p.x,p.z,0))
  w.weather=updateWeather(seconds,p,!!w.game,sheltered)
  // Shadows fall where the camera is, and on the ground below a flying drone.
  const low=copter.flying?floor(eye.x,eye.z):p.y
  sun.target.position.set(eye.x,low,eye.z);const way=sunWay(minutes);sun.position.set(eye.x+83*way.x,low+83*way.y,eye.z+83*way.z)
  const kind=p.ride||p.seat?.type
  const yaw=p.a+(kind?vehicleLook:0)
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  zoom+=((aiming()?1:0)-zoom)*(1-Math.exp(-dt*12))
  if(zoom<.001)zoom=0
  const fov=copter.flying?68:59+((gun().fov||zoomed.fov)-59)*zoom
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  // A passenger watches the bus or tram from behind and above, outside the body.
  let d=passenger?13+passenger.k.length*(passenger.k.sections-1)/2:enclosed(kind)?7.7:3.79+((gun().scope?.25:zoomed.distance)-3.79)*zoom
  const height=p.y+(passenger?3.6:enclosed(kind)?1.65:1.63)
  // On foot the character stands on the left third and the crosshair stays clear.
  // A wall on the right holds the camera in at once. It eases back out.
  const full=passenger||enclosed(kind)?0:kind?.135:frameShoulder(camera.fov,camera.aspect)
  shoulder+=(full-shoulder)*(1-Math.exp(-dt*6))
  shoulder=Math.min(shoulder,measureRoom(p,yaw,shoulder*d,height,walls)/d)
  const vx=dx+dz*shoulder,vz=dz-dx*shoulder
  for(let u=.25;u<d;u+=.16){
    if(walls.some(b=>b.h>height+u*Math.tan(pitch)&&inside(b,p.x+vx*u,p.z+vz*u,.16)&&roof(b,p.x+vx*u,p.z+vz*u)>height+u*Math.tan(pitch))){d=Math.max(.24,u-.18);break}
  }
  let y=Math.max(p.y+.44,height+d*Math.tan(pitch))
  if(!w.game&&p.y<4&&inside(solid(0,0,14,36,0,-Math.PI/4),p.x+vx*d,p.z+vz*d))y=Math.min(y,3.8)
  camera.position.set(p.x+vx*d,y,p.z+vz*d)
  camera.rotation.set(-pitch,yaw,0,'YXZ')
  if(copter.flying){copter.view(camera);d=2}
  if(shake>.01){
    camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake*.6
    shake*=Math.exp(-dt*2.4)
  }else shake=0
  // firstPerson rooms: eyes at 1.6 m, tilted so the cross meets the 1.25 m shot line about 12 m ahead.
  if(w.game?.manifest.firstPerson&&!p.ride){d=0;camera.position.set(p.x,p.y+1.6,p.z);camera.rotation.set(-Math.atan(pitch-.126)-.029,yaw,0,'YXZ')}
  // A room may take over the camera, as the apartment's design view does.
  if(w.game?.view?.(camera))d=2
  aimSide=kind?0:shoulder*d
  sight.drop=Math.tan(-camera.rotation.x);sight.y=camera.position.y-sight.drop*d
  drawCross()
  actors.get('me').visible=d>1.03&&!passenger
}
let last=performance.now(),nextUI=0
function loop(now){
  const sample=window.test?.sample,start=sample&&performance.now()
  const dt=Math.max(.001,Math.min(.075,(now-last)/1000));last=now;elapsed+=dt
  if(!w.game)town.update(p.x,p.z,net.now()/1000,[p,...w.others,...officers.map(o=>o.position)],sound.horn)
  vehicleLook*=Math.exp(-dt*3)
  heat=coolDown(heat,dt)
  if(fireHeld&&gun().auto)shoot()
  if(!w.game)thrown.update(dt,g=>{const at=[g.x,g.y,g.z].map(n=>Math.round(n*100)/100);net.emit({boom:at});blast(at,net.id)})
  const fisted=w.fists&&!w.game
  p.weapon=fisted||copter.flying?0:armed();p.aim=!fisted&&(aiming()||!p.ride&&elapsed-lastShot<.5)
  const [left,back]=settle(kicked,dt)
  kicked=left;pitch+=back
  bubbles.tick(net.now());help.tick(net.now())
  stickToKeys()
  objects();fight();if(!cab.tick(dt,acts.boarding(actors.get('me'),elapsed)))move(dt);wreck.update(elapsed);acts.update(elapsed);action=null
  const fare=fares.tick(dt)
  sound.update(dt,seats.heard(),grounded)
  skids.update(p,!w.game&&enclosed(p.ride))
  let objective
  if(w.game)objective=w.game.tick?.(dt)||'X · Return to Tallinn'
  else{if(!copter.flying)interact();objective=jobs.tick()||fare;if(copter.flying)objective=copter.status();if(p.seat)objective='Riding with '+w.name(p.seat.with)+' · E get out';objective=witness.status()||cover.status()||objective}
  const minutes=cityMinutes(net.now(),net.epoch)
  police(dt);tidyChases(dt);spacePeople();reportChase();ambulance(dt);tidyBodies();showStations();syncActors();copter.update(dt);seats.update();view(minutes,dt)
  talk.update(dt);witness.update(dt);cover.update();market.update();hermann.update(minutes,elapsed)
  if(elapsed>=nextUI){
    if(!w.game){
      drawTags(p,walls);damageMarks.trim(elapsed,walls)
      venueDoor=entrances(town,p,inside)
      leader=mayor(town,p,inside,lineDistance)
      if(leader&&distance(leader)<9)leader.actor.rotation.y=Math.atan2(leader.x-p.x,leader.z-p.z)
    }
    comments.tick(elapsed,w,town)
    ui.update(action?[action.key,action.label]:null,objective,minutes)
    touch.update(touchState(objective))
    nextUI=elapsed+.09
  }
  ui.preview(renderer)
  const before=sample&&performance.now()
  renderer.render(scene,camera)
  if(sample)sample(now,before-start,performance.now()-before,renderer.info.render)
  requestAnimationFrame(loop)
}
if(location.search==='?test')window.test={w,copter,town,enter,exit,plugins,actors,renderer,camera,blocks,parked,skids,sound,cab,fares,slope,arrest,offend,watchers,witness,cover,market,hermann,walls:()=>walls}
requestAnimationFrame(loop)
