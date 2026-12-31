// Damage to the player, knockouts, fallen bodies and the ambulance.
import {group,person,dispose} from './art.js'
import {dress} from './patrol.js'
import {send} from './callout.js' // B1790
import {nearest,wake} from './hospital-rules.js'
import {threatAngle} from './chase.js'
import {keepRecent,sweep} from './bodies.js'
import {fall} from './falls.js'
import {taken,regained} from './health-rules.js'
import {toast,knockout,feed,hurt,ko} from './hud.js'
import {G,onFrame,onEvent,onSetup,p,stats,w,net,town,outside,seats,distance,floor,cover,deed,seldom} from './game.js'
import {dismount} from './dismount.js'
import {purse} from './purse.js'
import {gear} from './gear.js'
import {place} from './resume.js'
import {wakeNote} from './knockout-rules.js' // B1697: the fee from the starting sum up, nothing below it
import {insurance} from './employ.js' // B1698: none with health insurance
import {took} from './hitfx.js'
import {nearestOfficer} from './officers.js'

// B1627: with HEALTH_SERVER=on the server works out the damage other players do and decides the death (net.hurts,
// server/health.mjs); this page then shows its {hurt} instead of working the hit out itself. Minigames keep their own.
export const serverSide=()=>!!net.hurts&&!w.game
// B1664: when anything last hurt this player (performance.now ms), for the slow heal on its own.
let hurtAt=-Infinity
// B2123: hands off the keys is no way out of a chase: the police still reach one who is wanted and away; other players do not.
export function damage(amount,by,source='Environment',head=false){
  if(!(amount>0)||p.dead>0||p.away&&!w.game&&!(source==='Police'&&w.wanted>0)||G.filming||by!=null&&!w.game&&(cover.on||G.rescue))return
  const from=by!=null?w.others.find(q=>q.id===by):source==='Police'?nearestOfficer()?.position:null
  hurt(from?threatAngle(p,from):NaN,took(head).flash);hurtAt=performance.now()
  if(!w.game){const t=taken(amount,stats.armour,G.toughness);stats.armour=t.armour;amount=t.dmg} // B906: a vest takes most of a hit; B1042: Kilbinahk (powers.js) most of the rest
  stats.health=Math.max(0,stats.health-amount)
  if(stats.health)return
  die(by,source,head,true)
}
// Down at 0 health. tell: this page tells the room who floored it (the server does when it decided the death).
function die(by,source,head,tell){
  knockout(by==null?source:w.name(by))
  if(!w.game)deed('down',{by,name:by==null?undefined:w.name(by),source})
  if(source==='Fists')ko()
  // The knocked-out player tells the room, so everyone's feed shows the same line. B1627: after the snapshot that says
  // it is down, so a server that keeps health knows the death is this page's own (a pump blast) and lets the line through.
  if(by!=null)feed(w.name(by),w.name(net.id),head)
  const say=()=>{if(by!=null&&tell)net.emit({feed:{by,head,fists:source==='Fists'}})}
  w.boostUntil=0;stats.armour=0
  if(w.game){say();stats.health=100;if(!w.game.practice?.())purse.take(15,'knockout');leaveBody();w.game.defeat?.(by);return}
  if(p.ride)dismount()
  seats.out()
  // B940: in the city the player lies dead (0 health, p.dead in the snapshot) where they fell
  // until the ambulance takes them; they never stand up there. A reload meanwhile respawns (resume.js).
  p.dead=p.fall=net.now();w.wanted=0;w.crime='';G.vy=0
  gear.report() // B1917: the server counts what goes into the bag from the gear as it is now
  net.update();say()
  if(!w.missionFell?.())callAmbulance() // B2011: in a mission the party helps one up, or the checkpoint does
}
// A fallen copy of a character stays where they went down, newest few only.
// B1810: it goes down there within a second (falls.js) by the clock everybody shares; before, it lay flat in the first
// picture. a: the way it faced, way: the heading of the shot or blow, how: 'shot' or what threw it, to: where that ended.
// was: the pose it had (physics.js stance). A player's own body (directed: a is the way of the blow) has fallen long ago.
export function placeBody({x,y,z,a,look,profile,since,directed,way,how='blow',to=null,vest},was){
  const o=group(w.root),body=person(o,look,profile)
  body.userData.outline?.()
  if(typeof vest?.[0]==='string')dress(body,vest[0].slice(0,20),vest[1]===true) // an officer keeps the vest on
  o.position.set(x,y,z);o.rotation.y=a
  fall(o,body,{how,since,was,way:Number.isFinite(way)?way:directed?a:null,to:to&&{x:to[0],y:to[1],z:to[2]}})
  const {kept,dropped}=keepRecent(G.bodies,{o,at:G.elapsed,room:p.room})
  G.bodies=kept
  for(const b of dropped)dispose(b.o)
}
export function leaveBody(){
  const directed=Number.isFinite(p.fallAngle)
  const body={x:p.x,y:p.y,z:p.z,a:directed?p.fallAngle:p.a,look:p.look,profile:p.profile,since:p.dead||net.now(),directed,
    ...directed&&p.bail&&{way:p.fallAngle-p.bail[1]*Math.PI/2}} // B1809: it lay across the way it slid
  placeBody(body);net.emit({body})
}
export function tidyBodies(){
  const {kept,gone}=sweep(G.bodies,G.elapsed)
  G.bodies=kept
  for(const b of gone)dispose(b.o)
}
// B1790: the ambulance sets out from the nearest hospital or ambulance base, or comes in from its side where nobody sees it,
// the same for everybody (callout.js). It takes the player when it is there, five seconds after the fall at the latest
// as before, and drives off home. While there is no unseen place for it to come from, it is asked again.
export function callAmbulance(){
  G.rescue={call:null,next:0,since:G.elapsed}
  toast('Ambulance on its way')
}
export function ambulance(){
  const r=G.rescue
  if(!r)return
  if(!r.call&&G.elapsed>=r.next){r.next=G.elapsed+.3;if(G.elapsed-r.since<3.5)r.call=send('ambulance',p)}
  if(!(r.call&&net.now()/1000-r.call.t0>=r.call.come.seconds)&&G.elapsed-r.since<5)return
  G.rescue=null
  respawn()
}
// The body stays where the player died; the player appears on the pavement outside the hospital
// nearest to it (B1079), facing the street.
function respawn(){
  leaveBody()
  const h=nearest(p.x,p.z),{x,z,a}=wake(h)
  Object.assign(p,{x,z,a,y:floor(x,z)+.1,dead:0,fall:0});G.vy=0
  town.update(p.x,p.z,net.now()/1000)
  place() // B1725: held there until the hospital's ground is in, then put on it (resume.js)
  const insured=insurance(),note=wakeNote(stats.money,insured)
  stats.health=100;purse.respawn(insured)
  cover.start(true);toast('Hospital · '+h.name+' · '+note)
}
// B1627: the server's word. {hurt:{by,dmg,hp,armour,kind,head,dead}}: the same flash as damage(), the health it says
// (less what this page lost meanwhile on its own: a fall, traffic), and its death. {health:{on,hp}}: the server keeps
// this player's health from now on, or a heal it did not take.
const sources={shot:'Environment',blow:'Fists',ko:'Fists',blast:'Granaat'}
export function serverHurt(o){
  if(!serverSide()||!o||!Number.isFinite(o.hp)||p.dead>0)return
  const by=Number.isSafeInteger(o.by)?o.by:null,head=o.head===true
  if(o.dmg>0){const from=by!=null&&w.others.find(q=>q.id===by);hurt(from?threatAngle(p,from):NaN,took(head).flash);hurtAt=performance.now()}
  if(Number.isInteger(o.armour))stats.armour=Math.min(stats.armour||0,o.armour)
  if(o.dead!==true){stats.health=Math.max(1,Math.min(o.hp,stats.health-(o.dmg||0)));return}
  stats.health=0
  die(by,sources[o.kind]||'Environment',head,false)
}
onSetup(()=>{
  net.onHurt=serverHurt
  net.onHealth=o=>{
    if(serverSide()&&Number.isFinite(o?.hp)&&!(p.dead>0))stats.health=Math.min(stats.health,o.hp)
  }
})
// Knockouts reported by the fallen player, and bodies left by others.
onEvent(70,(e,by)=>{
  if(e.feed){
    feed(w.name(e.feed.by),w.name(by),e.feed.head===true)
    if(e.feed.fists===true&&e.feed.by===net.id){ko();toast('KO · '+w.name(by))}
    if(e.feed.by===net.id&&!w.game)deed('floored',{by,name:w.name(by)})
  }
})
onEvent(100,e=>{if(e.body)placeBody(e.body)})
onFrame(440,()=>G.rescue?ambulance():seldom)
// B1664: out of a fight health comes back on its own, slowly (health-rules.js regen); not down, not in a minigame.
onFrame(441,dt=>{
  if(w.game||p.dead>0||G.rescue)return
  const had=stats.health
  stats.health=regained(stats.health,performance.now()-hurtAt,Math.min(dt,.5)*(w.perk?.('regen')??1)) // B2011: Salme supp
  if(stats.health===had)return seldom // hurt lately, or as well as it gets on its own
})
onFrame(450,()=>G.bodies.length?tidyBodies():seldom)
