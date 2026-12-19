// B888: the Patarei sea view and the "Ootamatu kutse" mission. Pure data and step logic, so node
// tests can check them. The letter, its sender and the camp are made up: no real people, units or marks.
import {project} from './projection.js'
import {earn} from './earn.js'

const at=(lon,lat)=>{const [x,z]=project([lon,lat]);return {x,z}}
// A frame on the ground: u runs along, v runs out (seaward / ahead), a is the group's rotation.
export function frame(x,z,a){
  const c=Math.cos(a),s=Math.sin(a)
  return {x,z,a,world:(u,v)=>({x:+(x+u*c-v*s).toFixed(2),z:+(z-u*s-v*c).toFixed(2)}),
    local:(X,Z)=>{const dx=X-x,dz=Z-z;return {u:dx*c-dz*s,v:-(dx*s+dz*c)}}}
}

// Patarei sea fortress (OSM building relation 5192770, Kalaranna 2): its north wall runs from about
// (459,-1355) to (348,-1417) and the shore (coast data) 40–50 m beyond it, from (330,-1484) to
// (500,-1348). The terrace lies along that shore, the pier goes out to sea through the gap.
export const terrace=frame(402,-1432,-.557)
export const deck={w:40,d:8},pier={w:3,from:4,to:28}
export const scope=terrace.world(0,pier.to-1.2)
export const bench=[-14,-8,8,14].map(u=>terrace.world(u,1.6))
export const mailbox=terrace.world(17.5,-2.6)
export const stop=terrace.world(-18,-3)
export const view={...terrace.world(0,2),name:'Patarei merevaade'}
// Point on the pier (or deck) that is never water to swim in.
export function onPier(x,z,r=.3){
  const {u,v}=terrace.local(x,z)
  return Math.abs(u)<pier.w/2+r&&v>pier.from-.5&&v<pier.to+r||Math.abs(u)<deck.w/2+r&&Math.abs(v)<deck.d/2+r
}
// The telescope looks north to Aegna; yaw in the game's convention (ahead = -sin a, -cos a).
export const aim=(to,from=scope)=>Math.atan2(-(to.x-from.x),-(to.z-from.z))

// The forest camp: a made-up clearing in the Kõrvemaa woods east of Tallinn, no road or house near.
const C=at(25.56,59.32)
export const camp={x:+C.x.toFixed(1),z:+C.z.toFixed(1),name:'Metsalaager'}
const rel=(u,v)=>({x:+(camp.x+u).toFixed(1),z:+(camp.z+v).toFixed(1)})
export const campStop=rel(-12,10),arrive=rel(-9.5,8),home={...terrace.world(-15,-1),a:terrace.a}
export const fire=rel(0,0),tent=rel(8,-5),spring=rel(-10,-12),post=rel(4,8)
export const sticks=[[20,12],[-22,-4],[6,22],[-6,-26],[26,-14]].map(([u,v])=>rel(u,v))
// The compass leg: 170 m on a bearing (degrees, 0 = north, the world's -z) within the time limit.
export const leg={bearing:230,metres:170,seconds:120,r:4}
const rad=leg.bearing*Math.PI/180
export const checkpoint=rel(+(Math.sin(rad)*leg.metres).toFixed(1),+(-Math.cos(rad)*leg.metres).toFixed(1))
export const bearing=(from,to)=>(Math.atan2(to.x-from.x,-(to.z-from.z))*180/Math.PI+360)%360
const sides=['põhi','kirre','ida','kagu','lõuna','edel','lääs','loe']
export const point=deg=>sides[Math.round(deg/45)%8]
export const reach=2.4
export const pay=35,badgeName='Metsalaagri märk'
// A letter comes now and then: 3 minutes after joining, then about once in 8 tries a minute;
// after a no it rests for 30 minutes.
export const letter={after:3*60e3,odds:1/8,rest:30*60e3}

