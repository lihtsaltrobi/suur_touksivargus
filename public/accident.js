// B1193 (M126): the traffic reacts to an accident; the rules are in accident-rules.js. A player's vehicle that hits a
// car of the traffic hard enough (physics.js lastHit) makes it an accident for everyone: the room state crash:<id>
// holds where the car stands, when it happened and until when, so a player who comes later sees it too. Each client
// then holds that car of its own traffic there (road-art.js leaves a car with .crash alone), blinks its hazard lights,
// lets its driver out, slows and queues the traffic behind it (spacing.js sees it as a hard obstacle, detour drives
// round it) and stops the passers-by around it to look. Cleared, the driver gets back in, the car drives off slowly
// along the street and returns to the traffic once nobody sees it.
import {headingOf,faceToward} from './facing.js'
import {T,figure,sign,dispose,box,hinge} from './art.js'
import {dent,dentTrim,undent} from './dents.js'
import {wheelSpots} from './tyres.js'
import {peopleOf,personOf,glassOf} from './car-people-rules.js' // B2426
import {seatPeople} from './car-shine.js'
import {stepNpc} from './npc-motion.js'
import {hulls} from './thing-rules.js'
import {loose} from './lamp-rules.js'
import {glassLamp} from './light-kit.js' // B2410
import {lastHit,sliding} from './physics.js'
import {course,along,lasts} from './shoved-rules.js' // B1996
import {able,send,guess,told,draw as tumbling,righted,upright,wrecksMet} from './accident-tumble.js' // B2329
import {inside} from './city.js'
import {crimes} from './chase.js'
import {tell} from './wanted.js' // B1628: the server keeps the level too
import {stand} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {toast} from './hud.js'
import {react,officer} from './police-ram.js' // B1807
import {official,verdict,say as copSays,STUN} from './police-ram-rules.js'
import {takeUp} from './police-play.js'
import {accident,clearTime,clearing,stage,blink,smoke as smokeOf,dents,calls,report,passSpeed,relative,queued,past,hornGap,
  onlooker,line,follow,offset,leaveSpeed,OUT,CALL,MOST} from './accident-rules.js'
import {push as pushOn} from './drive-rules.js'
import {G,p,w,net,town,talk,deed,onFrame,onEvent,onUi,testApi,seldom,everybody,inTime} from './game.js'
import {seatLag} from './view-clock.js'

const wrecks=new Map(),lookers=new Map(),flagged=new Set(),done=new Set()
const lampMat=glassLamp(new T.MeshBasicMaterial({color:0xffa21a}),'beacon'),lampGeo=new T.BoxGeometry(1,1,1)
let seen=-1,scan=0,tidied=0
const now=()=>net.now()
// B1921: a passenger sees the town a moment late, with the driver's car (view-clock.js): an accident happens then too.
const shownNow=()=>now()-(p.seat?seatLag():0),coming=new Map()
const cars=function*(){for(const t of town.tiles.values())for(const car of t.cars)yield car}
const seedOf=id=>Number(String(id).split(',')[2])||0
const city=()=>!w.game&&p.room==='city'
function find(id){for(const car of cars())if(car.id===id&&!car.stolen)return car}
// The player nearest to a point, of all in the city room.
const nearest=q=>Math.min(...[p,...w.others].map(o=>Math.hypot(o.x-q.x,o.z-q.z)))

// The car's own frame: forward (-sin, -cos) of its rotation, right (-fz, fx), its width and length.
function frame(rec){
  const fx=-Math.sin(rec.a),fz=-Math.cos(rec.a),[wide,long]=hulls[rec.type]?.size||[1.8,4.4]
  return {fx,fz,rx:-fz,rz:fx,wide,long}
}
const at=(rec,along,right)=>{const f=frame(rec);return {x:rec.x+f.fx*along+f.rx*right,z:rec.z+f.fz*along+f.rz*right}}

