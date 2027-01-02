// B989: clock sync, the peace toggle and the movement snapshot. Every handler gets
// (m, {s,p,id,now,raw,c,w}): c is this connection's own state, w the shared world;
// returning true ends the packet, as the old early return did.
import {leaveDiamond} from './world.mjs'
import {mayEnter} from './crew.mjs'
import {validBench} from '../../public/bench-rules.js'
import {malls as centres} from '../../public/malls.js'
import {appearance,GOLDCAP,CAP} from '../../public/appearance.js'
import {vehicles} from '../../public/motion.js'
import {sentLean} from '../../public/cycle-lean-rules.js'
import {wheelSpots,validTyres} from '../../public/tyres.js'
import {validCrush} from '../../public/crush-rules.js'
import {validWorn} from '../../public/car-wear-rules.js'
import {validGlass,validLamps} from '../../public/glass-rules.js'
import {validAct} from '../../public/fists.js'
import {onHorse,top as horseTop} from '../../public/riding-rules.js'
import {validColor,playerName,validRep,petOf,droneOf,validBus,standOf} from '../state.mjs'
import {transitLines} from '../geo.mjs'
import {seatOf} from '../../public/seats.js'
import {isOwn} from '../../public/own-id-rules.js'
import {validDeck,validShip} from '../../public/yacht-rules.js'
import {validSea} from '../../public/ferry-life-rules.js' // B2421
import {validKey} from '../../public/seatkeep-rules.js'
import {shops} from '../../public/shop-rules.js'
import {hitchOf} from '../../public/hitch-rules.js'
import {navOf} from '../../public/codriver-rules.js'
import {skiing} from '../../public/ski.js'
import {validSki} from '../../public/ski-tricks-rules.js'
import {validCover} from '../../public/cover-rules.js'
import {validVault} from '../../public/vault-rules.js'
import {away,isAway,activity} from '../../public/away-rules.js'
import {validFood} from '../../public/bite-rules.js'
import {validHide} from '../../public/takecover-rules.js'
import {validHeli} from '../../public/heli-rules.js'
import {validSub} from '../../public/sub-rules.js'
import {validPost} from '../../public/sub-crew-rules.js'
import {validBoat} from '../../public/boat-rules.js'
import {isSailboat,validSail} from '../../public/sail-rules.js'
import {validGlide} from '../../public/glider-rules.js'
import {validRig} from '../../public/haul-rules.js' // B2113
import {towOf} from '../../public/farm-machines-rules.js'
import {spotOf} from '../players.mjs'
import {missed} from '../../public/interp.js'
import {allowed as umbrellaOf} from '../../public/umbrella-rules.js' // B1787
import {allowed as phoneOf} from '../../public/phone-view-rules.js' // B1799
import {validBail,rollOf,left} from '../../public/rollaway-rules.js'
import {fell} from './bags.mjs'
import {missionFell} from './mission.mjs'
import {moved as movedHome} from './homelock.mjs'
import {books} from '../../public/nature-rules.js'

// B1389: the rooms behind shop doors (shops.js visit), so others see who is inside and how they are dressed.
const shopRooms=shops.filter(s=>s.room).map(s=>'shop-'+s.id)
// B1409: the shopping centres one walks through (mall.js); a bench in one is sat on as in the street.
const malls=centres.map(m=>m.id)
// B2100: the houses where the books of birds and beasts are sold.
const natureRooms=Object.values(books).map(b=>b.room).filter(Boolean)
// B1634: the players whose newest snapshot has not gone out in a 66 ms broadcast yet. A newer one that comes
// first keeps the older in p.was (public/interp.js missed), so the others still get every 60 ms step.
const unsent=new WeakSet()
export function broadcasted(players){for(const p of players){unsent.delete(p);if(p.was!==undefined)p.was=undefined}}

// B1809: a rolling car whose player is gone stands where it was last, for everybody.
export function park(w,p){
  const state=w.room('city')
  if(p.roll&&left(state.values,p.roll)){state.rev++;w.inRoom('city',{key:'city',state})}
  p.roll=undefined
}

