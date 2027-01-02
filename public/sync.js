// The actors drawn for every player in the room, from their snapshots.
import {T,group,person,hinge,vehicle,breakage,crate,sign,dispose,figureSamples} from './art.js'
import {noteWorn,seatPeople} from './car-shine.js'
import {codeOf,likest,SEATS} from './car-people-rules.js' // B2426
import {coloursOf} from './person-art.js'
import {enclosed,tumble} from './physics.js'
import {outOf,wallsBy} from './fall-wall-rules.js'
import {spill} from './rollaway-rules.js'
import {shown as cuffKinds} from './cuffs-rules.js' // B1666
import {cuffPose} from './cuffs-pose.js'
// B1666: the cuff pose a figure is in, or undefined: pinned or hogtied by the police, on foot in the city.
const cuffed=q=>!q.ride&&q.room==='city'&&cuffKinds.includes(q.act?.k)?q.act.k:undefined
import {holdGun,raiseArms} from './guns.js'
import {serveHand} from './snack.js'
import {swim} from './sea.js'
import {jumpPose} from './jump.js'
import {mantlePose} from './climb-rules.js'
import {hangPose} from './hang-rules.js'
import {fightPose} from './fists.js'
import {fallen} from './bodies.js'
import {buckler} from './melee.js'
import {cab as taxiCar} from './taxi.js'
import {patrolCar,vest} from './patrol.js'
import {mupoCar} from './mupo.js'
import {seatOf,vehicleOf,sit} from './seats.js'
import {backBadge} from './explorer-badge.js' // B2102
import {titleOf} from './explorer-rules.js'
import {gone} from './glass-rules.js'
import {shards} from './glass-shards.js'
import {skiing} from './ski.js'
import {onHorse} from './riding-rules.js'
import {saddle,ride as rideHorse} from './horse-rider.js' // B1800
import {G,onFrame,onSetup,testApi,p,w,net,town,scene,slope,acts,copter,distance,cover,floor,camera,everybody} from './game.js'
import {roadPitch} from './motion.js'
import {pitching,climbing,above,standing} from './airborne-rules.js' // B1996
import {foresee} from './ramming.js'
import {roadRoll,settle as tiltTo} from './ground-contact-rules.js'
import {banking,follow,riderLean} from './cycle-lean-rules.js'
import {rider} from './scooter-pose.js'
import {rides as scooter} from './scooter-pose-rules.js'
import {cabin,toWorld} from './buswalk-rules.js'
import {feet} from './foot-clock.js'
import {walk} from './footfall.js'
import {advance,reach,rate} from './footfall-rules.js'
import {idle,fresh,fidget,shuffle} from './idle-rules.js'
import {hurt,limp} from './injury-rules.js'
import {blend} from './pose-blend-rules.js'
import {brace,pose as braced,mix} from './brace-rules.js'
import {breathe} from './breath-rules.js'
import {sway} from './sway-rules.js'
import {settle,rest} from './hit-react-rules.js'
import {match,unmatch} from './motion-match.js'
import {track,remote,tracks} from './interp.js'
import {setBehind} from './view-clock.js' // B1921
import {turn as turnAbout} from './turn-about-rules.js'
import {rank} from './stats-rules.js'
import {drawWing} from './glider.js'
import {mates} from './map-view.js'
import {toward,rateOf} from './frame-rules.js'
import {newParts,textOnce} from './same-parts.js'
import {tagOf} from './fame-titles.js' // B2120

