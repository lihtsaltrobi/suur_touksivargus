// B794: fists in the city: punches, kicks, guard and strikes from others.
import {crimes} from './chase.js'
import {toast} from './hud.js'
import {moves,reach,guarded,strikeDamage,dodgeSlack,dodge,dodgeTurn,doubleTap,evading} from './fists.js'
import * as sound from './sound.js'
import {G,onFrame,onKey,onEvent,p,w,net,town,ui,copter,onSetup,distance,down,cover,deed} from './game.js'
import {shoot,gun} from './weapons-play.js'
import {hitOfficer,offend} from './police-play.js'
import {damage} from './wounds.js'
const {keys,reactions}=G

// B794: fists in the city. A strike shows at once, lands after its wind-up,
// and the server judges hits on players from its own copy of the positions.
let lastStrike=-1e9,lastHand=0,pending=null
export const guarding=()=>!w.game&&!p.ride&&!p.seat&&!p.carry&&!ui.modal&&keys.has('KeyZ')&&!down()&&!G.rescue&&!copter.flying
export function attack(){
  if(copter.flying)return copter.drop()
  if(w.fists&&!w.game)blow('punch')
  else shoot()
}
export function blow(kind){
  if(ui.modal||down()||G.rescue||p.ride||p.seat||p.carry||w.game||pending)return
  if(p.chill)return toast('Rahulik režiim · P')
  const m=moves[kind],now=net.now()
  if(now-lastStrike<m.cooldown||evading(p.act,now))return
  let t=Math.round(now)
  if(kind==='punch'&&t%2===lastHand)t++
  if(kind==='punch')lastHand=t%2
  lastStrike=now;p.act={k:kind,t};pending={kind,at:G.elapsed+m.windup/1000}
  net.update()
}
// B852: A, D or S tapped twice with fists up steps out of the way of a blow.
const tapped=doubleTap()
let lastDodge=-1e9
export function evade(code){
  const turn=dodgeTurn(code),now=net.now()
  if(turn===undefined||!tapped(code,now))return
  if(!G.grounded||p.swimming||p.seat||p.carry||p.chill||G.rescue||pending||G.push||now-lastDodge<dodge.cooldown)return
  lastDodge=now;p.act={k:'dodge',t:Math.round(now),d:code==='KeyA'?-1:code==='KeyD'?1:0}
  G.push={angle:p.a+turn,at:now,duration:.24,distance:dodge.step,used:0}
  net.update()
}
export function land(kind){
  if(down()||G.rescue||p.ride||w.game)return
  const close=list=>list.sort((a,b)=>distance(a)-distance(b))[0]
  const fighter=close(w.others.filter(q=>!q.ride&&!q.chill&&!(q.fall&&net.now()-q.fall<1650)&&reach(p,q,kind)))
  if(fighter){offend(crimes.assault);return net.send({pos:p,strike:{id:fighter.id,k:kind}})}
  const officer=G.officers.filter(o=>reach(p,o.position,kind)).sort((a,b)=>distance(a.position)-distance(b.position))[0]
  if(officer){
    offend(crimes.assault);sound.thud(moves[kind].strength*1.5);hitOfficer(officer,true)
    if(kind==='kick'&&G.officers.includes(officer))hitOfficer(officer,true)
    return
  }
  const walker=close([...town.tiles.values()].flatMap(t=>t.walkers).filter(o=>!reactions.has(o.id)&&reach(p,o.actor.position,kind)).map(o=>({id:o.id,x:o.actor.position.x,y:o.actor.position.y,z:o.actor.position.z})))
  if(walker){offend(crimes.assault);deed('npc');net.send({pos:p,strike:{id:walker.id,k:kind,x:walker.x,y:walker.y,z:walker.z}})}
}
export function fight(){
  if(pending&&G.elapsed>=pending.at){land(pending.kind);pending=null}
  if(w.game||p.ride||p.seat)pending=null
  const k=p.act?.k
  if((moves[k]||k==='dodge')&&net.now()-p.act.t<(moves[k]||dodge).show)return
  p.act=guarding()?{k:'block'}:undefined
}
onSetup(()=>{
  net.onStrike=s=>{
    if(w.game||!moves[s.k]||net.now()-s.at>1000)return
    if(distance(s)<40)sound.thud(moves[s.k].strength*1.5)
    if(s.id!==net.id||p.chill||cover.on||p.ride||down()||G.rescue)return
    // A quick step, a step back during the wind-up, or a turn of the attacker is a dodge.
    if(evading(p.act,net.now())||!reach(s,p,s.k,dodgeSlack)){toast('Dodged');return net.emit({dodged:s.by})}
    const blocked=guarded(p,s)
    if(blocked)toast('Blocked')
    G.push={angle:s.a,at:s.at,duration:.25,distance:moves[s.k].push*(blocked?.4:1),used:0}
    damage(strikeDamage(s.k,blocked),s.by,'Fists')
  }
})
onEvent(80,(e,by)=>{if(e.dodged===net.id)toast(w.name(by)+' dodged')})
onKey(160,e=>{
  if((e.code==='KeyB'||e.code==='Digit0')&&!w.game){
    w.fists=e.code==='Digit0'||!w.fists;G.aimHeld=G.fireHeld=false
    toast(w.fists?'Fists · click punch · right click or K kick · hold Z guard':gun().name)
  }
})
onKey(170,e=>{if(e.code==='KeyK'&&w.fists)blow('kick')})
onKey(180,e=>{if(w.fists&&!w.game&&!p.ride)evade(e.code)})
onFrame(210,()=>fight())
