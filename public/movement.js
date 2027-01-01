// Walking, climbing, jumping and being pushed: the player on foot each frame.
import {riseOf} from './pad-street-rules.js'
import {onHorse} from './riding-rules.js'
import {T} from './art.js'
import {inside,solid} from './city.js'
import {ceiling} from './office-rules.js'
import {headroom} from './vabaduse-rules.js' // B2067
import {moveSpeed} from './boost.js'
import {contact,step} from './motion.js'
import {feet} from './foot-clock.js'
import {nearby} from './shoulder.js'
import {tumble,stance,slide,stride,enclosed,vehicles,crashWear} from './physics.js'
import {glide,stopped,kept,local} from './foot-momentum-rules.js'
import {hurt,slower} from './injury-rules.js'
import {share} from './stroll-rules.js'
import {bonked,bounce as bonkBack,time as bonkTime,again as bonkAgain} from './stumble-rules.js'
import {firm} from './thing-rules.js'
import {zoomed} from './aim.js'
import {toast} from './hud.js'
import {progress as saved} from './progress.js'
import {guard} from './fists.js'
import {separate} from './spacing.js'
import {WALL} from './jostle-rules.js'
import {standing} from './local-npcs.js'
import {stops} from './props-rules.js'
import {slideAlong} from './wall-hit-rules.js' // B956
import {normalAt} from './crash.js'
import * as sound from './sound.js'
import {seatOf} from './seats.js'
import {holding,checkLanding,sincePlaced} from './resume.js'
import {freeLanding} from './resume-spot.js'
import {loading} from './loading.js'
import {G,onFrame,onKey,ask,onPrompt,testApi,p,w,net,town,ui,slope,acts,copter,pad,distance,floor,roof,down,cab,cover,phoneApp} from './game.js'
import {close as nearOnes} from './near-ones.js' // B1982
import {aiming,tiltTo} from './weapons-play.js'
import {carry,dismount,rammedBy,ride,touchdown,vehicleSolids} from './rides.js'
import {height,probe} from './airborne.js' // B1996
import {damage} from './wounds.js'
import {groundBy,placeBy} from './falls.js' // B1810
import {fallDamage,settling} from './fall-rules.js'
import {throwOf,hopAt,backIn} from './throw-rules.js' // B2331
import {now} from './season.js'
import {bumps,pushOut,support,pose,fare,carried} from './car-bodies.js'
import {mantle,vault,runOn,ledge,climbAt} from './climb-rules.js'
import {canJump,buffered,lift} from './jump-rules.js'
import {press,pedals} from './pedal-rules.js'
import {pivot} from './turn-about-rules.js'
import {ahead as aheadOf,motion,decide,landingAt,keptRun,vaultAt,keep} from './vault-rules.js'
import {stepUp,stepTime,stepAt} from './step-rules.js'
import {wet} from './boat-bridges.js' // B2383
import {hang,catches,hangY,hold,safeDrop} from './hang-rules.js'
const {keys,actors,chases,reactions}=G
// B1527: the vehicle the player stands on, followed from frame to frame ({ref,slot,pose,t,vx,vz}); the speed he flies
// on with after leaving a moving one; a climb under way; the vehicle under him after the last step.
let aboard=null,drift=null,climbing=null,under=null,left=''
// B1102: the last step taken by itself and how many.
let stepped=null,steps=0
// B1104: the edge the player hangs from ({top,ready,at}), how he got there and how many times.
let hanging=null,grabbed=null,grabs=0
testApi({stepUp:{get last(){return stepped},get count(){return steps}}})
testApi({hang:{get on(){return hanging&&{top:hanging.top,ready:hanging.ready}},get last(){return grabbed},get count(){return grabs}}})
// B1103: the last half second of the walk ({t,x,z,a}, t in game time G.elapsed), for vault-rules.js motion(); the last press's outcome.
const track=[]
let vaulted=null,vaults=0
testApi({vault:{get last(){return vaulted},get count(){return vaults},get on(){return climbing?.arc||(climbing?.step&&'step')||(climbing?'climb':null)},get pose(){return p.vault??null},get track(){return track.map(s=>({t:+s.t.toFixed(3),x:+s.x.toFixed(2),z:+s.z.toFixed(2)}))}}})
testApi({roofRide:{get aboard(){return aboard&&{ref:aboard.ref,slot:aboard.slot,vx:aboard.vx,vz:aboard.vz}},get drift(){return drift},get climbing(){return !!climbing},get left(){return left}}})