// A record of the room state, or a new one, as an accident here.
function add(o,mine){
  if(wrecks.has(o.id))return wrecks.get(o.id)
  const rec={...o,mine,phase:'stand',said:'',saidAt:-9,behind:new Set(),around:new Set(),queue:0,shared:false,speed:0,driven:0,checked:false}
  wrecks.set(o.id,rec)
  return rec
}
// Hold this client's car of the traffic in the accident's place, with lamps and its dents (its smoke: blaze.js).
function bind(rec){
  if(rec.car&&rec.car.actor.parent&&!rec.car.stolen&&rec.car.crash===rec)return rec.car
  const car=find(rec.id)
  if(!car||rec.car&&rec.phase==='drive'){rec.car=null;return null}
  rec.car=car;car.crash=rec;car.speed=0
  // Another client's copy of the car may have been a little elsewhere: it stands where the accident happened.
  const a=car.actor
  a.position.set(rec.x,town.height(rec.x,rec.z,a.position.y)+.08,rec.z);a.rotation.y=rec.a
  if(!a.userData.lamps){
    const g=new T.Group();g.userData.amber=true // B2267: its light is drawn by lamps.js
    for(const s of [-1,1])for(const [x,y,z] of loose(rec.type)){const m=new T.Mesh(lampGeo,lampMat);m.scale.set(.09,.07,.2);m.position.set(s*x,y,z);g.add(m)}
    a.add(g);a.userData.lamps=g
  }
  // B1783: dented where it was hit until it is back in the traffic.
  const bent=wheelSpots[rec.type]&&dents(rec),key=bent?String(bent):''
  if((a.userData.accident||'')!==key){a.userData.accident=key;dent(a,'',bent);dentTrim(a)}
  return car
}
function unbind(rec){
  const car=rec.car
  if(car){
    const a=car.actor
    if(rec.live){rec.live=null;a.rotation.set(0,a.rotation.y,0,'YXZ');sliding.delete(car)}
    if(a.userData.lamps){dispose(a.userData.lamps);delete a.userData.lamps}
    if(a.userData.accident){delete a.userData.accident;undent(a)}
    if(car.crash===rec)car.crash=null
    if(!car.stolen)seatPeople(a,glassOf(car))
  }
  if(rec.driver){dispose(rec.driver);rec.driver=null}
  if(rec.bubble){dispose(rec.bubble);rec.bubble=null}
}
// B2426: whoever takes the car (carjack.js) has the say over who is in it and who stands beside it. hold: nobody gets out by themselves meanwhile.
export const wreckOf=car=>car?.crash&&wrecks.get(car.crash.id)===car.crash?car.crash:null
// out: whether its driver stands beside it for everybody; else they sit in it here too.
export const hold=(car,on,out=true)=>{const rec=wreckOf(car);if(!rec)return;rec.held=on;if(on&&!out&&rec.driver){dispose(rec.driver);rec.driver=null}}
// The accident is over, its car gone or free: the figure of its driver when they stand outside (theirs to keep), else null.
export function release(car){
  const rec=wreckOf(car);if(!rec)return null
  const o=rec.driver;rec.driver=null;unbind(rec)
  wrecks.delete(rec.id);done.add(rec.id+'@'+rec.at)
  if(net.state['crash:'+rec.id])net.change({['crash:'+rec.id]:null},null,()=>{})
  return o||null
}
function finish(rec){
  unbind(rec)
  if(rec.car&&!rec.car.stolen)rec.car.entering=true // back on its route, but only where nobody sees it come
  wrecks.delete(rec.id);done.add(rec.id+'@'+rec.at)
}

