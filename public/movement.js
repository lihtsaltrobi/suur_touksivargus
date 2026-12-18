// Walking, climbing, jumping and being pushed: the player on foot each frame.
import {T} from './art.js'
import {inside,solid} from './city.js'
import {ceiling} from './office-rules.js'
import {moveSpeed} from './boost.js'
import {contact,step} from './motion.js'
import {feet} from './foot-clock.js'
import {nearby} from './shoulder.js'
import {tumble,slide,stride} from './physics.js'
import {zoomed} from './aim.js'
import {toast} from './hud.js'
import {guard} from './fists.js'
import {separate} from './spacing.js'
import {stops} from './props-rules.js'
import * as sound from './sound.js'
import {seatOf} from './seats.js'
import {holding,checkLanding} from './resume.js'
import {freeLanding} from './resume-spot.js'
import {loading} from './loading.js'
import {G,onFrame,onKey,ask,onPrompt,p,w,net,town,ui,slope,acts,copter,pad,distance,floor,roof,down,cab,cover} from './game.js'
import {aiming,tiltTo} from './weapons-play.js'
import {carry,dismount,ride,vehicleSolids} from './rides.js'
import {damage} from './wounds.js'
import {fallDamage} from './fall-rules.js'
import {now} from './season.js'
import {bumps,pushOut} from './car-bodies.js'
const {keys,actors,chases,reactions}=G

