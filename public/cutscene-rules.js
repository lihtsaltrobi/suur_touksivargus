// B1585: the cutscenes' pure rules: a script is a list of camera shots and subtitle lines in the frame of an anchor (a
// place and a heading), played by cutscene.js for the one player who triggered it. Node tests and story-rules.js import
// these; nothing here touches the browser.
//
// The anchor frame: [side, up, forward] metres. Forward is where the anchor faces, the game's (−sin a, −cos a); side is
// to its right, (cos a, −sin a). A script:
//   {id, anchor:'player'|<place>, actors:[{who, at:[side,fwd], face:'anchor'|[side,fwd]}],
//    shots:[shot…], lines:[{who, text}…]}
// A shot: {cut:{pos,look}} holds still; {move:{from:{pos,look},to:{pos,look}}, ease} dollies or pans; {orbit:{center,
// r, y, from, to}, look?, ease} circles round a point (degrees, 0 in front of the anchor, 90 on its right side). Each
// shot's dur is its share of the scene: the shots are stretched or squeezed to last as long as the lines do.
import {headingTo} from './facing.js'

// Easing: t in 0…1.
export const eases={
  linear:t=>t,
  in:t=>t*t,
  out:t=>1-(1-t)*(1-t),
  inOut:t=>t<.5?2*t*t:1-2*(1-t)*(1-t),
  smooth:t=>t*t*(3-2*t),
}
export const ease=(name,t)=>(eases[name]||eases.smooth)(Math.max(0,Math.min(1,t)))
const mix=(a,b,k)=>a+(b-a)*k
export const lerp3=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)]

// A point of the anchor frame in the world. anchor: {x, y, z, a}.
export function toWorld(anchor,[s,y,f]){
  const c=Math.cos(anchor.a),n=Math.sin(anchor.a)
  return {x:anchor.x+s*c-f*n,y:(anchor.y||0)+y,z:anchor.z-s*n-f*c}
}
// And back: a world point in the anchor frame (tests, and actors facing the player).
export function toLocal(anchor,{x,y=0,z}){
  const c=Math.cos(anchor.a),n=Math.sin(anchor.a),dx=x-anchor.x,dz=z-anchor.z
  return [dx*c-dz*n,y-(anchor.y||0),-dx*n-dz*c]
}
// The heading a figure (which faces its −z) turns to so it looks from `from` to `to`, both world points.
export const facing=headingTo
// The heading whose forward runs from `from` towards `to`.
export const heading=headingTo

// ---- Lines: each shown long enough to read, one after the other.
export const lead=.7,gap=.25,tail=1.1
export const lineDur=text=>Math.max(2.4,Math.min(7.5,1.3+String(text).length*.065))
// [{who, text, from, to}] in seconds from the start of the scene.
export function timeline(lines){
  let t=lead
  return lines.map(l=>{const from=t,to=t+lineDur(l.text);t=to+gap;return {...l,from,to}})
}
export function length(script){
  const lines=timeline(script.lines||[]),end=lines.length?lines[lines.length-1].to+tail:0
  return Math.max(end,(script.shots||[]).reduce((s,q)=>s+q.dur,0))
}
// The line on screen at t, its index in the script, or −1 between lines.
export function lineAt(script,t,lines=timeline(script.lines||[])){
  for(let i=0;i<lines.length;i++)if(t>=lines[i].from&&t<lines[i].to)return i
  return -1
}

// ---- Shots.
function shotPose(q,k){
  if(q.cut)return {pos:q.cut.pos,look:q.cut.look}
  const e=ease(q.ease,k)
  if(q.move)return {pos:lerp3(q.move.from.pos,q.move.to.pos,e),look:lerp3(q.move.from.look,q.move.to.look,e)}
  const o=q.orbit,deg=mix(o.from,o.to,e)*Math.PI/180,c=o.center
  return {pos:[c[0]+o.r*Math.sin(deg),c[1]+o.y,c[2]+o.r*Math.cos(deg)],look:q.look||c}
}
// The camera at t seconds: {pos, look} in the anchor frame, the shot's index and how far through it (0…1).
export function sample(script,t,total=length(script)){
  const shots=script.shots,sum=shots.reduce((s,q)=>s+q.dur,0),scale=total/sum
  let at=Math.max(0,Math.min(total,t))
  for(let i=0;i<shots.length;i++){
    const d=shots[i].dur*scale
    if(at<d||i===shots.length-1){const k=d>0?Math.min(1,at/d):1;return {...shotPose(shots[i],k),shot:i,k}}
    at-=d
  }
}

