// B2092: submarines of one's own: how one dives and drives, its air and battery, and what others are told of it. Pure: the page
// (sub.js), the server (server/msg/position.mjs) and the tests ask here. On the water it is a boat like the others (boat-rules.js,
// stepBoat); depth is metres from where it floats down to where its middle is.
// The shapes are those of the yard at Noblessner (yard-lines.js models): long and round (radius) as built there.
export const subs={
  vaatleja:{long:13,round:1.55,speed:9,under:7.5,back:3,accel:1.1,brake:1.5,turn:.42,dive:1.5,deepest:38,air:480,power:420},
  aknalaev:{long:16.5,round:1.8,speed:8,under:6.5,back:3,accel:.9,brake:1.3,turn:.36,dive:1.35,deepest:44,air:600,power:480},
  kuldkala:{long:19.5,round:2.05,speed:12,under:10,back:3.5,accel:1.3,brake:1.6,turn:.38,dive:1.8,deepest:52,air:720,power:600}
}
export const isSub=type=>typeof type==='string'&&Object.hasOwn(subs,type)
export const float=type=>subs[type].round*.2       // how high its middle is over the water while it floats
export const scope=type=>subs[type].round*1.5+2.2  // down to this depth the periscope reaches over the water
export const under=type=>subs[type].round*1.7      // from this depth on nothing of it stands out of the water but the masts
export const fill={air:24,power:50}                // seconds at the surface from empty to full
export const low=.2,again=.25                      // the share left at which one is told; and with which one may dive again after it ran out
export const ahead={ship:9,small:4.5}              // how deep it has to be to pass under a ship, under a boat
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

// How deep it may go over a floor that is so deep (deep-rules.js depthAt), its keel clear of it.
export const room=(type,floor)=>Math.max(0,Math.min(subs[type].deepest,floor-subs[type].round-.6))
export const divable=(type,floor)=>room(type,floor)>=under(type)+1
export const fresh=type=>({depth:0,sink:0,air:1,power:1,rise:false,pitch:0})

// One step of what is up and down: s {depth,sink,air,power,rise,pitch}, up −1…1 (1 up), pull 0…1 how hard the motor works, floor the
// depth of the sea there (0: nowhere to dive), roof how deep it must stay below something overhead, or 0. Returns what happened:
// 'shallow' (no room to dive), 'empty' (no more breath: it cannot dive yet), 'floor', 'roof', 'out' (ran out: it comes up by itself), 'top' (up again) or ''.
export function plumb(type,s,{up=0,pull=0,floor=0,roof=0,speed=0},dt){
  const k=subs[type],most=room(type,floor),deep=s.depth>.35;let said=''
  if(deep){
    const was=Math.min(s.air,s.power)
    s.air=Math.max(0,s.air-dt/k.air);s.power=Math.max(0,s.power-dt/k.power*(.3+.7*pull))
    if(!(s.air>0&&s.power>0)&&!s.rise){s.rise=true;s.out=true;if(was>0||!s.told)said='out'}
  }else{
    s.air=Math.min(1,s.air+dt/fill.air);s.power=Math.min(1,s.power+dt/fill.power)
    if(s.out&&Math.min(s.air,s.power)>=again)s.out=false
  }
  if(s.rise&&s.depth<=0){s.rise=false;said=said||'top'}
  let want=s.rise?-Math.max(1.6,k.dive):-up*k.dive
  if(want>0&&s.out){want=0;said='empty'}
  if(want>0&&!deep&&!divable(type,floor)){want=0;said='shallow'}
  // Let go just under the surface it comes up; deeper down it keeps its depth.
  if(!want&&s.depth>0&&s.depth<under(type)*.55)want=-k.dive*.6
  s.sink+=clamp(want-s.sink,-1.1*dt,1.1*dt)
  if(!want&&Math.abs(s.sink)<.01)s.sink=0
  let to=s.depth+s.sink*dt
  // B2212: one that is under already is kept under what comes over it: pushed down in time, not only held where it is deep enough.
  if(roof&&s.depth>=under(type)&&to<roof){to=s.depth>=roof?roof:Math.min(roof,s.depth+1.7*dt);s.sink=Math.max(0,s.sink);said=said||'roof'}
  // The floor comes nearer: it is lifted over it, softly but in time.
  const lowest=divable(type,floor)||s.depth>most?most:0
  if(to>lowest){
    if(s.depth>lowest)to=Math.max(lowest,s.depth-(2+Math.abs(speed)*1.1)*dt)
    else to=lowest
    if(s.sink>0||s.depth>lowest)said=said||'floor'
    s.sink=Math.min(0,s.sink)
  }
  s.depth=Math.max(0,to);if(s.depth===0&&s.sink<0)s.sink=0
  const lean=clamp(s.sink/(3+Math.abs(speed)),-.3,.3)*(speed<-.2?-1:1)
  s.pitch+=(lean-s.pitch)*Math.min(1,dt*1.3)
  return said
}
// Whether something that floats {x, z, a, beam, length} lies over a submarine at x, z that is `half` long to either end.
export function covers(s,x,z,half){
  const u=x-s.x,v=z-s.z;if(Math.abs(u)>s.length||Math.abs(v)>s.length)return false
  const c=Math.cos(s.a),n=Math.sin(s.a);return Math.abs(u*c-v*n)<s.beam/2+half*.6+2&&Math.abs(u*n+v*c)<s.length/2+half+2
}
// B2212: what a run at the shore does to the hull of one's own, of the 3 that sink it: below 4 m/s nothing, under water twice as much.
export const dent=(speed,depth)=>speed<4?0:Math.min(1.5,(speed-3)**2/60)*(depth>1?1:.5)
// Its speed under water goes over from that on it.
export const paceAt=(type,depth)=>{const k=subs[type],f=clamp(depth/under(type),0,1);return k.speed+(k.under-k.speed)*f}
// Minutes and seconds left of what runs out first, for the board: [share, seconds].
export function left(type,s,pull=0){
  const k=subs[type],a=s.air*k.air,b=s.power*k.power/(.3+.7*pull);return a<b?[s.air,a]:[s.power,b]
}

// ---- What a page tells of it beside its place (whose y is the hull's middle): {p: how it leans, l: its lamp is lit, h: hidden depth}.
const r=n=>Math.round(n*100)/100
export const pack=(s,lamp)=>({d:r(s.depth),p:r(s.pitch),...lamp&&{l:1}})
export function validSub(o,type){
  if(!isSub(type)||!o||typeof o!=='object'||!Number.isFinite(o.d)||o.d<0||o.d>subs[type].deepest+1||!Number.isFinite(o.p)||Math.abs(o.p)>.5)return undefined
  return o.l===1?{d:r(o.d),p:r(o.p),l:1}:{d:r(o.d),p:r(o.p)}
}
// What is kept over a reload of the page (resume.js): which one, and how it was.
export function validDive(o){
  if(!o||typeof o!=='object'||typeof o.id!=='string'||o.id.length>=60||!o.id.startsWith('own-')||!isSub(o.type))return null
  if(![o.depth,o.air,o.power].every(Number.isFinite))return null
  return {id:o.id,type:o.type,depth:clamp(o.depth,0,subs[o.type].deepest),air:clamp(o.air,0,1),power:clamp(o.power,0,1)}
}
