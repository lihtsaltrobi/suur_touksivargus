// Vehicles and crates: parked rides, getting in and out, driving, stealing, the train.
import {onHorse} from './riding-rules.js'
import {remember} from './grudge.js'
import {arrivalFade} from './arrival-fade.js'
import {T,vehicle,breakage,brokenSamples,crate,dispose,thin,cycleParts} from './art.js'
import {wornOf} from './car-wear-rules.js'
import {noteWorn} from './car-shine.js'
import {inside,distance as lineDistance,solid} from './city.js'
import {crates} from './errand-rules.js'
import {crimes} from './chase.js'
import {arrival} from './rail.js'
import {stationWindow} from './station-window.js'
import {citySpan as span,cityTime} from './clock.js'
import {fare,between,classes} from './train-fare-rules.js'
import {offRoad,roadPitch,pressed} from './motion.js'
import {roadRoll} from './ground-contact-rules.js'
import {drive,enclosed,vehicles,crashWear,fling,slide,lastHit,sliding} from './physics.js'
import {course,along} from './shoved-rules.js' // B1996
import {ram,struckBy,foresee,braced} from './ramming.js'
import {landed} from './airborne-rules.js' // B1996
import {shove as shoveTraffic} from './accident.js'
import {crushSide,crushAdd} from './crush-rules.js'
import {crashed,gone,crack,pane} from './glass-rules.js'
import {shards} from './glass-shards.js'
import {parkedAside,carefulTrip} from './courtesy.js'
import {toast} from './hud.js'
import {rammed,ramSpeed} from './fuel.js'
import * as sound from './sound.js'
import {cab as taxiCar} from './taxi.js'
import {cabPaint,isBolt,brand} from './bolt-rules.js'
import {shapeType} from './cab-body.js'
import {patrolCar} from './patrol.js'
import {live as calls} from './callout.js' // B1790
import {motorcadeCars} from './motorcade.js' // B1918
import {santaSolids} from './santa.js' // B1937
import {favourCars} from './favours.js' // B1795
import {mupoCar} from './mupo.js'
import {seatOf,craftOf} from './seats.js'
import {skiing} from './ski.js'
import {mud} from './winter.js'
import {wheelSpots} from './tyres.js'
import {price} from './policy.js'
import {turnedSamples} from './pieces.js'
import {patience} from './patient-rules.js'
import {isWebGPU} from './renderer-rules.js'
import {G,onFrame,onEvent,onSetup,testApi,scene,renderer,ask,onPrompt,p,w,net,town,outside,camera,ui,wreck,cab,slope,acts,distance,floor,down,stats,seats,talk,deed} from './game.js'
import {close as nearOnes} from './near-ones.js' // B1982
import {foreign} from './haul-own.js' // B2113
import {costs} from './costs-state.js' // B2254
import {mendCost} from './costs-rules.js'
import {isOwn} from './own-id-rules.js'
import {goods} from './autod-rules.js'
import {nearby} from './shoulder.js'
import {deckWalls} from './hike-ground.js' // B2321
import {stays,stoodAt} from './parked-rules.js'
import {fuelBlast} from './weapons-play.js'
import {knock,tell} from './things.js'
import {tumble,meetable,drowned,swims,ready as compiled} from './topple.js' // B1997
import {adopt} from './topple-steps.js'
import {body as solidBody,strike,rideForm,yawed,rise,encode,decode,sample,pose,limits as fall} from './topple-rules.js'
import {WRECKED} from './hud-rules.js'
import {hulls,firm} from './thing-rules.js'
import {masses} from './mass-rules.js'
import {wetness,hold,underfoot} from './grip-rules.js'
import {paving,stony,surfaceAt,looseAt} from './surface.js'
import {treadHold} from './tyre-rules.js' // B2291
import {grip,rumble,loose,surfaces} from './road-surface.js'
import {holdOn,looseOn,paceOn,waver,roughOn,holesUnder,follows,chip} from './gravel-rules.js'
import {now as today} from './season.js'
import {dropPatrol,allOfficers,hitOfficer,retire,releasePatrol,offend,vans} from './police-play.js'
import {releaseMouse} from './pointer.js'
import {at as turboBay} from './turbo-rules.js'
import {isBoss} from './bosscar-rules.js'
import {takeLabel} from './ride-name-rules.js' // B2224
import {alight,putDown} from './busride.js'
import {skipWait} from './rail-wait.js'
import {awaited,none} from './rail-wait-rules.js'
import {walk,doorOut} from './buswalk.js'
import {sharedList,tileList,around as nearList,above} from './shared-list.js' // B1732
import {onDismount,getOut} from './dismount.js'
import {exitSpot} from './exit-rules.js'
import {busRide} from './bus-ride-art.js'
import {doorsOf} from './acts.js'
import {charged,drain,power,label,LOW,isCar,hasBattery} from './battery-rules.js'
import {body} from './car-bodies.js'
import {lain,wheelsDown} from './meet-rules.js' // B2331
import {riderHurt} from './crash-rules.js'
import {isTrain,trainSets} from './trainride-rules.js'
import {deckOf,onBoard} from './ferry-rules.js'
import {damage} from './wounds.js'
import {standing,grown} from './local-npcs.js'
import {cruisePedal,cruiseAfter,cruiseOff} from './cruise.js' // B1694
import {onSteps} from './linnahall-rules.js'
import {onSteps as onStepsBelow,below} from './vabaduse-rules.js' // B2067
import {treadAt as viruStep} from './viru-gate-rules.js' // B2142
import {onSteps as onStair} from './stairs-rules.js' // B2157
// B1396: from how far one can get into a vehicle, from its middle, and how far beside it one steps out.
const reach=type=>enclosed(type)?Math.max(3,hulls[type].size[1]/2+.9):2.55,beside=type=>Math.max(1.5,(hulls[type]?.size[0]||0)/2+.6)
const {parked,blocks,chases,reactions}=G

