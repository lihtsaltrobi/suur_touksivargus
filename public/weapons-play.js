// Guns, grenades, the bomb drone and the blasts they cause, as the player uses them.
import {shot as hitShot} from './hit-react.js'
import {startle} from './startle.js'
import {tracer} from './guns.js'
import {standing,grown} from './local-npcs.js' // B1504
import {T,flats,dispose} from './art.js'
import {wheelSpots,wheelHit} from './tyres.js'
import {shapeType} from './cab-body.js'
import {inside} from './city.js'
import {crimes} from './chase.js'
import {enclosed} from './physics.js'
import {missDistance,traceShot} from './shoulder.js'
import {heatUp,shotSpread,hitsBody,coolDown,settle,tilts,zoomed,restlessness,follow,kickOf,burstStep} from './aim.js'
import {weapons,grenade,roundsOf,addRounds,hitDamage,blastDamage,buyRounds} from './weapons.js'
import {grenades,pick,lob,reach as arm} from './grenade.js'
import {drones} from './drone.js'
import {toast} from './hud.js'
import {gear} from './gear.js'
import {headshot} from './feed.js'
import {lineOfSight} from './police.js'
import {harm,reach as blastReach,burnSeconds} from './fuel.js'
import * as sound from './sound.js'
import {together} from './seats.js'
import {G,onFrame,onKey,onEvent,share,testApi,p,stats,w,net,town,scene,outside,ui,wreck,damageMarks,cab,thrown,copter,distance,floor,roof,down,bubbles,talk} from './game.js'
import {dismount} from './dismount.js'
import {allOfficers,hitOfficer,offend} from './police-play.js'
import {landed} from './hitfx.js'
import {pulse} from './rumble.js'
import {shots,loaded} from './rumble-rules.js'
import {shot as hitThings,blown} from './blows.js'
import {damage,placeBody,serverSide} from './wounds.js'
import {throwTo} from './falls.js' // B1810
import {stance} from './physics.js'
import {recharge} from './pop-rules.js'
import {covered} from './cover-rules.js'
import {shielded} from './takecover-rules.js'
import {hitPart,awayFrom} from './flinch-rules.js'
import {WRECKED} from './hud-rules.js'
const {keys,chases}=G