// B2079: a ship is where its captain says, no faster than it goes; only the one who has it in the city's state.
function shipOf(w,p,room,o,now){
  const q=room==='city'?validShip(o,now):undefined
  if(!q||w.room('city').values['craft:'+q.id]?.owner!==p.id)return undefined
  const was=p.yacht?.id===q.id?p.yacht:null
  if(was&&Math.hypot(q.x-was.x,q.z-was.z)>12*Math.max(0,q.t-was.t)/1000+8)return was
  return q
}

// B2212: the kind of submarine a snapshot is aboard of: one's own, or that of whom one rides with.
function aboard(w,p,pos){
  const s=seatOf(pos);if(!s)return validSub(pos.sub,pos.boat)&&pos.boat
  for(const q of w.peers.values())if(q.id===s.with&&q.id!==p.id)return q.sub&&q.boat
}
// B2092: a submarine whose captain's connection is gone lies at the surface over the place it was last, for everybody.
export function parkSub(w,p){
  const sub=p.sub;p.sub=undefined
  if(!sub||!p.boat||p.room!=='city')return
  const state=w.room('city'),key=Object.keys(state.values).find(k=>k.startsWith('craft:')&&state.values[k].owner===p.id&&state.values[k].type===p.boat);if(!key)return
  const {owner,...v}=state.values[key],r=n=>Math.round(n*100)/100,left={...v,x:r(p.x),z:r(p.z),a:r(Math.atan2(Math.sin(p.a),Math.cos(p.a)))}
  state.values={...state.values,[key]:left};state.rev++;w.autod?.place(v.id,left)
  w.inRoom('city',{key:'city',state})
}

