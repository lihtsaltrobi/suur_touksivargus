// Room events from other players and the actors drawn for every player.
import {T,group,person,vehicle,crate,sign,dispose} from './art.js'
import {wheelSpots} from './tyres.js'
import {enclosed,tumble} from './physics.js'
import {weapons,hitDamage} from './weapons.js'
import {holdGun,raiseArms} from './guns.js'
import {dish} from './dish.js'
import {swim} from './sea.js'
import {toast,feed,ko} from './hud.js'
import {fightPose} from './fists.js'
import * as sound from './sound.js'
import {cab as taxiCar} from './taxi.js'
import {seatOf,sit} from './seats.js'
import {skiing} from './ski.js'
import {G,p,w,net,town,scene,wreck,bubbles,cab,slope,acts,thrown,copter,distance} from './game.js'
import {trace,blast,fuelBlast} from './weapons-play.js'
import {showChase,allOfficers,hitOfficer} from './police-play.js'
import {damage,placeBody} from './wounds.js'
const {actors}=G

export function receive(e,by){
  if(by===null&&e.pop){bubbles.add(e.pop);return}
  if(e.hit===net.id&&(w.game||!p.chill))damage(hitDamage(w.game?0:e.w,e.n,e.head===true),by,'Environment',e.head===true)
  if(!w.game&&Array.isArray(e.grenade))thrown.add(e.grenade,by,false)
  if(!w.game&&Array.isArray(e.bomb))thrown.add(e.bomb,by,false,true)
  if(e.droneHit?.id===net.id&&!w.game){const at=copter.hit(e.droneHit.power,w.name(by));if(at){wreck.burst(at,p,G.elapsed);net.emit({wreck:at})}}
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
  if(!w.game&&e.wreck)wreck.burst(e.wreck,p,G.elapsed)
  if(!w.game&&e.fuel&&typeof e.fuel.id==='string'&&[e.fuel.x,e.fuel.y,e.fuel.z].every(Number.isFinite))fuelBlast(e.fuel,by)
  if(typeof e.stolen==='string'){town.steal(e.stolen);if(!w.game)acts.theft(by,e.stolen,G.elapsed)}
  if(e.act==='spray'&&!w.game)acts.spray(actors.get(by),G.elapsed)
  if(e.eat===1)toast(w.name(by)+' sööb seapraadi')
  if(Array.isArray(e.police))showChase(by,e.police,e.van)
  // Another player shot one of this client's officers through its mirror.
  if(e.officerHit?.owner===net.id&&!w.game)hitOfficer(allOfficers().find(o=>o.userData.id===e.officerHit.id),false,e.officerHit.knock,Math.max(.1,Math.min(4,Number(e.officerHit.power)||1)))
  if(e.npc&&!w.game){placeBody(e.npc.body);town.fell(e.npc.id,e.npc.until)}
  if(Array.isArray(e.trace))trace([e.trace,...e.traces||[]],weapons[e.w]?.tone)
  w.game?.receive?.(e,by)
}
export function updateBar(o,hp){
  if(o.hp===hp)return
  o.hp=hp
  const map=o.bar.material.map,canvas=map.image,ctx=canvas.getContext('2d')
  ctx.fillStyle='#122c43'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle=hp>50?'#72f6ad':hp>25?'#ffca28':'#ff5268'
  ctx.fillRect(12,10,(canvas.width-24)*hp/100,canvas.height-20)
  map.needsUpdate=true
}
export function syncActors(){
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
      acts.change(o,q,q===p?net.id:q.id,before,G.elapsed)
    }
    if(o.bar)updateBar(o,q.health??100)
    if(o.bike)o.bike.rotation.z=T.MathUtils.lerp(o.bike.rotation.z,q.lean||0,q===p?1:.45)
    o.rotation.y=falling&&Number.isFinite(q.fallAngle)?q.fallAngle:q.a
    o.position.lerp(new T.Vector3(q.x,q.y,q.z),q===p||distance(q,o.position)>50?1:.45)
    // A fall or a stunt starts from straight forearms, even straight out of a guard.
    if(o.pose){o.body?.userData.joints.forearms.forEach(f=>f.rotation.set(0,0,0));o.pose(o.body,age)}
    else if(o.body){
      o.body.userData.animate(G.elapsed,q.moving,q.ride,q.carry)
      if(!w.game&&!q.ride&&q.swimming)swim(o.body,G.elapsed,q.moving)
      else if(!q.ride){o.body.position.y=0;o.body.rotation.x=0}
      if(q.act&&!q.ride)fightPose(o.body.userData.joints,q.act,(net.now()-q.act.t)/1000)
      // A room may pose its characters after the walk cycle, as Triinu baar does for dancing.
      if(w.game?.pose&&!q.ride)w.game.pose(o.body,q===p?net.id:q.id,q,G.elapsed)
    }
    if(o.gun){
      // The pistol stays away until it is used. Bigger weapons are always in hand.
      o.gun.visible=!!q.aim||q.weapon>0
      if(q.aim&&!o.pose)raiseArms(o.body,q.weapon>0)
    }
    copter.hold(o,q)
    // A meal in the snapshot starts the eating act, also on an actor that was just rebuilt.
    const meal=(net.now()-q.meal)/1000
    if(meal>=0&&meal<dish.seconds&&!o.act&&o.body&&!q.ride)acts.eat(o,G.elapsed-meal)
    acts.play(o,q,G.elapsed)
    slope.pose(o,q)
  }
  for(const [id,o] of actors)if(!online.has(id)){
    // Someone who is still online has stepped into a minigame's marker.
    if(!w.game&&o.snap?.room==='city'&&net.players.some(q=>q.id===id))acts.depart(o,G.elapsed)
    else dispose(o)
    actors.delete(id)
  }
  // Passengers sit in the driver's interpolated vehicle on every client.
  for(const q of [p,...w.others]){
    const s=seatOf(q),d=s&&(s.with===net.id?p:w.others.find(u=>u.id===s.with))
    if(d?.ride)sit(actors.get(q===p?'me':q.id),actors.get(d===p?'me':d.id),d.ride,s.at,G.elapsed)
  }
}
