// B794: hand-to-hand fighting, shared by the game and the server relay.
// Distances are in metres, times in milliseconds of the shared server clock.
export const moves={
  // arc is the half-angle in front of the attacker that a strike can land in.
  punch:{range:1.6,arc:.8,damage:12,windup:110,cooldown:320,show:420,push:.25,strength:2},
  kick:{range:2.1,arc:.6,damage:22,windup:290,cooldown:750,show:780,push:.7,strength:4},
  // B881: Tuulerattalöök, a spinning kick with a long wind-up. Hard, but a full bar takes four.
  spin:{range:2.3,arc:1.1,damage:30,windup:400,cooldown:600,show:950,push:1.6,strength:6}
}
// B881: need landed punches or kicks charge the special; using it empties the meter.
// A guard that takes it breaks for broken ms.
export const special={kind:'spin',need:3,broken:1200}
// A guard takes most of a strike from the front and slows the fighter down.
export const guard={share:.3,speed:.45,arc:1.75}
// How far the target may have stepped away since the server judged the strike
// (a step back is a dodge) and how much lag the server forgives the attacker.
export const dodgeSlack=.45,lagSlack=.6
// B852: a double tap of A, D or S is a quick step to the left, right or back.
// No strike lands during the first safe milliseconds, then it needs a breather.
export const dodge={safe:340,show:380,cooldown:900,step:1.5,tap:280}
const turns={KeyA:Math.PI/2,KeyD:-Math.PI/2,KeyS:Math.PI}
export const dodgeTurn=code=>turns[code]
// Tells the second of two quick taps of the same key. now in milliseconds.
export function doubleTap(){
  let code='',at=-Infinity
  return (next,now)=>{
    const again=next===code&&now-at<dodge.tap
    code=again?'':next;at=now
    return again
  }
}
export const evading=(act,now)=>act?.k==='dodge'&&now-act.t>=0&&now-act.t<dodge.safe
// B907: a guard raised just before a blow lands parries it: no damage, and the
// attacker reels and cannot strike for a moment. Raising the guard again within
// the cooldown disarms it, so mashing the key never parries.
export const parry={window:200,cooldown:900,stagger:600,after:1500}
export function parryTimer(){
  let armed=-Infinity,last=-Infinity
  return {
    raise(now){armed=now-last>=parry.cooldown?now:-Infinity;last=now},
    // Whether a blow landing now is parried; one raise parries one blow.
    take(now){const ok=now-armed>=0&&now-armed<=parry.window;if(ok)armed=-Infinity;return ok}
  }
}
const kinds=['punch','kick','spin','block','dodge','stagger']

// Whether a strike from the attacker (x,y,z, facing a) lands on the target.
export function reach(from,to,kind,slack=0){
  const m=moves[kind]
  if(!m||![from.x,from.y,from.z,from.a,to.x,to.y,to.z].every(Number.isFinite))return false
  const u=to.x-from.x,v=to.z-from.z,d=Math.hypot(u,v)
  if(d>m.range+slack||Math.abs(to.y-from.y)>1.2)return false
  // Standing inside each other: always a hit.
  return d<.35||-(u*Math.sin(from.a)+v*Math.cos(from.a))/d>=Math.cos(m.arc)
}
// A guard only covers strikes from the front.
export function guarded(victim,from){
  if(victim.act?.k!=='block')return false
  const u=from.x-victim.x,v=from.z-victim.z,d=Math.hypot(u,v)
  return d<.01||-(u*Math.sin(victim.a)+v*Math.cos(victim.a))/d>=Math.cos(guard.arc)
}
export function strikeDamage(kind,blocked){
  const m=moves[kind]
  return m?Math.round(blocked?m.damage*guard.share:m.damage):0
}
// The act field of a player snapshot: a recent punch or kick, or a guard.
export function validAct(act,now){
  if(!act||typeof act!=='object'||!kinds.includes(act.k))return undefined
  if(act.k==='block')return {k:'block'}
  if(!Number.isFinite(act.t)||Math.abs(now-act.t)>=2000)return undefined
  if(act.k==='dodge')return [-1,0,1].includes(act.d)?{k:'dodge',t:Math.round(act.t),d:act.d}:undefined
  return {k:act.k,t:Math.round(act.t)}
}
// The server's ruling on a strike. last is when this socket last struck.
export function judge(attacker,target,kind,now,last){
  const m=moves[kind]
  if(!m||!attacker||!target||attacker.ride||target.ride||attacker.room!==target.room||attacker.room!=='city')return 'invalid'
  if(now-(attacker.fall||0)<1650||now-(target.fall||0)<1650||target.health===0)return 'down'
  if(now-last<m.cooldown*.85)return 'cooldown'
  return reach(attacker,target,kind,lagSlack)?'hit':'miss'
}
// B881: the ruling on a special. An empty meter is refused; a calm or protected
// target is never hurt, so a hit on one is a whiff ('shielded').
export function judgeSpecial(attacker,target,now,last,meter){
  if(!(meter>=special.need))return 'empty'
  const ruling=judge(attacker,target,special.kind,now,last)
  return ruling==='hit'&&(target.chill||target.safe>now)?'shielded':ruling
}
// The meter after a ruling: a landed normal blow adds one, any used special empties it.
export const charge=(meter,kind,ruling)=>kind===special.kind?(ruling==='empty'||ruling==='cooldown'?meter:0):
  ruling==='hit'&&moves[kind]?Math.min(special.need,meter+1):meter

