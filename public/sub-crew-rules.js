// B2212: what those aboard a submarine can do: listen with the sonar, sit at the bow window with the lamp, work the grab. Pure: the page
// (sub-crew.js), the server (server/msg/position.mjs, wrecks.mjs) and the tests ask here. Anybody aboard may take any place; the captain
// too, but the boat then only drifts to a stop and keeps its depth (at the window it is steered as ever).
import {isSub,subs,under} from './sub-rules.js'
import {validKey} from './seatkeep-rules.js'

export const posts={sonar:'Sonar',grab:'Haarats',lamp:'Ninaaken'}
// R goes round these; the window has B, as it had before.
const round=['','sonar','grab']
export const nextPost=now=>round[(Math.max(0,round.indexOf(now))+1)%round.length]
// Whether a place can be manned at a depth: the sonar always, the others once the boat is under.
export const open=(post,type,depth)=>post==='sonar'||post===''||depth>=under(type)-.4

// ---- The lamp in the bow: where it looks from the bow, radians: a to the right, b up.
export const lampReach={a:1.3,b:[-1.05,.45]}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const aimed=(a,b)=>({a:clamp(a,-lampReach.a,lampReach.a),b:clamp(b,...lampReach.b)})
export const lampFar=30,lampWide=.3,lampHold=1.6 // metres, radians and seconds till what it is held on has been seen
// Whether a lamp at {x,y,z} that looks along {x,y,z} has q in its light.
export function lights(l,way,q){
  const u=q.x-l.x,v=q.y-l.y,w=q.z-l.z,d=Math.hypot(u,v,w)
  return d<lampFar&&d>.01&&(u*way.x+v*way.y+w*way.z)/d>Math.cos(lampWide)
}

// How strong it burns: what it falls on is lit the same from near and from far, so nothing close is washed white. above: metres to the
// floor under it; b: how far up it looks. (The light in the water weakens as deep-art.js deepLamp has it.)
export function lampPower(above,b,most=10){
  const d=clamp(above/Math.max(.1,Math.sin(-b)),2,28);return Math.min(most,1.15*(1+d*d*.005)*Math.exp(d/34))
}

// ---- The grab hangs on a wire under the bow: u to the side, v ahead of the bow, down metres of wire. It is let go and does the rest
// itself, as the one in the fairground: down, shut, up.
export const grab={side:3.2,ahead:[.6,6.4],wire:14,pace:1.7,fall:2.4,lift:2.1,shut:.55,near:1.05,still:.8}
export const fresh=()=>({u:0,v:2.6,down:.5,state:'',t:0,held:''})
// One step. way: {u,v} −1…1 of the operator; go: he lets it go; floor: metres of water under it from where the wire hangs; going: the
// boat's speed. Returns 'down', 'shut' (it has just closed: at is where), 'up' (home again) or ''.
export function work(g,{way={u:0,v:0},go=false,floor=99,going=0},dt){
  if(!g.state){
    g.u=clamp(g.u+way.u*grab.pace*dt,-grab.side,grab.side);g.v=clamp(g.v+way.v*grab.pace*dt,...grab.ahead)
    if(go){g.state='down';g.t=0;g.held='';return 'down'}
    return ''
  }
  if(g.state==='down'){
    g.down+=grab.fall*dt
    if(g.down>=Math.min(floor,grab.wire)){g.down=Math.min(floor,grab.wire);g.state='shut';g.t=0}
    // Dragged along it swings away from under the bow: nothing is caught that way.
    if(Math.abs(going)>grab.still)g.swing=true
    return ''
  }
  if(g.state==='shut'){
    if((g.t+=dt)<grab.shut)return ''
    g.state='up';const lost=g.swing;g.swing=false;return lost?'swung':'shut'
  }
  g.down-=grab.lift*dt;if(g.down<=.5){g.down=.5;g.state='';return 'up'}
  return ''
}
// Whether it closes round something: how far off it is, along the ground.
export const catches=(at,q)=>Math.hypot(at.x-q.x,at.z-q.z)<=grab.near

// ---- What a page tells of its place aboard, so that the others see the lamp turn and the grab go down: {k} and up to three numbers.
const r=n=>Math.round(n*100)/100
export function pack(post,{lamp,claw}={}){
  if(!post)return undefined
  if(post==='lamp')return {k:post,a:r(lamp.a),b:r(lamp.b)}
  if(post==='grab')return {k:post,a:r(claw.u),b:r(claw.v),c:r(claw.down),...claw.state==='up'||claw.state==='shut'?{s:1}:{},...claw.held?{h:claw.held}:{}}
  return {k:post}
}
export function validPost(o,type){
  if(!isSub(type)||!o||typeof o!=='object'||typeof o.k!=='string'||!Object.hasOwn(posts,o.k))return undefined
  if(o.k==='sonar')return {k:o.k}
  if(![o.a,o.b].every(Number.isFinite))return undefined
  if(o.k==='lamp'){const q=aimed(o.a,o.b);return {k:o.k,a:r(q.a),b:r(q.b)}}
  if(!Number.isFinite(o.c))return undefined
  return {k:o.k,a:r(clamp(o.a,-grab.side,grab.side)),b:r(clamp(o.b,...grab.ahead)),c:r(clamp(o.c,0,grab.wire)),...o.s===1?{s:1}:{},...typeof o.h==='string'&&/^[a-z]{1,12}$/.test(o.h)?{h:o.h}:{}}
}
// The seat of one who rides along, kept over a reload (resume.js): whose submarine, by the key it goes by (seats.js), and what sort.
export function validBerth(o){
  if(!o||typeof o!=='object'||!isSub(o.type)||!validKey(o.key)||!Number.isSafeInteger(o.at)||o.at<1||o.at>6)return null
  return {type:o.type,key:o.key,at:o.at,...typeof o.post==='string'&&Object.hasOwn(posts,o.post)?{post:o.post}:{}}
}
// Metres from the middle of the boat to the bow, and how high the wire and the lamp are over its middle.
export const bow=type=>subs[type].long*.5
export const lampUp=-.25,wireUp=type=>-subs[type].round*.7