export const fresh=()=>({letter:false,on:false,sticks:[],fire:false,tent:false,water:false,run:null,done:0,badge:false,next:0})
const num=Number.isFinite
// Clean copy of a saved state; a running compass leg can never end later than one full leg from now.
export function revive(o,now){
  const s=fresh()
  if(!o||typeof o!=='object')return s
  s.letter=o.letter===true&&o.on!==true
  s.on=o.on===true
  if(s.on){
    s.sticks=Array.isArray(o.sticks)?[...new Set(o.sticks.filter(i=>Number.isInteger(i)&&i>=0&&i<sticks.length))]:[]
    s.fire=o.fire===true&&s.sticks.length===sticks.length
    s.tent=s.fire&&o.tent===true
    s.water=s.tent&&o.water===true
    if(s.water&&o.run&&num(o.run.until))s.run={until:Math.min(o.run.until,now+leg.seconds*1000)}
  }
  if(Number.isInteger(o.done)&&o.done>0)s.done=o.done
  s.badge=o.badge===true
  if(num(o.next))s.next=Math.min(o.next,now+letter.rest)
  return s
}
// idle, letter, sticks, fire, tent, water, compass (run not started), run (on the leg).
export function stepOf(s){
  if(!s.on)return s.letter?'letter':'idle'
  if(s.sticks.length<sticks.length)return 'sticks'
  if(!s.fire)return 'fire'
  if(!s.tent)return 'tent'
  if(!s.water)return 'water'
  return s.run?'run':'compass'
}
export const count=5
export function text(s,now,q){
  const n=k=>'Metsalaager '+k+'/'+count+' · '
  switch(stepOf(s)){
    case 'letter':return '✉ Ootamatu kutse · loe kirja telefonis (O → Post)'
    case 'sticks':return n(1)+'korja lõkkeks oksi · '+s.sticks.length+'/'+sticks.length
    case 'fire':return n(2)+'tee lõkkeplatsil tuli üles'
    case 'tent':return n(3)+'pane telk püsti'
    case 'water':return n(4)+'leia allikas ja toidupakk'
    case 'compass':return n(5)+'kompassipostist kontrollpunkti · '+leg.bearing+'° · '+leg.seconds+' s'
    case 'run':{
      const left=Math.max(0,Math.ceil((s.run.until-now)/1000))
      if(!q)return n(5)+'kontrollpunkt · '+left+' s'
      const b=bearing(q,checkpoint),d=Math.round(Math.hypot(checkpoint.x-q.x,checkpoint.z-q.z))
      return '🧭 Kontrollpunkt '+Math.round(b)+'° ('+point(b)+') · '+d+' m · '+left+' s'
    }
    default:return ''
  }
}
// Should a letter arrive now? played: ms since joining, roll: 0…1.
export function deliver(s,now,played,roll){
  if(s.on||s.letter||now<s.next||played<letter.after||roll>=letter.odds)return false
  s.letter=true;return true
}
export function accept(s){
  if(s.on)return false
  Object.assign(s,{letter:false,on:true,sticks:[],fire:false,tent:false,water:false,run:null})
  return true
}
// Saying no costs nothing: the letter goes, the next one waits a while.
export function decline(s,now){
  if(!s.letter)return false
  s.letter=false;s.next=now+letter.rest;return true
}
export function pick(s,i){
  if(stepOf(s)!=='sticks'||!(i>=0&&i<sticks.length)||s.sticks.includes(i))return false
  s.sticks.push(i);return true
}
export const light=s=>stepOf(s)==='fire'&&(s.fire=true)
export const pitch=s=>stepOf(s)==='tent'&&(s.tent=true)
export const drink=s=>stepOf(s)==='water'&&(s.water=true)
export function start(s,now){
  const k=stepOf(s)
  if(k!=='compass'&&k!=='run')return false
  s.run={until:now+leg.seconds*1000};return true
}
// One check on the leg: 'done' at the checkpoint in time, 'late' when time ran out (try again), '' on the way.
export function check(s,q,now){
  if(stepOf(s)!=='run')return ''
  if(now>s.run.until){s.run=null;return 'late'}
  return Math.hypot(q.x-checkpoint.x,q.z-checkpoint.z)<=leg.r?'done':''
}
// Ends the mission once: pays, gives the badge the first time. Returns the money paid.
export function finish(s,stats){
  if(stepOf(s)!=='run')return 0
  Object.assign(s,{on:false,sticks:[],fire:false,tent:false,water:false,run:null})
  s.done++;s.badge=true;earn(stats,pay,'kutse')
  return pay
}
export function quit(s,now){
  if(!s.on)return false
  Object.assign(s,{on:false,sticks:[],fire:false,tent:false,water:false,run:null,next:now+letter.rest})
  return true
}
export const stickNear=(s,q)=>sticks.findIndex((t,i)=>!s.sticks.includes(i)&&Math.hypot(q.x-t.x,q.z-t.z)<reach)