export const parking=arrivalFade(120,6)
const cargo=arrivalFade(150,1)
// What a vehicle of the room state looks like: a taxi, a police or MUPO car, or its own body, with its damage.
// B1717: a crashed car's programs are made while the town loads. B1982: and those of what turns on a car. WebGL makes the programs of
// what is hidden too; WebGPU only of what is drawn, so there they are, in one point, until the loading screen lifts.
let samples=null
onSetup(()=>{scene.add(samples=brokenSamples());samples.add(...turnedSamples())
  // B2322: and as they stand at the kerb, where a car that blew up is left: with the fade of what is parked.
  const kerb=parking.apply(brokenSamples());kerb.name='Pargitud romu proov';kerb.visible=true;samples.add(kerb)
})
onFrame(102,()=>{const on=!patience.on&&isWebGPU(renderer);if(samples.visible!==on)samples.visible=on})
export const bodyOf=v=>noteWorn(breakage(v.taxi?taxiCar(outside,v.wear,v.tyres,v.crush,v.color):v.police?patrolCar(outside,v.wear,v.tyres,v.type,v.crush):v.mupo?mupoCar(outside,v.wear,v.tyres,v.crush):vehicle(outside,v.type,v.color,v.wear,v.tyres,undefined,v.crush),v.glass,v.lamps),v.type,v.taxi||v.police||v.mupo?0:wornOf(v.id,v.type,v.color)) // B2188: one that was taken keeps the look it had
let held=''
// B1758: the crates one can carry stand by Toidupood 62 (errand-rules.js), not in front of the office. One nobody has
// moved lies on the ground there, whose height is known once its tile is in.
export const starter=crates
// B1732: every frame the whole shared state was listed as pairs to find the rides in it, and the walls of all the tiles
// were put together anew, twice as the player stands outdoors. Now both are kept until the state or a tile is another.
const sharedRides=sharedList('ride:'),tileSolids=tileList('solids'),tileCovers=tileList('covers'),tileLids=tileList('lids')
const tileRides=tileList('rides'),ridesNear=nearList() // B1982: some forty stand in the tiles, a dozen of them near
const live=new Set(),rolling=new Set(),crateList=Object.entries(starter)
// B1674: the walls that begin below a height are the same ones until the solids are others or the height passes the foot of
// one that hangs: the last list serves, some thousand of them were gone through in every frame.
const wallsAt=above();let wallsNow=[],wallsOf=null
export function objects(){
  // B1546: once a knocked ride has landed and everyone has its new place, it is in the way again.
  for(const [id,q] of playing)if(net.now()-q.at>6000)playing.delete(id)
  for(const [id,k] of knocked)if(G.elapsed-k.t>k.time)knocked.delete(id)
  // B1055: all of them stay in G.solids, so the weather sees the storeys overhead.
  G.solids=w.game?[...w.solids]:tileSolids(town.tiles.values())
  // B1465: canopies, awnings and shelter roofs one walks under; only rain and snow look at them.
  G.covers=w.game?w.covers||[]:tileCovers(town.tiles.values())
  G.lids=w.game?[]:tileLids(town.tiles.values()) // B1751: the houses over a street, for the camera (view.js)
  const standing=wallsAt(G.solids,p.y+1.9)
  // The others below add the ships' and gates' walls of this frame to it. B1982: the same list again without those while the
  // town's are the same, not a new one of some thousand in every frame.
  if(standing===wallsOf&&!w.game)wallsNow.length=standing.length
  else{wallsNow=standing.slice();wallsOf=w.game?null:standing}
  G.walls=wallsNow
  if(!w.game){G.walls.kept=standing;G.solids.kept=G.solids} // B1982: for shoulder.js nearby
  // B1529: in a room inside a house, or at its door, the houses round it give way to the room's own walls (interiors.js).
  // The facades keep their graffiti and bullet marks meanwhile (main.js): those look at the city's walls.
  G.cityWalls=G.walls
  if(G.indoor&&!w.game)G.walls=G.walls.filter(b=>!G.indoor.houses.has(b)).concat(G.indoor.solids)
  live.clear();rolling.clear()
  if(!w.game)for(const q of net.players)if(q.roll&&q.id!==net.id)rolling.add(q.roll.id) // B1809: drawn by rollaway.js
  G.rides=[]
  if(!w.game){
    parking.follow(p);cargo.follow(p)
    // A ride in the shared state is where that says, not where its tile first parked it.
    const shared=sharedRides(net.state)
    const place=v=>{
      if(v.deck)Object.assign(v,onBoard(v.deck,net.now()/1000)) // B1512: parked on a ferry's deck
      const held=G.boarding?.(v)
      if(distance(v)>parking.range||!held&&net.players.some(q=>q.id===v.owner)||G.rideId===v.id||rolling.has(v.id))return
      // B2357: it lies on the bottom, for everybody and for good; where that is too shallow to hide it, it goes down into the mud as before.
      const under=!!v.sank&&(falling.has(v.id)||!!v.fell&&drowned(...laid(v).p)),depth=v.sank&&!under?Math.max(0,(net.now()-Math.max(v.sank,v.fell?v.fell.at+laid(v).way.end*1000:0))/700):0
      if(depth>3)return
      if(!v.sank&&!held)G.rides.push(v)
      live.add(v.id)
      if(v.slid||v.fell||shoving.has(v.id)||falling.has(v.id))glide(v) // B1996, B1997
      const was=parked.get(v.id)
      if(was?.wear!==(v.wear||0)||was.crush!==String(v.crush||'')||was.broken!==(v.glass||0)*16+(v.lamps||0)||was.tyres!==(v.tyres||0)||was.color!==v.color||was.taxi!==!!v.taxi||was.police!==!!v.police||was.mupo!==!!v.mupo){
        const before=was?.glass // B1149: a pane that went since flies in shards
        if(before!==undefined)for(const i of gone(before,v.glass||0))shards({type:v.type,x:v.x,z:v.z,a:v.a},i)
        if(was)dispose(was)
        const ride=bodyOf(v) // B1149
        ride.broken=(v.glass||0)*16+(v.lamps||0);ride.glass=v.glass||0;ride.wear=v.wear||0;ride.crush=String(v.crush||'');ride.tyres=v.tyres||0;ride.color=v.color;ride.taxi=!!v.taxi;ride.police=!!v.police;ride.mupo=!!v.mupo;parked.set(v.id,parking.apply(ride))
      }
      const o=parked.get(v.id)
      if(v.type==='Bus'||v.type==='Troll')busRide(o,v.doors) // B2443
      // B1982: one that stands where it stood needs no asking for the ground under each wheel; looked at anew once a second.
      const rests=!depth&&!v.deck&&!v.slid&&!v.fell&&!shoving.has(v.id)&&!falling.has(v.id)
      if(rests&&stays(o.stood,v,town.ground,G.indoor,G.elapsed)){if(cycleParts[v.type])thin(o,o.position.distanceTo(camera.position));return}
      o.stood=rests?stoodAt(v,town.ground,G.indoor,G.elapsed):null
      o.position.set(v.x,floor(v.x,v.z)+.09-depth,v.z)
      if(cycleParts[v.type])thin(o,o.position.distanceTo(camera.position)) // B1822: the plain one from afar
      if(wheelSpots[v.type])mud(o,v.type,v.dirt) // B891: a parked car keeps its slush
      o.rotation.set(depth?depth*.24:roadPitch(v.type,v.x,v.z,v.a,floor),v.a,depth?o.rotation.z:roadRoll(v.type,v.x,v.z,v.a,floor)+(v.wear===3?.103:0),'YXZ') // B1142, a wreck keeps its slump
      if((v.fell||falling.has(v.id))&&!depth)lay(o,v);else o.lies=null // B1997
      o.drowned=under
    }
    for(const v of ridesNear(tileRides(town.tiles.values()),shared,p.x,p.z,parking.range,G.elapsed))place(v)
    for(const v of shared)place(v)
    if(shoving.size)tellShoved()
    for(const [id,o] of parked)if(!live.has(id)){dispose(o);parked.delete(id)}
    for(const [key,base] of crateList){
      const b=net.state[key]||base
      if(b.owner&&net.players.some(q=>q.id===b.owner)||held===key||distance(b)>cargo.range)continue
      live.add(key)
      if(!blocks.has(key))blocks.set(key,cargo.apply(crate(outside)))
      const y=b.y??floor(b.x,b.z)+.1,o=blocks.get(key);o.position.set(b.x,y,b.z)
      G.walls.push({...solid(b.x,b.z,1.1,1.1,y+1.1),key})
    }
    for(const [id,o] of blocks)if(!live.has(id)){dispose(o);blocks.delete(id)}
  }
}
// B1546: a parked scooter, bicycle or board the player drives into flies out of the way (mass-rules.js), and then it lies
// there for everybody, a little damaged. B1997: it tumbles as the things of the street do (topple-rules.js), and its way goes
// into the room state at the hit, so everybody sees it fall. Another player riding one is thrown off it (movement.js
// receiveContact). Either way the car passes it and does not meet it again at once.
const knocked=new Map() // id → {t: when, time: how long it is not in the way}
export function bump(v,o,angle,rolled=false){
  if(knocked.has(v.id))return true
  if(typeof v.ride==='string'&&Number.isFinite(v.id)){
    knocked.set(v.id,{t:G.elapsed,time:1.5})
    net.send({pos:p,contact:{id:v.id,x:v.x,y:v.y,z:v.z,...rolled&&{roll:true}}})
    return true
  }
  if(w.game||!G.rides.includes(v))return false
  const b=solidRide(v),luck=Math.random()
  topple([strike(b,angle+(luck-.5)*.5,o.away/1.5,v.fell?.2:.5,floor(v.x,v.z),luck)],o.away)
  sound.thud(Math.min(6,1+o.away*.25))
  return true
}
// A parked light one as a solid, standing or lying. Its done() puts its way on its entry; till that is known it falls by
// `falling` (B1982).
const falling=new Map() // id → {way: still growing, at, from: since when by the clocks of the page and of the server, hard: the blows before this one}
// Where one that still goes by `falling` lies when its way is known to its end.
const ending=({way})=>{const e=way.rows.at(-1);return {way,p:e.slice(1,4),q:e.slice(4,8)}}
const light=v=>!enclosed(v.type)&&!!hulls[v.type]
// B2329: a car, a van or a lorry, which the compiled physics (topple-core.js) lets slide, push others along and turn over.
const heavy=v=>enclosed(v.type)&&!!hulls[v.type]&&hulls[v.type].size[0]>1.3&&!!masses[v.type]
function solidRide(v,blow=1.5,more={},thrown=false){
  const form=rideForm(v.type),live=falling.get(v.id),r=live?ending(live):v.fell&&laid(v),since=live?G.elapsed-live.at:r?(net.now()-(playing.get(v.id)?.from??0))/1000:9,on=r&&since<r.way.end // it falls still
  if(on)sample(r.way,since,still)
  const q=on?still.q:r?r.q:yawed(v.a||0),at=on?still.p:[v.x,floor(v.x,v.z)+.09+(r?rise(form.points,q):form.com),v.z]
  const o=!on&&heavy(v)&&parked.get(v.id)
  if(o){for(const i of [0,1,2,3])q[i]=o.quaternion.toArray()[i];middle.set(0,form.com,0).applyQuaternion(o.quaternion).add(o.position).toArray(at)} // as it stands on the slope
  const b=solidBody({kind:v.type,kg:masses[v.type].kg,made:'body',form,at,q,reach:fall.ride,...on&&{way:r.way,since},...more})
  const from=b.p.map(n=>Math.round(n*1000)/1000)
  b.ref={x:from[0],y:from[1],z:from[2],ride:v}
  b.begin=(way,at)=>{
    falling.set(v.id,{way,at,v:[b.v[0],b.v[2],b.w[1]],guess:!!more.guess,from:Math.round(net.now()-(G.elapsed-at)*1000),hard:falling.get(v.id)?.hard||[]})
    if(!thrown&&light(v))knocked.set(v.id,{t:at,time:fall.time+.3})
  }
  b.done=(hard=blow,wait=0)=>{
    const f=falling.get(v.id);if(!f)return
    if(f.way!==b.live)return f.hard.push(hard) // hit again meanwhile: that tumble tells where it ends
    falling.delete(v.id)
    const now=G.rides.find(o=>o.id===v.id)||v,end=b.way.rows.at(-1),at=f.from+1 // later than the leaning one of dropped()
    const cosine=Math.cos(now.a||0),sine=Math.sin(now.a||0)
    const wear0=now.wear||0,wear=[...f.hard,heavy(v)?b.worst>3?b.worst:0:hard].reduce((n,h)=>h?crashWear(n,h,firm(v.type)):n,wear0)
    const mine={wear,...heavy(v)&&{slid:undefined,...b.side&&wear>wear0?dents(now,b.side[0]*cosine+b.side[1]*sine,b.side[1]*cosine-b.side[0]*sine,wear0,wear):null},x:round(end[1]),z:round(end[3]),a:round(noseOf(end.slice(4,8),v.a||0)),fell:{at,from,way:b.code},...!v.sank&&drowned(end[1],end[2],end[3])&&{sank:Math.round(net.now())}}
    if(!thrown&&light(v))knocked.set(v.id,{t:f.at,time:b.way.end+.3})
    shoving.set(v.id,{ride:now,fell:mine.fell,mine,due:G.elapsed+wait,tries:3});playing.set(v.id,{at,from:net.now()-(G.elapsed-f.at)*1000});glide(now)
  }
  return b
}
const round=n=>Math.round(n*1000)/1000
const upright=([x,,z])=>1-2*(x*x+z*z)>.85
// Where the nose points, of one that lies: its heading from above.
function noseOf([x,y,z,w],was){const dx=-2*(x*z+y*w),dz=2*(x*x+y*y)-1;return Math.hypot(dx,dz)<.2?was:Math.atan2(-dx,-dz)}
function topple(moving,blow){
  tumble(moving,null,moved=>{for(const b of moved)b.done(moving.includes(b)?blow:undefined);tell()})
}
meetable((list,x,z,far)=>{
  if(!w.game)for(const v of G.rides)if((light(v)||compiled()&&heavy(v))&&!v.deck&&v.id!==G.rideId&&Math.hypot(v.x-x,v.z-z)<far)list.push(solidRide(v))
})
// B1997: a scooter whose rider was thrown off goes on without them, falls over to the side it leaned to, and lies there.
// B1982: into the room state it goes leaning as it was ridden, and how it fell follows once that is known and the player is off.
let drop=null // {off: the player no longer has it, end: tells the way}
function dropped(v){
  const h=p.hurl,speed=Math.min(fall.speed,h?.speed??Math.abs(p.speed||0))*.6,a=h?.a??p.a,side=p.lean>0||!p.lean&&Math.random()<.5?1:-1
  // As it leaned: its heading, rolled by the lean.
  const form=rideForm(v.type),l=(p.lean||0)/2,y=yawed(v.a),q=[y[1]*Math.sin(l),y[1]*Math.cos(l),y[3]*Math.sin(l),y[3]*Math.cos(l)]
  const b=solidRide(v,0,{q,at:[v.x,floor(v.x,v.z)+.09+rise(form.points,q),v.z],moving:true,v:[-Math.sin(a)*speed,.4,-Math.cos(a)*speed],w:[-Math.sin(v.a)*side*-2.2,side*.6,-Math.cos(v.a)*side*-2.2]},true)
  goesOn(b,v)
}
// B2357: driven into the water at so many m/s: it goes on as it came, fills and sinks to the bottom, where everybody finds it.
function sinks(v,speed){
  const form=rideForm(v.type)
  goesOn(solidRide(v,0,{q:yawed(v.a),at:[v.x,floor(v.x,v.z)+.09+form.com,v.z],moving:true,v:[-Math.sin(v.a)*speed,.1,-Math.cos(v.a)*speed],w:[0,0,0]},true),v)
}
function goesOn(b,v){
  const d=drop={off:false,end:null},now=Math.round(net.now())
  v.fell={at:now,from:[b.ref.x,b.ref.y,b.ref.z],way:encode([[0,...b.p,...b.q,0,0]],b.ref)};playing.set(v.id,{at:now,from:now})
  tumble([b],b.ref,moved=>{
    for(const o of moved)if(o!==b)o.done()
    tell();d.end=()=>b.done(0,.1);if(d.off)d.end()
  })
}
// How a lying one is turned and how high its weight lies, from its way; kept by the entry's own object.
const lying=new WeakMap(),still=pose(),turnedBy=new T.Quaternion(),middle=new T.Vector3()
function laid(v){
  const f=v.fell;let r=lying.get(f)
  if(!r){const h={x:f.from[0],y:f.from[1],z:f.from[2]},way=decode(f.way,h),e=way.rows.at(-1);lying.set(f,r={way,q:e.slice(4,8),p:[e[1],e[2],e[3]]})}
  return r
}
// Draws the ride v as it falls or lies: after its fall it lies where the entry says, wherever it was pushed since.
function lay(o,v){
  const live=falling.get(v.id),r=live?ending(live):laid(v),form=rideForm(v.type),q=playing.get(v.id),t=live?G.elapsed-live.at:q?.at===v.fell.at?(net.now()-q.from)/1000:9
  let at,turn
  // It stands on its wheels again: drawn as any other; not where it stands in the water (B2357: its floor is the surface there).
  const sunk=!!v.sank||!!r.p&&r.p[1]-(heavy(v)&&upright(r.q)?form.com:0)<floor(v.x,v.z)-.15
  if(heavy(v)&&r.q&&t>=r.way.end&&upright(r.q)&&!sunk){o.lies=null;return}
  if(t<r.way.end){sample(r.way,t,still);at=still.p;turn=still.q}
  else{turn=r.q;at=r.p;if(Math.hypot(v.x-at[0],v.z-at[2])>.05)at=[v.x,floor(v.x,v.z)+.09+rise(form.points,turn),v.z]}
  o.quaternion.copy(turnedBy.set(turn[0],turn[1],turn[2],turn[3]))
  o.position.set(at[0],at[1],at[2]).sub(middle.set(0,form.com,0).applyQuaternion(turnedBy))
  if(sunk){o.lies=null;return}
  const l=o.lies??={};l.x=at[0];l.z=at[2];l.y=floor(at[0],at[2]);l.a=noseOf(turn,v.a||0) // its shade on the ground (contact.js)
}
// B1147: a parked car, van or lorry the player's vehicle meets is shoved by the share of the blow its weight gives
// (collide-rules.js): it slides on its locked tyres and turns, and then stands there for everybody, dented, crushed and
// cracked on the side it was hit by its own blow. It stays in the way while it slides: the car that shoved it can meet it
// again. A car of the traffic is shoved by accident.js, another player's by ramming.js.
// B1996: a wall throws it back (shoved-rules.js course), and the whole slide goes into the room state at the hit
// (slid on its entry), so the others see it slide too and not jump when it has stopped.
// The dents of a blow that came from the side nx,nz of v, its glass and its lamps.
function dents(v,nx,nz,wear0,wear){
  const side=crushSide(-nx,-nz,v.a||0),mine={wear,crush:crushAdd(v.crush,wear0,wear-wear0,side)}
  if(wheelSpots[v.type]){
    const before={glass:v.glass??0,lamps:v.lamps??0},after=crashed(before,side,wear-wear0)
    Object.assign(mine,after)
    for(const i of gone(before.glass,after.glass))shards({type:v.type,x:v.x,y:p.y,z:v.z,a:v.a||0},i)
  }
  return mine
}
const shoving=new Map() // id → {slid, mine: the fields the shove changed, due: when to send, tries}: not yet in the state
export function shove(v,hit,B,c){
  if(v.car)return !w.game&&shoveTraffic(v.car,hit,B,c)
  if(typeof v.ride==='string')return ram(v,hit,B,c)
  if(v.flow||v.deck||w.game||!G.rides.includes(v)||!hulls[v.type])return false
  // B2329: a hard blow is worked out in full: what it meets it takes along, over a kerb it may turn over.
  if(compiled()&&heavy(v)&&Math.hypot(hit.b.vx,hit.b.vz)>2.5&&masses[v.type]){
    const b=solidRide(v),wear0=v.wear||0,wear=crashWear(wear0,hit.b.blow,firm(v.type)),mine=dents(v,c.nx,c.nz,wear0,wear)
    b.v=[hit.b.vx,.1,hit.b.vz];b.w=[0,hit.b.w,0];b.moving=b.woke=true
    Object.assign(v,mine);shoving.delete(v.id)
    net.emit({shoved:{id:v.id,v:[round(hit.b.vx),round(hit.b.vz),round(hit.b.w)]}}) // B2327: at once; where it ends when that is known
    topple([b],0);sound.thud(Math.min(6,1+hit.b.blow*.3))
    return true
  }
  falling.delete(v.id)
  const way=course(v.type,v.x,v.z,v.a||0,hit.b,G.walls.filter(b=>b.h>p.y+.32),inside),end=along(way,99),slid={at:net.now(),way}
  const wear0=v.wear||0,wear=crashWear(wear0,hit.b.blow,firm(v.type)),mine={...dents(v,c.nx,c.nz,wear0,wear),slid,fell:undefined,x:end.x,z:end.z,a:end.a}
  // At once here; to the others at once too, but while it is pushed on and on four times a second.
  const was=shoving.get(v.id)
  shoving.set(v.id,{slid,mine,due:Math.max(G.elapsed,(was?.sentAt??-9)+.25),sentAt:was?.sentAt,tries:3})
  playing.set(v.id,{at:slid.at,from:net.now()});glide(v)
  sound.thud(Math.min(6,1+hit.b.blow*.3))
  return true
}
// Where a shoved car is now. Another page's slide begins here when it is first seen, up to 0.4 s late: whoever shoved it is
// drawn that much behind too (interp.js), and the car does not jump into the middle of its way.
const playing=new Map(),spot={} // id → {at: of which slide, from: when it began here}
function glide(v){
  const mine=shoving.get(v.id),k=mine?.fell?'fell':'slid'
  if(mine&&v[k]!==mine[k]){
    if(v[k]?.at>mine[k].at)shoving.delete(v.id) // somebody else shoved it after that
    else Object.assign(v,mine.mine)
  }
  if(heavy(v)&&(falling.has(v.id)||v.fell)){
    // It is met where it is on its way.
    const live=falling.get(v.id),way=(live||laid(v)).way,t=live?G.elapsed-live.at:(net.now()-begun(v.id,v.fell.at).from)/1000
    if(t<way.end+.6){
      if(live?.guess&&v.fell&&v.fell.at>=live.from-3000&&v.fell.at!==live.was){live.guess=false;live.told=v.fell.at;live.way=adopt(live.way,laid(v).way,t);return glide(v)}
      sample(way,Math.max(0,t-.05),still);const x=still.p[0],z=still.p[2],a=noseOf(still.q,v.a||0)
      sample(way,t,still);v.x=still.p[0];v.z=still.p[2];v.a=noseOf(still.q,v.a||0)
      if(live&&t<.05)sliding.set(v,{vx:live.v[0],vz:live.v[1],w:live.v[2]}) // the first moment: as it was struck
      else if(t<way.end)sliding.set(v,{vx:(v.x-x)*20,vz:(v.z-z)*20,w:Math.atan2(Math.sin(v.a-a),Math.cos(v.a-a))*20});else sliding.delete(v)
    }else{sliding.delete(v);if(live?.told){falling.delete(v.id);playing.set(v.id,{at:live.told,from:-1e12})}}
    if(live?.guess&&t>6)falling.delete(v.id) // nobody told where it ends
    return
  }
  if(v.fell)return begun(v.id,v.fell.at)
  // Long over: the entry's own place counts, wherever it was taken since.
  if(!v.slid||net.now()-v.slid.at>5000){sliding.delete(v);return}
  along(v.slid.way,(net.now()-begun(v.id,v.slid.at).from)/1000,spot)
  v.x=spot.x;v.z=spot.z;v.a=spot.a
  if(spot.done)sliding.delete(v)
  else sliding.set(v,{vx:spot.vx,vz:spot.vz,w:spot.w}) // B1147: how fast it still slides, for a second hit (physics.js drive())
}
function begun(id,at){
  let q=playing.get(id)
  if(q?.at!==at){const late=net.now()-at;playing.set(id,q={at,from:late<1500?net.now()-Math.max(0,late-400):at})}
  return q
}
function tellShoved(){
  for(const [id,o] of shoving){
    if(o.asked||G.elapsed<o.due)continue
    const v=G.rides.find(v=>v.id===id)||(o.mine.sank||o.ride?.sank)&&o.ride // one on the bottom is no ride any more
    if(!v||!o.tries--){shoving.delete(id);continue}
    o.asked=true;o.sentAt=G.elapsed
    const {owner,...rest}=v
    net.change({['ride:'+id]:{...rest,...o.mine}},()=>{if(shoving.get(id)===o)shoving.delete(id)},()=>{o.asked=false;o.due=G.elapsed+.15}) // the state moved on meanwhile: again on the new one
  }
}
// Riding along in a bus or tram: stand in the middle until the passenger leaves (busride.js), then step out of the doors.
// B1362: a standing passenger walks in the cabin (buswalk.js) and steps out beside the nearest door.
export function carry(v,dt=0){
  p.moving=false
  const out=alight(v)
  if(out){
    const door=doorOut(v)
    G.passenger=null;v.rider=false
    if(door){p.x=door.x;p.z=door.z}else{p.x=v.x+Math.cos(v.a)*2.3;p.z=v.z-Math.sin(v.a)*2.3}
    p.y=floor(p.x,p.z,v.y) // B1545: onto the deck the vehicle stands on, not the ground under a viaduct
    return toast(out)
  }
  if(walk(v,dt))return
  p.x=v.x;p.z=v.z;p.y=v.y+(v.k.floor??.35);p.a=v.a
}
let sinking=false,trip
// The vehicle the player drives as it is left standing in the room state.
export const entryOf=()=>({type:p.ride,id:G.rideId,x:p.x,z:p.z,a:p.a,wear:p.wear||0,...p.crush&&{crush:p.crush},...p.glass&&{glass:p.glass},...p.lamps&&{lamps:p.lamps},tyres:p.tyres||0,color:p.color,turbo:!!p.turbo,...p.cab&&{taxi:true},...p.patrol&&{police:true},...p.mupo&&{mupo:true},...p.dirt&&{dirt:p.dirt},...p.doors&&{doors:true},...typeof p.charge==='number'&&{charge:p.charge,parked:net.now()}})
// The player no longer drives it.
export function unseat(){
  sinking=false;trip=null
  p.ride='';G.rideId='';p.turbo=p.cab=p.patrol=false;p.mupo=undefined;p.speed=p.wear=p.dirt=p.tyres=p.steer=p.lean=p.drift=p.slip=p.side=p.yaw=p.skid=p.rpm=p.ax=p.shift=p.wobble=p.shimmy=G.vehicleLook=0;delete p.gear;delete p.move;delete p.color;delete p.charge;delete p.power;delete p.crush;delete p.glass;delete p.lamps;delete p.doors
}
export function dismount(crash=false,water=false,came=0){
  if(cab.riding)return cab.leave()
  if(skiing(p.ride))return slope.off(crash)
  if(onHorse(p.ride))return G.horseOff(crash) // B1800
  if(sinking)return
  sinking=water
  const v=entryOf()
  const thanks=!water&&!crash&&trip?.qualifies(p.speed,parkedAside(p,town,lineDistance))
  if(water)v.sank=net.now()
  // B1512: left on a ferry's deck, it keeps its place there (ferry-rules.js) and crosses with the ferry.
  const deck=!water&&deckOf(p.x,p.z,p.a,net.now()/1000)
  if(deck)v.deck=deck
  if(crash&&!water&&!deck&&!w.game&&light(v))dropped(v)
  if(water&&!w.game&&swims()&&(light(v)||heavy(v)))sinks(v,came)
  const leave=()=>{
    if(drop){drop.off=true;drop.end?.();drop=null}
    if(thanks)deed('careful')
    if(thanks)toast('Aitäh, et jätsid tee vabaks! · Markus Villig (mängus)')
    unseat()
    if(water){toast('Sõiduk uppus · uju kaldale');return}
    // The driver's door is on the left. B1152: with a wall on both sides one climbs out behind or in front.
    // B2443: out of a bus by its front door.
    const own=doorsOf(v.type).own,from=own?{x:p.x-Math.sin(p.a)*4.61,z:p.z-Math.cos(p.a)*4.61,a:p.a}:p
    const spot=exitSpot(from,beside(v.type),(hulls[v.type]?.size[1]||1.6)/2+.6+(own?4.61:0),(x,z)=>!G.walls.some(b=>inside(b,x,z)&&b.h>p.y+.3)&&!G.props.some(b=>b.rail&&inside(b,x,z)&&b.h>p.y+.3),enclosed(v.type)&&!own?-1:1)
    if(spot){p.x=spot.x;p.z=spot.z}
    if(crash)G.push=fling(p,p.fall=net.now(),G.walls.concat(G.props))||G.push
  }
  net.change({['ride:'+G.rideId]:v},leave,()=>{sinking=false;if(drop){falling.delete(v.id);drop=null}toast('Praegu ei saa väljuda · proovi uuesti')})
}
onDismount(dismount)
// The train to any station (station-window.js lists them). B1889: the slopes are reached by road or their local bus (ski-access.js).
export function travel(stop){
  releaseMouse()
  stationWindow(stop,{now:()=>town.transit.clock(true),lead:()=>town.transit.lead,wait:()=>skipWait(''),routes:town.transit.network.routes,standing:()=>{const v=waiting(stop);return v&&{r:v.r,i:v.next-1}},go:(r,i,q)=>toPlatform(stop,r,i,q),travel:dest=>{
    if(!ready(stop))return
    // B1502: a ticket by the distance, 2nd or 1st class.
    const metres=between(stop,dest),q=awaited(town.transit.network.routes,stop.label,town.transit.clock(true),dest.label)
    ui.choose('Pilet · '+stop.label+' → '+dest.label,'Elroni pilet sõltub kaugusest (umbes '+Math.round(metres/1000)+' km). Sul on €'+stats.money+'.',
      classes.map(([cls,name])=>{const price=fare(metres,cls);return [name+' · €'+price,()=>{
        if(!ready(stop))return
        if(stats.money<price)return toast('Piletiks ei jätku raha')
        stats.money-=price;go(stop,dest,name+' · €'+price+(cls===1?' · istud laua taga':' · seisad vagunis'))
      },stats.money<price]}).concat([[q?'Oota rongini · '+q.r.ref+' kell '+cityTime(q.leaves-town.transit.lead)+(q.change?' · ümberistumine: '+q.change:''):none(dest.label),()=>ready(stop)&&skipWait(dest.label),!q]]),{here:true})
  }})
}
// B1555: a Vikerrong standing at this station.
const waiting=stop=>town.transit.live.filter(v=>isTrain(v.kind)&&v.wait>2&&v.next<v.r.stops.length&&v.r.names?.[v.next-1]===stop.label&&Math.hypot(v.boxes[0].x-stop.x,v.boxes[0].z-stop.z)<500)
    .sort((a,b)=>Math.hypot(a.boxes[0].x-stop.x,a.boxes[0].z-stop.z)-Math.hypot(b.boxes[0].x-stop.x,b.boxes[0].z-stop.z))[0]
