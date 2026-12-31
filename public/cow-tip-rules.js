// B2206: pushing a sleeping cow over, as pure numbers (tests/cow-tip.test.mjs): how much noise one makes sneaking up, the chance of a
// push, where the cow lands, how long each part of the joke takes. server/cows.mjs judges by it, cow-tip.js shows it, so that all see
// the same. The cow is never hurt and nobody is paid. Metres and seconds; a cow looks along (-sin a, -cos a).
import {sides} from './herd-rules.js'
import {headingOf} from './facing.js'

export const reach=2.7      // how near one has to stand to push
export const hears=10       // from here on a sleeping cow may hear somebody
export const together=1.4   // seconds a push lasts: whoever joins in meanwhile pushes too
export const wary=26        // seconds a cow that was woken stays awake
export const soft=2.6       // m/s: slower than this one sneaks (stroll-rules.js: 2.1); an awake cow lets such a one come near
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const ease=(t,a=0,b=1)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}

// ---- Where somebody at x,z stands to a cow: 'front' (she would see them), 'side' or 'behind'; right: on her right hand.
export function sideOf(c,x,z){
  const dx=x-c.x,dz=z-c.z,l=Math.hypot(dx,dz)||1,ahead=(-Math.sin(c.a)*dx-Math.cos(c.a)*dz)/l
  return ahead>.6?'front':ahead<-.35?'behind':'side'
}
export const rightOf=(c,x,z)=>Math.cos(c.a)*(x-c.x)-Math.sin(c.a)*(z-c.z)

// ---- Noise: how much of a cow's sleep somebody at v m/s and d metres off takes in a second. The sum fades by itself; at `wakes` she wakes.
export function noise(v,d,side,riding=false){
  if(!(d<hears))return 0
  const step=riding?1.6:v<.3?0:v<soft?.05*v:v<5.6?.24*v:.42*v
  return step*(1-d/hears)*(side==='front'?1.6:side==='side'?1:.8)
}
export const fades=.03
export const wakes=depth=>.22+.68*depth

// ---- The push. depth: how deep she sleeps (herd-rules.js sleep), noise so far, from which side, how many push, night or not.
export function chance({depth,noise=0,side='side',helpers=1,night=true}){
  if(!(depth>0))return 0
  return clamp(.3+.5*depth-.7*noise+(side==='behind'?.1:side==='front'?-.25:0)+.34*(Math.min(helpers,3)-1)+(night?.05:-.12),.04,.97)
}

// ---- The ground she may lie and walk on: {x,z,r,sides?} a herd's round, or {x0,x1,z0,z1,x,z} a paddock, both in the world.
export const ground=h=>h.fence?{x:h.x,z:h.z,r:h.r*Math.cos(Math.PI/sides(h.r))-.15}:{x:h.x,z:h.z,r:h.r+3}
const over=(g,x,z)=>{ // how far a point is out, as a way back in
  if(g.r!==undefined){const dx=x-g.x,dz=z-g.z,l=Math.hypot(dx,dz);return l>g.r?[-dx/l*(l-g.r),-dz/l*(l-g.r)]:[0,0]}
  return [x<g.x0?g.x0-x:x>g.x1?g.x1-x:0,z<g.z0?g.z0-z:z>g.z1?g.z1-z:0]
}
export const within=(g,x,z)=>over(g,x,z).every(v=>Math.abs(v)<1e-6)
export function keep(g,x,z,margin=1.5){
  const s=g.r!==undefined?{...g,r:g.r-margin}:{...g,x0:g.x0+margin,x1:g.x1-margin,z0:g.z0+margin,z1:g.z1-margin},[u,v]=over(s,x,z)
  return {x:x+u,z:z+v}
}
// How far to the side she falls (over the outer hooves) and where her feet are when she has rolled up on her chest again.
export const lies={off:1.25,high:1.75,near:-.2,half:1.3,up:.72}
const corner=(x,z,a,right,ahead)=>[x+Math.cos(a)*right-Math.sin(a)*ahead,z-Math.sin(a)*right-Math.cos(a)*ahead]
// Where her feet have to be as she goes over to side s (1 her right) so that no part of her lies beyond the ground: she staggers there.
export function fit(g,{x,z,a},s){
  for(let n=0;n<24;n++){
    let worst=[0,0],most=1e-4
    for(const right of [lies.near,lies.high])for(const ahead of [-lies.half,lies.half]){const o=over(g,...corner(x,z,a,s*right,ahead)),l=Math.hypot(...o);if(l>most){most=l;worst=o}}
    if(most<=1e-4)break
    x+=worst[0];z+=worst[1]
  }
  return {x,z}
}
export const beside=(x,z,a,s,far=lies.up)=>{const [u,v]=corner(x,z,a,s*far,0);return {x:u,z:v}}