// B1193: a hit on a car of the traffic, by the player's vehicle.
// B1147: move, when the hit shoved it (shove below): where it slid from, and in how many seconds, to x, z, a.
// B1807: cop, when it is a police car that minds the hit (police-ram.js); else one is left alone.
export function crash(car,hard,by=net.id,move=null,cop=false){
  if(!car||car.crash||car.aboard||car.stolen||car.pursuit||official(car)&&!cop||wrecks.size>=MOST)return null
  const {x,z}=car.actor.position,start=now()
  const o={id:car.id,type:car.type,x,z,a:car.actor.rotation.y,at:start,until:start+clearTime(car.id)*1000,hard:!!hard,by,...Number.isInteger(car.color)&&{color:car.color},...move}
  const rec=add(o,true)
  rec.o=o
  bind(rec)
  share(rec,o,3)
  return rec
}
// B1147: the player's vehicle meets a car of the traffic (physics.js drive(), collide-rules.js): hard enough by the
// car's own share of the blow, it is an accident, and the car slides from where it was hit to where it stops and
// stands. That is in the accident's record (from, slide, shoved: when), so every client slides it the same way and
// nothing more is sent while it slides. Hit again while it stands there, by the one who hit it, it is shoved on.
// Answers whether it was shoved; when not, the player's vehicle meets it like a wall, as before.
export function shove(car,hit,B,c){
  if(!city()||!car?.actor||car.stolen)return false
  // B1807: a police car is shoved like any other by a player who drove into it; one that drove into the player is not.
  const cop=official(car),theirs=cop?B.vx*c.nx+B.vz*c.nz:0
  if(cop&&(verdict(hit.closing-theirs,theirs)||'shout')==='shout')return false
  const h=accident(hit.b.blow)
  let rec=car.crash
  // B2387: on a ferry's deck or its ramp no driver gets out and no wreck stands: the ship goes on with it. It is pushed, and that is all.
  if(car.aboard&&!rec){if(car.wheel?.on)nudged(car,hit.b.vx,hit.b.vz,hit.b.w,Math.min(5,hit.b.blow));return true}
  // B2388: too little for an accident: the car is pushed by that much all the same, its tyres hold it, its driver stands a moment and then drives on.
  if(!rec&&!h&&!cop&&car.wheel?.on){nudged(car,hit.b.vx,hit.b.vz,hit.b.w,hit.b.blow);return true}
  if(rec?(!rec.mine||rec.phase!=='stand'||!rec.o):!h)return false
  const q=car.actor.position,a=car.actor.rotation.y
  // B2329: worked out in full; how it was struck goes to the others at once, where it ends when that is known.
  if(able(car.type)&&Math.hypot(hit.b.vx,hit.b.vz)>2.5){
    const v=[hit.b.vx,hit.b.vz,hit.b.w].map(n=>+n.toFixed(3)),move={from:[+q.x.toFixed(2),+q.z.toFixed(2),+a.toFixed(3)],x:+q.x.toFixed(2),z:+q.z.toFixed(2),a:+a.toFixed(3),v,shoved:now(),slide:undefined,way:undefined,fell:undefined}
    if(rec){const o={...rec.o,...move,hard:rec.o.hard||!!h?.hard};Object.assign(rec,move,{hard:o.hard});rec.o=o;share(rec,o,3)}
    else rec=crash(car,h.hard,net.id,move,cop)
    if(!rec)return false
    if(rec.car)send(rec,v,ended)
    return true
  }
  const way=course(car.type,q.x,q.z,a,hit.b,G.walls.filter(b=>b.h>q.y+.32),inside),end=along(way,99) // B1996: off a wall too
  const move={from:[+q.x.toFixed(2),+q.z.toFixed(2),+a.toFixed(3)],x:end.x,z:end.z,a:end.a,slide:+Math.min(3,lasts(way)).toFixed(2),way,shoved:now()}
  if(!rec)return !!crash(car,h.hard,net.id,move,cop)
  const o={...rec.o,...move,hard:rec.o.hard||!!h?.hard}
  Object.assign(rec,move,{hard:o.hard});rec.o=o
  share(rec,o,3)
  return true
}
const pushed=new Map() // car → when the others were told last
function nudged(car,vx,vz,w,blow,tell=true){
  const b=car.wheel.b;b[4]=b[5]=b[6]=b[7]=0;pushOn(b,vx,vz,w)
  if(blow>1)car.hold=Math.max(car.hold||0,now()/1000+(blow>4?6:1.4))
  if(!tell||G.elapsed<(pushed.get(car.id)||0))return
  if(pushed.size>40)pushed.clear()
  pushed.set(car.id,G.elapsed+.2);net.emit({nudge:{i:car.id,v:[vx,vz,w,blow].map(n=>Math.round(n*100)/100)}})
}
G.nudge=(car,o)=>{if(!car.crash&&!car.stolen&&!car.pursuit&&car.wheel?.on)nudged(car,o.vx,o.vz,o.w,o.blow)} // a patrol car of a chase drove into it (chauffeur.js)
onEvent(122.5,e=>{
  const o=e.nudge,v=o?.v;if(!o||!city()||!Array.isArray(v)||v.length!==4||!v.every(n=>Number.isFinite(n)&&Math.abs(n)<15))return
  const car=find(o.i);if(car&&!car.crash&&car.wheel?.on)nudged(car,...v,false)
})
// B2329: where one ended that tumbled, for everybody.
function ended(rec,move){
  if(wrecks.get(rec.id)!==rec||rec.phase!=='stand')return
  const o={...net.state['crash:'+rec.id]||rec.o,...move,shoved:rec.shoved||rec.at,v:rec.v,from:rec.from,slide:undefined,way:undefined}
  Object.assign(rec,move,{way:undefined,slide:undefined});if(rec.o)rec.o=o
  share(rec,o,3)
}
wrecksMet(()=>wrecks.values(),ended)
// What another page says of how it was shoved on.
function shovedOn(rec,o){
  if(o.shoved&&o.shoved!==rec.shoved)Object.assign(rec,{from:o.from,x:o.x,z:o.z,a:o.a,slide:o.slide,way:o.way,shoved:o.shoved,v:o.v,fell:undefined}) // B1147: shoved on
  if(o.fell&&o.fell.at!==rec.fell?.at)Object.assign(rec,{x:o.x,z:o.z,a:o.a,fell:o.fell,way:undefined,slide:undefined})
}
// Into the room state; a change that lost a race with another one is sent again.
function share(rec,o,tries){
  net.change({['crash:'+o.id]:o},()=>{rec.shared=true},()=>{if(tries>1&&net.online&&wrecks.get(o.id)===rec)setTimeout(()=>share(rec,o,tries-1),400)})
}
function clear(rec){
  if(rec.phase==='stand')rec.phase='leave'
  if(rec.shared&&!rec.asked){rec.asked=true;net.change({['crash:'+rec.id]:null},null,()=>{rec.asked=false})}
}

