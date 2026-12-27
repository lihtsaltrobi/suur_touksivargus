// B1572: the tank "Kilpkonn KK-1" (tank-rules.js) of the Paldiski and Tapa camps (camps-rules.js, its body in
// camps-art.js). Driven like any vehicle (E in and out); it is slow and so heavy that lamp posts, signs and benches
// break in front of it by the one crash rule (mass-rules.js), and a car under its tracks is left a flat wreck for
// everybody. The turret turns to where the driver looks; F fires the gun: a shell that bursts at the first wall or
// vehicle in its way, breaks the street furniture and dents the parked cars round it (blows.js) and knocks down the
// guards near it, but hurts no other player. Firing it is an explosion for the police.
import {turret} from './camps-art.js'
import {tank,crushable,under,flat,ready,muzzle,impact,blast,aim} from './tank-rules.js'
import {hulls} from './thing-rules.js'
import {inside} from './city.js'
import {shotLine} from './shot-line.js'
import {blown} from './blows.js'
import {offend} from './police-play.js'
import {crimes} from './chase.js'
import {standing} from './local-npcs.js'
import {cars} from './parody-names.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,onKey,testApi,p,w,net,town,outside,wreck,distance,floor,deed,seldom,everybody} from './game.js'

let look=0,fired=-1e9,crushed=0
const passing=new Map() // flattened ride ids → when, so the tracks roll on over them
function crush(v,traffic){
  const ride=flat(v)
  if(traffic){town.steal(traffic.id);net.emit({stolen:traffic.id})}
  passing.set(v.id,G.elapsed)
  net.change({['ride:'+v.id]:ride},null,()=>{})
  crushed++;sound.thud(7);sound.clang(2);G.shake=Math.max(G.shake,.45);deed('wreck')
  toast('Lömastatud · '+(cars[v.type]||v.type))
}
// Before the drive (movement.js, 220) and after the bulldozer's pushes are cleared (trucks.js, 199.5).
onFrame(199.7,()=>{
  for(const [id,at] of passing)if(G.elapsed-at>4)passing.delete(id)
  if(p.ride!==tank.type||w.game||p.room!=='city'){look=0;return passing.size?undefined:seldom}
  const me={x:p.x,z:p.z,a:p.a},speed=p.speed||0
  for(const t of town.tiles.values())for(const car of t.cars){
    if(car.stolen||!crushable(car.type)||distance(car.actor.position)>12)continue
    const q=car.actor.position,v={type:car.type,id:'traffic:'+car.id,x:q.x,z:q.z,a:car.actor.rotation.y,color:car.color,...car.police&&{police:true},...car.mupo&&{mupo:true}}
    if(under(me,v,hulls[car.type].size,speed))crush(v,car)
  }
  for(const v of G.rides){
    if(distance(v)>12||!crushable(v.type))continue
    // Not pushed aside like by a car (rides.js bump): the tracks go over it.
    if(v.crushed||passing.has(v.id)){if(distance(v)<9)passing.set(v.id,G.elapsed);continue}
    if(under(me,v,hulls[v.type].size,speed))crush(v,null)
    else if(distance(v)<9)G.pushed.add(v.id)
  }
  for(const id of passing.keys())G.pushed.add(id)
})
// The turret on every tank in sight: parked ones (rides.js objects, 200) and those driven, the driver's own turning.
const mount=o=>o.turret??=turret(o)
onFrame(472,dt=>{
  if(w.game)return
  for(const v of G.rides){
    const o=G.parked.get(v.id)
    if(v.crushed&&o)o.scale.y=.35
    if(v.type===tank.type&&o)mount(o)
  }
  for(const q of everybody()){
    if(q.ride!==tank.type)continue
    const o=G.actors.get(q===p?'me':q.id)
    if(!o)continue
    const t=mount(o)
    if(q===p){look=aim(look,G.vehicleLook||0,dt);t.rotation.y=look}
  }
})
// ---- The gun.
function shoot(){
  const t=G.elapsed*1000
  if(!ready(fired,t))return toast('Kahur laeb · '+Math.ceil((tank.gun.every*1000-(t-fired))/1000)+' s')
  fired=t
  const from=muzzle({x:p.x,z:p.z,a:p.a},look),y=floor(p.x,p.z)+tank.gun.high
  const vehicles=[...G.rides.filter(v=>v.id!==G.rideId),...[...town.tiles.values()].flatMap(t=>t.cars.filter(c=>!c.stolen).map(c=>c.actor.position))]
  const hit=impact(from,(x,z)=>G.walls.some(b=>b.h>y-.5&&!(b.base>y)&&inside(b,x,z,.1))||vehicles.some(v=>Math.hypot(v.x-x,v.z-z)<1.6))
  const at={x:hit.x,y:Math.max(floor(hit.x,hit.z),y-1.2),z:hit.z}
  shotLine(outside,{x:from.x,y,z:from.z},at,160)
  sound.boom(0);G.shake=Math.max(G.shake,.5)
  wreck.burst(at,p,G.elapsed);net.emit({wreck:at})
  blown(at,blast,true)
  for(const o of standing())if(distance(o.actor.position,at)<tank.gun.reach)o.hit('blast',at)
  offend(crimes.explosion)
}
onKey(28,e=>{
  if(p.ride!==tank.type||w.game||e.code!=='KeyF'||e.repeat)return
  shoot();return true
})
testApi({tank:{get turret(){return look},get crushed(){return crushed},shoot,get passing(){return [...passing.keys()]}}})