const ease=(f)=>f<0?0:f>1?1:f*f*(3-2*f)
// Out and back: 0 at the start, 1 from peak to hold, 0 again at the end.
const swing=(age,peak,hold,end)=>age<peak?ease(age/peak):age<hold?1:ease(1-(age-hold)/(end-hold))
// B854: the guard. Upper arms forward and in, elbows bent, so both fists sit
// just in front of the chin (checked against art.js proportions in the test).
export const guardPose={x:1.35,y:.35,z:.3,bend:1.55}
// Arm i (0 left, 1 right) from the guard (f=0) to a straight jab (f=1).
function raise(arm,fore,i,f=0){
  const side=i?1:-1,g=guardPose
  arm.rotation.set(g.x+.2*f,side*g.y*(1-f),-side*(g.z-.25*f))
  if(fore)fore.rotation.set(g.bend*(1-f),0,0)
}
// Poses the joints of an art.js person after its walk animation. age in seconds.
export function fightPose(joints,act,age){
  if(!joints||!act)return false
  const {body,legs,shins,arms,forearms=[]}=joints
  if(act.k==='block'){
    arms.forEach((arm,i)=>raise(arm,forearms[i],i))
    body.rotation.x=-.07
    return true
  }
  if(act.k==='dodge'){
    // Duck and lean into the step with the guard up: d is -1 left, 1 right, 0 back.
    if(!(age>=0)||age>dodge.show/1000)return false
    const f=swing(age,.07,.2,dodge.show/1000)
    arms.forEach((arm,i)=>raise(arm,forearms[i],i))
    body.rotation.z=-act.d*.5*f
    body.rotation.x=act.d?-.16*f:.34*f
    legs.forEach((leg,i)=>{leg.rotation.x=(i?.5:-.2)*f;leg.rotation.z=act.d*(i?.22:.1)*f;shins[i].rotation.x=-.7*f})
    return true
  }
  const m=moves[act.k]
  if(!m||!(age>=0)||age>m.show/1000)return false
  if(act.k==='punch'){
    // Jabs alternate hands by the parity of the timestamp and start and end in the guard.
    const i=act.t%2?1:0,f=swing(age,m.windup/1000,.2,m.show/1000)
    raise(arms[i],forearms[i],i,f)
    raise(arms[1-i],forearms[1-i],1-i)
    body.rotation.y=(i?1:-1)*.38*f
    return true
  }
  if(act.k==='spin'){
    // B881: coil low with the arms wide for the wind-up, then a full turn with the right leg out.
    const w=m.windup/1000,coil=swing(age,w*.8,w,w+.12),turn=age<w?0:ease((age-w)/.38),out=age<w?0:swing(age-w,.08,.36,m.show/1000-w)
    body.rotation.y=-.9*coil+Math.PI*2*turn
    body.rotation.x=.12*coil-.18*out
    arms.forEach((arm,i)=>{arm.rotation.set(.35*coil,0,(i?1:-1)*(.5+.9*Math.max(coil,out)));if(forearms[i])forearms[i].rotation.set(.5*coil,0,0)})
    legs[0].rotation.x=-.25*coil;shins[0].rotation.x=-.6*coil
    legs[1].rotation.x=.4*coil+.5*out;legs[1].rotation.z=1.25*out;shins[1].rotation.x=-.9*coil*(1-out)
    return true
  }
  if(act.k==='stagger'){
    // Knocked back off the guard: arms flung wide, leaning back, one foot back.
    if(!(age>=0)||age>parry.stagger/1000)return false
    const f=swing(age,.06,.3,parry.stagger/1000)
    arms.forEach((arm,i)=>{arm.rotation.set(-.5*f,0,(i?1:-1)*1.1*f);if(forearms[i])forearms[i].rotation.set(.6*f,0,0)})
    body.rotation.x=-.3*f;legs[1].rotation.x=-.45*f;shins[1].rotation.x=-.3*f
    return true
  }
  // A front kick: chamber the knee, snap the shin out, pull back.
  const f=swing(age,m.windup/1000,.48,m.show/1000),snap=age<m.windup/1000?0:swing(age-m.windup/1000,.08,.16,.36)
  legs[1].rotation.x=1.35*f;shins[1].rotation.x=-1.5*f*(1-snap)
  body.rotation.x=.08*f
  arms.forEach((arm,i)=>raise(arm,forearms[i],i))
  return true
}