// The player's own hits, as physics.js reports them.
onFrame(104,()=>{
  if(lastHit.n===seen)return
  seen=lastHit.n
  if(city()&&lastHit.met&&official(lastHit.met))return police(lastHit) // a scooter's rider is off it by now
  if(lastHit.other)return // B1147: shoved, it is one already (shove)
  if(!city()||!p.ride||!hulls[p.ride])return
  const hit=accident(lastHit.normal)
  if(!hit)return
  let best=null,d0=4.2
  for(const car of cars()){
    if(car.stolen||!car.actor.visible)continue
    const d=Math.hypot(car.actor.position.x-lastHit.x,car.actor.position.z-lastHit.z)
    if(d<d0){d0=d;best=car}
  }
  if(best)crash(best,hit.hard)
})

// B1807: the player drove into a police car: it stops where it is, its officer gets out, and after a ram the car comes
// after the player once the stun is over (the frame below).
function police({met,mine,theirs}){
  const kind=react(met,mine,theirs),car=met.car
  if(!car||!kind||kind==='shout')return
  crash(car,false,net.id,null,true) // unless shoved already
  if(kind==='ram'&&car.crash?.mine)takeUp(car)
}

// The room state: accidents others caused, and those cleared.
onUi(140,()=>{
  if(!city())return
  const state=net.state,t=now()
  for(const key in state){
    const o=state[key]
    if(!o||!key.startsWith('crash:'))continue
    // One left behind by a player who has gone: whoever sees it first takes it out of the room.
    if(t>o.until+5000&&!wrecks.has(o.id)){if(t>tidied){tidied=t+3000;net.change({[key]:null},null,()=>{})}continue}
    if(p.seat&&o.by!==net.id&&Math.max(o.at,o.shoved||0)>shownNow()){coming.set(o.id,o);continue} // B1921: not on this screen yet
    const rec=wrecks.get(o.id)||(t<o.until&&!done.has(o.id+'@'+o.at)&&add(o,o.by===net.id))
    if(!rec)continue
    rec.shared=true
    if(Number.isFinite(o.called))rec.called=o.called
    shovedOn(rec,o)
  }
  for(const rec of wrecks.values()){
    if(rec.shared&&!state['crash:'+rec.id])rec.phase==='stand'&&(rec.phase='leave')
    const s=(t-rec.at)/1000
    if(clearing(s,(rec.until-rec.at)/1000,nearest(rec)))clear(rec)
  }
})