const {actors}=G
// B916: each other player's snapshot track, drawn behind the synced clock. B1634: by as much as that player's
// snapshots need to arrive (interp.js buffer, 100-300 ms), with the ones the server's beat skipped (q.was) put in.
export {tracks}
let frame=0
// Where to draw another player this frame, or null to fall back to the newest packet.
const aboard=new Map() // B2079: id → the place on the yacht drawn this frame, in the ship's own frame
function smoothed(q){
  let k=tracks.get(q.id)
  // B2079: on a yacht the track is of the place on the ship, and what is drawn is that place on the ship as it is drawn here.
  const ship=G.onShip?.(q)||G.ferryOf?.(q),d=ship&&(ship.at||q.deck),on=ship?d.id:'' // B2421: a ferry's too
  if(k&&(k.deck||'')!==on){tracks.delete(q.id);k=null}
  if(ship){
    if(!k)tracks.set(q.id,k=Object.assign(track(),{deck:on}))
    if(Number.isFinite(q.t))k.push({t:q.t,x:d.x,y:d.y,z:d.z,a:d.a},net.clock())
    const l=k.list.length?k.draw(net.clock(),frame):d,at=ship.toWorld(ship.s,l)
    aboard.set(q.id,l);return at
  }
  if(!k)tracks.set(q.id,k=track())
  // B2453: whoever gets into a car is at its door one moment and the car itself the next: it would swing there from where they stood.
  const sat=(q.ride||'')!==(k.ride||'');if(sat){k.ride=q.ride;if(q.ride)k.cut()}
  if(Number.isFinite(q.t)){
    if(Array.isArray(q.was)&&!(sat&&q.ride))for(const [t,x,y,z,a] of q.was)k.push({t,x,y,z,a})
    k.push(q,net.clock())
  }
  return remote.on&&k.list.length?k.draw(net.clock(),frame):null
}
// B1636: every other player's pose for this frame, drawn before the minigames' tick (main.js, 300), so what they
// carry (the CTF flag, the skateboard: w.drawn) and their pet (pets.js, by the track's time) follow the player as
// drawn, not the newest packet, which is the buffer's 100-300 ms ahead.
const poses=new Map()
onFrame(290,dt=>{
  frame=dt;poses.clear();aboard.clear()
  for(const q of w.others){const at=smoothed(q);poses.set(q.id,aboard.has(q.id)?at:foresee(q.id,at))} // B1996: foresee
})
export const drawn=id=>poses.get(id)||null
setBehind(()=>p.seat?.with&&!p.seat.roll&&remote.on&&tracks.get(p.seat.with)?.behind||0) // B1921
onSetup(()=>{w.drawn=drawn})
onSetup(()=>{scene.add(figureSamples())}) // B1739
// B1634: the others' buffers for tests and tuning: each delay (ms) and the share of frames drawn past the newest snapshot.
const interp={
  get delay(){const d=[...tracks.values()].map(k=>k.behind);return d.length?Math.round(d.reduce((u,v)=>u+v)/d.length):null},
  get frames(){let n=0;for(const k of tracks.values())n+=k.frames;return n},
  get extrapolatedShare(){let n=0,e=0;for(const k of tracks.values()){n+=k.frames;e+=k.extrapolated};return n?e/n:0},
  get players(){return [...tracks].map(([id,k])=>({id,delay:Math.round(k.behind),target:Math.round(k.target),frames:k.frames,extrapolated:k.extrapolated}))},
  get offset(){return net.synced?.target==null?null:{target:net.synced.target,used:net.synced.offset(Date.now())}},
  reset(){for(const k of tracks.values())k.count()},
}