// ---- A script is checked before it plays (and in the tests): every number finite, every speaker known.
const vec=(v,n=3)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const pose=o=>!!o&&vec(o.pos)&&vec(o.look)
export const most={shots:12,lines:12,text:160,seconds:60,dur:20}
export function validate(script,characters={}){
  const out=[],s=script
  if(!s||typeof s!=='object')return ['no script']
  if(typeof s.id!=='string'||!s.id)out.push('no id')
  if(typeof s.anchor!=='string'||!s.anchor)out.push(s.id+': no anchor')
  if(!Array.isArray(s.shots)||!s.shots.length||s.shots.length>most.shots)out.push(s.id+': 1…'+most.shots+' shots')
  else s.shots.forEach((q,i)=>{
    const kinds=['cut','move','orbit'].filter(k=>q&&q[k])
    if(kinds.length!==1)return out.push(s.id+' shot '+i+': one of cut, move, orbit')
    if(!(q.dur>0&&q.dur<=most.dur))out.push(s.id+' shot '+i+': dur')
    if(q.ease!==undefined&&!eases[q.ease])out.push(s.id+' shot '+i+': ease '+q.ease)
    if(q.cut&&!pose(q.cut))out.push(s.id+' shot '+i+': cut pos/look')
    if(q.move&&!(pose(q.move.from)&&pose(q.move.to)))out.push(s.id+' shot '+i+': move from/to')
    if(q.orbit){const o=q.orbit;if(!(vec(o.center)&&o.r>0&&Number.isFinite(o.y)&&Number.isFinite(o.from)&&Number.isFinite(o.to))||q.look!==undefined&&!vec(q.look))out.push(s.id+' shot '+i+': orbit')}
  })
  if(!Array.isArray(s.lines)||!s.lines.length||s.lines.length>most.lines)out.push(s.id+': 1…'+most.lines+' lines')
  else s.lines.forEach((l,i)=>{
    if(!l||!Object.hasOwn(characters,l.who))out.push(s.id+' line '+i+': who '+l?.who)
    if(typeof l?.text!=='string'||!l.text.trim()||l.text.length>most.text)out.push(s.id+' line '+i+': text')
  })
  for(const [i,a] of (s.actors||[]).entries()){
    if(!a||!Object.hasOwn(characters,a.who)||!characters[a.who].look)out.push(s.id+' actor '+i+': who '+a?.who)
    if(!vec(a?.at,2))out.push(s.id+' actor '+i+': at')
    if(a?.face!==undefined&&a.face!=='anchor'&&!vec(a.face,2))out.push(s.id+' actor '+i+': face')
  }
  if(!out.length&&length(s)>most.seconds)out.push(s.id+': longer than '+most.seconds+' s')
  return out
}

// ---- When a scene may play: on foot in the city, nothing else holding the player. ctx: the flags of the moment.
export const blockers=['game','ride','seat','passenger','heli','boat','flying','cab','flight','down','loading','modal','swimming']
// What ends a scene already playing: the rest (loading, an open dialog) cannot start while it plays.
export const breakers=['game','ride','seat','passenger','heli','boat','flying','cab','flight','down']
export const broken=ctx=>!ctx||ctx.room!=='city'||breakers.some(k=>ctx[k])
// B2013: a mission's shared scene starts also in a car, which stands meanwhile, and over an open window, which is shut first.
const freed=new Set(['ride','seat','modal'])
// A phone held upright sees more up and down, so that those who talk side by side are both in the picture.
export const wide=aspect=>Math.max(50,Math.min(74,Math.atan(Math.tan(.42)/aspect)*360/Math.PI))
export const canWatch=ctx=>!!ctx&&ctx.room==='city'&&!blockers.some(k=>ctx[k]&&!freed.has(k))
export const torn=ctx=>!ctx||ctx.room!=='city'||breakers.some(k=>ctx[k]&&!freed.has(k))
export function canPlay(ctx){
  if(!ctx||ctx.room!=='city')return false
  return !blockers.some(k=>ctx[k])
}
// Skip: Esc or Space (or a finger on the screen) held this long.
export const skipHold=.6,skipKeys=new Set(['Escape','Space'])
export const skipProgress=(heldSince,now)=>heldSince==null?0:Math.max(0,Math.min(1,(now-heldSince)/skipHold))

// ---- Keeping the camera out of houses (scenes round the player and out in the open; the authored rooms of Jasper and
// Kapajev are marked fixed and keep their shots). blocked(x, y, z): whether a point is inside something solid.
// From what the shot looks at towards where it wants the camera: the camera stops `pad` before the first hit.
// Looking from inside something (a room upstairs) changes nothing: the shots there are close ones.
export function clearShot(look,want,blocked,{step=.3,pad=.35,min=.6}={}){
  const dx=want.x-look.x,dy=want.y-look.y,dz=want.z-look.z,d=Math.hypot(dx,dy,dz)
  if(!(d>min)||blocked(look.x,look.y,look.z))return {pos:want,frac:1,hit:false}
  for(let s=step;s<d+step/2;s+=step){
    const k=Math.min(s,d)/d
    if(blocked(look.x+dx*k,look.y+dy*k,look.z+dz*k)){
      const keep=Math.max(min,s-step-pad)/d
      return {pos:{x:look.x+dx*keep,y:look.y+dy*keep,z:look.z+dz*keep},frac:keep,hit:true}
    }
  }
  return {pos:want,frac:1,hit:false}
}
// The wanted place, or if a house cuts it short: the other side of what it looks at, higher up, both, or from above; the first that
// keeps most of the way, else the one that keeps the most.
export const enough=.85
export function guardShot(look,want,blocked,o){
  const dx=want.x-look.x,dz=want.z-look.z,d=Math.hypot(dx,want.y-look.y,dz),up=Math.max(2,d*.6)
  // Last, from above what it looks at (a narrow street between high houses).
  const tries=[want,{x:look.x-dx,y:want.y,z:look.z-dz},{x:want.x,y:want.y+up,z:want.z},{x:look.x-dx,y:want.y+up,z:look.z-dz},
    {x:look.x+dx*.15,y:look.y+Math.max(4,d*.8),z:look.z+dz*.15}]
  let best=null
  for(const [i,q] of tries.entries()){
    const r={...clearShot(look,q,blocked,o),tried:i}
    if(r.frac>=enough)return r
    if(!best||r.frac>best.frac)best=r
  }
  return best
}
// The heading a scene round the player turns to so its people stand in the open: the player's own first, then a
// quarter or half turn either way, then right round. ok(a): whether the scene fits at heading a.
export const turns=[0,45,-45,90,-90,135,-135,180].map(d=>d*Math.PI/180)
export function pickHeading(a,ok){
  for(const t of turns)if(ok(a+t))return a+t
  return a
}