function say(rec,text,t){
  if(rec.bubble){dispose(rec.bubble);rec.bubble=null}
  if(!rec.driver||Math.hypot(rec.x-p.x,rec.z-p.z)>60)return
  rec.bubble=sign(rec.driver,text,0,2.35,0,Math.min(3.4,.17*text.length+.6),.38,'#ffffff','#172537',true)
  rec.saidAt=t
}
// B1807: an officer has words of their own.
const words=(rec,kind,n=0)=>official(rec.car)?copSays(kind,seedOf(rec.id)+n):line(rec.id,kind,n)
// The driver, from the car's seed: out of the door, round to the front, then by the kerb.
function driver(rec,t,dt,s){
  const {rx,rz,wide,long}=frame(rec),door=at(rec,.3,-(wide/2+.7)),front=at(rec,long/2+.9,-wide/2+.1),kerb=at(rec,long/2+1.4,wide/2+.6)
  const away=Math.hypot(rec.x-p.x,rec.z-p.z)>150
  if(rec.held){if(rec.driver)stepNpc(rec.driver,t);return}
  if(rec.phase==='leave'&&(!rec.driver||away))return start(rec)
  if(rec.phase==='stand'&&(s<OUT||away)){if(rec.driver){dispose(rec.driver);rec.driver=null;seatPeople(rec.car.actor,glassOf(rec.car))}return}
  if(!rec.driver){
    const cop=official(rec.car),[who,...rest]=peopleOf(rec.car),{look,profile}=personOf(who.n) // B1807, B2426: the one who sat at the wheel
    rec.driver=stand(cop?officer(town.root,rec.car):figure(town.root,look,profile))
    seatPeople(rec.car.actor,glassOf(rec.car,rest))
    folk(rec.driver,{name:cop?'Politseinik':'Autojuht',lines:['Kas sa nägid, mis juhtus?']}) // B1920
    rec.driver.position.set(door.x,town.height(door.x,door.z)+.08,door.z);rec.driver.rotation.y=rec.a+Math.PI/2
  }
  if(isDown(rec.driver)){if(rec.bubble){dispose(rec.bubble);rec.bubble=null}return}
  const d=rec.driver,step=stage(s,Number.isFinite(rec.called))
  let goal=rec.phase==='leave'?door:step==='wait'?kerb:front
  // To the other side of the car round its front, never through it.
  const side=o=>(o.x-rec.x)*rx+(o.z-rec.z)*rz,v=side(d.position),g=side(goal)
  if(Math.sign(v)!==Math.sign(g)&&Math.abs(v)>.3)goal=at(rec,long/2+1.1,Math.sign(g)*(wide/2+.5))
  const dx=goal.x-d.position.x,dz=goal.z-d.position.z,gap=Math.hypot(dx,dz),move=Math.min(gap,1.5*dt)
  if(gap>.05){
    d.position.x+=dx/gap*move;d.position.z+=dz/gap*move
    d.rotation.y=headingOf(dx,dz) // B1830: was his back
  }
  d.position.y=town.height(d.position.x,d.position.z)+.08
  stepNpc(d,t)
  if(rec.phase==='leave'){if(Math.hypot(door.x-d.position.x,door.z-d.position.z)<.25)start(rec);return}
  if(gap>.2)return
  // Standing: facing the damage, the player who did it, or the car.
  const caused=rec.by===net.id?p:w.others.find(o=>o.id===rec.by),near=!!caused&&Math.hypot(caused.x-d.position.x,caused.z-d.position.z)<25
  const look=step==='shout'&&near?caused:rec
  faceToward(d,look.x,look.z)
  const {body,arms,forearms}=d.userData.joints
  if(step==='look'){body.rotation.x=-.42;hinge(body)}
  else if(step==='shout'){for(let i=0;i<2;i++){arms[i].rotation.set(.85+.35*Math.sin(t*7+i*2),0,(i?1:-1)*.28);forearms[i].rotation.set(.75,0,0)}}
  else if(step==='call'){arms[1].rotation.set(.3,0,.2);forearms[1].rotation.set(2.35,0,0)}
  if(step!==rec.said){
    rec.said=step
    if(step==='look')say(rec,words(rec,'look'),t)
    else if(step==='shout')say(rec,words(rec,near?'blame':'shout'),t)
    else if(step==='call')say(rec,words(rec,'call'),t)
  }else if(step==='shout'&&t-rec.saidAt>4.5)say(rec,words(rec,near?'blame':'shout',Math.floor(t)),t)
  if(rec.bubble&&t-rec.saidAt>2.4){dispose(rec.bubble);rec.bubble=null}
}
// The driver is in: off it goes, keeping to its side of the street.
function start(rec){
  const {fx,fz}=frame(rec)
  rec.phase='drive';rec.keep=offset(lines(rec.x,rec.z),rec.x,rec.z,fx,fz)
  if(rec.driver){dispose(rec.driver);rec.driver=null}
  if(rec.car)seatPeople(rec.car.actor,glassOf(rec.car))
  if(rec.bubble){dispose(rec.bubble);rec.bubble=null}
}
const lines=(x,z)=>(town.current(x,z)?.ways||[]).filter(w=>w.width>=3).map(w=>w.line)
// Cleared: slowly along the street, waiting for whoever stands in the way, until out of sight.
function drive(rec,dt){
  if(rec.live&&!righted(rec,dt,town.height(rec.x,rec.z,rec.car.actor.position.y)+.08))return
  // B2388: near its own way it goes on along that, by its wheels (road-art.js); else along the street here till nobody sees it.
  const joins=rec.car.nearest?.()??-1
  if(joins>=0&&!rec.car.pursuit){const {car}=rec;unbind(rec);car.joins=joins;wrecks.delete(rec.id);done.add(rec.id+'@'+rec.at);return}
  const a=rec.car.actor,fx=-Math.sin(a.rotation.y),fz=-Math.cos(a.rotation.y),q=a.position
  let blocked=false
  const ahead=o=>{const r=relative(q,a.rotation.y,o);return r.ahead>0&&r.ahead<7&&r.side<1.9}
  for(const o of everybody())if(ahead(o))blocked=true
  for(const car of cars())if(car!==rec.car&&!car.stolen&&car.actor.visible&&ahead(car.actor.position))blocked=true
  const way=follow(lines(q.x,q.z),q.x,q.z,fx,fz,rec.keep||0)
  rec.block=blocked?'blocked':way?'':'off-street'
  rec.speed=leaveSpeed(rec.speed,dt,blocked||!way)
  if(way&&rec.speed>0){
    const want=Math.atan2(-way.dx,-way.dz),turn=Math.atan2(Math.sin(want-a.rotation.y),Math.cos(want-a.rotation.y))
    const most=rec.speed*dt/5.5;a.rotation.y+=Math.max(-most,Math.min(most,turn))
    q.x+=-Math.sin(a.rotation.y)*rec.speed*dt;q.z+=-Math.cos(a.rotation.y)*rec.speed*dt
    q.y=town.height(q.x,q.z,q.y)+.08;rec.driven+=rec.speed*dt
  }
  rec.car.speed=rec.speed
  if(!town.seen(q))finish(rec)
}