// B2014: right by the camera a name would fill a phone's whole screen (a party stands close together): from 9 m nearer it
// grows no more, and at arm's length it is not there.
function sized(m,k){
  if(!m)return
  const s=m.userData.size??={x:m.scale.x,y:m.scale.y}
  if(m.userData.near!==k){m.userData.near=k;m.scale.set(s.x*(k||1),s.y*(k||1),1);m.visible=k>0}
}
export const nearTag=d=>d<1.4?0:d<9?Math.round(d*10)/90:1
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
// B1089: a figure's pose as numbers (each joint's angles, the torso's and the whole figure's height), and back.
// B1090: into the figure's own list, made once.
const parts=j=>j.all??=[...j.legs||[],...j.shins||[],...j.arms||[],...j.forearms||[],j.body]
function pose(o){
  const j=o.body.userData.joints,all=parts(j),out=o.angles??=[];let i=0
  for(const b of all){out[i++]=b.rotation.x;out[i++]=b.rotation.y;out[i++]=b.rotation.z}
  out[i++]=j.body.position.y;out[i++]=o.body.position.y
  return out
}
function put(o,v){
  const j=o.body.userData.joints;let i=0
  for(const b of parts(j)){b.rotation.x=v[i++];b.rotation.y=v[i++];b.rotation.z=v[i++]}
  j.body.position.y=v[i++];o.body.position.y=v[i++]
}
const starsAt=2.95,still0={x:0,z:0}
// B1052: without a snapshot track a figure chases the newest packet, 45 % of the gap per 60 Hz frame at any rate.
const chaseRate=rateOf(.45)
const online=new Set(),carrying=new Set(),looks=new Map(),style=[] // looks: id -> what they were made by
export function syncActors(dt){
  online.clear();carrying.clear()
  frame=dt
  // B1765: the drivers with somebody behind them.
  for(const q of everybody()){const s=seatOf(q);if(s)carrying.add(s.with);if(q.hitch&&q.ride)carrying.add(q===p?net.id:q.id)}
  for(const q of everybody()){
    const id=q===p?'me':q.id
    online.add(id)
    let o=actors.get(id)
    // B869: a knockout keeps the fallen pose for its whole length (q.ko from the server); B940: death until respawn.
    const down=fallen(q,net.now()),since=down?.since
    const label=q===p?'':(q.away&&!w.game?'💤 ':q.chill&&!w.game?'☮ ':'')+(q.name||'P'+id),falling=!!down&&!q.ride&&q.room==='city'
    const crew=q!==p&&!w.game?mates.tag(q):'' // B1740: a player's gang: its colour on the name, a sign before it
    // B915: the reputation label under another player's name tag.
    const fame=q!==p&&!w.game&&Number.isInteger(q.rep)?tagOf(q.rep)||rank(q.rep):null // B2120: the title
    // B1982: part by part into one list used again: the text of all of it was made for everybody in every picture.
    let i=0;const s=style,look=looks.get(id)||{was:[],text:textOnce()};if(!looks.has(id))looks.set(id,look)
    s[i++]=q.look;s[i++]=look.text(q.profile);s[i++]=q.ride;s[i++]=q.color;s[i++]=q.old;s[i++]=q.cab;s[i++]=q.patrol;s[i++]=q.mupo;s[i++]=q.carry;s[i++]=q.wear||0
    s[i++]=q.crush?String(q.crush):'';s[i++]=q.glass||0;s[i++]=q.lamps||0;s[i++]=q.tyres||0;s[i++]=falling?since:0;s[i++]=q.weapon||0;s[i++]=!!q.vest
    s[i++]=seatOf(q)?.with||0;s[i++]=label;s[i++]=crew;s[i++]=fame?.[1];s[i++]=cuffed(q);s[i++]=q.badge
    if(newParts(look.was,s)||!o){
      const before=o
      if(o)dispose(o)
      o=group(scene);o.glassOf=q.ride;actors.set(id,o)
      if(banking(q.ride)||skiing(q.ride))o.bike=group(o) // B1151: everything that banks into a bend, the kick scooter too; B1887: skis turn over
      if(onHorse(q.ride))saddle(o,q) // B1800
      else if(q.ride)breakage(q.cab?taxiCar(o,q.wear,q.tyres,q.crush,q.color):q.patrol?patrolCar(o,q.wear,q.tyres,q.ride,q.crush):q.mupo?mupoCar(o,q.wear,q.tyres,q.crush):vehicle(o.bike||o,q.ride,q.color,q.wear,q.tyres,undefined,q.crush),
        q.glass,q.lamps) // B1148: crush, B1149: glass and lamps
      if(q.old)noteWorn(o,q.ride,q.old) // B2188
      if(enclosed(q.ride))seatPeople(o,codeOf(likest(coloursOf(q.look,q.profile||{})),SEATS.driver)) // B2426
      // B1149: another player's pane that went since flies in shards here too (the driver's own client throws its own).
      o.glass=q.glass||0
      if(q!==p&&q.ride===before?.glassOf&&before?.glass!==undefined)for(const i of gone(before.glass,o.glass))shards({type:q.ride,x:q.x,y:q.y,z:q.z,a:q.a},i)
      if(falling)o.pose=tumble(since,Number.isFinite(q.fallAngle),spill(q.bail)) // B1809: spill, out of a moving car
      else if(cuffed(q))o.pose=model=>cuffPose(model,q.act.k) // B1666: pinned or hogtied by the police, instead of the walk below
      if(!enclosed(q.ride)&&!o.body){
        o.body=person(o.bike||o,q.look,q.profile,scooter(q.ride)||!!seatOf(q));o.body.userData.outline()
        o.body.position.y=q.ride==='Moto'?-.016:skiing(q.ride)?.05:q.ride?.23:0
      }
      if(o.body&&q.vest)vest(o.body)
      if(o.body&&q.badge&&!q.vest)backBadge(o.body,q.badge) // B2102: knows a whole town
      if(o.body&&!q.ride&&!q.carry)o.gun=holdGun(o.body,q.weapon||0)
      if(q.carry){o.load=crate(o);o.load.position.set(0,.76,-.88)}
      // The pill grows with the name up to 2.6 m; sign() squeezes anything longer to fit.
      if(label){
        o.tag=sign(o,crew?'◆ '+label:label,0,2.52,0,Math.min(2.6,Math.max(1.1,.4+[...label].length*.19+(crew?.3:0))),.5,'#122c43',crew||'#75ffec',true)
        o.bar=sign(o,'',0,2.17,0,1.35,.126,'#122c43','#fff',true,{own:true}) // redrawn by updateBar (B1706)
        if(q.badge&&!w.game)o.fame=sign(o,titleOf(q.badge),0,1.99,0,Math.max(.7,.2+titleOf(q.badge).length*.1),.17,'#122c43','#72f6ad',true)
        else if(fame)o.fame=sign(o,fame[1],0,1.99,0,Math.max(.7,.2+fame[1].length*.1),.17,'#122c43',fame[2],true)
      }
      o.position.set(q.x,q.y,q.z)
      acts.change(o,q,q===p?net.id:q.id,before,G.elapsed)
    }
    if(o.bar)updateBar(o,q.health??100)
    // B1151: the bank another player sends is followed over time, so it rolls in alike at any frame rate; the rider
    // hangs a little further into the bend than the frame.
    if(o.bike&&!skiing(q.ride)){o.bike.rotation.z=o.lean=q===p?q.lean||0:follow(o.lean,q.lean||0,dt);if(o.body)o.body.rotation.z=scooter(q.ride)?0:riderLean(q.ride,o.lean)}
    // B2079: aboard a yacht all that goes by how a figure moves is worked out in the ship's own frame, where the deck stands still; at the
    // end of its turn the figure is put onto the ship.
    const ship=q===p||aboard.has(q.id)?G.onShip?.(q)||G.ferryOf?.(q):null,mine=q===p&&feet.pose(p)
    const at=ship?q===p?ship.toShip(ship.s,mine.x,mine.y,mine.z,mine.a):aboard.get(q.id):q===p?mine:poses.has(q.id)?poses.get(q.id):smoothed(q),a=at?at.a:q.a
    o.ship=ship?ship.s.a:0
    // B1096: a sharp turn about on foot is drawn over 0.2-0.3 s through the shorter side, for this player and others.
    const faced=turnAbout(o.turn??={},a,dt,o.pace||0,!q.ride&&!q.aim&&!q.seat&&!q.bus&&!q.bench&&!q.swimming&&!falling&&!w.game)
    o.rotation.y=falling&&Number.isFinite(q.fallAngle)?q.fallAngle:faced
    if(q.bench&&!q.aim&&!q.moving&&!falling)o.rotation.y=q.bench // (aboard a yacht: in the ship's own frame) B1077: the back stays against the bench
    if(at)o.position.set(at.x,at.y,at.z)
    else o.position.lerp(new T.Vector3(q.x,q.y,q.z),q===p||distance(q,o.position)>50?1:toward(chaseRate,dt)) // B1052
    // B979: a bus rider stands in the same timetabled vehicle here, however late their snapshot is.
    const bus=q!==p&&q.bus&&q.room==='city'&&!q.ride&&!w.game&&town.transit.ride(q.bus)
    const up=bus&&q.stand&&cabin(bus.body) // B1362: standing in the aisle
    // B2261: between the snapshots they go on down the aisle, not from spot to spot.
    if(up){
      const c=o.aisle?.bus===q.bus?o.aisle:o.aisle={bus:q.bus,x:q.stand.x,z:q.stand.z},k=Math.hypot(q.stand.x-c.x,q.stand.z-c.z)>3?1:1-Math.exp(-dt*9)
      c.x+=(q.stand.x-c.x)*k;c.z+=(q.stand.z-c.z)*k
      const s=toWorld(up,bus.boxes,c.x,c.z);o.position.set(s.x,s.y+(q.stand.sit?.3:0),s.z);o.rotation.y=s.a+(q.stand.a||0)
    }else o.aisle=null
    if(bus&&!up){const s=((+q.id||0)%5-2)*1.4;o.position.set(bus.x-Math.sin(bus.a)*s,bus.y+(bus.k.floor??.35),bus.z-Math.cos(bus.a)*s);o.rotation.y=bus.a}
    // B2014: a mate in the aisle right between the camera and the player would fill the view.
    // B2161: nor is anybody drawn whose train is not out here: they skipped the wait for it, or this player did.
    const inBus=q!==p&&q.bus&&q.room==='city'&&!q.ride&&!w.game&&!bus&&town.transit.network.routes.length>0
    const between=inBus||!!up&&G.passenger&&Math.hypot(o.position.x-camera.position.x,o.position.z-camera.position.z)<Math.hypot(p.x-camera.position.x,p.z-camera.position.z)-.2
    if(between!==!!o.between)o.visible=!(o.between=between)
    // The name tag would sit in the roof, so it floats above the vehicle while they ride (higher over a coach); B1787: and
    // above an umbrella.
    const lift=bus?bus.k.tag??.9:onHorse(q.ride)?.75:q.umbrella?.36:0
    if(o.tag&&o.lift!==lift){o.lift=lift;for(const [m,y] of [[o.tag,2.52],[o.bar,2.17],[o.fame,1.99],[o.stars,starsAt]])if(m)m.position.y=y+lift}
    // B1628: another player's wanted stars over the name tag, from the snapshot (the server's level, or in shadow mode
    // what their page says); drawn anew only when the count changes.
    const stars=o.tag&&q!==p&&!w.game&&Number.isInteger(q.stars)?Math.max(0,Math.min(5,q.stars)):0
    if(o.starN!==stars){
      if(o.stars){dispose(o.stars);o.stars=null}
      o.starN=stars
      if(stars)o.stars=sign(o,'★'.repeat(stars),0,starsAt+(o.lift||0),0,.3+stars*.2,.3,'#122c43','#ffd23f',true)
    }
    if(o.tag&&q!==p){const e=ship&&poses.get(q.id)||o.position,c=camera.position,k=nearTag(Math.hypot(e.x-c.x,e.y-c.y,e.z-c.z));sized(o.tag,k);sized(o.bar,k);sized(o.fame,k);sized(o.stars,k)}
    if(q.ride&&q.room==='city'&&!skiing(q.ride)&&!onHorse(q.ride)){
      // B1996: off the ground its nose follows the way it flies. Another player's flight is seen from the height sent.
      const {x,y,z}=o.position,fly=o.fly??={pitch:NaN,up:false,y,climb:0}
      const up=o.aloft=q===p?G.grounded===false:above(y-floor(x,z,y-.9)),climb=q===p?G.vy:climbing(fly,y,dt)
      const pitch=pitching(fly,up,fly.road=standing(q.ride,x,z,a,floor,roadPitch(q.ride,x,z,a,floor)),climb,q.speed||0,dt)
      // B1142: and rolled with the ground across, eased over a kerb (ground-contact-rules.js).
      if(!up)o.roll=tiltTo(o.roll,roadRoll(q.ride,o.position.x,o.position.z,a,floor),dt)
      o.rotation.set(pitch,a,o.roll,'YXZ')
    }
    if(o.pose)o.pose(o.body,down?.age??0)
    // B2328: whoever was thrown against a wall lies before it, not half in it, and gets up where they really are.
    if(falling&&o.pose?.own){
      const {x,y,z}=o.position,up=q.ko||q.dead>0?0:Math.max(0,Math.min(1,((down.age??0)-1.1)/.55)),off=outOf(o.pose.own.rows,x,z,o.rotation.y,o.body.scale.x,wallsBy(G.walls,x,y,z))
      o.position.x+=off.x*(1-up*up);o.position.z+=off.z*(1-up*up)
    }
    else if(o.body){
      // B1337: the legs go by the ground covered: the player's by the clock that also times their steps, another's
      // by how far their figure moved this frame.
      // B2261: in a bus or a train all of it goes by the way in the cabin, where the seats stand still.
      const cabinAt=q===p?G.inCabin:bus?o.aisle||still0:null,X=cabinAt?cabinAt.x:o.position.x,Z=cabinAt?cabinAt.z:o.position.z,A=cabinAt?q.stand?.a||0:o.rotation.y
      if(!!cabinAt!==!!o.aboard){o.aboard=!!cabinAt;if(o.walk){o.walk.x=X;o.walk.z=Z}if(o.breath){o.breath.x=X;o.breath.z=Z}o.sway=undefined}
      if(q!==p){o.walk??={clock:G.elapsed,x:X,z:Z};if(!o.match?.on)advance(o.walk,Math.hypot(X-o.walk.x,Z-o.walk.z),dt,q.moving&&!q.ride);o.walk.x=X;o.walk.z=Z}
      // B1291: each figure breathes harder after running hard on foot, by how fast it moved.
      const br=o.breath??={phase:Math.random()*6.28,effort:0,x:X,z:Z}
      // B1100: the figure's own speed, smoothed, sets how far its legs swing.
      if(dt>0){o.raw=Math.hypot(X-br.x,Z-br.z)/dt;o.pace=(o.pace||0)+(Math.min(12,o.raw)-(o.pace||0))*(1-Math.exp(-dt*8))}
      breathe(br,dt>0?Math.hypot(X-br.x,Z-br.z)/dt:0,dt,!q.ride&&!q.seat&&!q.swimming);br.x=X;br.z=Z
      // B1094: turning on the spot steps round on the feet; B1111: standing a while, a look round or a shift of weight.
      const still=!q.moving&&!q.ride&&!q.seat&&!q.swimming&&!q.bench&&!q.stand&&!q.act&&!o.act&&!o.pose&&!q.jump&&!falling
      const s=idle(o.idle??=fresh(o.rotation.y),o.rotation.y,dt,still)
      // B1090: on foot in the city, with nothing else to do with its legs, a figure's motion is matched to how its body
      // moves (motion-match.js), over the standing pose. Anything else has the walk cycle under it, as before.
      const steps=q===p?walk:o.walk,matched=!w.game&&q.room==='city'&&!q.ride&&!q.seat&&!q.bus&&!q.swimming&&!q.bench&&!q.stand&&!q.act&&!o.act&&!q.jump&&!q.mantle&&!q.hang&&!q.climb&&!q.hide&&!falling&&!(s.on&&!q.moving)&&!!o.body.userData.joints?.shins
      o.body.userData.animate(steps.clock,!matched&&(q.moving||s.on),q.ride,q.carry,br,s.on&&!q.moving?shuffle:reach(o.pace||0))
      if(matched){const m=match(o,q,steps,q===p?null:remote.on&&at?tracks.get(q.id):null,dt);if(q===p){walk.matched=true;walk.landed||=m.landed;walk.pace=o.pace||0}}
      else{unmatch(o);if(q===p)walk.matched=false}
      if(still&&!s.on&&s.still>0){
        const f=fidget(s.still,o.body.userData.eyes?.seed||0),j=o.body.userData.joints
        if(j&&(f.twist||f.knee)){j.body.rotation.y+=f.twist;j.body.rotation.z+=f.roll;j.shins[f.side].rotation.x-=f.knee;j.legs[f.side].rotation.x+=f.knee*.45}
      }
      // B1108: a badly hurt figure limps on its right leg (injury-rules.js).
      const harm=hurt(q===p?w.stats?.health:q.health),j=o.body.userData.joints
      if(matched)o.match.limp=harm
      if(harm&&j&&!q.ride&&!q.seat&&!q.swimming&&!q.bench&&!q.stand&&!q.act&&!o.act&&!o.pose&&!q.jump&&!falling){
        const l=limp(harm,(q===p?walk.clock:o.walk.clock)*rate,q.moving||s.on)
        if(!matched)j.legs[1].rotation.x=.1+(j.legs[1].rotation.x-.1)*l.swing // B1090: matched, the step itself is short
        j.body.position.y-=l.dip;j.body.rotation.z+=l.roll;j.shins[1].rotation.x-=l.knee
      }
      // B1288: the upper body sways on top of the pose (sway-rules.js): a run lean, a moment's stumble forward when
      // stopping short, a lean into turns. A pose below (a jump, a blow) sets its own.
      const sw=sway(o.sway??={},X,Z,A,dt,!q.ride&&!q.seat&&!q.swimming&&!q.bench&&!q.stand?.sit,!!q.moving),torso=o.body.userData.joints?.body
      if(torso&&(sw.lean||sw.roll)){torso.rotation.x-=sw.lean;torso.rotation.z+=sw.roll}
      if((!w.game||w.game.water)&&!q.ride&&q.swimming)swim(o.body,G.elapsed,q.moving,!w.game&&town.waterAt?.(q.x,q.z)!=null?0:-.95)
      else if(!q.ride){o.body.position.y=0;o.body.rotation.x=0}
      if((q.bench||q.stand?.sit)&&!q.ride&&!q.moving&&!q.swimming){ // B1438: also in a train seat
        const {legs,shins,arms}=o.body.userData.joints
        o.body.position.y=-.73
        for(const i of [0,1]){
          legs[i].rotation.x=1.53;shins[i].rotation.x=-1.52
          arms[i].rotation.x=.5
        }
      }
      if(q.jump&&!o.act)jumpPose(o.body,q,net.clock()-(q!==p&&at?tracks.get(q.id).behind:0))
      if(q.mantle&&!o.act)mantlePose(o.body,q,net.clock()-(q!==p&&at?tracks.get(q.id).behind:0)) // B1527
      if(q.hang&&!q.mantle&&!o.act)hangPose(o.body.userData.joints,G.elapsed) // B1104
      if(q.act&&!q.ride)fightPose(o.body.userData.joints,q.act,(net.now()-q.act.t)/1000)
      // B1097: a runner shedding speed braces through the slide (brace-rules.js).
      const bw=brace(o.brake??={},o.raw||0,dt,!matched&&!q.ride&&!q.seat&&!q.swimming&&!q.act&&!o.act&&!q.jump&&!falling)
      if(bw&&j){
        j.legs[0].rotation.x=mix(j.legs[0].rotation.x,braced.lead,bw);j.shins[0].rotation.x=mix(j.shins[0].rotation.x,braced.leadShin,bw)
        j.legs[1].rotation.x=mix(j.legs[1].rotation.x,braced.back,bw);j.shins[1].rotation.x=mix(j.shins[1].rotation.x,braced.backShin,bw)
        j.body.rotation.x+=braced.torso*bw;j.body.position.y-=braced.drop*bw
        // The legs sink with the hips; person-art.js puts them back the next frame (the sunk mark of B1100).
        for(const l of j.legs){l.userData.hip??=l.position.y;l.position.y-=braced.drop*bw;l.userData.sunk=true}
      }
      // B1089: a change of state blends from the last pose drawn instead of snapping (pose-blend-rules.js).
      const key=matched?(q.carry?'matched, carrying':'matched'):[q.moving||o.idle?.on,q.ride,q.seat,q.bench,q.stand?.sit,!!q.jump,!!q.mantle,!!q.hang,q.act?.k,q.swimming,!!q.carry,!!w.game?.pose].join()
      put(o,blend(o.blend??={},key,pose(o),G.elapsed))
      // B1169: the torso gives with a blow or a bullet (hit-react.js) and swings back.
      if(o.hitReact){const t=o.body.userData.joints.body;o.hitReact=settle(o.hitReact,dt);const r=o.hitReact||rest();t.rotation.x+=r.x;t.rotation.z+=r.z;t.rotation.y+=r.y}
      hinge(o.body.userData.joints.body)
      buckler(o.body,q.act?.k==='block'&&!q.ride)
      // A room may pose its characters after the walk cycle, as Triinu baar does for dancing.
      if(w.game?.pose&&!q.ride)w.game.pose(o.body,q===p?net.id:q.id,q,G.elapsed)
    }
    if(o.gun){
      // The pistol stays away until it is used. Bigger weapons are always in hand.
      o.gun.visible=!!q.aim||q.weapon>0
      if(q.aim&&!o.pose)raiseArms(o.body,q.weapon>0)
    }
    // B1765: on a kick scooter by how it moves here (scooter-pose.js); standing it leans a little towards the foot on the ground.
    if(o.act&&scooter(q.ride))o.body.position.copy(o.act.rest) // the hop onto it (acts.js) starts from where one stands
    if(o.body&&!o.pose&&scooter(q.ride))o.bike.rotation.z=rider(o.body,o,o.bike,q.ride,o.lean,dt,{two:carrying.has(q===p?net.id:q.id),bars:!q.carry,sway:o.hitReact,
      air:q===p?G.grounded===false&&G.air>.04:o.position.distanceTo(camera.position)<40&&o.position.y-floor(o.position.x,o.position.z,o.position.y+.3)>.14})
    copter.hold(o,q);cover.draw(o,q)
    serveHand(o,q)
    acts.play(o,q,G.elapsed)
    slope.pose(o,q,q===p?null:at&&tracks.get(q.id)?.time)
    if(o.going)rideHorse(o,q,dt,q===p)
    drawWing(o,q) // B1510: the paraglider's canopy and the harness pose
    if(ship){const g=ship.toWorld(ship.s,{x:o.position.x,y:o.position.y,z:o.position.z,a:o.rotation.y});o.position.set(g.x,g.y,g.z);o.rotation.y=g.a}
  }
  for(const id of tracks.keys())if(!online.has(id))tracks.delete(id)
  for(const [id,o] of actors)if(!online.has(id)){
    // Someone who is still online has stepped into a minigame's marker.
    if(!w.game&&o.snap?.room==='city'&&net.players.some(q=>q.id===id))acts.depart(o,G.elapsed)
    else dispose(o)
    actors.delete(id);looks.delete(id)
  }
  // Passengers sit in the driver's interpolated vehicle on every client.
  for(const q of everybody()){
    const s=seatOf(q),d=s&&(s.with===net.id?p:w.others.find(u=>u.id===s.with))
    // B1809: in a car the driver jumped out of, as long as it rolls on.
    const left=d&&(s.roll||!d.ride)?G.rolled.get(d===p?'me':d.id):null
    if(left)sit(actors.get(q===p?'me':q.id),left.o,left.r.type,s.at,G.elapsed)
    else if(vehicleOf(d))sit(actors.get(q===p?'me':q.id),actors.get(d===p?'me':d.id),vehicleOf(d),s.at,G.elapsed)
  }
}
onFrame(470,dt=>syncActors(dt))
testApi({remote,tracks,interp})