// B1622: the school's sprint, per identity on the server (progress.js; this browser's copy was 'schoolSprint:'+name).
let student
export function learnSprint(){
  G.trained=true
  saved.set('schoolSprint',p.name,true)
  toast('Kool läbitud · jooks +10%')
}
export function receiveContact(hit){
  if(hit.ram&&G.boat)return void(!w.game&&G.boatStruck?.(hit.ram)) // B2357
  if(hit.ram)return void(!w.game&&rammedBy(hit.ram)) // B1996: a car against this player's car
  if(w.game||G.filming||net.now()-hit.at>1000)return
  const reaction={...hit,...throwOf(hit.strength)},{hard}=reaction
  // B1546: a car that drives into one's scooter, bicycle or board throws him off it, and the ride takes a knock.
  if(hit.id===net.id&&hard&&!p.chill&&Object.hasOwn(vehicles,p.ride)&&!enclosed(p.ride)&&distance(hit)<3){
    p.hurl={speed:hit.strength,a:hit.angle,at:Date.now(),x:p.x,z:p.z}
    p.wear=crashWear(p.wear||0,hit.strength,firm(p.ride))
    sound.thud(hit.strength)
    return dismount(true)
  }
  if(hit.id===net.id&&!p.chill&&!cover.on&&!p.ride&&!p.seat&&!down()&&distance(hit)<2){
    G.push={...reaction,used:0}
    sound.thud(hit.strength)
    if(hard){delete p.bail;p.fall=hit.at;p.fallAngle=hit.angle;G.vy=0}
  }else if(typeof hit.id==='string'&&distance(hit)<150){
    const o=[...town.tiles.values()].flatMap(t=>t.walkers).find(o=>o.id===hit.id),actor=o?.actor
    // B1699: one on a bicycle, scooter or board rides on several metres before the server's answer is back; it is
    // knocked down where it is now, not pulled back to where the blow met it.
    const ridden=!!o?.mount
    if(!actor||distance(actor.position,hit)>(ridden?12:3))return
    const origin=ridden?{x:actor.position.x,z:actor.position.z,y:floor(actor.position.x,actor.position.z)}:{x:hit.x,z:hit.z,y:floor(hit.x,hit.z)}
    const end=slide({...origin},hit.angle,reaction.distance,G.walls)
    // B1810: they fall the way the blow sends them from the way they faced and the step they were in, over a kerb too.
    const heading=actor.rotation.y
    reactions.set(hit.id,{...reaction,origin,end,heading,pose:hard?tumble(hit.at,true,{turn:heading-hit.angle,was:stance(actor),ground:groundBy(end,heading,actor.scale.x),place:placeBy(end,heading,actor.scale.x)}):null})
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
    const at=p.y-(G.push.hop||0),y=floor(p.x,p.z,at)+.09,hop=G.push.hop=hopAt(G.push,age)
    p.y=(at<y+.6?y:at)+hop
    G.push.used=d
    if(age>=G.push.duration){p.y-=hop;G.push=null}
  }
  for(const [id,hit] of reactions){
    const age=(now-hit.at)/1000,recover=hit.hard?1.65:.35
    const actor=[...town.tiles.values()].flatMap(t=>t.walkers).find(o=>o.id===id)?.actor
    const again=backIn(hit.distance)
    if(!actor||age>=recover+again){reactions.delete(id);continue}
    const f=progress(age,hit.duration),back=T.MathUtils.smoothstep(age,recover,recover+again)
    const v=actor.position
    for(const axis of ['x','z'])v[axis]=T.MathUtils.lerp(T.MathUtils.lerp(hit.origin[axis],hit.end[axis],f),v[axis],back)
    const low=floor(v.x,v.z,v.y-.08-(hit.hop||0))+.08;v.y=low+(hit.hop=hopAt(hit,age))
    if(age<recover&&hit.pose){
      actor.rotation.y=hit.heading
      hit.pose(actor,age)
    }
    // B1554: a light blow makes a passer-by reel: lean back away from it and sway, then stand straight.
    else if(!hit.pose){const k=Math.max(0,1-age/.7);actor.rotation.x=-.32*Math.sin(Math.min(1,age/.18)*Math.PI/2)*k;actor.rotation.z=Math.sin(age*17)*.16*k}
  }
  if(p.ride||p.seat||down()||G.push||aboard||climbing||G.filming)return
  // Ambient traffic is simulated locally. The player's fall then travels
  // through the normal player snapshot, just like a fall from a roof.
  for(const {actor,type,stolen,speed,pursuit} of nearOnes().cars){
    if(stolen||Math.abs(actor.position.x-p.x)>3)continue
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
  G.goX=G.goZ=G.wishX=G.wishZ=0
  const wasClimbing=p.climb
  if(p.jump&&(p.climb||p.ride||p.swimming||p.seat||G.passenger||G.heli||G.boat||down()||net.clock()-p.jump>3000||p.landed&&net.clock()-p.landed>400)){
    delete p.jump;delete p.landed
  }
  p.climb=false
  if(G.heli||G.boat||G.wheel){p.moving=false;return} // B933 heli.js flies, B889 boats.js sails the player
  if(!w.game)contacts()
  else{G.push=null;reactions.clear()}
  // B1085: a passenger put back in their seat after a reload rides on; the vehicle sits on the ground.
  if(down()||G.rescue||G.pinned||G.busyHands||p.seat||!G.passenger&&!p.deck&&holding(town,p)){p.moving=false;if(hanging)release();return}
  if(G.passenger)return carry(G.passenger,dt)
  const spot=!p.deck&&checkLanding( // B2079: a deck needs no ground under it
    town,p,dry=>freeLanding(p,town,G.solids,G.props,vehicleSolids,dry))
  if(spot){
    Object.assign(p,spot)
    G.vy=G.air=G.kick=0;G.grounded=true;G.wall=null
    feet.reset();net.update()
    return
  }
  // B1493: held where they are while the loading screen is up (loading.js); a landing above still moves them.
  // Ground coming in under a player warped onto the flat lifts them onto it, as walking would.
  if(loading()&&!p.deck){p.moving=false;p.y=Math.max(p.y,floor(p.x,p.z));G.vy=0;return}
  delete p.fallAngle;delete p.bail
  const shut=ui.still&&!phoneApp?.walks // B1799: with the phone in the hand one goes on walking (phone-view.js); B1967: while asked something too
  const key=k=>!shut&&keys.has(k)?1:0
  // The touch stick is analog: a light push walks slower, the rim sprints.
  const stick=!shut&&pad.on // B2140: the controller's stick too, with the phone in the hand
  const axis=(a,b)=>{
    if(shut)return 0
    return w.game||copter.flying?key(a)-key(b):keys.axis(a,b,p.ride)
  }
  // B1574: a stick held only sideways leaves forward to the keys, so the touch Gaas and Pidur buttons drive while it steers.
  // B1700: in a vehicle W and S together brake (pedal-rules.js pedals), they do not cancel out into a coast.
  const both=!!p.ride&&!w.game&&!copter.flying&&key('KeyW')&&key('KeyS')
  const forward=stick&&pad.forward||(both?pedals(1,1):axis('KeyW','KeyS')),side=stick?pad.side:axis('KeyD','KeyA')
  G.walkSide=side // B1118: look-ahead.js leads the view a little towards a sidestep
  const arrow=axis('ArrowLeft','ArrowRight'),tilt=axis('ArrowDown','ArrowUp')
  if(copter.flying){
    p.moving=false
    copter.look(arrow*dt*2,tilt*dt)
    return copter.steer(dt,{forward,side,rise:Math.max(-1,riseOf(key,pad,!stick)-key('KeyZ'))})
  }
  const walking=!p.ride&&!w.game
  if(w.game&&!p.ride)p.a+=arrow*dt*2
  G.pitch=tiltTo(G.pitch+tilt*dt*(G.bino?.35:1))
  // B1800 riding.js: the horse refuses deep water, so it comes before the rides that sink.
  if(onHorse(p.ride)&&G.horse?.(dt,{forward,side:arrow-side,sprint:!!(key('ShiftLeft')||key('ShiftRight')||stick&&pad.sprint),walk:!!key('KeyZ')||stick&&pad.amount<.5,jump:!!key('Space'),shut}))return
  const water=(w.game?!!w.game.water?.(p.x,p.z,p.y):wet(p.x,p.z,p.y,p.ride?.5:undefined))&&p.y<floor(p.x,p.z,p.y)+.65&&!(under&&!p.ride)&&!G.onFerry // B2079: nor on a boat's deck
  p.swimming=water&&!p.ride
  if(water&&p.ride){const came=p.speed;p.speed=0;dismount(false,true,came)}
  if(G.glide?.(dt,{forward,side,arrow}))return // B1510 glider.js: the paraglider flies the player
  if(slope.move(dt,{steer:arrow-side,push:Math.max(0,forward),brake:forward<0,jump:!!key('Space'),lean:forward,grab:key('KeyQ')?1:key('KeyF')?2:0},acts.boarding(actors.get('me'),G.elapsed)))return
  if(G.skate?.(dt,{forward,side,arrow}))return // B1474 rink.js: skates on the Harju ice
  // B1170 takecover.js: in cover the player slides along it; a sprint or a jump leaves it.
  if(!p.ride&&G.inCover?.(dt,{forward,side,sprint:!!(key('ShiftLeft')||key('ShiftRight')||stick&&pad.sprint),jump:!!key('Space')}))return
  // The vehicle waits until the player has got in.
  // B1137: the keys press the pedals progressively; the gamepad's triggers pass straight through (pedal-rules.js).
  const pedal=G.pedal=p.ride?press(G.pedal||0,forward,dt,stick&&!!pad.forward):0 // B1639: the touch Gaas and Pidur buttons press progressively, as keys do
  if(p.ride&&!water)acts.boarding(actors.get('me'),G.elapsed)?ride(dt,0,0,1):ride(dt,pedal,arrow-side,key('Space')||ui.still)
  if(student!==p.name||saved.stale('schoolSprint')){
    student=p.name;G.trained=false
    try{G.trained=saved.get('schoolSprint',p.name)===true}catch{}
  }
  const sprint=G.sprint=!aiming()&&!!(key('ShiftLeft')||key('ShiftRight')||stick&&pad.sprint) // B1165: aim.js restlessness
  const pace=p.ride?0:moveSpeed(sprint,w.boostUntil,performance.now())*(sprint&&G.trained?1.1:1)*(aiming()?zoomed.walk:1)*(p.act?.k==='block'?guard.speed:1)*(G.load??1)*(G.footing??1)*(G.pace??1)*slower(hurt(w.stats?.health))*share(G.stroll,sprint) // B1108: a hurt player limps slower; B1093: CapsLock strolls
  const amount=stick?Math.max(.35,pad.amount):1
  const [ahead,across]=stride(forward,side)
  if(!p.ride){const s=Math.sin(p.a),c=Math.cos(p.a);G.wishX=across*c-ahead*s;G.wishZ=-across*s-ahead*c;if(w.game){G.goX=G.wishX;G.goZ=G.wishZ}} // B2063: which way one wants to go, for the doors of the rooms (rooms.js); B2343: wish: in the street too (salon-street.js)
  const tap=!shut&&keys.taps.size>0
  const cars=p.ride||w.game&&!(ahead||across||G.kick)?[]:vehicleSolids()
  G.footCars=cars // B1120: the walking camera meets the same parked cars, buses and trailers (view.js)
  if(!walking){aboard=drift=null;if(climbing)letGo();if(hanging)release()}
  else{
    rideAlong(cars);flyOn(dt)
    if(climbing)return pull(cars)
    unstick(cars)
  }
  const count=walking?feet.ticks(dt,tap):1
  if(!count){p.climb=wasClimbing;return}
  // A 75 ms frame covers under two metres even with a wall kick.
  // Leave room for the probe and the final step onto a roof.
  // B1732: with a single step too; every wall of the loaded city was gone through some four times a frame.
  const walls=w.game&&!w.game.live?.()?G.walls:nearby(G.walls,p.x,p.z,4)
  const jump=key('Space')
  // B1096: a sharp turn of the heading while running plants the feet: the speed dips and builds up again (turn-about-rules.js).
  if(walking&&G.footVel&&G.grounded!==false)G.footVel.v=pivot(G.footVel.v,G.footHeading,p.a)
  G.footHeading=walking?p.a:undefined
  if(walking){ // B1090: what the keys ask of the legs, for motion-match.js
    const to=G.footWant??={f:0,l:0,at:0},speed=G.push?.bonk?0:(p.swimming?2.7:pace)*amount
    to.f=ahead*speed;to.l=across*speed;to.at=G.elapsed
  }
  for(let i=0;i<count;i++){
    if(walking&&i===count-1)feet.before(p)
    if(walking)p.a+=arrow*step*2
    if(i)p.swimming=(w.game?!!w.game.water?.(p.x,p.z,p.y):wet(p.x,p.z,p.y))&&p.y<floor(p.x,p.z,p.y)+.65&&!under&&!G.onFerry
    p.climb=false
    const speed=(p.swimming?2.7:pace)*amount
    // B1086-B1088: on foot the velocity eases towards what is asked and carries on a little (foot-momentum-rules.js).
    const v=walking?glide(kept(G.footVel,G.elapsed),G.push?.bonk?[0,0]:[ahead*speed,across*speed],step,G.grounded!==false):null,x0=p.x,z0=p.z
    advance(walking?step:dt,ahead,across,speed,jump,walls,cars,walking?p.swimming:water,v)
    if(v){
      const kick=G.kick>0||p.climb||Math.hypot(p.x-x0,p.z-z0)>1,left=kick?v:stopped(v,local((p.x-x0)/step,(p.z-z0)/step,p.a))
      G.footVel={v:left,at:G.elapsed}
      // B1107: a sprint into a wall or a car knocks the player off balance for a moment (stumble-rules.js).
      if(!kick&&G.grounded!==false&&!p.swimming&&bonked(v,left)&&!(p.act&&net.now()-p.act.t<bonkAgain)){
        p.act={k:'stagger',t:Math.round(net.now())};G.push={angle:p.a+Math.PI,at:net.now(),duration:bonkTime,distance:bonkBack,used:0,bonk:true} // the keys wait for the bounce
        G.footVel.v=[0,0];sound.thud(4);net.update()
      }
    }
    if(climbing)break
    if(p.fall&&net.now()-p.fall<1650){feet.reset();break}
    if(walking&&i===count-1)feet.after(p,tap)
  }
  if(walking&&!climbing)settle(cars)
  remember(walking&&!climbing&&G.grounded!==false&&!p.swimming)
}
function remember(on){
  if(!on){track.length=0;return}
  const t=G.elapsed // game time: at a slow frame rate the steps are cut short, and so is the way gone
  track.push({t,x:p.x,z:p.z,a:p.a})
  keep(track,t)
}
// B1103 (M018): Space pressed while going at something low and thin ahead vaults over it (vault-rules.js): a hand
// planted on top and a hop to the far side, quicker at a sprint and keeping the run. Something taller is climbed over
// only at a sprint. A stop, a sharp turn or a sidestep just before, or no room behind, leaves a plain jump.
function tryVault(){
  if(climbing||p.carry||p.hide||p.ride||p.seat||G.passenger||p.swimming||w.game||ui.modal||down()||G.heli||G.boat||copter.flying||G.rescue||G.pinned)return false
  if(!canJump(G.grounded,G.air,G.vy))return false
  const boxes=[]
  for(const b of nearby(G.walls,p.x,p.z,4))if(!b.line&&!b.key&&!b.roofAt)boxes.push(b)
  for(const b of G.props||[])if(Math.abs(b.x-p.x)<5&&Math.abs(b.z-p.z)<5)boxes.push(b)
  for(const b of vehicleSolids())if(!b.ship)boxes.push(b) // B2079: a yacht goes on under a leap
  const hit=aheadOf(boxes,p.x,p.z,p.y,p.a),go=motion(track,G.elapsed,p.a)
  let landing=null,to=null
  if(hit){
    const s=landingAt(hit,p.x,p.z,p.a),y=floor(s.x,s.z,p.y)+.09
    if(!walled(s.x,s.z,y,boxes))landing=y-p.y,to={x:s.x,y,z:s.z}
  }
  const d=decide(hit,go,{sprint:!!G.sprint,landing})
  vaulted={...d,speed:+go.speed.toFixed(2),turn:+go.turn.toFixed(2),slip:+go.slip.toFixed(2),height:hit&&+hit.height.toFixed(2),thick:hit&&+hit.thick.toFixed(2),from:{x:p.x,y:p.y,z:p.z},to,at:wall()}
  if(!d.kind)return false
  vaults++
  const crest=p.y+hit.height
  if(d.kind==='climb'){climb(to,crest);return true} // a sprint's quick climb (B1105)
  climbing={at:wall(),from:{x:p.x,y:p.y,z:p.z},to,crest,a:p.a,time:d.time,arc:d.kind,run:keptRun(go.speed,d.kind)}
  p.mantle=net.clock();p.vault=d.kind;delete p.jump;delete p.landed
  p.climb=false;p.moving=false;G.vy=G.air=G.kick=0;G.wall=null;aboard=drift=null
  feet.reset();track.length=0;net.update()
  return true
}
// Something standing in the landing spot: a wall, a prop or a vehicle higher than a step over the ground there.
const walled=(x,z,y,boxes)=>blocked(x,z,y)||boxes.some(b=>b.h>y+.32&&!(b.base>y+1.8)&&inside(b,x,z,.32))
// B956: what stops a step from x0,z0 to x1,z1 at the player's height: a wall, a vehicle or a prop. No arrows: it is asked
// at every one of the 120 steps a second.
const way={walls:null,cars:null,y:0,wall:null}
function inWay(x0,z0,x1,z1){
  const {walls,cars,y}=way
  for(let i=0;i<walls.length;i++){const b=walls[i];if(b.h>y+.32&&inside(b,x1,z1,.32)&&roof(b,x1,z1)>y+.32)return way.wall=b}
  for(let i=0;i<cars.length;i++)if(bumps(cars[i],x0,z0,x1,z1,y))return way.wall=cars[i]
  // B936: a tree or a lamp post stops the step but is nothing to climb.
  return stops(G.props,inside,x0,z0,x1,z1,y)
}
function advance(dt,ahead,across,speed,jump,walls,cars,water,v){
  const f=((v?v[0]:ahead*speed)-G.kick)*dt,l=p.ride?0:(v?v[1]:across*speed)*dt
  p.moving=!!(f||l||p.speed);G.kick=Math.max(0,G.kick-dt*21)
  const sin=Math.sin(p.a),cos=Math.cos(p.a)
  G.wall=null
  if(hanging)return holdOn(walls,jump,ahead<0,sin,cos)
  const over=w.game?w.lid&&p.z>w.lid.back?w.lid.y:Infinity:Math.min(G.ferryCeiling??Infinity,headroom(p.x,p.z,p.y)) // B2067: under a ceiling there is no climbing its walls
  if(over<Infinity)jump=false
  // Probe directly ahead before axis separation can slide us sideways
  // along a diagonal facade. Let go of W once attached to the wall.
  if(!w.game&&!p.ride&&G.kick===0&&ahead>=0&&!across&&over===Infinity){
    // B1527: Space held walking into a car pulls the player up onto its roof, bonnet or boot.
    const ledged=jump&&!p.carry&&G.vy>-3&&ledge(cars.filter(b=>!b.ship),p.x,p.z,p.y,p.a)
    if(ledged)return climb(ledged,ledged.y,ledged.b)
    const x=p.x-.75*sin,z=p.z-.75*cos
    G.wall=walls.find(b=>!b.key&&b.h>p.y-.05&&inside(b,x,z,.05)&&!inside(b,p.x,p.z,0))
    // B1102 (M017): a high kerb, a low step or a planter's edge is stepped onto by walking at it (step-rules.js).
    if(G.wall&&!jump&&ahead>0&&G.grounded!==false&&!G.wall.line&&stepUp(roof(G.wall,x,z)-p.y)){
      const spot=stepOnto(walls,roof(G.wall,x,z),sin,cos)
      if(spot)return stepping(spot,speed*ahead)
    }
    if(G.wall&&jump){
      const top=roof(G.wall,x,z)
      // A low wall or a fence (B1527) is climbed onto or over in one pull, a higher one hand over hand.
      const spot=top<=p.y+mantle.high&&(onto(walls,top,sin,cos)||top>p.y+.62&&!p.carry&&beyond(walls,top,sin,cos))
      if(top<=p.y+.62){
        if(spot){Object.assign(p,spot);G.vy=0;G.air=0;G.grounded=true;G.wall=null;return}
      }else if(spot&&!p.carry)return climb(spot,top)
      // B1104: no room on top: he takes hold of the edge and hangs from it.
      else if(!p.carry&&top-p.y<=hang.reach&&G.grounded===false&&room(top)&&!onto(walls,top,sin,cos)&&!beyond(walls,top,sin,cos))return grab(top,'full')
      else{
        p.moving=p.climb=true;G.grounded=false;G.air+=dt
        G.vy=5.6;p.y=Math.min(top,p.y+G.vy*dt)
        return
      }
    }
    // B1104: in the air at a wall (Space let go of on the way up, a jump or a fall) the hands catch its edge.
    if(G.wall&&!jump&&!p.carry&&ahead>0&&G.grounded===false&&catches(roof(G.wall,x,z)-p.y,G.vy)&&room(roof(G.wall,x,z)))return grab(roof(G.wall,x,z),'air')
  }
  // B956: what stands in the way takes only the part of the step that goes into it; he slides on along it.
  way.walls=walls;way.cars=cars;way.y=p.y;way.wall=null
  slideAlong(p,l*cos-f*sin,-l*sin-f*cos,inWay,normalAt)
  if(way.wall)G.wall=way.wall
  let y=(p.deck&&!p.ride?-1e3:floor(p.x,p.z,probe()))+.09 // B2079: on a deck the sea's bed does not count
  for(const b of walls)if((b.roofAt||b.h<=p.y+.32)&&inside(b,p.x,p.z)){
    const top=roof(b,p.x,p.z)
    if(top<=p.y+.32)y=Math.max(y,top)
  }
  if(p.ride){const hit=height(y,dt);if(hit)touchdown(hit);return} // B1996: what one drives leaves the ground over a crest
  // B1527: a vehicle's roof, bonnet or boot holds one up like any roof.
  const held=support(cars,p.x,p.z,p.y)
  under=held&&held.y>y?held.b:null
  if(under)y=held.y
  if(G.wall&&jump&&!p.ride&&G.kick===0&&!w.game?.live?.()){G.vy=4.8;p.climb=!w.game&&!p.carry}
  G.vy-=dt*19;p.y+=G.vy*dt
  // Stick to floors that drop away faster than one frame of gravity (slopes, kerbs), so sprint+jump works downhill.
  G.grounded=p.y<=y||G.grounded&&G.vy<=0&&p.y<y+.25
  if(G.grounded){
    if(p.jump&&!p.landed)p.landed=net.clock()
    const dropped=G.letGo!=null&&safeDrop(G.letGo-y);G.letGo=null // B1104: a let-go from hanging lands softly
    // B1782: a long fall comes down so fast that no step may see the feet between the air and the water: whoever lands in it,
    // and not on a deck over it, has not hit the ground.
    const soft=G.vy< -12&&(water||!w.game&&wet(p.x,p.z,y)&&y<=floor(p.x,p.z,-1e6)+.1)
    if(G.vy< -12&&!soft&&!w.game&&!p.ride&&!p.carry&&!dropped){
      p.fall=net.now()
      // B1009: a hard landing costs health; snow on open ground (not a roof) softens it.
      const ground=now.season==='winter'&&y<=floor(p.x,p.z,p.y)+.1?'snow':'hard'
      const harm=fallDamage(G.vy,ground)
      if(harm&&!settling(sincePlaced()))damage(harm,null,'Kukkumine')
    }
    G.vy=0;p.y=y;G.air=0
    // B1092: Space pressed just before landing jumps now.
    if(buffered(G.jumpAsked,G.elapsed)&&!water&&!p.ride){G.jumpAsked=null;G.vy=lift;G.grounded=false;p.jump=net.clock();delete p.landed}
  }else G.air+=dt
  // Inside Toompuiestee 35 the slab above each open floor is a ceiling (B910: street level and the 3rd floor).
  const top=!w.game&&inside(solid(0,0,14,36,-1,-Math.PI/4),p.x,p.z,0)&&ceiling(p.y)
  if(top&&p.y>top.body){p.y=top.body;G.vy=Math.min(0,G.vy)}
  if(p.y>over-1.85&&G.grounded===false){p.y=over-1.85;G.vy=Math.min(0,G.vy)}
}
// B1102: the spot just past a step's face where the feet land, with nothing higher than a step there.
function stepOnto(walls,top,sin,cos){
  for(const depth of [.6,.8,1]){
    const u=p.x-depth*sin,v=p.z-depth*cos
    const landing=walls.find(b=>!b.line&&inside(b,u,v,0)&&Math.abs(roof(b,u,v)-top)<.12)
    if(!landing)continue
    const h=roof(landing,u,v)
    if(walls.some(b=>b!==landing&&inside(b,u,v,.2)&&roof(b,u,v)>h+.32&&!(b.base>h+1.8)))continue
    if(stops(G.props||[],inside,p.x,p.z,u,v,h))continue
    return {x:u,z:v,y:h}
  }
  return null
}
function stepping(to,speed){
  const d=Math.hypot(to.x-p.x,to.z-p.z)
  climbing={at:wall(),from:{x:p.x,y:p.y,z:p.z},to,a:p.a,time:stepTime(d,speed),step:true,run:Math.max(0,kept(G.footVel,G.elapsed)[0])}
  steps++;stepped={from:climbing.from,to,rise:+(to.y-p.y).toFixed(2),time:+climbing.time.toFixed(2)}
  p.climb=false;G.vy=G.air=G.kick=0;G.wall=null;aboard=drift=null
}
// B1527: where a wall's top `top` high goes on ahead of the player: a roof or the top of a wall to stand on.
// Narrow facade colliders may share an edge with a separate roof.
function onto(walls,top,sin,cos){
  for(const depth of [1.08,.75]){
    const u=p.x-depth*sin,v=p.z-depth*cos
    const landing=walls.find(b=>inside(b,u,v,0)&&Math.abs(roof(b,u,v)-top)<.42)
    if(!landing)continue
    const h=roof(landing,u,v)
    if(walls.some(b=>b!==landing&&inside(b,u,v)&&roof(b,u,v)>h+.32))continue
    return {x:u,z:v,y:h}
  }
  return null
}
// The ground on the far side of a thin wall or a fence, when it is about as low as this side.
function beyond(walls,top,sin,cos){
  for(const depth of [1.15,1.45]){
    const u=p.x-depth*sin,v=p.z-depth*cos,h=floor(u,v,p.y)+.09
    if(Math.abs(h-p.y)>.6||walls.some(b=>inside(b,u,v,.32)&&roof(b,u,v)>h+.32))continue
    return {x:u,z:v,y:h}
  }
  return null
}
const blocked=(x,z,y)=>nearby(G.walls,x,z,4).some(b=>b.h>y+.32&&inside(b,x,z,.32)&&roof(b,x,z)>y+.32)
const same=(b,q)=>b.ref===q.ref&&b.slot===q.slot
// Traffic, buses and other players move by the wall clock, also when a slow frame cuts the game's own step short.
const wall=()=>performance.now()/1000
// B1527: standing on a vehicle, or in the air over it after a jump from it, the player goes along with it and turns with
// it. Too fast (car-bodies.js ride.slip) he loses his footing and it drives on under him; swept against a wall he stays.
function rideAlong(cars){
  if(!aboard)return
  const b=cars.find(b=>same(b,aboard)),dt=wall()-aboard.t,f=b&&dt<3&&fare(aboard.pose,b,dt,aboard.fast)
  if(f?.how!=='carry'){left=b?f?.how||'stale':'gone';aboard=null;return}
  const q=carried(aboard.pose,b,p.x,p.y,p.z)
  if(dt>0){aboard.vx=(q.x-p.x)/dt;aboard.vz=(q.z-p.z)/dt}
  aboard.pose=pose(b);aboard.t=wall();aboard.fast=f.fast
  if(blocked(q.x,q.z,q.y)){left='swept';aboard=null;return}
  p.x=q.x;p.y=q.y;p.z=q.z;p.a+=q.turn
}
// Off the edge of a moving one he keeps its speed until he lands.
function flyOn(dt){
  if(!drift||aboard)return
  const x=p.x+drift.x*dt,z=p.z+drift.z*dt
  if(G.grounded||blocked(x,z,p.y))drift=null
  else{p.x=x;p.z=z}
}
// After the steps: standing on a vehicle he rides on it; in the air he stays with it while over it.
function settle(cars){
  if(G.grounded){
    drift=null
    if(!under||under.ship){aboard=null;return} // B2079: yacht.js carries those aboard
    if(!aboard||!same(under,aboard))aboard={ref:under.ref,slot:under.slot,vx:0,vz:0,fast:0}
    aboard.pose=pose(under);aboard.t=wall()
    return
  }
  if(!aboard)return
  const b=cars.find(b=>same(b,aboard))
  if(b&&inside(b,p.x,p.z,.3))return
  drift={x:aboard.vx,z:aboard.vz};aboard=null
}
// B1527: pulling oneself up onto a car or a low wall, or over a fence (climb-rules.js): about two thirds of a second
// from where he stands over the edge crest high to the spot to. On a vehicle the whole climb goes along with it.
function climb(to,crest,b){
  // B1105: a sprint vaults over quicker (climb-rules.js vault) and runs on.
  const quick=!!G.sprint&&!p.carry
  climbing={at:wall(),from:{x:p.x,y:p.y,z:p.z},to:{x:to.x,y:to.y,z:to.z},crest,a:p.a,ref:b?.ref,slot:b?.slot,pose:b&&pose(b),time:quick?vault:mantle.time,run:runOn(kept(G.footVel,G.elapsed)[0],quick)}
  p.mantle=net.clock();p.vault=quick||undefined;delete p.jump;delete p.landed
  p.climb=false;p.moving=false;G.vy=G.air=G.kick=0;G.wall=null;aboard=drift=null
  feet.reset()
}
function letGo(){climbing=null;delete p.mantle;delete p.vault}
// B1104: taking hold of an edge `top` high (hang-rules.js): the feet hang below it, nothing falls or climbs meanwhile.
function grab(top,how){
  hanging={top,ready:false,at:wall(),x:p.x,z:p.z};grabs++;grabbed={how,top:+top.toFixed(2),y:+hangY(top).toFixed(2)}
  p.y=hangY(top);p.hang=true;p.climb=false;p.moving=false;G.vy=G.air=G.kick=0;G.grounded=false;G.wall=null;aboard=drift=null
  delete p.jump;delete p.landed;feet.reset()
}
function release(){hanging=null;delete p.hang}
// Whether the feet hanging below an edge `top` high are clear of the ground.
const room=top=>hangY(top)>floor(p.x,p.z,p.y)+.3
// Hanging: a new Space pulls up onto the top when there is room, S lets go (the drop from there is safe).
function holdOn(walls,jump,back,sin,cos){
  if(Math.hypot(p.x-hanging.x,p.z-hanging.z)>1)return release() // put somewhere else (a warp, a respawn)
  const h=hold(hanging,jump,back)
  hanging={...hanging,ready:h.ready}
  p.y=hangY(hanging.top);p.moving=false;p.climb=false;G.vy=G.air=0;G.grounded=false
  if(h.act==='up'){
    const spot=onto(walls,hanging.top,sin,cos)
    if(spot){const top=hanging.top;release();grabbed={...grabbed,out:'up'};return climb(spot,top)}
    if(!hanging.told){hanging.told=true;toast('Üleval pole ruumi · S laseb lahti')}
  }
  if(h.act==='drop'){
    G.letGo=p.y;release();grabbed={...grabbed,out:'drop'}
    p.x+=.12*sin;p.z+=.12*cos // a hand's breadth off the face, so the feet do not catch on it
  }
}
function pull(cars){
  const c=climbing,f=Math.min(1,(wall()-c.at)/c.time),b=c.pose&&cars.find(b=>same(b,c))
  // B1102: a step is short and on firm ground, so a long frame (a hitch, a slow machine) finishes it instead of dropping it.
  if(!c.step&&wall()-c.at>c.time+.5||c.pose&&!b)return letGo()
  const from=b?carried(c.pose,b,c.from.x,c.from.y,c.from.z):c.from,to=b?carried(c.pose,b,c.to.x,c.to.y,c.to.z):c.to
  Object.assign(p,c.step?stepAt(from,to,f):c.arc?vaultAt(from,c.crest+to.y-c.to.y,to,f,c.arc):climbAt(from,c.crest+to.y-c.to.y,to,f))
  p.a=c.a+(b?from.turn:0);p.moving=!!c.step;p.climb=false
  G.vy=0;G.air=0;G.grounded=false;G.wall=null
  if(f<1)return
  letGo();G.grounded=true
  if(c.run)G.footVel={v:[c.run,0],at:G.elapsed} // B1105: the vault lands running
  if(b)aboard={ref:c.ref,slot:c.slot,pose:pose(b),t:wall(),vx:0,vz:0,fast:0}
}
// B1484: a walker who finds himself inside a vehicle (it drove onto him, he was put down on it) steps out of it
// to the nearest spot that walls, props and the other vehicles leave free.
function unstick(cars){
  if(!cars.length)return
  let walls
  const free=(x,z)=>!town.water(x,z)&&!(walls||=nearby(G.walls,p.x,p.z,12)).some(b=>b.h>p.y+.32&&inside(b,x,z,.32)&&roof(b,x,z)>p.y+.32)&&
    !G.props.some(b=>b.h>p.y+.32&&inside(b,x,z,.32))
  const out=pushOut(p.x,p.z,p.y,cars.filter(b=>!b.ship),free)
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
  for(const {actor,id} of nearOnes().walkers)
    if(Math.abs(actor.position.x-p.x)<65&&!reactions.has(id)&&distance(actor.position)<65)people.push(actor.position)
  const free=(q,r=.3)=>(x,z)=>nearby(G.walls,q.x,q.z,2).some(b=>b.h>q.y+.32&&inside(b,x,z,r)&&roof(b,x,z)>q.y+.32)||G.props.some(b=>b.h>q.y+.32&&inside(b,x,z,r))
  if(!p.ride&&!p.seat&&!down()){
    const blocked=free(p,WALL)
    for(const q of others)separate(p,q,blocked,net.id<q.id?-1:1)
    // B1554: a passer-by reeling from a blow and the local characters (local-npcs.js) do not step aside,
    // so the player stops against them instead of walking through.
    if(reactions.size)for(const {actor,id} of nearOnes().walkers)if(reactions.has(id)&&actor.visible&&distance(actor.position)<3)separate(p,actor.position,blocked)
    for(const o of standing(p.x,p.z,3))if(!o.actor.carried&&distance(o.actor.position)<3)separate(p,o.actor.position,blocked)
    others.push(p)
  }
  // B1674: the walls round one are asked about only when he stands too close to somebody (separate() asks the distance itself).
  for(const q of people){
    let blocked=null
    for(const other of others){const x=q.x-other.x,z=q.z-other.z;if(x*x+z*z<.72*.72)separate(q,other,blocked??=free(q))}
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
    if(climbing)return
    if(tryVault())return // B1103
    // B1106: a moment after walking off an edge still counts as standing (jump-rules.js).
    if(canJump(G.grounded,G.air,G.vy))G.vy=lift
    else if(G.wall){G.vy=8;G.kick=9}
    else{G.jumpAsked=G.elapsed;return} // B1092: remembered, jumps on landing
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