// B2329: a blow another page tells of begins here, once each, and then the way it told.
function follows(rec){
  const age=(shownNow()-(rec.shoved||rec.at))/1000
  if(rec.v&&!rec.fell&&!rec.o&&rec.struck!==rec.shoved){rec.struck=rec.shoved;if(age<6&&able(rec.type))guess(rec,rec.v)}
  if(rec.fell&&rec.told!==rec.fell.at){rec.told=rec.fell.at;if(!rec.live||rec.live.guess||rec.live.from!==rec.fell.at)told(rec,(shownNow()-rec.fell.at)/1000)}
}
const spot={}
function slid(rec,car){
  if(rec.way){
    const q=car.actor.position;along(rec.way,(shownNow()-(rec.shoved||rec.at))/1000,spot)
    q.x=spot.x;q.z=spot.z;q.y=town.height(q.x,q.z,q.y)+.08;car.actor.rotation.y=spot.a
    if(spot.done)sliding.delete(car);else sliding.set(car,{vx:spot.vx,vz:spot.vz,w:spot.w})
    return
  }
  const T=Math.max(.05,rec.slide||0),f=Math.min(1,Math.max(0,(shownNow()-(rec.shoved||rec.at))/1000/T)),e=1-(1-f)**2
  const [X,Z,A]=rec.from,q=car.actor.position
  q.x=X+(rec.x-X)*e;q.z=Z+(rec.z-Z)*e;q.y=town.height(q.x,q.z,q.y)+.08;car.actor.rotation.y=A+(rec.a-A)*e
  // How fast it still goes, for a second hit (physics.js drive()).
  if(f<1)sliding.set(car,{vx:(rec.x-X)*2*(1-f)/T,vz:(rec.z-Z)*2*(1-f)/T,w:(rec.a-A)*2*(1-f)/T})
  else sliding.delete(car)
}
let last=0
onFrame(105,()=>{
  // The step by the shared clock, as the traffic moves, not by the frame's (capped) step.
  const t=now()/1000,dt=Math.max(0,Math.min(.6,t-last||0));last=t
  for(const [id,o] of coming)if(Math.max(o.at,o.shoved||0)<=shownNow()){
    coming.delete(id);const rec=wrecks.get(id)
    if(!rec&&!done.has(id+'@'+o.at))add(o,false)
    else if(rec)shovedOn(rec,o)
  }
  if(!wrecks.size&&!lookers.size)return
  if(!city())return
  for(const rec of [...wrecks.values()]){
    const s=t-rec.at/1000
    if(rec.car?.stolen){const o=release(rec.car);if(o)dispose(o);continue} // B2426: taken: its driver is carjack.js's by now
    // Long past its time with nobody's car to hold: forgotten.
    if(s>(rec.until-rec.at)/1000+90&&rec.phase!=='drive'||s<-5){finish(rec);continue}
    const car=bind(rec)
    if(!car){if(rec.phase!=='stand'){unbind(rec);wrecks.delete(rec.id);done.add(rec.id+'@'+rec.at)}continue}
    // B1807: rammed, the police car takes up the chase here, and drives off for the others.
    if(rec.mine&&car.pursuit&&s>=STUN&&(!rec.live||upright(car.actor.quaternion))){
      unbind(rec);sliding.delete(car);wrecks.delete(rec.id);done.add(rec.id+'@'+rec.at)
      net.change({['crash:'+rec.id]:null},null,()=>{});continue
    }
    // B1147: shoved, it slides from where it was hit to where it stands, slowing evenly, on every client alike.
    if(rec.phase==='stand')follows(rec)
    if(rec.live)rec.phase!=='drive'&&tumbling(rec)
    else if(rec.from&&rec.phase==='stand'&&(rec.way||rec.slide))slid(rec,car)
    const {lamps}=car.actor.userData
    if(lamps)lamps.visible=blink(s)
    if(rec.phase!=='drive')driver(rec,t,dt,s)
    if(rec.phase==='drive')drive(rec,dt)
    // The driver calls the police on the player who caused it, when that player is still close.
    if(rec.mine&&!rec.checked&&!official(car)&&s>=CALL&&rec.phase==='stand'){
      rec.checked=true
      if(calls(rec.id,Math.hypot(rec.x-p.x,rec.z-p.z))){
        rec.called=s;const was=w.wanted
        w.wanted=report(w.wanted);if(!(was>0))w.crime=crimes.crash
        tell(crimes.crash,'crash') // B1628
        deed('crime',{crime:crimes.crash});toast('Juht helistas politseisse')
        const o=net.state['crash:'+rec.id]
        if(o)net.change({['crash:'+rec.id]:{...o,called:s}},null,()=>{})
      }
    }
  }
})