export const skillKey=()=> 'schoolSprint:'+p.name.trim().toLowerCase()
let student
export function learnSprint(){
  G.trained=true
  try{localStorage.setItem(skillKey(),'1')}catch{}
  toast('Kool läbitud · jooks +10%')
}
export function receiveContact(hit){
  if(w.game||net.now()-hit.at>1000)return
  const hard=hit.strength>=3
  const duration=hard?.62:.35
  const reaction={...hit,hard,duration,distance:Math.min(3.2,.23+hit.strength*.155)}
  if(hit.id===net.id&&!p.chill&&!cover.on&&!p.ride&&!p.seat&&!down()&&distance(hit)<2){
    G.push={...reaction,used:0}
    sound.thud(hit.strength)
    if(hard){p.fall=hit.at;p.fallAngle=hit.angle;G.vy=0}
  }else if(typeof hit.id==='string'&&distance(hit)<150){
    const actor=[...town.tiles.values()].flatMap(t=>t.walkers).find(o=>o.id===hit.id)?.actor
    if(!actor||distance(actor.position,hit)>3)return
    const origin={x:hit.x,z:hit.z,y:floor(hit.x,hit.z)}
    const end=slide({...origin},hit.angle,reaction.distance,G.walls)
    reactions.set(hit.id,{...reaction,origin,end,pose:hard?tumble(hit.at,true):null})
  }
}
export function progress(age,duration){
  return 1-(1-T.MathUtils.clamp(age/duration,0,1))**2
}
export function contacts(){
  const now=net.now()
  if(G.push){
    const age=(now-G.push.at)/1000
    const d=progress(age,G.push.duration)*G.push.distance
    slide(p,G.push.angle,d-G.push.used,G.walls.concat(G.props))
    // On the ground the player stays on it; on a roof they stay up there.
    const y=floor(p.x,p.z,p.y)+.09
    if(p.y<y+.6)p.y=y
    G.push.used=d
    if(age>=G.push.duration)G.push=null
  }
  for(const [id,hit] of reactions){
    const age=(now-hit.at)/1000,recover=hit.hard?1.65:.35
    const actor=[...town.tiles.values()].flatMap(t=>t.walkers).find(o=>o.id===id)?.actor
    if(!actor||age>=recover+1.35){reactions.delete(id);continue}
    const f=progress(age,hit.duration),back=T.MathUtils.smoothstep(age,recover,recover+1.35)
    const v=actor.position
    for(const axis of ['x','z'])v[axis]=T.MathUtils.lerp(T.MathUtils.lerp(hit.origin[axis],hit.end[axis],f),v[axis],back)
    v.y=floor(v.x,v.z,v.y-.08)+.08
    if(age<recover&&hit.pose){
      actor.rotation.y=hit.angle
      hit.pose(actor,age)
    }
  }
  if(p.ride||p.seat||down()||G.push)return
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
export function move(dt){
  const wasClimbing=p.climb
  if(p.jump&&(p.climb||p.ride||p.swimming||p.seat||G.passenger||G.heli||G.boat||down()||net.clock()-p.jump>3000||p.landed&&net.clock()-p.landed>400)){
    delete p.jump;delete p.landed
  }
  p.climb=false
  if(G.heli||G.boat){p.moving=false;return} // B933 heli.js flies, B889 boats.js sails the player
  if(!w.game)contacts()
  else{G.push=null;reactions.clear()}
  // B1085: a passenger put back in their seat after a reload rides on; the vehicle sits on the ground.
  if(down()||G.rescue||p.seat||!G.passenger&&holding(town,p)){p.moving=false;return}
  if(G.passenger)return carry(G.passenger,dt)
  const spot=checkLanding(town,p,dry=>freeLanding(p,town,G.solids,G.props,vehicleSolids,dry))
  if(spot){
    Object.assign(p,spot)
    G.vy=G.air=G.kick=0;G.grounded=true;G.wall=null
    feet.reset();net.update()
    return
  }
  // B1493: held where they are while the loading screen is up (loading.js); a landing above still moves them.
  // Ground coming in under a player warped onto the flat lifts them onto it, as walking would.
  if(loading()){p.moving=false;p.y=Math.max(p.y,floor(p.x,p.z));G.vy=0;return}
  delete p.fallAngle
  const key=k=>!ui.modal&&keys.has(k)?1:0
  // The touch stick is analog: a light push walks slower, the rim sprints.
  const stick=!ui.modal&&pad.on
  const axis=(a,b)=>{
    if(ui.modal)return 0
    return w.game||copter.flying?key(a)-key(b):keys.axis(a,b,p.ride)
  }
  const forward=stick?pad.forward:axis('KeyW','KeyS'),side=stick?pad.side:axis('KeyD','KeyA')
  const arrow=axis('ArrowLeft','ArrowRight'),tilt=axis('ArrowDown','ArrowUp')
  if(copter.flying){
    p.moving=false
    copter.look(arrow*dt*2,tilt*dt)
    return copter.steer(dt,{forward,side,rise:key('Space')-(key('ShiftLeft')||key('ShiftRight')||key('KeyZ'))})
  }
  const walking=!p.ride&&!w.game
  if(w.game&&!p.ride)p.a+=arrow*dt*2
  G.pitch=tiltTo(G.pitch+tilt*dt*(G.bino?.35:1))
  const water=!w.game&&town.water(p.x,p.z)&&p.y<floor(p.x,p.z,p.y)+.65
  p.swimming=water&&!p.ride
  if(water&&p.ride){p.speed=0;dismount(false,true)}
  if(slope.move(dt,{steer:arrow-side,push:forward>0,brake:forward<0,jump:!!key('Space')},acts.boarding(actors.get('me'),G.elapsed)))return
  if(G.skate?.(dt,{forward,side,arrow}))return // B1474 rink.js: skates on the Harju ice
  // The vehicle waits until the player has got in.
  if(p.ride&&!water)acts.boarding(actors.get('me'),G.elapsed)?ride(dt,0,0,1):ride(dt,forward,arrow-side,key('Space')||ui.modal)
  if(student!==p.name){
    student=p.name;G.trained=false
    try{G.trained=localStorage.getItem(skillKey())==='1'}catch{}
  }
  const sprint=!aiming()&&!!(key('ShiftLeft')||key('ShiftRight')||stick&&pad.sprint)
  const pace=p.ride?0:moveSpeed(sprint,w.boostUntil,performance.now())*(sprint&&G.trained?1.1:1)*(aiming()?zoomed.walk:1)*(p.act?.k==='block'?guard.speed:1)*(G.pace??1)
  const amount=stick?Math.max(.35,pad.amount):1
  const [ahead,across]=stride(forward,side)
  const tap=!ui.modal&&keys.taps.size>0
  const cars=p.ride||w.game&&!(ahead||across||G.kick)?[]:vehicleSolids()
  if(walking)unstick(cars)
  const count=walking?feet.ticks(dt,tap):1
  if(!count){p.climb=wasClimbing;return}
  // A 75 ms frame covers under two metres even with a wall kick.
  // Leave room for the probe and the final step onto a roof.
  const walls=count>1?nearby(G.walls,p.x,p.z,4):G.walls
  const jump=key('Space')
  for(let i=0;i<count;i++){
    if(walking&&i===count-1)feet.before(p)
    if(walking)p.a+=arrow*step*2
    if(i)p.swimming=town.water(p.x,p.z)&&p.y<floor(p.x,p.z,p.y)+.65
    p.climb=false
    const speed=(p.swimming?2.7:pace)*amount
    advance(walking?step:dt,ahead,across,speed,jump,walls,cars,walking?p.swimming:water)
    if(p.fall&&net.now()-p.fall<1650){feet.reset();break}
    if(walking&&i===count-1)feet.after(p,tap)
  }
}
function advance(dt,ahead,across,speed,jump,walls,cars,water){
  const f=(ahead*speed-G.kick)*dt,l=p.ride?0:across*speed*dt
  p.moving=!!(f||l||p.speed);G.kick=Math.max(0,G.kick-dt*21)
  const sin=Math.sin(p.a),cos=Math.cos(p.a)
  G.wall=null
  // Probe directly ahead before axis separation can slide us sideways
  // along a diagonal facade. Let go of W once attached to the wall.
  if(!w.game&&!p.ride&&G.kick===0&&ahead>=0&&!across){
    const x=p.x-.75*sin,z=p.z-.75*cos
    G.wall=walls.find(b=>!b.key&&b.h>p.y-.05&&inside(b,x,z,.05)&&!inside(b,p.x,p.z,0))
    if(G.wall&&jump){
      const top=roof(G.wall,x,z)
      if(top<=p.y+.62){
        // Narrow facade colliders may share an edge with a separate roof.
        for(const depth of [1.08,.75]){
          const u=p.x-depth*sin,v=p.z-depth*cos
          const landing=walls.find(b=>inside(b,u,v,0)&&Math.abs(roof(b,u,v)-top)<.42)
          if(!landing)continue
          const h=roof(landing,u,v)
          if(walls.some(b=>b!==landing&&inside(b,u,v)&&roof(b,u,v)>h+.32))continue
          Object.assign(p,{x:u,z:v,y:h});G.vy=0;G.air=0;G.grounded=true;G.wall=null
          return
        }
      }else{
        p.moving=p.climb=true;G.grounded=false;G.air+=dt
        G.vy=5.6;p.y=Math.min(top,p.y+G.vy*dt)
        return
      }
    }
  }
  for(const [axis,delta] of [['x',l*cos-f*sin],['z',-l*sin-f*cos]]){
    if(!delta)continue
    p[axis]+=delta
    const b=walls.find(b=>b.h>p.y+.32&&inside(b,p.x,p.z,.32)&&roof(b,p.x,p.z)>p.y+.32)||cars.find(b=>bumps(b,axis==='x'?p.x-delta:p.x,axis==='z'?p.z-delta:p.z,p.x,p.z,p.y))
    if(b){G.wall=b;p[axis]-=delta}
    // B936: a tree or a lamp post stops the step but is nothing to climb.
    else if(stops(G.props,inside,axis==='x'?p.x-delta:p.x,axis==='z'?p.z-delta:p.z,p.x,p.z,p.y))p[axis]-=delta
  }
  let y=floor(p.x,p.z,p.y)+.09
  for(const b of walls)if((b.roofAt||b.h<=p.y+.32)&&inside(b,p.x,p.z)){
    const top=roof(b,p.x,p.z)
    if(top<=p.y+.32)y=Math.max(y,top)
  }
  if(G.wall&&jump&&!p.ride&&G.kick===0){G.vy=4.8;p.climb=!w.game&&!p.carry}
  G.vy-=dt*19;p.y+=G.vy*dt
  // Stick to floors that drop away faster than one frame of gravity (slopes, kerbs), so sprint+jump works downhill.
  G.grounded=p.y<=y||G.grounded&&G.vy<=0&&p.y<y+.25
  if(G.grounded){
    if(p.jump&&!p.landed)p.landed=net.clock()
    if(G.vy< -12&&!water&&!w.game&&!p.ride&&!p.carry){
      p.fall=net.now()
      // B1009: a hard landing costs health; snow on open ground (not a roof) softens it.
      const ground=now.season==='winter'&&y<=floor(p.x,p.z,p.y)+.1?'snow':'hard'
      const harm=fallDamage(G.vy,ground)
      if(harm)damage(harm,null,'Kukkumine')
    }
    G.vy=0;p.y=y;G.air=0
  }else G.air+=dt
  // Inside Toompuiestee 35 the slab above each open floor is a ceiling (B910: street level and the 3rd floor).
  const top=!w.game&&inside(solid(0,0,14,36,-1,-Math.PI/4),p.x,p.z,0)&&ceiling(p.y)
  if(top&&p.y>top.body){p.y=top.body;G.vy=Math.min(0,G.vy)}
}
// B1484: a walker who finds himself inside a vehicle (it drove onto him, he was put down on it) steps out of it
// to the nearest spot that walls, props and the other vehicles leave free.
function unstick(cars){
  if(!cars.length)return
  let walls
  const free=(x,z)=>!town.water(x,z)&&!(walls||=nearby(G.walls,p.x,p.z,12)).some(b=>b.h>p.y+.32&&inside(b,x,z,.32)&&roof(b,x,z)>p.y+.32)&&
    !G.props.some(b=>b.h>p.y+.32&&inside(b,x,z,.32))
  const out=pushOut(p.x,p.z,p.y,cars,free)
  if(!out)return
  p.x=out.x;p.z=out.z
  const y=floor(p.x,p.z,p.y)+.09
  if(p.y<y+.6)p.y=y
}
export function spacePeople(){
  if(w.game)return
  const others=w.others.filter(q=>!q.ride&&!q.heli&&!seatOf(q)&&distance(q)<65)
  for(const chase of chases.values())for(const o of chase.officers)if(distance(o.position)<65)others.push(o.position)
  const people=[]
  for(const o of G.officers)if(distance(o.position)<65)people.push(o.position)
  for(const t of town.tiles.values())for(const {actor,id} of t.walkers){
    if(!reactions.has(id)&&distance(actor.position)<65)people.push(actor.position)
  }
  const free=q=>(x,z)=>G.walls.some(b=>b.h>q.y+.32&&inside(b,x,z,.3)&&roof(b,x,z)>q.y+.32)||G.props.some(b=>b.h>q.y+.32&&inside(b,x,z,.3))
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
onPrompt(210,()=>{
  if(G.wall&&G.wall.h-p.y>1.3&&!keys.has('KeyT')){
    const metres=Math.ceil(roof(G.wall,p.x,p.z)-p.y)
    if(keys.has('Space')||!G.grounded)return ask('Space','Ronin · '+metres+' m katuseni',()=>{})
  }
})
onKey(70,e=>{if(e.code==='KeyG'&&!w.game&&!p.carry&&!p.ride&&!p.seat&&G.grounded){p.fall=net.now();net.update();return true}})
onKey(100,e=>{
  if(e.code==='Space'&&!p.ride&&!p.swimming){
    e.preventDefault()
    if(G.grounded||G.air<.1&&G.vy<=0)G.vy=7.6
    else if(G.wall){G.vy=8;G.kick=9}
    else return
    p.jump=net.clock();delete p.landed
  }
})
// The taxi ride moves the player itself; otherwise walking, driving or skiing does.
onFrame(220,dt=>{
  if(cab.tick(dt,acts.boarding(actors.get('me'),G.elapsed)))return feet.reset()
  if(p.ride||p.seat||G.heli||G.boat||G.passenger||copter.flying||w.game||down())feet.reset()
  move(dt)
})
onFrame(420,()=>spacePeople())