// How the ground tilts under her as she lies: [nose up, right side up] in radians; height(x,z) is the ground's.
export function leanOf(o,height){
  const [x,z]=o.base,h=(right,ahead)=>height(...corner(x,z,o.a,right,ahead))
  return [Math.atan((h(o.s,1)-h(o.s,-1))/2),Math.atan((h(o.s*1.7,0)-h(0,0))/1.7*o.s)]
}
// ---- The parts of the joke, seconds from its beginning.
export const parts={fall:2.7,thud:2.35,up:3.6,look:1.2,nudge:2.6,wake:1.8,wander:.8,chase:2.7,most:5.5}
// act: {k,at,…}. When the lying ends, when she is on her feet again, when she sets off, and when an act is over.
export const upAt=o=>parts.fall+o.lie,onFeet=o=>upAt(o)+parts.up,offAt=o=>onFeet(o)+parts.look
export const wayOf=o=>Math.hypot(o.to[0]-o.up[0],o.to[1]-o.up[1])
export function length(o){
  if(o.k==='push')return together+.6
  if(o.k==='nudge')return parts.nudge
  if(o.k==='wake')return parts.wake
  return offAt(o)+(o.then==='chase'?parts.most+1.2:wayOf(o)/parts.wander)
}
// Where the middle of her feet is t seconds into an act, her heading, and how fast she walks: until a chase begins (that comes as points).
export function at(o,t,into={}){
  into.a=o.a;into.v=0
  if(o.k!=='over'){into.x=o.x;into.z=o.z;return into}
  const u=t-offAt(o)
  if(u<0){const k=ease(t,.25,1.4);into.x=o.x+(o.base[0]-o.x)*k;into.z=o.z+(o.base[1]-o.z)*k;return into}
  if(o.then!=='walk'){into.x=o.up[0];into.z=o.up[1];return into}
  // She walks off, turning on the first steps.
  const l=wayOf(o),go=Math.min(l,parts.wander*u),k=l?go/l:0,want=l>.05?headingOf(o.to[0]-o.up[0],o.to[1]-o.up[1]):o.a
  into.x=o.up[0]+(o.to[0]-o.up[0])*k;into.z=o.up[1]+(o.to[1]-o.up[1])*k
  into.a=o.a+Math.atan2(Math.sin(want-o.a),Math.cos(want-o.a))*ease(u,0,1.5);into.v=go<l?parts.wander:0;return into
}
// Where somebody stands to push: at her flank or behind her, facing her.
export function stance(c,x,z){
  const r=rightOf(c,x,z),f=-Math.sin(c.a)*(x-c.x)-Math.cos(c.a)*(z-c.z),back=f<-1&&Math.abs(r)<.55
  const right=back?r:(r<0?-1:1)*.86,ahead=back?-1.62:clamp(f,-.9,.35),[u,v]=corner(c.x,c.z,c.a,right,ahead)
  return {x:u,z:v,a:back?c.a:c.a+(right>0?Math.PI/2:-Math.PI/2)}
}
// A cow that has gone over: everything about it, drawn from one number (u 0..1 each time it is asked).
export function plan(c,s,who,u,g){
  const base=fit(g,c,s),up=beside(base.x,base.z,c.a,s),then=u()<.45?'chase':'walk',round=v=>Math.round(v*100)/100
  // Away from who did it, a few metres.
  const away=headingOf(up.x-who.x,up.z-who.z)+(u()-.5)*.9,far=3.5+2.5*u(),to=keep(g,up.x-Math.sin(away)*far,up.z-Math.cos(away)*far)
  return {k:'over',x:round(c.x),z:round(c.z),a:round(c.a),s,base:[round(base.x),round(base.z)],up:[round(up.x),round(up.z)],lie:round(4+3.5*u()),then,to:[round(to.x),round(to.z)]}
}
// One step of a chase towards q: she trots, turns only so fast and never leaves her ground.
export function hunt(c,q,dt,g){
  const want=headingOf(q.x-c.x,q.z-c.z),turn=Math.atan2(Math.sin(want-c.a),Math.cos(want-c.a)),d=Math.hypot(q.x-c.x,q.z-c.z)
  const a=c.a+clamp(turn,-2.2*dt,2.2*dt),v=d<1.5?0:parts.chase*Math.max(.25,Math.cos(Math.min(1.5,Math.abs(turn)))),to=keep(g,c.x-Math.sin(a)*v*dt,c.z-Math.cos(a)*v*dt,1.3)
  return {x:to.x,z:to.z,a}
}