// Five times a second: who passes slowly, who queues and honks, who got round, who stops to look.
onFrame(106,()=>{
  const clock=performance.now()/1000
  if(clock<scan)return inTime(scan-clock)
  scan=clock+.2
  for(const car of flagged){car.slow=0;car.jam=0}
  flagged.clear()
  if(!city()||!wrecks.size)return
  const t=now()/1000
  for(const rec of wrecks.values()){
    if(!rec.car||rec.phase==='drive')continue
    let queue=0
    for(const car of cars()){
      if(car===rec.car||car.stolen||car.crash||!car.actor.visible)continue
      const q=car.actor.position,d=Math.hypot(q.x-rec.x,q.z-rec.z)
      if(d>50)continue
      const r=relative(q,car.actor.rotation.y,rec),slow=passSpeed(d)
      if(Number.isFinite(slow)){car.slow=car.slow?Math.min(car.slow,slow):slow;flagged.add(car)}
      if(queued(r,car.speed)){queue++;car.jam=hornGap(seedOf(car.id));flagged.add(car);rec.behind.add(car.id)}
      else if(past(r)&&rec.behind.has(car.id))rec.around.add(car.id)
    }
    rec.queue=queue
    const s=t-rec.at/1000
    for(const tile of town.tiles.values())for(const o of tile.walkers){
      if(lookers.has(o.id)||o.mount||!o.actor.visible||!o.route||talk.held.has(o.id)||G.reactions.has(o.id))continue
      const q=o.actor.position,look=onlooker(o.id,Math.hypot(q.x-rec.x,q.z-rec.z),s)
      if(!look){continue}
      lookers.set(o.id,{o,until:t+look.look,photo:look.photo,wreck:rec.id,phone:null})
      talk.held.set(o.id,{since:t,back:0,lag:0,rate:.7,until:t+look.look,last:t,angle:o.actor.rotation.y,face:{x:rec.x,z:rec.z}})
    }
  }
})
// After talk.js has posed the held walkers (frame 510): a phone raised for a photo.
onFrame(515,()=>{
  if(!lookers.size)return seldom // who looks, looks for seconds before a phone goes up
  const t=now()/1000
  for(const [id,l] of lookers){
    const joints=l.o.actor.userData.joints
    if(t>=l.until||!talk.held.has(id)||!joints){if(l.phone){dispose(l.phone);l.phone=null}if(t>=l.until+30)lookers.delete(id);continue}
    if(!l.photo)continue
    const {arms,forearms}=joints
    arms[1].rotation.set(1.25,0,.08);forearms[1].rotation.set(.55,0,0)
    if(!l.phone){l.phone=box(forearms[1],0x16181d,0,-.27,.05,.075,.14,.018);l.flash=box(l.phone,0xffffff,0,.3,.6,.4,.25,1.2)}
    l.flash.visible=(t*.7+id.length*.13)%1<.06
  }
})

