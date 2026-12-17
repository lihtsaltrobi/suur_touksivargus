// B794: fists in the city: punches, kicks, guard and strikes from others.
import {crimes} from './chase.js'
import {toast} from './hud.js'
import {moves,reach,guarded,strikeDamage,dodgeSlack,dodge,dodgeTurn,doubleTap,evading,parry,parryTimer} from './fists.js'
import {T,sign,dispose} from './art.js'
import * as sound from './sound.js'
import {G,onFrame,onKey,onEvent,p,w,net,town,ui,copter,onSetup,distance,down,cover,deed,scene,testApi} from './game.js'
import {shoot,gun} from './weapons-play.js'
import {hitOfficer,offend} from './police-play.js'
import {damage} from './wounds.js'
import {landed} from './hitfx.js'
const {keys,reactions}=G

// B794: fists in the city. A strike shows at once, lands after its wind-up,
// and the server judges hits on players from its own copy of the positions.
let lastStrike=-1e9,lastHand=0,pending=null,reel=-1e9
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
  if(now<reel)return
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
    offend(crimes.assault);sound.thud(moves[kind].strength*1.5);landed(officer.position);hitOfficer(officer,true)
    if(kind==='kick'&&G.officers.includes(officer))hitOfficer(officer,true)
    return
  }
  const walker=close([...town.tiles.values()].flatMap(t=>t.walkers).filter(o=>!reactions.has(o.id)&&reach(p,o.actor.position,kind)).map(o=>({id:o.id,x:o.actor.position.x,y:o.actor.position.y,z:o.actor.position.z})))
  if(walker){offend(crimes.assault);deed('npc');net.send({pos:p,strike:{id:walker.id,k:kind,x:walker.x,y:walker.y,z:walker.z}})}
}
export function fight(){
  if(pending&&G.elapsed>=pending.at){land(pending.kind);pending=null}
  if(w.game||p.ride||p.seat)pending=null
  const k=p.act?.k,show=moves[k]?.show??{dodge:dodge.show,stagger:parry.stagger}[k]
  if(show&&net.now()-p.act.t<show)return
  p.act=guarding()?{k:'block'}:undefined
}
onSetup(()=>{
  net.onStrike=s=>{
    if(w.game||!moves[s.k]||net.now()-s.at>1000)return
    if(distance(s)<40)sound.thud(moves[s.k].strength*1.5)
    if(s.by===net.id)landed({id:s.id})
    if(s.id!==net.id||p.chill||cover.on||p.ride||down()||G.rescue)return
    // A quick step, a step back during the wind-up, or a turn of the attacker is a dodge.
    if(evading(p.act,net.now())||!reach(s,p,s.k,dodgeSlack)){toast('Dodged');return net.emit({dodged:s.by})}
    // B907: a guard raised just in time parries: no damage, the attacker reels.
    if(guarding()&&guarded({...p,act:{k:'block'}},s)&&parrying.take(net.now())){
      deflect(net.id,s.by);return net.emit({parry:{to:s.by,k:s.k}})
    }
    const blocked=guarded(p,s)
    if(blocked)toast('Blocked')
    G.push={angle:s.a,at:s.at,duration:.25,distance:moves[s.k].push*(blocked?.4:1),used:0}
    damage(strikeDamage(s.k,blocked),s.by,'Fists')
  }
})
onEvent(80,(e,by)=>{
  if(e.dodged===net.id)toast(w.name(by)+' dodged')
  if(e.parry&&Number.isSafeInteger(e.parry.to)){
    deflect(by,e.parry.to)
    if(e.parry.to!==net.id)return
    reel=net.now()+parry.stagger;pending=null
    p.act={k:'stagger',t:Math.round(net.now())};net.update()
  }
})
// B907: every Z press arms a short parry window, unless it came too soon after the last.
const parrying=parryTimer(),parries=[],flashes=[]
onKey(175,e=>{if(e.code==='KeyZ')parrying.raise(net.now())})
const spot=id=>{const o=G.actors.get(id===net.id?'me':id);return o&&{x:o.position.x,y:o.position.y,z:o.position.z}}
// A bright half ring between the two fighters and TÕRJE! over the defender, seen by everyone near.
function deflect(id,by){
  parries.push({id,by,at:net.now()})
  const at=spot(id),from=spot(by)
  if(!at)return
  sound.clang(distance(at))
  if(id===net.id)toast('TÕRJE!')
  const g=new T.Group(),a=from?Math.atan2(from.x-at.x,from.z-at.z):0
  g.position.set(at.x+Math.sin(a)*.45,at.y+1.45,at.z+Math.cos(a)*.45);g.rotation.y=a
  const ring=new T.Mesh(new T.TorusGeometry(.55,.08,6,20,Math.PI),new T.MeshBasicMaterial({color:0xffe14a,transparent:true,depthWrite:false}))
  ring.rotation.z=-Math.PI/2;g.add(ring)
  const glow=new T.Mesh(new T.CircleGeometry(.42,20),new T.MeshBasicMaterial({color:0xfff6c8,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide}))
  g.add(glow);ring.userData.own=glow.userData.own=true
  const label=sign(g,'TÕRJE!',0,.85,0,1.5,.42,'#ffd21f','#1a1a2a',true)
  label.material.depthTest=false;label.renderOrder=10
  scene.add(g);flashes.push({g,born:G.elapsed})
}
onFrame(215,()=>{
  for(let i=flashes.length;i--;){
    // Full strength for a moment, then it grows and fades out.
    const f=flashes[i],age=G.elapsed-f.born,fade=Math.min(1,Math.max(0,(1-age)/.6))
    f.g.scale.setScalar(1+Math.max(0,age-.3)*.8)
    f.g.traverse(o=>{if(o.material)o.material.opacity=o.isSprite?Math.min(1,fade*2):fade*(o.geometry?.type==='CircleGeometry'?.6:1)})
    if(age>1){dispose(f.g);flashes.splice(i,1)}
  }
})
// B907: a small round buckler on the left forearm while in guard, only for show.
const steel=new T.MeshStandardMaterial({color:0x9aa4ad,metalness:.6,roughness:.35,flatShading:true})
const rim=new T.MeshStandardMaterial({color:0x6b4a2b,roughness:.8,flatShading:true})
export function buckler(body,on){
  const j=body?.userData.joints
  if(!j?.forearms?.[0]||!on&&!j.buckler)return
  if(!j.buckler){
    const s=j.buckler=new T.Group()
    const disc=new T.Mesh(new T.CylinderGeometry(.2,.2,.035,18),rim)
    const boss=new T.Mesh(new T.SphereGeometry(.07,10,6,0,Math.PI*2,0,Math.PI/2),steel)
    disc.rotation.x=boss.rotation.x=Math.PI/2;boss.position.z=.018
    s.add(disc,boss);s.position.set(-.06,-.14,.11);j.forearms[0].add(s)
  }
  j.buckler.visible=on
}
testApi({parry:{list:parries,get reel(){return reel},spec:parry}})
onKey(160,e=>{
  if((e.code==='KeyB'||e.code==='Digit0')&&!w.game){
    w.fists=e.code==='Digit0'||!w.fists;G.aimHeld=G.fireHeld=false
    toast(w.fists?'Fists · click punch · right click or K kick · hold Z guard':gun().name)
  }
})
onKey(170,e=>{if(e.code==='KeyK'&&w.fists)blow('kick')})
onKey(180,e=>{if(w.fists&&!w.game&&!p.ride)evade(e.code)})
onFrame(210,()=>fight())
