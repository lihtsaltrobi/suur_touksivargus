// B1598: Valge daam, the white lady of Haapsalu (rob #21221). The local legend: a woman in white walled up in the
// bishop's castle, seen in the chapel window on August full-moon nights. Here she floats a few metres up and glides
// round the castle yard (Piiskopilinnuse hoov, east of the cathedral and the main castle), every night and now and
// then by day, more often in August. She is the same for everyone: where she is comes from the shared clock alone.
// Twice a lap she swoops down low; a player within reach of her then catches her: she spits, says something rude and
// pays €50 (the server pays, server/daam.mjs: once per identity per city day), and vanishes for a while.
// Pure rules, so node tests and the server import them; daam.js draws her. Her lines are voiced (tools/voice-lines.mjs
// lists `voiced` with the woman's voice).
import {project} from './projection.js'
import {cityMinutes,daylightAt,cityEpoch,dayMs} from './clock.js'

export const name='Valge daam'
// Haapsalu piiskopilinnus: the museum's point (places, Lossiplats 3) and the open yard east of the cathedral, where
// the game has no houses (checked against the tiles -228…-227, 182…184): its middle and the half-widths of her loop.
export const castle=(([x,z])=>({x,z}))(project([23.538744,58.94766]))
export const yard=(([x,z])=>({x,z}))(project([23.540073,58.947045]))
export const loop={rx:45,rz:64,lap:110,slow:.3}
// The castle's houses in the tiles, as boxes she keeps clear of: the cathedral with its tower and the main castle.
export const ruins=[{x0:-68240,x1:-68188,z0:54802,z1:54850,h:38},{x0:-68244,x1:-68196,z0:54847,z1:54885,h:25}]
// The low houses in the yard her loop crosses: she rises over their roofs.
export const over=[{x0:-68119,x1:-68103,z0:54844,z1:54860,h:6.4},{x0:-68094,x1:-68086,z0:54851,z1:54858,h:6.4}]
export const boxGap=(b,x,z)=>Math.hypot(Math.max(b.x0-x,0,x-b.x1),Math.max(b.z0-z,0,z-b.z1))

const tau=Math.PI*2
// u: how far round the loop (0…1), slowed by `slow` where she swoops (u = .25 south, .75 north).
const lapOf=t=>((t/loop.lap)%1+1)%1
const angle=u=>tau*u+loop.slow*Math.sin(2*tau*u)
// How deep into a swoop at u: 1 at its bottom, 0 outside it (about 5 s each side of the bottom).
export const swoopWidth=.05
export function dip(u){
  const d=Math.min(Math.abs(u-.25),Math.abs(u-.75))
  if(d>=swoopWidth)return 0
  const k=1-d/swoopWidth
  return k*k*(3-2*k)
}
// Her feet above the ground: about 3 m, bobbing; at a swoop's bottom 0.3 m. Low enough to catch below `low`.
export const high=3.2,bottom=.3,low=1
// Where she is at t seconds of the shared clock: x, z, her feet's height y above the ground and the way she glides.
export function path(t){
  const u=lapOf(t),a=angle(u),s=dip(u)
  const x=yard.x+loop.rx*Math.cos(a)+3.5*Math.sin(t*.37),z=yard.z+loop.rz*Math.sin(a)+4*Math.sin(t*.29+1)
  let y=(high+.6*Math.sin(t*1.3))*(1-s)+bottom*s
  for(const b of over){const d=boxGap(b,x,z);if(d<4){const k=1-d/4;y+=k*k*(3-2*k)*Math.max(0,b.h+.8-y)}}
  // Heading from the loop's tangent (a figure faces its -z).
  const dx=-loop.rx*Math.sin(a),dz=loop.rz*Math.cos(a)
  return {x,z,y,low:y<=low,dip:s,face:Math.atan2(-dx,-dz)}
}
// How fast she goes at t (metres a second), for the tests.
export const speed=(t,dt=.05)=>{const a=path(t),b=path(t+dt);return Math.hypot(b.x-a.x,b.z-a.z)/dt}

// ---- When she is there. Every night; by day in some two-hour slots of the city day, more of them in August.
export const night=(now,epoch=cityEpoch)=>daylightAt(cityMinutes(now,epoch))<.35
export const dayOf=(now,epoch=cityEpoch)=>Math.floor((now-epoch)/dayMs+.5) // the city day turns at midnight
const hash=n=>{let h=Math.imul(n|0,0x9e3779b1)^0x85ebca6b;h=Math.imul(h^h>>>15,0x2c1b3c6d);h^=h>>>12;return (h>>>0)/4294967296}
const month=now=>+new Intl.DateTimeFormat('en',{timeZone:'Europe/Tallinn',month:'numeric'}).format(new Date(now))
export const dayChance=now=>month(now)===8?.5:.2
export function present(now,epoch=cityEpoch){
  if(night(now,epoch))return true
  const slot=Math.floor(cityMinutes(now,epoch)/120)
  return hash(dayOf(now,epoch)*12+slot)<dayChance(now)
}

// ---- Catching her. reach on the client; the server allows for lag and checks the last moments of her path.
export const reach=1.5,serverReach=reach+3.5,pay=50
export const respawn=roll=>Math.round(4*60000+Math.min(1,Math.max(0,+roll||0))*4*60000) // 4–8 min
// Was she within the server's reach of (x, z) and low at some moment of the last 1.5 s?
export function caught(x,z,now){
  for(let k=0;k<=6;k++){
    const q=path((now-k*250)/1000)
    if(q.y<=low+.3&&Math.hypot(q.x-x,q.z-z)<=serverReach)return true
  }
  return false
}
// The local dodge: as someone comes close she rises out of reach, unless she is at a swoop's bottom, where she only
// swerves aside a little; the server's lag allowance covers the swerve.
export const dodgeAt=4.5
export function dodge(d,q){
  if(d>=dodgeAt)return {up:0,aside:0}
  const k=1-d/dodgeAt
  return q.dip>.6?{up:0,aside:Math.min(1.2,1.6*k)}:{up:2.4*k*(1-q.dip),aside:.6*k}
}

// ---- What she says. Near: a line now and then; rising away from a hand: a taunt; caught: she spits.
export const haunts=[
  'Mind ei püüa keegi.',
  'Kuuvalgel olen ma kõige ilusam.',
  'Mine koju. See on minu lossihoov.',
  'Seitsesada aastat olen ma siin ja sina tuled alles nüüd?',
  'Ära vahi. Kummitust pole viisakas vahtida.',
  'Augustiööl tantsin ma kabeli aknal.',
  'Teie, elavad, olete nii kärarikkad.',
  'Tule lähemale, kui julged.',
]
export const taunts=[
  'Ha! Sa oled liiga aeglane.',
  'Ei saa kätte!',
  'Proovi veel, tigu.',
]
export const spits=[
  'Ptüi! Võta oma raha ja kao.',
  'Ptüi! Jultunud. Seal on sulle viiskümmend, mine.',
  'Ptüi! Elavad on nii tüütud. Võta ja jäta mind rahule.',
  'Ptüi! Seitsesada aastat ja ikka tullakse kätega.',
]
export const already='Täna said sa juba. Kao minema!'
export const voiced=[...haunts,...taunts,...spits,already]
export const lineAt=(list,n)=>list[((n%list.length)+list.length)%list.length]
