// B794: fists in the city: punches, kicks, guard and strikes from others.
import {struck} from './hit-react.js'
import {startle} from './startle.js'
import {remember} from './grudge.js'
import {crimes} from './chase.js'
import {toast,ko} from './hud.js'
import {moves,reach,guarded,strikeDamage,dodgeSlack,dodge,dodgeTurn,doubleTap,evading,parry,parryTimer,special,knock,knocked,aimAt} from './fists.js'
import {splat} from './blood.js'
import {canFeint,guardFeint} from './feint-rules.js'
import {kept,stale} from './chain-rules.js'
import {T,sign,dispose} from './art.js'
import * as sound from './sound.js'
import {G,onFrame,onKey,onEvent,p,w,net,town,ui,copter,onSetup,distance,down,cover,deed,scene,testApi,stats,seldom,everybody} from './game.js'
import {shoot,gun} from './weapons-play.js'
import {hitOfficer,offend} from './police-play.js'
import {damage,serverSide} from './wounds.js'
import {landed,fxLevel} from './hitfx.js'
import {bash} from './blows.js'
import {standing,grown} from './local-npcs.js'
import {kinds as cuffKinds} from './cuffs-rules.js' // B1666
const {keys,reactions}=G

// B794: fists in the city. A strike shows at once, lands after its wind-up,
// and the server judges hits on players from its own copy of the positions.
let lastStrike=-1e9,lastHand=0,pending=null,reel=-1e9
// B881: the special's meter as the server last told it, and when a broken guard comes back.
let meter=0,broken=-1e9
// B869: the Nokauthaak chance after this player's own parry: {on: the parried id, until}.
let counter=null,refused=0
const countering=()=>counter&&net.now()<=counter.until
export const guarding=()=>!w.game&&!G.fence&&!p.ride&&!p.seat&&!p.carry&&!ui.modal&&keys.has('KeyZ')&&net.now()>=broken&&!down()&&!G.rescue&&!copter.flying
export function attack(){
  if(copter.flying)return copter.drop()
  if(w.fists&&!w.game)blow(countering()?knock.kind:'punch')
  else shoot()
}
export function blow(kind){
  if(ui.modal||down()||G.rescue||p.ride||p.seat||p.carry||w.game||pending)return
  if(p.chill)return toast('Rahulik režiim · P')
  const m=moves[kind],now=net.now()
  if(now<reel)return
  if(kind===knock.kind&&!countering())return toast('Nokauthaak · ainult kohe pärast tõrjet (Z)')
  if(kind===special.kind&&meter<special.need)return toast('Tuulerattalöök laeb · '+meter+'/'+special.need+' tabamust')
  if(now-lastStrike<m.cooldown||evading(p.act,now)){
    // B1161: pressed a moment early, it waits and goes as soon as it may (chain-rules.js).
    if(kept(kind,m.cooldown-(now-lastStrike),evading(p.act,now)))queued={kind,at:now}
    return
  }
  queued=null
  let t=Math.round(now)
  if(kind==='punch'&&t%2===lastHand)t++
  if(kind==='punch')lastHand=t%2
  lastStrike=now;p.act={k:kind,t};pending={kind,at:G.elapsed+m.windup/1000,guard:guarding()}
  net.update()
}
// B852: A, D or S tapped twice with fists up steps out of the way of a blow.
const tapped=doubleTap()
let lastDodge=-1e9,feints=0,queued=null,chained=0
export function evade(code){
  const turn=dodgeTurn(code),now=net.now()
  if(turn===undefined||!tapped(code,now))return
  if(!G.grounded||p.swimming||p.seat||p.carry||p.chill||G.rescue||pending&&!canFeint(pending,G.elapsed)||G.push||now-lastDodge<dodge.cooldown)return
  // B1091: a blow still winding up is called off by the dodge (feint-rules.js).
  if(pending){pending=null;feints++}
  lastDodge=now;p.act={k:'dodge',t:Math.round(now),d:code==='KeyA'?-1:code==='KeyD'?1:0}
  G.push={angle:p.a+turn,at:now,duration:.24,distance:dodge.step,used:0}
  net.update()
}
export function land(kind){
  if(down()||G.rescue||p.ride||w.game)return
  const close=list=>list.sort((a,b)=>distance(a)-distance(b))[0]
  // B869: the counter goes only at the parried fighter; the server judges reach and guard.
  if(kind===knock.kind){const on=counter?.on;counter=null;if(on!=null){offend(crimes.assault);net.send({pos:p,strike:{id:on,k:kind}})}return}
  // B881: a special still goes for calm players, so everyone sees it whiff on them.
  // B1554: face the person the player was going for, so a blow that was a hair off still lands.
  const near=[...w.others.filter(q=>!q.ride&&!(q.dead>0)),...G.officers.map(o=>o.position),...standing().map(o=>o.actor.position),
    ...[...town.tiles.values()].flatMap(t=>t.walkers).filter(o=>o.actor.visible&&grown(o)).map(o=>o.actor.position)]
  const aim=aimAt(p,near,kind)
  if(aim!=null&&kind!==special.kind)p.a=aim
  const fighter=close(w.others.filter(q=>!q.ride&&!(q.chill&&kind!==special.kind)&&!(q.fall&&net.now()-q.fall<1650)&&!knocked(q,net.now())&&!(q.dead>0)&&reach(p,q,kind)))
  if(fighter){offend(crimes.assault);splat(fighter,p.a);return net.send({pos:p,strike:{id:fighter.id,k:kind}})}
  const officer=G.officers.filter(o=>reach(p,o.position,kind)).sort((a,b)=>distance(a.position)-distance(b.position))[0]
  if(officer){
    offend(crimes.assault);sound.thud(moves[kind].strength*1.5);landed(officer.position);splat(officer.position,p.a);hitOfficer(officer,true,null,1,null,p)
    if(kind!=='punch'&&G.officers.includes(officer))hitOfficer(officer,true,null,1,null,p)
  }else{
    // B1504: a shady type of shady.js takes the blow like a passer-by.
    const local=standing().filter(o=>reach(p,o.actor.position,kind)).sort((a,b)=>distance(a.actor.position)-distance(b.actor.position))[0]
    // B1521: holding a shoplifter (lawful) is no assault.
    if(local){if(!local.lawful)offend(crimes.assault);sound.thud(moves[kind].strength*1.5);landed(local.actor.position);splat(local.actor.position,p.a);local.hit('blow',p);return}
    // B1554: a passer-by still reeling from the last blow can be hit again.
    const walker=close([...town.tiles.values()].flatMap(t=>t.walkers).filter(o=>o.actor.visible&&grown(o)&&reach(p,o.actor.position,kind)).map(o=>({id:o.id,x:o.actor.position.x,y:o.actor.position.y,z:o.actor.position.z})))
    if(walker){offend(crimes.assault);deed('npc');splat(walker,p.a);remember(walker.id,'hit');return net.send({pos:p,strike:{id:walker.id,k:kind,x:walker.x,y:walker.y,z:walker.z}})}
    bash(kind) // B1398
  }
  // B881: a special that met no player or passer-by is still used up on the server.
  if(kind===special.kind)net.send({pos:p,strike:{id:-1,k:kind}})
}
export function fight(){
  // B1091: the guard pressed during a wind-up calls the blow off (feint-rules.js).
  if(guardFeint(pending,G.elapsed,guarding())){pending=null;feints++;p.act={k:'block'};net.update();return}
  // B1161: the blow kept from a press a moment early goes the moment it may.
  if(queued){
    const n=net.now()
    if(stale(queued,n)||w.game||p.ride||p.seat)queued=null
    else if(!pending&&n-lastStrike>=moves[queued.kind].cooldown&&!evading(p.act,n)){const k=queued.kind;queued=null;chained++;blow(k)}
  }
  if(pending&&G.elapsed>=pending.at){land(pending.kind);pending=null}
  if(w.game||p.ride||p.seat)pending=null
  const k=p.act?.k,show=moves[k]?.show??{dodge:dodge.show,stagger:parry.stagger}[k]
  if(show&&net.now()-p.act.t<show)return
  if(cuffKinds.includes(k)||k==='up')return // B2124: record.js ends that; B1666: pinned or hogtied by the police, cuffs.js ends it
  p.act=guarding()?{k:'block'}:undefined
}
onSetup(()=>{
  net.onSpecial=v=>{
    const was=meter;meter=Math.max(0,Math.min(special.need,v.meter|0))
    if(v.error)toast('Tuulerattalöök pole laetud · '+meter+'/'+special.need)
    else if(meter>was)toast(meter<special.need?'Tuulerattalöök '+meter+'/'+special.need:'Tuulerattalöök valmis · 9')
  }
  net.onKnock=()=>{counter=null;refused++;toast('Nokauthaak · ainult kohe pärast tõrjet (Z)')}
  net.onStrike=s=>{
    if(w.game||!moves[s.k]||net.now()-s.at>1000)return
    if(s.k===knock.kind)return counterBlow(s)
    const spin=s.k===special.kind
    // B881: a calm or protected player is never hurt: everyone sees the special whiff on them.
    if(s.shield){strikes.push({...s,seen:net.now()});return pop(s.id,'kaitstud',false)}
    if(distance(s)<40)sound.thud(moves[s.k].strength*1.5)
    if(spin){strikes.push({...s,seen:net.now()});pop(s.id,'TUULERATAS!',true)}
    if(s.by===net.id)landed({id:s.id})
    struck(s) // B1169: the body gives with the blow, on every client
    startle(s.x,s.z,'fight') // B1180: passers-by stop and watch
    if(s.id!==net.id||p.chill||cover.on||p.ride||down()||G.rescue)return
    // B1627: with the server keeping health it holds the blow for this answer (with where this player stands now) and
    // then sends its damage as {hurt} (wounds.js serverHurt).
    const ward=how=>{if(serverSide())net.send({pos:p,ward:{by:s.by,k:'blow',how}})}
    // A quick step, a step back during the wind-up, or a turn of the attacker is a dodge.
    if(evading(p.act,net.now())||!reach(s,p,s.k,dodgeSlack)){toast('Dodged');ward('dodged');return net.emit({dodged:s.by})}
    // B907: a guard raised just in time parries: no damage, the attacker reels.
    if(guarding()&&guarded({...p,act:{k:'block'}},s)&&parrying.take(net.now())){
      deflect(net.id,s.by);ward('parry');return net.emit({parry:{to:s.by,k:s.k}})
    }
    const blocked=guarded(p,s)
    if(blocked&&spin){broken=net.now()+special.broken;toast('Kaitse murdus!')}
    else if(blocked)toast('Blocked')
    G.push={angle:s.a,at:s.at,duration:.25,distance:moves[s.k].push*(blocked?.4:1),used:0}
    if(serverSide())return ward('took')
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
  sound.clang(distance(at),at)
  if(id===net.id){counter={on:by,until:net.now()+knock.window};toast('TÕRJE! · klõpsa kohe: Nokauthaak')}
  const g=new T.Group(),a=from?Math.atan2(from.x-at.x,from.z-at.z):0
  g.position.set(at.x+Math.sin(a)*.45,at.y+1.45,at.z+Math.cos(a)*.45);g.rotation.y=a
  const ring=new T.Mesh(new T.TorusGeometry(.55,.08,6,20,Math.PI),new T.MeshBasicMaterial({color:0xffe14a,transparent:true,depthWrite:false}))
  ring.rotation.z=-Math.PI/2;g.add(ring)
  const glow=new T.Mesh(new T.CircleGeometry(.42,20),new T.MeshBasicMaterial({color:0xfff6c8,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide}))
  g.add(glow);ring.userData.own=glow.userData.own=true
  const label=sign(g,'TÕRJE!',0,.85,0,1.5,.42,'#ffd21f','#1a1a2a',true)
  label.material.depthTest=false;label.renderOrder=10
  scene.add(g);flashes.push({g,born:G.elapsed});flashing()
}
const flashing=onFrame(215,()=>{
  if(!flashes.length)return seldom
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
testApi({feint:{get count(){return feints},get pending(){return pending},evade}})
testApi({chain:{get queued(){return queued},get chained(){return chained},get last(){return lastStrike}}})
onKey(160,e=>{
  // B1910: 0 swaps fists and the gun (B is the binoculars now, binocular in boats.js).
  if(e.code==='Digit0'&&!w.game){
    w.fists=!w.fists||!stats.owned.length;G.aimHeld=G.fireHeld=false
    toast(w.fists?'Fists · click punch · right click or K kick · hold Z guard · 9 Tuulerattalöök · click right after a parry: Nokauthaak':gun().name)
  }
})
onKey(170,e=>{if(e.code==='KeyK'&&w.fists)blow('kick');if(e.code==='Digit9'&&w.fists&&!w.game)blow(special.kind)})
onKey(180,e=>{if(w.fists&&!w.game&&!p.ride)evade(e.code)})
onFrame(210,()=>fight())

// B881: Tuulerattalöök. A wind swirl round every fighter winding it up (from the snapshot
// act, so all see the same move), and a word over the one it reached. The impact ring
// follows this viewer's hit effect setting; the word and the swirl are the move itself.
const strikes=[],swirls=new Map(),pops=[]
const air=new T.MeshBasicMaterial({color:0x4fd2ff,transparent:true,depthWrite:false,side:T.DoubleSide})
function swirl(){
  const g=new T.Group()
  for(let i=0;i<3;i++){
    const r=new T.Mesh(new T.TorusGeometry(.75+i*.18,.06,4,28,Math.PI*1.2),air.clone())
    r.rotation.x=Math.PI/2;r.position.y=.55+i*.32;r.userData.own=true;g.add(r)
  }
  return g
}
function pop(id,text,hit){
  const at=spot(id)
  if(!at)return
  const g=new T.Group();g.position.set(at.x,at.y,at.z)
  if(hit&&fxLevel()!=='off'){
    const ring=new T.Mesh(new T.RingGeometry(.3,.5,28),new T.MeshBasicMaterial({color:0x7fe9ff,transparent:true,depthWrite:false,side:T.DoubleSide}))
    ring.rotation.x=-Math.PI/2;ring.position.y=.9;ring.userData.own=true;g.add(ring)
  }
  const label=sign(g,text,0,2.35,0,hit?1.9:1.3,.4,hit?'#7fe9ff':'#e6f7ff','#10233a',true)
  label.material.depthTest=false;label.renderOrder=10
  scene.add(g);pops.push({g,born:G.elapsed,big:fxLevel()==='strong'})
}
const live=new Set()
onFrame(217,()=>{
  const now=net.now();live.clear()
  for(const q of everybody()){
    const age=now-(q.act?.t??0)
    if(q.act?.k!==special.kind||q.ride||age<0||age>moves.spin.show)continue
    const id=q===p?'me':q.id,o=G.actors.get(id)
    if(!o)continue
    live.add(id)
    let s=swirls.get(id)
    if(!s){s=swirl();swirls.set(id,s);o.add(s)}
    // Spins up and tightens through the wind-up, flares wide with the kick, then fades.
    const f=age/moves.spin.windup,out=Math.max(0,(age-moves.spin.windup)/(moves.spin.show-moves.spin.windup))
    s.rotation.y=-(age/1000)*(f<1?6+10*f:22)
    s.scale.setScalar(f<1?1.2-.45*f:.75+1.1*Math.min(1,out*3))
    s.children.forEach((r,i)=>{r.material.opacity=(f<1?.25+.45*f:.85*(1-out))*(1-i*.15);r.material.color.setHex(f<1?0x4fd2ff:0xe8fbff)})
  }
  for(const [id,s] of swirls)if(!live.has(id)){s.removeFromParent();dispose(s);swirls.delete(id)}
  for(let i=pops.length;i--;){
    const f=pops[i],age=G.elapsed-f.born,fade=Math.min(1,Math.max(0,(1.1-age)/.5))
    f.g.traverse(o=>{
      if(o.material)o.material.opacity=o.isSprite?fade:fade*.8
      if(o.geometry?.type==='RingGeometry')o.scale.setScalar(1+age*(f.big?9:5))
    })
    if(age>1.1){dispose(f.g);pops.splice(i,1)}
  }
  if(strikes.length>20)strikes.splice(0,strikes.length-20)
})
testApi({special:{get meter(){return meter},get broken(){return broken},strikes,get swirls(){return swirls.size},spec:special,blow}})

// B869: Nokauthaak as the server ruled it, the same for everyone. A clean one knocks the
// target out: it falls and lies for knock.down ms (down() and sync.js read p.ko / q.ko),
// then gets up with little health; no hospital and no money lost.
function counterBlow(s){
  strikes.push({...s,seen:net.now()})
  if(s.shield)return pop(s.id,'kaitstud',false)
  if(s.dodged){if(s.id===net.id)toast('Dodged');return pop(s.id,'mööda',false)}
  if(distance(s)<40)sound.thud(moves.upper.strength*1.5)
  if(s.blocked){
    pop(s.id,'BLOKK',false)
    if(s.id!==net.id||p.chill)return
    broken=net.now()+special.broken;toast('Kaitse murdus!')
    G.push={angle:s.a,at:s.at,duration:.25,distance:moves.upper.push*.4,used:0}
    if(serverSide())return // B1627: the server sends the guarded uppercut's damage as {hurt}
    return damage(strikeDamage(s.k,true),s.by,'Fists')
  }
  if(!s.ko)return
  if(s.by===net.id){landed({id:s.id});ko();toast('NOKAUT · '+w.name(s.id))}
  if(s.id!==net.id)return
  p.ko=p.fall=s.at;p.fallAngle=s.a;pending=null;p.act=undefined;G.vy=0
  G.push={angle:s.a,at:s.at,duration:.3,distance:moves.upper.push,used:0}
  if(!serverSide())stats.health=Math.max(1,Math.min(stats.health,knock.health)) // B1627: else the server's {hurt} says it
  // The fight is over: the B878 protection covers lying down and getting up.
  cover.start()
  ko();toast('NOKAUT · '+w.name(s.by)+' · tõused kohe');net.update()
}
// Stars circling over everyone knocked out and NOKAUT! above them, from the snapshot ko time.
const dazed=new Map(),star=new T.MeshBasicMaterial({color:0xffe14a}),gem=new T.OctahedronGeometry(.09)
function stars(){
  const g=new T.Group(),ring=new T.Group();ring.name='ring';g.add(ring)
  for(let i=0;i<5;i++){
    const s=new T.Mesh(gem,star),a=i/5*Math.PI*2
    s.position.set(Math.sin(a)*.42,Math.sin(a*2)*.05,Math.cos(a)*.42);ring.add(s)
  }
  ring.position.y=.55
  const label=sign(g,'NOKAUT!',0,1.75,0,2,.48,'#ff3b30','#fff3c4',true)
  label.material.depthTest=false;label.renderOrder=10
  scene.add(g);return g
}
onFrame(218,()=>{
  const now=net.now();live.clear()
  for(const q of everybody()){
    const id=q===p?'me':q.id,o=G.actors.get(id)
    if(!o||!knocked(q,now)||q.ride)continue
    live.add(id)
    let g=dazed.get(id)
    if(!g)dazed.set(id,g=stars())
    g.position.copy(o.position)
    g.getObjectByName('ring').rotation.y=now/250
  }
  for(const [id,g] of dazed)if(!live.has(id)){dispose(g);dazed.delete(id)}
})
testApi({knock:{get counter(){return counter},get refused(){return refused},get dazed(){return [...dazed.keys()]},spec:knock,blow,strikes}})