testApi({accident:{
  crash(id,hard=false){
    let car=id?find(id):null
    if(!car){
      let d0=90
      for(const c of cars()){
        const q=c.actor.position,d=Math.hypot(q.x-p.x,q.z-p.z)
        if(!c.stolen&&!c.crash&&!c.police&&!c.mupo&&!c.pursuit&&c.actor.visible&&q.y>-50&&d<d0){d0=d;car=c}
      }
    }
    return crash(car,hard)?.id??null
  },
  // Struck as the physics would have it: v [m/s, m/s, rad/s] over the ground.
  blow(id,[vx,vz,w],roll=0){
    const car=find(id),from=this.pose(id);if(!car||!shove(car,{closing:12,b:{vx,vz,w,blow:9}},{vx:0,vz:0},{nx:0,nz:1}))return null
    if(roll)send(car.crash,[vx,vz,w],ended,roll)
    return from
  },
  pose(id){const a=(wrecks.get(id)?.car||find(id))?.actor;return a&&{p:a.position.toArray(),q:a.quaternion.toArray(),phase:wrecks.get(id)?.phase||null,ways:!!wrecks.get(id)?.live,told:!!wrecks.get(id)?.fell}},
  clear(id){for(const rec of wrecks.values())if(!id||rec.id===id){rec.until=now();clear(rec)}},
  list(){
    const t=now()/1000
    return [...wrecks.values()].map(rec=>{
      const s=t-rec.at/1000,a=rec.car?.actor
      return {id:rec.id,t:+s.toFixed(1),phase:rec.phase,stage:stage(s,Number.isFinite(rec.called)),hard:rec.hard,shared:rec.shared,mine:rec.mine,
        bound:!!rec.car,hazard:!!a?.userData.lamps,lampsOn:!!a?.userData.lamps?.visible,smoke:smokeOf(rec.hard,now()/1000-rec.at/1000)>0,
        driverOut:!!rec.driver?.parent,said:rec.bubble?true:false,called:Number.isFinite(rec.called),queue:rec.queue,around:rec.around.size,
        lookers:[...lookers.values()].filter(l=>l.wreck===rec.id&&t<l.until).length,photos:[...lookers.values()].filter(l=>l.wreck===rec.id&&l.phone).length,
        at:{x:+rec.x.toFixed(1),z:+rec.z.toFixed(1)},car:a?{x:+a.position.x.toFixed(1),z:+a.position.z.toFixed(1)}:null,driven:+rec.driven.toFixed(1),block:rec.block||'',driver:rec.driver?{x:+rec.driver.position.x.toFixed(1),z:+rec.driver.position.z.toFixed(1)}:null,left:+((rec.until-now())/1000).toFixed(0)}
    })
  },
  flow(){const out={slow:0,jam:0};for(const c of flagged){if(c.slow)out.slow++;if(c.jam)out.jam++}return out},
  wrecks,lookers
}})