// Holding the right button: zoom eases between 0 and 1, sight is the line under the crosshair.
export const aiming=()=>G.aimHeld&&!copter.flying&&!ui.modal&&!p.ride&&!p.carry&&!down()&&!G.rescue&&!w.game?.manifest.peaceful
export const steady=()=>aiming()&&G.zoom>.5
// How far the view tilts now: aiming and the binoculars allow more (B1471).
export const tiltTo=pitch=>{const [up,down]=tilts(G.zoom,G.bino);return Math.max(up,Math.min(down,pitch))}
// The chosen weapon counts in the city. Minigames always use the pistol.
let lastThrow=-9
// B1511: the rifle taken on top of Pikk Hermann (sniper.js) is the Snaiper while in hand.
export const armed=()=>w.game?0:G.rifle?3:G.selected
export const gun=()=>weapons[armed()]
// The view's width while aimed: the tower rifle's zoom level, else the weapon's own.
export const sightFov=()=>(!w.game&&G.rifle?.fov)||gun().fov||zoomed.fov
// B1165/B1167: how restless the shooter is (aim.js restlessness), eased each frame so the ring and the stray move
// together.
let unrestNow=0,burst=0
export const restless=()=>unrestNow
const restlessTarget=()=>restlessness({ride:!!p.ride,speed:p.speed||0,moving:!!p.moving,sprint:!!G.sprint,air:!p.ride&&!G.grounded&&!p.climb&&!p.swimming&&!p.seat&&!G.passenger})
export function trace(rays,tone,mine=false){
  if(!w.game)for(const [x,,z,X,Y,Z] of rays)damageMarks.add(G.elapsed,G.walls,x,z,X,Y,Z)
  startle(rays[0][0],rays[0][2],'shot',mine) // B1180: passers-by hear it; B1181: and remember one's own shot
  sound.shot(Math.hypot(rays[0][0]-p.x,rays[0][2]-p.z),tone,{x:rays[0][0],y:rays[0][1],z:rays[0][2]}) // B1320: from the muzzle
  const geom=new T.BufferGeometry().setFromPoints(rays.flatMap(tracer))
  const o=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xffe26b}));o.userData.own=true;scene.add(o)
  setTimeout(()=>dispose(o),100)
}
// How far a shot may stray now. The shotgun's pellets spread on top of this.
export const strayNow=exact=>shotSpread(restless(),G.heat,exact)*gun().spread+(exact?0:gun().hip||0)
export const coneNow=exact=>(gun().cone||0)*(exact?.65:1)
// One bullet or pellet. From the hip it is levelled towards a target, an aimed
// one goes exactly where the crosshair points.
export function castShot(targets,exact,turn,rise){
  const {range,pellets}=gun(),angle=p.a+turn,dx=-Math.sin(angle),dz=-Math.cos(angle)
  const heightAt=exact?d=>G.sight.y-(G.sight.drop-rise)*d:d=>p.y+1.25-(G.pitch-.126-rise)*d
  // The range is measured along the shot, so an aimed one straight up does not fly on for a kilometre.
  let length=exact?range/Math.hypot(1,G.sight.drop):range,target
  for(const q of targets){
    if(!q||q.hide&&shielded(q.hide,q,p))continue // B1170: in cover, seen from its far side
    const u=q.x-p.x,v=q.z-p.z,d=u*dx+v*dz
    if(d<=0||d>=length)continue
    const miss=missDistance(u,v,dx,dz,G.aimSide),height=heightAt(d)-q.y
    if(exact?hitsBody(miss,d,height,G.sight.drop-rise):miss<(pellets?.5:.76+d*.035)&&Math.abs(height-1.25)<3.2){target=q;length=d}
  }
  if(exact&&!target&&G.sight.drop>0)length=Math.min(length,Math.max(G.sight.drop>1?.3:1,(G.sight.y-p.y)/G.sight.drop))
  const aim=heightAt(length)
  const head=target?.id!=null&&headshot(aim-target.y)
  const endY=target&&!exact?target.y+(head?1.72:1):aim
  const slope=(endY-p.y-1.25)/length
  // B1511: from the top of Pikk Hermann a shot down past the edge does not stop in the tower under one's feet.
  const end=traceShot(p,dx,dz,G.aimSide,length,slope,G.rifle?G.walls.filter(b=>!b.hermann):G.walls,target)
  const ray=[p.x+dz*.25,p.y+1.25,p.z-dx*.25,end.x,end.y,end.z].map(n=>Math.round(n*100)/100)
  // B1046: where on the body it landed, for the flinch of someone who stays up.
  const part=target?head?'head':hitPart(aim-target.y):null
  return {target:end.hit?target:null,head,part,ray}
}
// Everyone a shot may hit, within range metres (B1163 aim assist looks at the same list).
export function targetsNow(range){
  const targets=w.others.filter(q=>(w.game?(w.game.enemy?.(q.id)??true):!q.chill)&&!together(q,p,net.id))
  if(!w.game){
    targets.push(...copter.targets(),...G.officers.map(o=>o.position))
    for(const mirror of chases.values())targets.push(...mirror.officers.map(o=>o.position))
    for(const t of town.tiles.values())for(const o of t.walkers)if(o.actor.visible&&grown(o)&&distance(o.actor.position)<range+2)targets.push(o.actor.position)
    for(const o of standing())if(distance(o.actor.position)<range+2)targets.push(o.actor.position) // B1504
  }
  if(w.game?.bot)targets.push(w.game.bot())
  if(w.game?.bots)targets.push(...w.game.bots()) // B998: a game with several foes (lembitu)
  return targets
}
export function shoot(){
  if(!w.game&&w.fists)return
  if(!w.game&&p.chill)return toast("Rahulik režiim · P")
  const g=gun(),index=armed()
  if(ui.modal||down()||G.rescue||p.carry||w.game?.manifest.peaceful||G.elapsed-G.lastShot<g.delay)return
  const own=!w.game&&!!G.rifle // B1511: the tower rifle brings its own rounds
  if(!own&&!roundsOf(stats,index)){G.fireHeld=false;return toast('Padrunid otsas · R ostab juurde')}
  if(!own)addRounds(stats,index,-1)
  burst=burstStep(burst,G.elapsed-G.lastShot,g.delay) // B1166
  G.lastShot=G.elapsed
  if(!w.game)offend(crimes.shooting)
  const targets=targetsNow(g.range)
  const exact=steady(),either=()=>Math.random()*2-1,spread=strayNow(exact),cone=coneNow(exact)
  const turn=either()*spread,rise=either()*spread*.6,hits=new Map(),rays=[]
  for(let i=0;i<(g.pellets||1);i++){
    const {target,head,part,ray}=castShot(targets,exact,turn+either()*cone,rise+either()*cone*.6)
    rays.push(ray)
    if(!target)continue
    const hit=hits.get(target)||{n:0,head:false,part}
    hit.n++;hit.head||=head;if(part==='head'||hit.part==='leg')hit.part=part;hits.set(target,hit)
  }
  G.heat+=(heatUp(G.heat)-G.heat)*g.heat
  trace(rays,g.tone,true)
  if(!w.game)hitThings(rays.filter(ray=>!shootTyre(ray)),index) // B1398
  // One message per player hit. The first one also carries the traces.
  const struck=[...hits].filter(([q])=>q.id!=null),shot={trace:rays[0],w:index}
  if(rays.length>1)shot.traces=rays.slice(1)
  const [first,...rest]=struck.map(([q,{n,head}])=>({hit:q.id,head,n,w:index}))
  net.emit({...shot,...first})
  for(const [q,{n,head}] of struck)hitShot(q.id,net.id,n,head) // B1169: the others hear it as an event, this client not
  for(const hit of rest)net.emit(hit)
  // B1166: the gun's own kick (aim.js kickOf): a lift and, on foot, a sideways turn; part of it settles back.
  const k=kickOf(g,exact,burst,Math.random())
  if(shots[index])pulse(shots[index]) // B2141
  G.pitch-=k.up;G.kicked+=k.up*(1-k.keep);G.kickRate=k.back
  if(!p.ride){p.a-=k.side;G.kickedSide=(G.kickedSide||0)-k.side*(1-k.keep)}
  if(k.shake)G.shake=Math.max(G.shake||0,k.shake)
  for(const [target,{n,head,part}] of hits)strike(target,head,hitDamage(index,n,head)/25,part)
}
// B872: a bullet passing through a tyre flattens it. The first tyre along the
// ray counts: another player's ride (that player's client owns its state), a
// parked ride in the shared room state, a traffic car or a bus (both local).
export function tyreTargets(){
  const list=[]
  for(const q of w.others)if(wheelSpots[q.ride]&&!q.chill&&!together(q,p,net.id))list.push({v:{type:shapeType(q.ride,q.cab,q.color),x:q.x,y:q.y,z:q.z,a:q.a},player:q})
  for(const v of G.rides)if(wheelSpots[v.type]&&distance(v)<90)list.push({v:{...v,type:shapeType(v.type,v.taxi,v.color),y:floor(v.x,v.z)+.09},ride:v})
  for(const t of town.tiles.values())for(const car of t.cars)if(!car.stolen&&distance(car.actor.position)<90)
    list.push({v:{type:shapeType(car.type,car.taxi,car.color),...car.actor.position,a:car.actor.rotation.y},car})
  for(const bus of town.transit.live)if(bus.kind!==4&&!bus.k.rail&&distance(bus)<90)
    list.push({v:{type:'Bus',...bus.parts[0].position,a:bus.parts[0].rotation.y},bus})
  return list
}
export function shootTyre(ray){
  let best=null
  for(const target of tyreTargets()){
    const hit=wheelHit(target.v,ray)
    if(hit&&!(best?.t<=hit.t))best={...target,...hit}
  }
  if(!best)return false
  flatten(best)
  return true
}
function flatten({v,wheel,player,ride,car,bus}){
  const bit=1<<wheel
  sound.pop(distance(v),v)
  if(player){net.emit({tyre:{to:player.id,wheel}});return toast('Rehv katki · '+w.name(player.id))}
  if(ride){
    if(!(ride.tyres&bit))net.change({['ride:'+ride.id]:{...ride,tyres:(ride.tyres||0)|bit}})
    return toast('Lasid rehvi katki')
  }
  const held=car||bus
  if(held.tyres&bit)return
  held.tyres=(held.tyres||0)|bit
  flats(car?car.actor:bus.parts[0],car?car.type:'Bus',held.tyres)
  toast('Lasid rehvi katki')
}
// What the shooter's own client does about a hit. Power 1 is one pistol bullet.
export function strike(target,head,power,part='body'){
  if(!w.game&&target.away)return toast(w.name(target.id)+' on eemal · talle ei saa viga teha')
  if(!w.game&&covered(target,net.now()))return toast(w.name(target.id)+' on kaitse all · '+Math.ceil((target.safe-net.now())/1000)+' s')
  landed(target,head)
  if(target.id)return toast((head?'Peatabamus · ':'Pihtas · ')+w.name(target.id))
  if(target.pilot!=null){net.emit({droneHit:{id:target.pilot,power}});return toast('Pihtas · Droon')}
  if(w.game)return w.game.hitBot?.(target,power)
  // A mirror of another player's officer: the hit goes to the client that
  // runs that chase, and the next chase report shows the result to everyone.
  for(const [owner,mirror] of chases){
    const o=mirror.officers.find(o=>o.position===target)
    if(o){net.emit({officerHit:{owner,id:o.userData.target.id,power,part,from:[p.x,p.z]}});toast('Pihtas · '+o.userData.label);return}
  }
  const officer=allOfficers().find(o=>o.position===target)
  if(officer)return hitOfficer(officer,true,null,power,part,p)
  for(const o of standing())if(o.actor.position===target){o.hit('shot',p);return toast('Pihtas · '+o.name)} // B1504
  for(const t of town.tiles.values())for(const walker of t.walkers)if(walker.actor.position===target)return shootWalker(walker,false,p)
}
export function makeArms(){
  share({thrown:grenades(outside,(x,z)=>floor(x,z),(x,y,z)=>G.walls.some(b=>b.h>y&&!(b.base>y)&&inside(b,x,z,.1)))})
  // B841: the bomb drone (drone.js). The body stays where it stood while flying.
  share({copter:drones({p,stats,net,root:outside,toast,floor,buzz:sound.buzz,others:()=>w.game?[]:w.others,
    walls:()=>G.walls,hits:(list,x,y,z,r)=>list.some(b=>!(b.base>y+.3)&&b.h>y-r&&inside(b,x,z,r)&&roof(b,x,z)>y-r),
    refuse:flying=>p.chill?'Rahulik režiim · P':w.game||p.ride||p.seat||p.carry||G.passenger||cab.riding||p.swimming||down()||G.rescue?flying?'Droon tuli tagasi':'Drooni lennutad jalgsi':!flying&&!G.grounded?'Drooni lennutad maa pealt':'',
    throwBomb(flight){thrown.add(flight,net.id,true,true);net.emit({bomb:flight})}})})
}
export function throwGrenade(){
  if(p.chill)return toast('Rahulik režiim · P')
  if(p.ride||p.carry||down()||G.rescue||G.elapsed-lastThrow<grenade.delay)return
  if(!stats.grenades)return toast('Granaate müüb relvapood')
  stats.grenades--;lastThrow=G.elapsed
  // B1066: at whoever stands ahead, else at the ground under the crosshair.
  const dx=-Math.sin(p.a),dz=-Math.cos(p.a),people=[...w.others.filter(q=>!q.chill&&!together(q,p,net.id)),...allOfficers().map(o=>o.position)]
  for(const mirror of chases.values())people.push(...mirror.officers.map(o=>o.position))
  for(const t of town.tiles.values())for(const o of t.walkers)if(o.actor.visible&&grown(o)&&distance(o.actor.position)<arm[1])people.push(o.actor.position)
  const {y,drop}=G.sight,far=Math.max(arm[0],Math.min(arm[1],drop>.02?(y-p.y)/drop:arm[1])),x=p.x+dx*far,z=p.z+dz*far
  const flight=lob({x:p.x+dx*.5,y:p.y+1.5,z:p.z+dz*.5},pick(p,p.a,people.filter(q=>lineOfSight(p,q,G.walls)))||{x,y:floor(x,z),z})
  thrown.add(flight,net.id,true);net.emit({grenade:flight})
}
// Every client applies the blast to its own player. The thrower's client also
// handles the officers and walkers around it.
export function blast([x,y,z],by){
  startle(x,z,'blast',by===net.id) // B1180
  if(![x,y,z].every(Number.isFinite))return
  // B849: the range check comes first, so only the few people within the
  // radius pay for a line-of-sight walk, not every walker in nine tiles.
  const at={x,y,z},reach=q=>{
    const hurt=blastDamage(Math.hypot(q.x-x,q.y-y,q.z-z))
    return hurt&&lineOfSight(at,q,G.walls)?hurt:0
  }
  wreck.burst(at,p,G.elapsed)
  blown(at,blastDamage,by===net.id,q=>lineOfSight(at,q,G.walls)) // B1398: things and vehicles
  const own=by===net.id,hurtBy=p.chill||down()||G.rescue?0:reach(p)
  w.slowmo?.('blast',Math.hypot(p.x-x,p.y-y,p.z-z)) // B1171
  if(own){
    offend(crimes.explosion)
    for(const o of allOfficers()){const hurt=reach(o.position);if(hurt)hitOfficer(o,true,null,hurt/25,null,at)}
    for(const [owner,mirror] of chases)for(const o of mirror.officers){const hurt=reach(o.position);if(hurt)net.emit({officerHit:{owner,id:o.userData.target.id,power:hurt/25,from:[x,z]}})}
    for(const t of town.tiles.values())for(const walker of t.walkers)if(walker.actor.visible&&grown(walker)&&reach(walker.actor.position))shootWalker(walker,false,at,'blast')
    for(const o of standing())if(reach(o.actor.position))o.hit('blast',at) // B1583: the people local-npcs.js keeps
  }
  // B1627: someone else's blast: the server works its damage out (server/health.mjs) and only asks whether a wall
  // stood between (shelter) or it took it; one near enough answers either way, so the server need not wait.
  if(!own&&serverSide()){
    if(Math.hypot(p.x-x,p.y-y,p.z-z)<grenade.radius+3)net.send({pos:p,ward:{by,k:'blast',how:hurtBy?'took':'shelter'}})
    return
  }
  if(!hurtBy)return
  // Bodywork takes half of the blast.
  damage(enclosed(p.ride)?Math.ceil(hurtBy/2):hurtBy,own?null:by,'Granaat')
}
// A shot walker goes down where they stand: everyone gets the body and the
// walker stays off the street for a while. B1046: with a shooter (or a blast) the
// body falls away from it, and the fall's seed travels so everyone sees the same fall. B1810: from the way they faced
// and the step they were in; a blast throws them, a shot makes them sink.
export function shootWalker({actor,look,profile,id},quiet,from,how='shot'){
  const q=actor.position,until=net.now()/1000+25,way=from?awayFrom(from,q):undefined
  const body={x:q.x,y:q.y,z:q.z,a:actor.rotation.y,look,profile,since:net.now(),way,how}
  if(how==='blast'&&from){const to=throwTo(q,way,1.6);body.to=[to.x,to.y,to.z]}
  placeBody(body,stance(actor));town.fell(id,until)
  net.emit({npc:{id,body,until}})
  if(!quiet)toast('Pihtas · Jalakäija')
}
// A petrol pump rammed at speed goes up. Every client draws the fireball and
// burns the island, and hurts its own player if close. The driver's client
// knocks down its walkers and officers, wrecks the ride and draws the police.
export function fuelBlast({x,y,z,id},by){
  const mine=by===net.id,d=Math.hypot(p.x-x,p.z-z)
  town.burn(id,net.now()/1000+burnSeconds)
  wreck.burst({x,y,z},p,G.elapsed,true)
  G.shake=Math.max(G.shake,1.1*(1-d/70))
  if(mine){
    net.emit({fuel:{x,y,z,id}})
    if(enclosed(p.ride)){p.wear=3;p.speed=0;toast(WRECKED)}
    else if(p.ride)dismount(true)
  }
  blown({x,y,z},harm,mine) // B1398
  const amount=harm(d)
  if(amount&&(mine||!p.chill)&&!down()){
    if(!p.ride&&d<blastReach*.7)p.fall=net.now()
    damage(Math.round(amount*(enclosed(p.ride)?.5:1)),mine?null:by,'Explosion')
  }
  if(!mine)return
  offend(crimes.arson);offend(crimes.arson)
  const near=q=>Math.hypot(q.x-x,q.z-z)<blastReach
  for(const t of town.tiles.values())for(const walker of t.walkers)if(walker.actor.visible&&grown(walker)&&near(walker.actor.position))shootWalker(walker,true,{x,y,z},'blast')
  for(const o of standing())if(near(o.actor.position))o.hit('blast',{x,y,z}) // B1920
  for(const o of allOfficers())if(near(o.position)){
    const away=Math.atan2(x-o.position.x,z-o.position.z)
    for(let k=0;k<2&&o.userData.hp>0;k++)hitOfficer(o,false,k?null:away)
  }
  for(const [owner,mirror] of chases)for(const o of mirror.officers)if(near(o.position))net.emit({officerHit:{owner,id:o.userData.target.id,knock:Math.atan2(x-o.position.x,z-o.position.z)}})
}
// Room events about shots, blasts, the drone and the bubble bazooka.
onEvent(10,(e,by)=>{if(by===null&&e.pop){bubbles.add(e.pop);return true}})
// B1627: a page whose health the server keeps gets the hit's damage as {hurt} instead (wounds.js serverHurt).
onEvent(20,(e,by)=>{if(e.hit===net.id&&(w.game||!p.chill)&&!serverSide())damage(hitDamage(w.game?0:e.w,e.n,e.head===true),by,'Environment',e.head===true)})
onEvent(30,(e,by)=>{if(!w.game&&Array.isArray(e.grenade))thrown.add(e.grenade,by,false)})
onEvent(40,(e,by)=>{if(!w.game&&Array.isArray(e.bomb))thrown.add(e.bomb,by,false,true)})
onEvent(50,(e,by)=>{if(e.droneHit?.id===net.id&&!w.game){const at=copter.hit(e.droneHit.power,w.name(by));if(at){wreck.burst(at,p,G.elapsed);net.emit({wreck:at})}}})
onEvent(60,(e,by)=>{if(!w.game&&Array.isArray(e.boom)){thrown.clear(by);blast(e.boom,by)}})
onEvent(90,(e,by)=>{
  if(e.tyre?.to===net.id&&!w.game&&wheelSpots[p.ride]&&!cab.riding&&[0,1,2,3].includes(e.tyre.wheel)&&!(p.tyres>>e.tyre.wheel&1)){
    p.tyres=(p.tyres||0)|1<<e.tyre.wheel;sound.pop(0);net.update()
    toast('Sinu rehv on katki · '+w.name(by))
  }
})
onEvent(120,(e,by)=>{if(!w.game&&e.fuel&&typeof e.fuel.id==='string'&&[e.fuel.x,e.fuel.y,e.fuel.z].every(Number.isFinite))fuelBlast(e.fuel,by)})
// B1810: the pose this page has the walker in, so the fall goes on from it.
function poseOf(id){
  for(const t of town.tiles.values())for(const o of t.walkers)if(o.id===id&&o.actor.visible)return stance(o.actor)
}
onEvent(180,e=>{if(e.npc&&!w.game){placeBody(e.npc.body,poseOf(e.npc.id));town.fell(e.npc.id,e.npc.until)}})
onEvent(190,e=>{if(Array.isArray(e.trace))trace([e.trace,...e.traces||[]],weapons[e.w]?.tone)})
// Keys while the drone flies: 6 or X lands it, Q drops a bomb, the rest steer it.
onKey(40,function droneKeys(e){
  if(!copter.flying)return
  if(e.code==='Digit6'||e.code==='KeyX')copter.stop('Droon tuli tagasi')
  else if(e.code==='KeyQ')copter.drop()
  else{
    if(e.code==='Space')e.preventDefault()
    keys.add(e.code)
  }
  return true
})
onKey(110,e=>{
  if(e.code!=='KeyR'||w.game?.manifest.peaceful)return
  const i=armed() // B1623: a pack is bought through the server when it keeps gear (gear.js)
  gear.buy('rounds',i,()=>buyRounds(stats,i)).then(r=>{if(r.ok)pulse(loaded);else if(r.text&&!r.local)toast(r.text)})
})
onKey(120,e=>{
  if(!w.game&&!talk.busy&&/^Digit[1-4]$/.test(e.code)){
    const i=e.code[5]-1
    if(stats.owned.includes(i)){G.selected=i;w.fists=false}
    else toast(weapons[i].name+' · osta relvapoest')
  }
})
let popReady=0
onKey(130,e=>{
  if(!w.game&&e.code==='Digit5'&&!e.repeat&&!p.ride&&!p.seat&&!G.passenger&&!p.carry&&!G.rescue&&!talk.busy){
    const left=popReady-net.now()
    if(p.chill)toast('Rahulik režiim · P')
    else if(!net.online)toast('Ühendus puudub')
    else if(left>0)toast('Mullibazooka · '+Math.ceil(left/1000)+' s')
    else{popReady=net.now()+recharge;net.send({pos:p,pop:true});toast('Mullibazooka!')}
    return true
  }
})
onKey(140,e=>{if(!w.game&&e.code==='KeyQ')throwGrenade()})
onKey(150,e=>{
  if(!w.game&&e.code==='Digit6'){
    // Movement keys held at launch belong to the walk, not to the drone.
    if(copter.launch()){keys.clear();G.aimHeld=G.fireHeld=false}
  }
})
// Each frame: the barrel cools, automatic fire repeats, grenades fly, the
// snapshot shows the weapon in hand, the recoil settles, bubbles drift.
onFrame(120,dt=>{G.heat=coolDown(G.heat,dt);unrestNow=follow(unrestNow,restlessTarget(),dt)})
onFrame(130,()=>{if(G.fireHeld&&gun().auto)shoot()})
onFrame(140,dt=>{if(!w.game)thrown.update(dt,g=>{const at=[g.x,g.y,g.z].map(n=>Math.round(n*100)/100);net.emit({boom:at});blast(at,net.id)})})
onFrame(150,()=>{
  const fisted=w.fists&&!w.game
  p.weapon=fisted||copter.flying?0:armed();p.aim=!fisted&&(aiming()||!p.ride&&G.elapsed-G.lastShot<.5)
})
onFrame(160,dt=>{
  const [left,back]=settle(G.kicked,dt,G.kickRate||7)
  G.kicked=left;G.pitch+=back
  const [aside,turn]=settle(G.kickedSide||0,dt,G.kickRate||7)
  G.kickedSide=aside;if(!p.ride)p.a-=turn
})
onFrame(170,()=>{bubbles.tick(net.now())})
onFrame(480,dt=>{copter.update(dt)})
testApi({shootWalker,shoot,castShot,shotTargets:()=>standing().map(o=>o.actor.position)})