export const presence={
  // B916: clock sync for snapshot stamps.
  ping(m,{s,now,w}){if(Number.isFinite(m.ping))w.send(s,{pong:m.ping,time:now})},
  toggleChill(m,{p,now}){if(m.toggleChill===true&&p.room==='city'&&!p.changing)p.changing=now+5000},
  pos(m,{s,p,now,c,w}){
    if(!m.pos)return
    if(typeof m.pos!=='object')return true
    let {room:r,x,y,z,a,look,carry,moving,name}=m.pos
    const ride=typeof m.pos.ride==='string'?m.pos.ride:'' // B1363: used as a key below, so never an object
    let venue=w.venues.get(r)
    if((!venue&&!['city',...w.plugins,...natureRooms,...shopRooms,...malls].includes(r))||![x,y,z,a,look].every(n=>Number.isFinite(n)&&Math.abs(n)<500000))return true
    if(r==='prangli'&&!w.contest.holds({uid:p.uid,name:playerName(name)},now))return true // B924: only this week's holder, by identity (B1368)
    if(r!==p.room&&venue?.kind==='peidik'&&!mayEnter(w,p,r))return true // B1740: a hideout's own room is its members'
    // B1369: a jump the server does not grant keeps the last accepted room and spot for now.
    const go=typeof ride==='string'&&(Object.hasOwn(vehicles,ride)||skiing(ride)||onHorse(ride))?ride:''
    const next={room:r,x,z,ride:go,seat:!!seatOf(m.pos),bus:validBus(m.pos.bus),heli:validHeli(m.pos.heli),boat:!!validBoat(m.pos.boat),deck:!!validDeck(m.pos.deck)}
    if(w.leaps.step(c.leap??={},p,next,now,p.venue)==='held')({room:r,x,y,z}=p)
    // B2234: the casino's VIP floor is where only a VIP and the one they brought may be; whoever else says to be there stands before its lift.
    const out=r==='kasiino'&&w.casino?.bar?.(p,{room:r,x,z});if(out){({x,y,z}=out);if(now>(c.nextOut||0)){c.nextOut=now+1000;w.send(s,{casino:{out:true}})}}
    const was=p.room
    if(was!==r)leaveDiamond(w,p)
    movedHome(w,p,r,now) // B871: out of the home rooms is out of a home (and an owner's visitors with it)
    venue=w.venues.get(r)
    p.venue=venue?{x:venue.x,z:venue.z}:undefined
    const active=activity(p.active,m.pos,c.trail,now);if(active>p.active||Math.hypot(x-c.trail.x,z-c.trail.z)>1)c.trail={x,z}
    if(!c.mark||now-c.mark.t>600||was!==r){c.marked=was===r?c.mark:null;c.mark={x,z,t:now}} // B1996: how fast they really went (hits.mjs)
    if(Number.isFinite(m.pos.press)&&m.pos.press>p.press)p.press=Math.min(now,m.pos.press) // B2346: a controller or the voice, for the time played only
    p.active=active;p.away=r==='city'&&isAway(active,now,w.awayAfter)||undefined
    const t=Number.isFinite(m.pos.t)&&Math.abs(now-m.pos.t)<30000?m.pos.t:undefined
    const kept=unsent.has(p)&&p.room===r&&t!==undefined?missed(p.was,p,{t,x,y,z,a}):undefined
    const profile=m.pos.profile
    const lay=p.dead
    p.profile=profile?appearance(profile):undefined
    if(p.profile?.gear===GOLDCAP&&!w.casino?.ownsCap(p.uid))p.profile.gear=CAP // B2082: who has not won the golden cap wears a common one
    Object.assign(p,{room:r,x,y,z,a,look:look&3,ride:go,
      health:Number.isFinite(m.pos.health)?Math.max(0,Math.min(100,Math.round(m.pos.health))):100,
      color:ride&&validColor(m.pos.color)?m.pos.color:undefined,
      ski:r==='city'&&skiing(ride)?validSki(m.pos.ski):undefined, // B1887: how the skis are turned, for the tricks
      lean:sentLean(ride,m.pos.lean), // B1151: within the ride's steepest bank
      swimming:r==='city'&&!ride&&!!m.pos.swimming,
      bench:(r==='city'||r==='kasiino'||malls.includes(r))&&!ride&&!moving&&validBench(m.pos.bench)?m.pos.bench:undefined,
      wear:Number.isFinite(m.pos.wear)?Math.max(0,Math.min(3,m.pos.wear)):0, // B920: smooth wear
      crush:ride&&wheelSpots[ride]&&validCrush(m.pos.crush)?m.pos.crush.map(x=>Math.round(x*100)/100):undefined, // B1148: where it is dented
      old:ride&&validWorn(m.pos.old,ride)?m.pos.old:undefined, // B2188: its rust and odd door (car-wear-rules.js)
      glass:ride&&wheelSpots[ride]&&validGlass(m.pos.glass)&&m.pos.glass?m.pos.glass:undefined, // B1149: cracked and broken panes
      lamps:ride&&wheelSpots[ride]&&validLamps(m.pos.lamps)&&m.pos.lamps?m.pos.lamps:undefined, // B1149: broken lamps
      // B872: flat tyres, one bit a wheel, only on a four-wheeled ride (not p.flat: that is the apartment).
      tyres:ride&&Object.hasOwn(wheelSpots,ride)&&validTyres(m.pos.tyres)?m.pos.tyres:0,
      dirt:ride&&Object.hasOwn(wheelSpots,ride)&&Number.isFinite(m.pos.dirt)?Math.round(Math.max(0,Math.min(1,m.pos.dirt))*100)/100:0, // B891: winter slush on the car
      weapon:r==='city'&&[1,2,3].includes(m.pos.weapon)?m.pos.weapon:0,aim:m.pos.aim===true,climb:m.pos.climb===true,
      cab:ride==='Car'&&m.pos.cab===true,
      patrol:(ride==='Car'||ride==='Van')&&m.pos.patrol===true,
      vest:r==='city'&&m.pos.vest===true||undefined, // B1014: body armour
      doors:(ride==='Bus'||ride==='Troll')&&m.pos.doors===true||undefined, // B2443: a bus with its doors open
      // Passengers read the driver's speed before boarding; a passenger names the driver and seat.
      speed:ride&&Number.isFinite(m.pos.speed)?Math.max(-40,Math.min(onHorse(ride)?horseTop:40,m.pos.speed)):undefined,
      seat:ride?undefined:seatOf(m.pos)||undefined,
      tender:r==='city'&&m.pos.boat==='rib'&&isOwn(m.pos.tender)&&m.pos.tender.length<60?m.pos.tender:undefined, // B2079: a yacht's own boat
      deck:r==='city'&&!ride?validDeck(m.pos.deck):undefined, // B2079: where on a yacht (yacht-rules.js)
      sea:r==='city'&&!ride?validSea(m.pos.sea):undefined, // B2421: where on a ferry and what one does there (ferry-life-rules.js)
      yacht:shipOf(w,p,r,m.pos.yacht,now), // B2079: the ship this player steers
      rideKey:ride||m.pos.roll||m.pos.heli||m.pos.boat?validKey(m.pos.rideKey):undefined, // B1604, B1809 (jumped out, the car rolls on with them): passengers find this driver again by it after a reconnect
      // B905: the hitchhiker the driver picked up, drawn in that seat for everyone.
      hitch:ride?hitchOf({ride,hitch:m.pos.hitch}):undefined,
      nav:ride?navOf({ride,nav:m.pos.nav}):undefined, // B1953: the co-driver in the front seat, his mood and his words
      blade:(ride==='Tractor'||ride==='Hiiluks')&&(m.pos.blade===1||m.pos.blade===2)?m.pos.blade:undefined, // B2106: a plough in front, up or down (plough.js)
      rig:ride==='Rig'?validRig(m.pos.rig):undefined, // B2113: how the trailer of a long haul stands behind this lorry (haul.js)
      tow:towOf(ride,m.pos.tow), // B1563: the implement a tractor pulls, drawn behind it for everyone
      drone:p.chill?undefined:droneOf(m.pos),
      // B933: a helicopter pilot's rotor and tilt, only on foot in the city.
      heli:r==='city'&&!ride&&!seatOf(m.pos)?validHeli(m.pos.heli):undefined,
      glide:r==='city'&&!ride&&!seatOf(m.pos)?validGlide(m.pos.glide):undefined, // B1510: the paraglider's bank
      boat:r==='city'&&!ride&&!seatOf(m.pos)?validBoat(m.pos.boat):undefined, // B889: the boat a sailor stands in
      sub:r==='city'&&!ride&&!seatOf(m.pos)?validSub(m.pos.sub,m.pos.boat):undefined, // B2092: how deep a submarine is
      post:m.pos.post&&r==='city'&&!ride?validPost(m.pos.post,aboard(w,p,m.pos)):undefined, // B2212: what somebody aboard one works at
      sail:r==='city'&&!ride&&!seatOf(m.pos)&&isSailboat(m.pos.boat)?validSail(m.pos.sail):undefined, // B1657: the Purjekas's sails (sail-rules.js packSail)
      bus:r==='city'&&!ride&&!seatOf(m.pos)?validBus(m.pos.bus):undefined, // B979: the timetabled vehicle a rider is in
      safe:p.away||w.missions?.filming(w.parties?.of(p.uid),p.uid)?now+away.shield:r==='city'?validCover(m.pos.safe,now,c.attacked):undefined,
      rep:w.fame&&p.uid?w.fame.label(p.uid,now):validRep(m.pos.rep), // B915, B2118: the server's own number; clients draw its label
      pet:petOf(m.pos.pet,{room:r,ride,x,y,z},!!seatOf(m.pos)),
      // B916: when the sender took this snapshot, in synced server time, for interpolation.
      t,was:kept,
      jump:!ride&&Number.isFinite(m.pos.jump)&&Math.abs(now-m.pos.jump)<3000?m.pos.jump:undefined,
      landed:!ride&&Number.isFinite(m.pos.landed)&&Math.abs(now-m.pos.landed)<1000?m.pos.landed:undefined,
      // B1105: the pull over a wall or onto a car (B1527), and whether it is a sprint's quick vault, for the others' figures.
      mantle:!ride&&Number.isFinite(m.pos.mantle)&&Math.abs(now-m.pos.mantle)<3000?m.pos.mantle:undefined,
      hang:!ride&&m.pos.hang===true||undefined, // B1104: hanging from an edge (hang-rules.js)
      vault:!ride?validVault(m.pos.vault):undefined, // B1103: 'walk' or 'run' is a hand-plant vault (vault-rules.js)
      hide:r==='city'&&!ride&&!seatOf(m.pos)?validHide(m.pos.hide):undefined, // B1170: the cover pose (takecover.js)
      bail:Number.isFinite(m.pos.fallAngle)&&validBail(m.pos.bail)?m.pos.bail:undefined, // B1809: jumped out of a moving car
      fallAngle:Number.isFinite(m.pos.fallAngle)?m.pos.fallAngle:undefined,
      fall:Number.isFinite(m.pos.fall)&&Math.abs(now-m.pos.fall)<2000?m.pos.fall:0,
      // B940: dead until the ambulance respawns them (a few seconds), so every client keeps the body down.
      dead:r==='city'&&Number.isFinite(m.pos.dead)&&m.pos.dead>0&&Math.abs(now-m.pos.dead)<30000?m.pos.dead:undefined,
      food:ride?undefined:validFood(m.pos.food), // B1069: what this player holds and how many bites are left
      talk:m.pos.talk===true||undefined, // B1518: holding the push-to-talk key
      deaf:m.pos.deaf===true||undefined, // B2205: their game's sound is off, so they hear no voice
      carry:!!carry,moving:!!moving,name:playerName(name),act:ride?undefined:validAct(m.pos.act,now)})
    // B1809: the car this player jumped out of, as long as it rolls on (public/rollaway.js). Gone into a room, the
    // server leaves it standing where it was.
    const rolled=p.roll,rolledAt=c.rolledAt||now
    if(r!=='city'&&rolled)park(w,p)
    p.roll=r==='city'&&m.pos.roll?rollOf(m.pos.roll,p,w.room('city').values['ride:'+m.pos.roll.id],rolled,(now-rolledAt)/1000):undefined
    if(p.roll!==rolled)c.rolledAt=now
    p.stand=standOf(p.bus,m.pos.stand,transitLines) // B1362: standing inside it, clamped to the cabin
    p.umbrella=umbrellaOf(m.pos.umbrella,p,now) // B1787: a known umbrella, only where one can be held
    p.zurrHat=m.pos.zurrHat===true&&r==='city'||undefined // B1781: the hat from the story of the blurry photo
    p.phone=phoneOf(m.pos.phone,p,now) // B1799: looking at the phone, only with a free hand (after the umbrella)
    unsent.add(p)
    // B1631: the race's gates and lap time on the server's clock (server/laps.mjs), from the positions let through above.
    if(w.laps&&(r==='race'||was==='race'))w.laps.guard(()=>w.laps.pos(p,w.room('race').values,now))
    w.missions?.stepped(p) // B2012: the way a mission's companions go after them
    w.runs?.pos(p,now) // B1942: the city run's way and time (server/city-run.mjs)
    w.gliders?.pos(p,now) // B1944: the points flight's way and landing (server/glider-course.mjs)
    p.spot=spotOf(p,now)||p.spot // B1620: the last plain spot on foot outdoors, kept for this identity (server/players.mjs)
    // B1627: the page's health against the server's (server/health.mjs). With HEALTH_SERVER=on everyone sees the
    // server's number (a lower report is taken, a higher one only as an allowed heal) and its death.
    const held=w.health?.guard(()=>w.health.report(p,p.health,p.dead,now))
    if(held){p.health=held.hp;if(held.dead)p.dead=held.dead}
    // B1917: a death just now leaves a bag. B2011: not in a mission, where the party helps one up.
    if(p.dead&&p.dead!==lay&&!missionFell(w,p,now)&&!lay)fell(p,{s,c,w,now})
    // B1628: the page's wanted level against the server's (server/wanted.mjs), and the stars everyone sees: the server's
    // with WANTED_SERVER=on, else what the page says. Only in the city; none with WANTED_SERVER=off.
    if(w.wanted){
      const stars=w.wanted.guard(()=>w.wanted.report(p,m.pos.wanted,m.pos.sight,p.dead,now))
      p.stars=r==='city'&&Number.isInteger(stars)&&stars>0?stars:undefined
    }
    // B1375: room changes reach only those inside or at the door, so entering (or nearing the door) brings the current state.
    const near=typeof m.pos.near==='string'&&m.pos.near!==r&&m.pos.near!=='prangli'&&(w.venues.has(m.pos.near)||w.plugins.includes(m.pos.near))?m.pos.near:undefined
    if(r!==was)w.send(s,{key:r,state:w.room(r)})
    if(near&&near!==s.near)w.send(s,{key:near,state:w.room(near)})
    s.near=near
    if(r!=='city')s.tx=undefined
    else w.sendTags(s,p,now)
  },
}