// B2160: to the platform where line r stops, beside the door nearest its middle that is at the platform (B1840), facing the
// track: a halt has one by each. q: the train that comes (station-rules.js), when it does not stand there yet.
function toPlatform(stop,r,i,q){
  if(!ready(stop))return
  const now=town.transit.clock(true)
  G.trainAim={line:r,from:stop.label} // B2161: K waits for this one
  putDown(r,i,trainSets[r.mode].length,0,(r.sides?.[i]??1)*Math.PI/2)
  const left=q?q.at-now:0
  toast(left>1?r.ref+' → '+r.to+' tuleb siia '+(left<60?'kohe':span(left)+' pärast')+' · kell '+cityTime(q.leaves-town.transit.lead):'Perroonil · '+r.ref+' → '+r.to+' · E läheb rongile')
}
const ready=stop=>!(down()||G.rescue||p.ride||p.seat||p.carry||w.game||distance(stop)>5)
function go(stop,dest,ticket=''){
  if(!ready(stop))return
  const {x,z,a}=arrival(dest,net.id)
  town.transit.lead=0;G.trainAim=null // B2161
  w.warp(x,z,a)
  town.update(p.x,p.z,net.now()/1000)
  p.y=floor(p.x,p.z)+.13
  G.grounded=true;G.wall=null;G.air=0;G.push=null;G.action=null
  retire()
  releasePatrol()
  net.update()
  toast(stop.label+' → '+dest.label+(ticket?' · '+ticket:''))
}
export function pickup(){
  if(w.game||p.ride||p.seat)return
  if(held){
    const x=p.x-Math.sin(p.a)*1.7,z=p.z-Math.cos(p.a)*1.7
    let y=floor(x,z)+.1
    for(const b of G.walls)if(inside(b,x,z,.52)){
      if(!b.key||b.h>p.y+2.35)return toast('Siia ei mahu')
      y=Math.max(y,b.h)
    }
    net.change({[held]:{x,y,z}},()=>{held='';p.carry=false})
  }else{
    const b=[...blocks].filter(([,o])=>distance(o.position)<2.7&&Math.abs(o.position.y-p.y)<2).sort((a,b)=>distance(a[1].position)-distance(b[1].position))[0]
    if(!b)return toast('Mine kastile lähemale')
    net.change({[b[0]]:{...b[1].position,owner:net.id}},()=>{held=b[0];p.carry=true})
  }
}
// B2387: taken on a ferry's deck it is on that deck for the others.
const aboardOf=(x,z,a)=>{const deck=deckOf(x,z,a,net.now()/1000);return deck?{deck}:{}}
// Taking a car out of the traffic, once its driver is out of it (carjack.js): the car becomes a shared ride the
// player sits in, every client drops it from the traffic, and the police take notice, twice over for a patrol car.
// claim: the key in the city's state that held it for the player until now.
export function steal(car,claim,done,fail){
  const {x,z}=car.actor.position,a=car.actor.rotation.y,id='traffic:'+car.id
  const ride={type:car.type,id,x,z,a,wear:0,tyres:car.tyres||0,...car.glass&&{glass:car.glass},...car.lamps&&{lamps:car.lamps},color:car.taxi?cabPaint(car.color):car.color,owner:net.id,...car.aboard&&aboardOf(x,z,a),...car.taxi&&{taxi:true},...car.police&&{police:true},...car.mupo&&{mupo:true}}
  net.change({['ride:'+id]:ride,[claim]:null},()=>{
    dropPatrol(car)
    done()
    town.steal(car.id);net.emit({stolen:car.id})
    p.ride=car.type;G.rideId=id;Object.assign(p,{x,z,a,wear:0,tyres:ride.tyres,glass:ride.glass||0,lamps:ride.lamps||0,speed:0,turbo:false,color:ride.color,cab:!!car.taxi,patrol:!!car.police,mupo:car.mupo||undefined})
    offend(crimes.theft,!!car.police)
    toast(car.taxi?(isBolt(true,car.color)?brand.name+'i auto':'Takso')+' on sinu käes · L alustab taksotööd':car.police?'Politseiauto on sinu käes · politsei ajab sind taga':'Auto on sinu käes')
  },fail)
}
let nextReport=0,seenHit=0 // B1148: the physics hit last turned into a dent
// B1028: the scooter's battery runs down with the distance ridden; empty, it only crawls.
function use(metres){
  const car=isCar(p.ride);p.charge??=charged({id:G.rideId},0) // B2131: one out of the traffic or the shop comes with what it has
  const before=p.charge
  p.charge=drain(before,metres,p.ride);p.power=power(p.charge,p.ride)
  if(p.ride==='Troll'){if(before>.34&&p.charge<=.34)toast('Trolli aku peab veel 100 m');if(before>0&&p.charge<=0)toast('Trolli aku on tühi · ilma traatideta see edasi ei sõida');return} // B2443
  if(before>LOW&&p.charge<=LOW)toast((car?'Auto':'Tõuksi')+' aku on tühjenemas · '+label(p.charge))
  if(before>0&&p.charge<=0)toast(car?'Auto aku on tühi · sõidab vaevu. Jäta seisma, siis laeb':'Tõuksi aku on tühi · tõuka jalaga või jäta laadima')
}
// B1146: the road is as wet as the shared weather has made it. Nobody tells the driver: it is seen and felt (rob, 01.01.2027).
let wet=0,wetAt=-9
export function wetHold(){
  if(Math.abs(G.elapsed-wetAt)>.5){
    wetAt=G.elapsed;wet=wetness(net.now()/1000,today.season)
  }
  return hold(wet)
}
// B1700: snow and ice under the tyres hold less (grip-rules.js underfoot).
export const holdAt=(p,road,made=road?paving(p.x,p.z):null)=>(road?wetHold()*grip(made):1)*underfoot(surfaceAt(p.x,p.y,p.z))
// B2265: on a road that is not paved: what its tracks, its loose stones and its washboard leave of the grip, how loose the rear
// is, and how fast small wheels go there. On any other ground hold as above and nothing else.
const under={},footing={}
export function footingAt(p,road,made=road?paving(p.x,p.z):null){
  footing.loose=0;footing.pace=1;footing.on=null
  if(!road||!loose(made)||!looseAt(p.x,p.z,under).kind){footing.hold=holdAt(p,road,made);return footing}
  wetHold();under.speed=p.speed;under.wet=wet;under.snow=today.season==='winter';under.ride=p.ride
  footing.hold=holdOn(made,under);footing.loose=looseOn(made,under.track,under.snow);footing.pace=paceOn(p.ride,under.track);footing.on=under
  return footing
}
// B2291: the same with other tyres under a car of one's own.
const tread={unpaved:false,winter:false,lies:'',wet:0}
function onRubber(foot,road){
  tread.unpaved=!!foot.on;tread.winter=today.season==='winter';tread.lies=foot.on?'':surfaceAt(p.x,p.y,p.z);tread.wet=road?wet:0
  return treadHold(G.rubber,foot.hold,tread)
}
let bumped=null // whom the vehicle bumped last, and when (motion.js pressed)
const near=(o,p,d)=>distance(o,p)<d
// What a vehicle at p meets: the vehicles on the move and the people round it. p is the player at the wheel, or a car
// rolling on without them (B1809, rollaway.js).
export function around(p,peace){
  const traffic=[],walkers=[]
  // B1982: those on the map (traffic-turns.js), not all of the tiles': the others wait far away. By the player only those near.
  const about=Math.abs(p.x-me().x)<50&&Math.abs(p.z-me().z)<50?nearOnes():town.about
  for(const car of about.cars){
    const {actor,type,stolen}=car
    if(stolen||Math.abs(actor.position.x-p.x)>=10||Math.abs(actor.position.z-p.z)>=10)continue // B1732: most of them, before anything is measured
    if(near(actor.position,p,10))traffic.push({type,...actor.position,a:actor.rotation.y,speed:car.crash?0:car.speed||0,car}) // B1147: car, to shove it
  }
  for(const o of about.walkers){
    const at=talk.where(o) // B1811: one who stopped (talk.js) is hit where they stand
    if(Math.abs(at.x-p.x)>=9||Math.abs(at.z-p.z)>=9)continue // B1982: as for the cars
    const {actor,id}=o
    if(near(at,p,9)&&!reactions.get(id)?.hard&&actor.visible&&grown(o))walkers.push({id,x:at.x,y:at.y,z:at.z})
  }
  for(const piece of town.transit.pieces(p))if(near(piece,p,10))traffic.push(piece)
  for(const {o,type,speed} of motorcadeCars())if(near(o.position,p,10))traffic.push({type,...o.position,a:o.rotation.y,speed}) // B1918
  for(const q of G.trailers)if(!q.mine)for(const piece of q.pieces)if(near(piece,p,10))traffic.push(piece) // B1396
  for(const [,{o,r}] of G.rolled)if(r.id!==p.id&&near(o.position,p,14))traffic.push({type:r.type,x:o.position.x,y:o.position.y,z:o.position.z,a:o.rotation.y,speed:r.v}) // B1809
  // Officers of this chase and the mirrors of other players' chases can be run over too.
  for(const o of allOfficers())if(near(o.position,p,9)&&!o.userData.knock)walkers.push({officer:o,...o.position})
  for(const o of standing(p.x,p.z,9))if(near(o.actor.position,p,9))walkers.push({local:o,...o.actor.position}) // B1504
  for(const [owner,mirror] of chases)for(const o of mirror.officers)if(near(o.position,p,9))walkers.push({mirror:{owner,id:o.userData.target.id},...o.position})
  for(const q of w.others){
    if(vehicles[q.ride]){if(!knocked.has(q.id))traffic.push(foresee(q.id,{...q,type:q.ride},true))}
    else if(!q.ride&&!q.heli&&!peace&&!q.chill&&!seatOf(q)&&!(q.dead>0)&&(!q.fall||net.now()-q.fall>=1650))walkers.push(q)
  }
  return {traffic,walkers}
}
// The parked vehicles in its way: not the ones the bulldozer pushes nor the light ones flying.
// B2388: what players have left on the streets, for the traffic: it goes round them or waits. Those at the kerb that belong to the town its lanes know of.
const leftNow=[];let leftAt=0
function leftOnes(){
  if(G.elapsed<leftAt&&G.elapsed>leftAt-1)return leftNow
  leftAt=G.elapsed+.4;leftNow.length=0
  if(!w.game)for(const v of G.rides)if(hulls[v.type]&&net.state['ride:'+v.id]&&!v.deck&&Math.abs(v.x-p.x)<260&&Math.abs(v.z-p.z)<260){const big=hulls[v.type].size[1]>5.5;leftNow.push({x:v.x,y:floor(v.x,v.z),z:v.z,a:v.a,ride:v.type,type:v.type,speed:0,hard:big||undefined,half:big?hulls[v.type].size[1]/2:undefined})}
  return leftNow
}
onSetup(()=>town.movers.push(leftOnes))
export const standingRides=()=>G.pushed.size||knocked.size?G.rides.filter(v=>!G.pushed.has(v.id)&&!knocked.has(v.id)):G.rides
export const reporting=()=>G.elapsed>=nextReport
// Somebody met the front of the vehicle p (drive() onContact); rolled: it has no driver any more.
export function struck(p,{id,x,y,z,officer,mirror,local},hit,rolled=false){
  nextReport=G.elapsed+.42
  const who=id??officer??mirror?.id??local
  hit.strength=pressed(bumped,who,p.ride,hit.strength,G.elapsed*1000);bumped={id:who,at:G.elapsed*1000} // B1811
  sound.thud(hit.strength)
  if(local){if(hit.strength>=3){offend(crimes.pedestrian);local.hit('car',p)}return}
  if(officer||mirror){
    if(hit.strength<3)return
    offend(crimes.pedestrian)
    if(officer)hitOfficer(officer,true,hit.angle)
    else net.emit({officerHit:{...mirror,knock:hit.angle}})
    return
  }
  net.send({pos:me(),contact:{id,x,y,z,...rolled&&{roll:true}}})
  if(typeof id==='string')remember(id,hit.strength>=3?'hit':'scared') // B1181: the walker remembers
  if(typeof id==='string'&&hit.strength>=3){offend(crimes.pedestrian);deed('npc')}
}
const me=()=>p
// What a hard hit does to a closed vehicle p: dents, glass, lamps, and a wreck in the end.
export function battered(p,impact){
  const previous=p.wear||0
  p.wear=crashWear(previous,impact,firm(p.ride))
  // B1148: on the side that met it (crush-rules.js), from this frame's hit, or the front.
  const fresh=lastHit.n!==seenHit;seenHit=lastHit.n
  p.crush=crushAdd(p.crush,previous,p.wear-previous,fresh?crushSide(lastHit.nx,lastHit.nz,p.a):0)
  // B1149: the glass and lamps on that side crack and break (glass-rules.js), shards fly from what went.
  if(wheelSpots[p.ride]){const was=p.glass||0;Object.assign(p,crashed(p,fresh?crushSide(lastHit.nx,lastHit.nz,p.a):0,p.wear-previous));for(const i of gone(was,p.glass))shards({type:p.ride,x:p.x,y:p.y,z:p.z,a:p.a},i)}
  if(!w.game&&previous<3&&p.wear===3){
    const {x,y,z}=p
    wreck.burst(p,p,G.elapsed);net.emit({wreck:{x,y,z}});deed('wreck')
  }
}
// B1982: in one list, used again, what drive() may meet: the parked vehicles of the whole town were put into a new one in every
// picture. A step and the longest lorry reach well under REACH metres.
const REACH=40,met=[],stops=[]
function meets(traffic,air){
  let n=0 // B1982: written over, not emptied first: an emptied list gives its memory away and grows again in every step
  for(const v of standingRides())if(Math.abs(v.x-p.x)<REACH&&Math.abs(v.z-p.z)<REACH&&(!air||Math.abs((parked.get(v.id)?.position.y??p.y)-p.y)<1.6))met[n++]=v
  for(const v of traffic)met[n++]=v
  met.length=n
  return met
}
const WALLS=32
function solids(){
  // B1982: by the walls' grid only those round the vehicle: a step went through the thousand of nine tiles (physics.js sweepWalls).
  // WALLS metres: the longest step, the longest ride and its width are some 23 m together.
  const walls=nearby(G.walls,p.x,p.z,WALLS)
  const here=town.current?.(p.x,p.z),hike=!w.game&&here?.hikes // B2321: no wheel on a boardwalk
  if(!G.props.length&&!hike)return walls
  let n=0
  for(const b of walls)stops[n++]=b
  if(hike)n=deckWalls(here,p.x,p.z,p.y,WALLS,stops,n)
  for(const b of G.props)stops[n++]=b
  stops.length=n
  return stops
}
export function ride(dt,forward,steer,brake){
  if(G.tug)[forward,steer,brake]=G.tug.before(dt,forward,steer,brake) // B2113: a lorry with a trailer (haul.js)
  forward=cruisePedal(dt,forward,brake) // B1694: cruise control presses the throttle (cruise.js)
  const heading=p.a,air=G.grounded===false // B1996
  brake=braced(forward,steer,brake) // B1996
  sound.pedal(forward) // B1327: the engine's load
  const {traffic,walkers}=around(p,p.chill)
  const grade=floor(p.x-Math.sin(p.a),p.z-Math.cos(p.a))-floor(p.x,p.z)
  const oldX=p.x,oldZ=p.z,car=enclosed(p.ride),road=w.game||town.onRoad(p.x,p.z)||stony(p.x,p.z)||!!G.tug?.paved() // B1276: an old town's stone yard is no lawn
  // B1411: cobbles and gravel hold less than asphalt, and shake the view a little.
  const made=road&&!w.game?paving(p.x,p.z):null
  const foot=w.game?null:footingAt(p,road,made),on=foot?.on
  if(on&&!air)steer=Math.max(-1,Math.min(1,steer+waver(p.ride,p.x,p.z,p.speed,on.track)))
  const impact=drive(p,forward,dt,solids(),meets(traffic,air),{ // B936: props count as walls
    // Scooters and motorbikes ride pavements too, so only cars and vans slow down off the road.
    air,steer,brake,grade,surface:road||!car?1:p.burden?.74:vehicles[p.ride].offRoad||offRoad,hold:foot?G.rubber?onRubber(foot,road):foot.hold:1,loose:foot?foot.loose:0,pace:foot?foot.pace:1,walkers:G.elapsed>=nextReport?walkers:[],
    knock:(thing,speed,angle)=>knock(thing,speed,angle,dt), // B1384
    bump, // B1546
    shove, // B1147
    onContact(who,hit){
      trip?.contact()
      cruiseOff('crash') // B1694
      struck(p,who,hit)
      if(who.id===undefined)return
      if(!enclosed(p.ride)&&hit.strength>5)dismount(true)
    }
  })
  G.tug?.after(dt) // B2113
  trip?.move(Math.hypot(p.x-oldX,p.z-oldZ),p.speed,impact)
  cruiseAfter(dt,impact,p.a-heading)
  G.rough=w.game||air?0:on?roughOn(surfaces[made].shake,on)+holesUnder(made,p.x,p.z,p.a)*Math.min(1,Math.abs(p.speed)/8)*.5:rumble(made||(road?'asphalt':'grass'),p.speed) // B1128: ride-camera.js trembles the view with it
  if(on&&!air)stoned(made)
  if(!w.game&&!air&&(onSteps(p.x,p.z,p.y,!!town.current(p.x,p.z)?.grid)||onStepsBelow(p.x,p.z,p.y)||viruStep(p.x,p.z,p.y)!==null||onStair(town.current(p.x,p.z)?.grades,p.x,p.z,p.y)))G.rough=.055*Math.min(1,Math.abs(p.speed)/5) // B2001: harder on a stair
  if(!w.game&&hasBattery(p.ride)||typeof p.charge==='number')use(Math.hypot(p.x-oldX,p.z-oldZ))
  sound.thud(impact)
  const pump=!w.game&&impact>=ramSpeed&&rammed(p,[...town.tiles.values()].flatMap(t=>t.pumps),impact,town.burned,net.now()/1000)
  if(pump)return fuelBlast(pump,net.id)
  if(impact>6)wrecking(impact)
}
// B2265: a stone off the wheels of the one in front cracks the windscreen, seldom; the one who is hit decides it and the others see the
// car as they see its other glass (glass-rules.js).
let stonedAt=0;const aheadOf={x:0,z:0,a:0}
const riskOf=(made,q,speed)=>chip(made,speed,p.speed,follows(p,q))
function stoned(made){
  if(G.elapsed<stonedAt)return
  stonedAt=G.elapsed+.5
  if(!wheelSpots[p.ride]||pane(p.glass,0)||p.speed<5||today.season==='winter')return
  let risk=0
  for(const v of nearOnes().cars)if(!v.stolen){aheadOf.x=v.actor.position.x;aheadOf.z=v.actor.position.z;aheadOf.a=v.actor.rotation.y;risk=Math.max(risk,riskOf(made,aheadOf,v.speed||0))}
  for(const q of w.others)if(q.ride&&wheelSpots[q.ride])risk=Math.max(risk,riskOf(made,q,q.speed??p.speed))
  if(Math.random()<risk*.5){p.glass=crack(p.glass,0);sound.thud(2);toast('Kivi lõi esiklaasi mõra')}
}
// What a hard hit does to the vehicle and its rider, off a wall or out of the air.
function wrecking(impact){
  w.slowmo?.('crash',impact) // B1171
  if(!enclosed(p.ride)){
    // B1536: the ride keeps the damage when it is left lying, and the rider takes the blow.
    p.wear=crashWear(p.wear||0,impact,firm(p.ride))
    dismount(true)
    if(!w.game){const hurt=riderHurt(impact);if(hurt)damage(hurt,null,'Crash');deed('crash')}
  }
  else{
    battered(p,impact)
    if(!w.game)deed('crash')
    if(p.wear===3)toast(WRECKED) // B1651: the dents and the smoke tell the rest
  }
}
// B1996: another player drove into this one's car (ramming.js): his car is thrown and dented as by a hit of its own.
export function rammedBy(o){
  const blow=struckBy(o)
  if(!blow)return
  sound.thud(blow);cruiseOff('crash')
  if(blow>6){w.slowmo?.('crash',blow);battered(p,blow);if(p.wear===3)toast(WRECKED)}
}
// B1996: down after a flight, at hit m/s into the ground (airborne.js). The springs sound (suspension.js) and the dust flies
// (puffs.js) by themselves; what they cannot take dents the car, nose first, or throws a rider off along his way.
export function touchdown(hit){
  const blow=landed(p.ride,hit)
  if(blow<=6)return
  if(!enclosed(p.ride))p.hurl={speed:Math.abs(p.speed),a:p.a+(p.speed<0?Math.PI:0),at:Date.now(),x:p.x,z:p.z}
  sound.thud(blow);trip?.contact();cruiseOff('crash')
  wrecking(blow)
}
// Footprints of the vehicles, width by length in metres, for a walker to bump into.
export const footprint=Object.fromEntries(Object.entries(hulls).map(([type,h])=>[type,h.size])) // B1398
// Boxes of the vehicles a walking player can bump into: parked rides, nearby
// traffic and whatever other players are driving. B1484: each from the ground
// it stands on up to its roof (car-bodies.js), not a fixed 1.5 m above sea level.
export function vehicleSolids(){
  const boxes=[]
  // B1527: ref and slot name the vehicle (and the piece of a bus) from frame to frame, for one riding on its roof.
  // B2331: turned: how it is turned, of one that may lie on its side or its roof.
  const add=(x,y,z,type,a,high,ref,slot=0,turned=null)=>{
    const lies=turned!==null&&hulls[type]&&!wheelsDown(turned),b=lies?lain({x,y,z},turned,hulls[type].size,high??hulls[type].high):body(x,y,z,type,a,high)
    if(b){b.ref=ref;b.slot=slot;b.type=type;b.lies=lies;boxes.push(b)}
  }
  // Keep the 120 m visual and weapon list intact. Only nearby parked
  // vehicles need a walking collider, reconsidered on every step.
  for(const v of G.rides)if(Math.abs(v.x-p.x)<16&&Math.abs(v.z-p.z)<16){const o=parked.get(v.id),at=o&&(v.fell||falling.has(v.id))?o.position:null;add(at?at.x:v.x,o?.position.y??floor(v.x,v.z),at?at.z:v.z,shapeType(v.type,v.taxi,v.color),at?o.rotation.y:v.a,undefined,'ride:'+v.id,0,at&&o.quaternion)}
  for(const q of w.others)if(q.ride&&distance(q)<30)add(q.x,q.y,q.z,shapeType(q.ride,q.cab,q.color),q.a,undefined,'player:'+q.id)
  for(const [,{o,r}] of G.rolled)if(distance(o.position)<16)add(o.position.x,o.position.y,o.position.z,shapeType(r.type,r.taxi,r.color),o.rotation.y,undefined,'ride:'+r.id) // B1809
  for(const {actor,type,stolen,taxi,color} of nearOnes().cars){
    if(stolen||Math.abs(actor.position.x-p.x)>16)continue
    if(distance(actor.position)<16)add(actor.position.x,actor.position.y,actor.position.z,shapeType(type,taxi,color),actor.rotation.y,undefined,actor,0,actor.quaternion)
  }
  for(const v of town.transit.live)for(let i=0;i<v.pieces.length;i++){const piece=v.pieces[i];if(distance(piece)<16)add(piece.x,piece.y,piece.z,'Van',piece.a,v.k.top??3,v,i)}
  for(const {id,box:b,pieces:[q]} of G.trailers)if(distance(b)<20)boxes.push({...solid(b.x,b.z,b.w,b.d,(q?.y??floor(b.x,b.z))+3,b.a),base:q?.y??floor(b.x,b.z),stand:true,ref:'trailer:'+id,slot:0}) // B1396
  // B1484: the taxi coming for the player or waiting for him.
  const taxi=cab.car
  if(taxi&&distance(taxi.position)<16)add(taxi.position.x,taxi.position.y,taxi.position.z,taxi.userData.body==='Saloon'?'Saloon':'Car',taxi.rotation.y,undefined,taxi)
  for(const {position:q,rotation:r,userData:u} of vans())if(distance(q)<16)add(q.x,q.y,q.z,u.hull||'Van',r.y,undefined,q)
  for(const {o,type} of motorcadeCars())if(distance(o.position)<16)add(o.position.x,o.position.y,o.position.z,type,o.rotation.y,undefined,o) // B1918
  boxes.push(...santaSolids()) // B1937
  G.thingSolids?.(boxes) // B2327
  if(G.yachtSolids)G.yachtSolids(boxes) // B2079
  if(G.subSolids)G.subSolids(boxes) // B2088
  if(G.cafeSolids)G.cafeSolids(boxes) // B2088
  G.fallSolids?.(boxes) // B2332
  if(G.craftSolids)boxes.push(...G.craftSolids()) // B2079
  for(const c of favourCars())if(distance(c)<16)add(c.x,c.y,c.z,c.type,c.a,undefined,c.ref) // B1795
  for(const {g:{position:q},q:{a},kind,unit:u} of calls())if(distance(q)<16){if(kind==='fire')boxes.push({...solid(q.x,q.z,u.wide*2,u.half*2,q.y+3,a),base:q.y,stand:true,ref:q,slot:0});else add(q.x,q.y,q.z,'Van',a,undefined,q)} // B1790
  return boxes
}
// Into a vehicle that stands free in the room state.
// B2453: also: what else changes with it, lost: when somebody else was first (board.js).
export function getIn(v,also={},lost=()=>toast('Keegi jõudis ette')){
  net.change({['ride:'+v.id]:{...v,slid:undefined,fell:undefined,owner:net.id},...also},()=>{
    trip=v.type==='Bolt'?carefulTrip():null
    p.ride=v.type;G.rideId=v.id;Object.assign(p,{x:v.x,z:v.z,a:v.a,wear:v.wear||0,crush:v.crush,glass:v.glass||0,lamps:v.lamps||0,dirt:v.dirt||0,tyres:v.tyres||0,speed:0,turbo:!!v.turbo,color:v.color,cab:!!v.taxi,patrol:!!v.police,mupo:v.mupo||undefined})
    if(hasBattery(v.type)){p.charge=charged(v,net.now());p.power=power(p.charge,v.type)}
  },lost)
}
// Prompts for vehicles, buses and crates, in the order prompts.js describes.
onPrompt(30,()=>p.ride&&p.wear===3&&ask('E','Välju · auto on romu',()=>getOut(),true))
onPrompt(40,()=>{
  // B1273: in any Turbo 62 bay (turbo-rules.js).
  if(enclosed(p.ride)&&!p.turbo&&turboBay(p.x,p.z)&&Math.abs(p.y)<3&&Math.abs(p.speed)<1){
    return ask('U','Turbo · €75 · E välju',()=>{
      if(stats.money<75)return toast('Turbo maksab €75')
      if(!p.ride||p.turbo)return
      p.turbo=true;stats.money-=75;toast('Turbo paigaldatud · kiirendus +35%')
    })
  }
})
// 50 and 60, riding and boarding buses, are in busride.js.
onPrompt(80,()=>p.ride&&ask('E','Välju'+(p.cab&&!w.fares?.phase?' · L taksotöö':''),()=>getOut(),true))
onPrompt(90,()=>p.carry&&(talk.prompt()||ask('F','Pane kast maha',pickup)))
onPrompt(180,()=>{
  let v,passing,near=Infinity
  if(!below(p.x,p.z,p.y))for(const o of G.rides){const d=distance(o);if(d<near&&d<reach(o.type)&&!foreign(o)){near=d;v=o}} // B2067: not one on the street over the underpass
  // E on a free vehicle drives it; a passenger seat is offered when the occupied one is nearer.
  // Beside another player's vehicle, riding along wins over stealing a traffic car.
  const lift=seats.offer()
  if(lift&&!(v&&distance(v)<lift.d))return ask('E',(craftOf(lift.type)?'Mine kaasa · ':'Sõida kaasa · ')+w.name(lift.with),()=>seats.board(lift))
  // The nearest vehicle counts, so traffic driving past does not replace the parked one beside the player.
  const gap=c=>distance(c.actor.position)
  near=Infinity
  for(const t of town.tiles.values())for(const c of t.cars)if(!c.stolen&&Math.abs(c.actor.position.x-p.x)<reach(c.type)&&Math.abs(c.actor.position.y-p.y)<3){const d=gap(c);if(d<near&&d<reach(c.type)){near=d;passing=c}}
  if(passing&&(!v||gap(passing)<distance(v)))return ask('E','Varasta auto',()=>G.carjack(passing))
  // B2254: a wreck of one's own costs its own repair, and another player's is for them to repair.
  if(v?.wear===3&&isOwn(v.id)&&costs.on()){const cost=mendCost(goods(v.type)?.price||0,3);return costs.owns(v.id)&&cost>0&&ask('E','Paranda · €'+cost,()=>costs.mend(v.id,cost))}
  if(v?.wear===3)return ask('E','Paranda · €'+price('repair',15),()=>{
    const cost=price('repair',15) // B913
    if(stats.money<cost)return toast('Vaja on €'+cost)
    net.change({['ride:'+v.id]:{...v,wear:0,tyres:0,glass:undefined,lamps:undefined}},()=>{stats.money-=cost}) // B1149: new glass and lamps too
  })
  // B2329: one that lies on its side or its roof first has to be on its wheels.
  if(v?.fell&&heavy(v)&&!upright(laid(v).q))return ask('E','Keera auto ratastele',()=>net.change({['ride:'+v.id]:{...v,fell:undefined}},()=>sound.thud(4)))
  // B2224: what the key does; the name comes up once one is in (ride-name.js).
  if(v)G.boardSoon?.(v)
  if(v)return ask('E',takeLabel(v,{boss:isBoss(v)})+(hasBattery(v.type)?' · '+label(charged(v,net.now())):''),()=>(G.board||getIn)(v)) // B2453
})
onPrompt(200,()=>[...blocks.values()].some(o=>distance(o.position)<2.7)&&ask('F','Võta kast',pickup))
// A crashed vehicle and a car taken out of the traffic, as other clients report them.
// B2327: somebody shoved a parked car: it goes off here at once, by this page's own reckoning till the word of its whole way comes (glide).
onEvent(109,e=>{
  const s=e.shoved,v=s&&!w.game&&typeof s.id==='string'&&compiled()&&Array.isArray(s.v)&&s.v.length===3&&s.v.every(n=>Math.abs(n)<40)&&G.rides.find(v=>v.id===s.id)
  if(!v||!heavy(v)||v.id===G.rideId||v.deck||falling.has(v.id)&&!falling.get(v.id).guess||distance(v)>200)return
  const b=solidRide(v,0,{guess:true});falling.delete(v.id)
  b.v=[s.v[0],.1,s.v[1]];b.w=[0,s.v[2],0];b.moving=b.woke=true
  tumble([b],null,()=>{},{others:false})
  const f=falling.get(v.id);if(f)f.was=v.fell?.at
})
onEvent(110,e=>{if(!w.game&&e.wreck)wreck.burst(e.wreck,p,G.elapsed)})
onEvent(130,(e,by)=>{if(typeof e.stolen==='string'){
  G.carjacked?.(e.stolen) // B2426: whoever was in it is out on the road first
  town.steal(e.stolen)
}})
testApi({station:{open:travel}})
onFrame(200,()=>objects())