// ---- What people say of it.
export const words={
  ask:'Lükka lehm ümber',join:'Lükka kaasa',
  awake:['Lehm vaatab sulle otsa. Ei.','Lehm on ärkvel ja kaalub sinust rohkem.','Lehm pani kõrvad lingu ja nügis su eemale.'],
  woke:['Lehm ärkas. Vaata, et sul hea vabandus oleks.','Kõrvad läksid kikki. Hiilimine lõppes siin.'],
  held:['Lehm õõtsus, ärkas ja nügis su eemale.','Peaaegu! Lehm avas ühe silma.'],
  over:['Mütsti! Lehm on solvunud.','Lehm on pikali. Tema väärikus ka.'],
  both:'Kahekesi läks nagu muuseas. Lehm ei räägi teiega.',
  own:'Omaenda lehm! Homne piim tuleb solvunud lehmalt.',
  butt:'Müüü! Lehm andis tagasi.',
  sneak:'Magav lehm: hiili tasa, kõige parem selja tagant',
  far:'Mine lehmale lähemale',busy:'Lehmal on praegu käed-jalad tööd täis',
  farmer:['Kes mu lehma jälle külili pani?!','Lehm magab püsti, sina mine magama pikali!','Muri, vaata, kes seal koplis on!','Ma näen sind! Noh, umbes näen.','Lehm on loom, mitte kapp!'],
  farmerAfar:'Taluperemees hüüab kaugelt: ',
  owner:who=>who+' lükkas su lehma ümber. Lehm on terve, aga solvunud.'
}
export const pick=(list,n)=>list[Math.abs(Math.floor(n))%list.length]

// ---- The farmer: comes from outside the herd's ground with his dog, stops at its edge, scolds and goes home. Seconds from the fall.
export const farmer={after:3.4,far:26,stop:2.2,pace:1.9,dogPace:4.2,stays:7,again:600}
// Where he is at t seconds after he set out, on the line out from the ground's middle along b: {d: metres from the middle, stands, home}.
export function farmerAt(t,edge,pace=farmer.pace,far=farmer.far){
  const from=edge+far,to=edge+farmer.stop,go=(from-to)/pace
  if(t<0||t>2*go+farmer.stays)return null
  if(t<go)return {d:from-pace*t,stands:false,home:false}
  if(t<go+farmer.stays)return {d:to,stands:true,home:false}
  return {d:to+pace*(t-go-farmer.stays),stands:false,home:true}
}
