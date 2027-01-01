import {way} from '../../room-door.js'
import {T,box,cyl,orb,group,sign,figure,batch,ink,white} from '../../art.js'
import {flag as waving} from '../../cloth-flags.js' // B2386
import {solid,inside,aside} from '../../city.js'
import {GOAL,side,stand,assign,flag,touch,drop,news,teams as NAMES,flags as names,flagOf} from './rules.js'
import {along,spot} from '../../venues.js'
import {shotLine} from '../../shot-line.js'
import {earn} from '../../earn.js'
import {prizes} from '../../earn-rules.js'
import {toward,rateOf} from '../../frame-rules.js'
// Lennusadam, outside the big seaplane hangar on Vesilennuki tänav.
export const manifest={name:'Lipuvargus',at:along(186,-1476),icon:'⚑',color:0x5a6dff,firstPerson:true}
const COLORS=[0x3f8cff,0xff4f4f],WAIT=3000
let w,team,round,busy,flags,seen,seenCapture,seenWin,waitUntil,fresh,dummy,hp,botDown,nextShot
const teamOf=id=>w.state.teams?.[id]??w.members.indexOf(id)%2
const spawn=()=>({x:[-5.5,5.5,-4.5,4.5][(w.members.indexOf(w.net.id)>>1)%4],z:side(team)*24.5,a:team?Math.PI:0})
function respawn(){
  team=teamOf(w.net.id)
  const at=spawn();w.warp(at.x,at.z,at.a)
}
// One rectangle drawn and solid. Interior walls stop at 3.2 m so the engine's climbing reaches their tops.
function block(g,x,z,width,depth,h,c){box(g,c,x,h/2,z,width,h,depth);w.solids.push(solid(x,z,width,depth,h))}
function house(){
  const g=group(w.root),stone=0xc9c1b4,trim=0x5d6872,crate=0xb98a52
  box(g,0x8d9499,0,-.12,0,24,.24,52)
  for(let i=-24;i<=24;i+=4)box(g,0x7d8489,0,.004,i,24,.01,.06)
  for(const s of [-1,1]){
    const t=s>0?0:1,c=COLORS[t]
    box(g,c,0,.008,s*21.5,24,.012,9)
    block(g,0,s*26.25,25,.5,6,c)
    block(g,s*12.25,0,.5,53,6,stone)
    // Base divider with two hall doors and two corridor doors.
    for(const [a,b] of [[-12,-11],[-9,-6.5],[-3.5,3.5],[6.5,9],[11,12]])block(g,(a+b)/2,s*17,b-a,.5,3.2,stone)
    for(const x of [-10,-5,5,10])box(g,trim,x,2.9,s*17,x%10?3:2,.6,.6)
    // Corridor walls with doors at |z| 5 to 8.5.
    for(const z of [-12.75,0,12.75])block(g,s*7.5,z,.5,z?8.5:10,3.2,stone)
    for(const z of [-1,1]){
      block(g,s*10.2,z*3,1.6,1,1.1,crate)
      block(g,s*9.6,z*12.5,.9,.9,3.2,trim)
      block(g,s*3,z*9,2.2,.6,1.1,trim)
      block(g,s*3.5,z*13.5,1,1,3.2,trim)
      block(g,z*3,s*20.5,2,1,1.1,crate)
      // A raised ledge in each base corner, reached by three steps.
      block(g,z*9.75,s*23.5,4.5,5,1.2,0x9aa3ab)
      for(let k=1;k<4;k++)block(g,z*9.75,s*(21-.3-.6*(3-k)),2.4,.6,.3*k,0xaab3ba)
    }
    // Steps up to the middle stage.
    for(let k=1;k<4;k++)block(g,0,s*(2.8+.6*(3-k)),2.4,.6,.3*k,0xaab3ba)
    cyl(g,c,0,.04,s*22.5,2.8,.08,2.8)
    cyl(g,ink,0,.07,s*22.5,2.2,.04,2.2)
    for(const d of [-1,1]){
      const x=d*5
      box(g,trim,x,2.813,s*25.951,.398,5.609,.129)
      for(const y of [.222,2.639,5.235])box(g,trim,d*2.5,y,s*25.962,5.02,.16,.118)
      box(g,white,x,2.851,s*25.865,.144,3.548,.057)
      for(let i=0;i<3;i++)box(g,white,d*(.63+i*.594),1.236,s*25.866,.229,.899,.079).rotation.z=-d*.469
      for(const y of [.132,.966])box(g,0x694633,d*3,y,s*20.5,2.034,.112,1.038)
      for(const z of [-1,1])box(g,0x744f35,d*3,.543,s*20.5+z*.501,.119,1.269,.032).rotation.z=d*.93
    }
    sign(w.root,s>0?'SININE':'PUNANE',0,4.4,s*25.95,7,1.3).rotation.y=s>0?Math.PI:0
  }
  block(g,0,0,5,5,1.2,0x6f7d87)
  batch(g)
  // A ceiling without shadows keeps the house lit by the sky.
  box(w.root,0xfff3e0,0,6.1,0,25,.2,53).castShadow=false
  for(let z=-24;z<=24;z+=4)box(w.root,z%8?0x6b5a4c:0xfff8e4,0,5.9,z,24,z%8?.3:.06,z%8?.25:1.2).castShadow=false
}
function banner(t){
  const o=group(w.root)
  cyl(o,ink,0,1.3,0,.07,2.6,.07)
  waving({on:o,at:[0,2.52,0],size:[.78,.5],mast:.035,look:COLORS[t],moves:true,still:true})
  orb(o,white,0,2.65,0,.16,.16,.16)
  return o
}
export function enter(world){
  w=world;round=-1;busy=false;fresh=true;waitUntil=0;hp=100;botDown=0
  house()
  way(w,-12,0,Math.PI/2,{half:.8,high:2.4})
  flags=[banner(0),banner(1)]
  seen=[0,1].map(t=>flag(w.state['f'+t],w.members,w.now()))
  seenCapture=w.state.last?.t;seenWin=w.state.won?.t
  dummy=figure(w.root,1);dummy.position.set(5,.1,-15)
  sign(dummy,'ARVUTI',0,2.6,0,1.4,.45,'#ad3e36','#fff',true)
  nextShot=w.now()+3000
  respawn()
}
export function enemy(id){return teamOf(id)!==team}
export function bot(){return dummy.visible?dummy.position:null}
export function hitBot(){
  hp-=25;w.toast('Pihtas · arvutil '+Math.max(0,hp)+' elu')
  if(hp<=0){dummy.visible=false;botDown=w.now()+5000;hp=100;w.toast('Arvuti on maas · tuleb 5 s pärast tagasi')}
}
// Retries rebuild the patch from fresh state, so a stale revision never resends old data.
function commit(make,tries=4){
  if(!w)return
  if(busy)return tries&&setTimeout(()=>commit(make,tries-1),120)
  const patch=make()
  if(!patch)return
  busy=true
  w.change(patch,()=>{busy=false},()=>{busy=false;tries&&setTimeout(()=>commit(make,tries-1),80)})
}
export function defeat(){
  const p=w.p,at={x:p.x,y:p.y,z:p.z},t=team
  commit(()=>drop(w.state,t,w.net.id,at,w.members,w.now()))
  respawn();waitUntil=w.now()+WAIT
}
function sight(from,to){
  const n=Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.25)
  for(let k=1;k<n;k++){
    const f=k/n,x=from.x+(to.x-from.x)*f,z=from.z+(to.z-from.z)*f,y=1.25+from.y+(to.y-from.y)*f
    if(w.solids.some(b=>b.h>y&&inside(b,x,z,0)))return false
  }
  return true
}
// The solo bot guards the enemy flag, walking between its stand and the hall.
function guard(){
  const q=dummy.position,now=w.now()
  if(!dummy.visible&&now>botDown){dummy.visible=true;nextShot=now+1500}
  if(!dummy.visible)return
  q.x=5;q.z=side(1-team)*(15+6*Math.sin(now/2600));q.y=.1
  dummy.rotation.y=Math.atan2(q.x-w.p.x,q.z-w.p.z)
  dummy.userData.animate(now/1000,true)
  if(now>nextShot&&now>waitUntil){
    nextShot=now+1400
    if(w.distance(q)<28&&sight(q,w.p)){shotLine(w.root,q,w.p);w.damage(10,null,'Arvuti')}
  }
}
// B1052: a carried flag closes 45 % of the gap per 60 Hz frame and a standing one turns 1.2 rad/s, at any frame rate.
// B1636: on another player it rides with them as drawn (w.drawn, sync.js), not with their newest packet, which is the
// buffer's 100-300 ms ahead; only a flag still more than a metre off (just taken) flies over at that rate.
const carried=rateOf(.45),hold=new T.Vector3()
function place(o,f,t,me,dt){
  if(f.by!==undefined){
    const q=f.by===me?w.p:w.others.find(q=>q.id===f.by)
    o.visible=f.by!==me&&!!q
    if(!q)return
    const at=q===w.p?q:w.drawn?.(q.id)||q
    hold.set(at.x+Math.sin(at.a)*.32,at.y+.25,at.z+Math.cos(at.a)*.32)
    if(at!==q&&o.position.distanceTo(hold)<1)o.position.copy(hold)
    else o.position.lerp(hold,toward(carried,dt))
    o.rotation.y=at.a
  }else{
    const at=f.home?stand(t):f
    o.visible=true;o.position.set(at.x,at.y+(f.home?.08:0),at.z)
    o.rotation.y+=1.2*dt
  }
}
export function tick(dt=1/60){
  const s=w.state,members=w.members,me=w.net.id,p=w.p,now=w.now()
  if(members[0]===me&&!busy&&assign(s.teams,members))commit(()=>{const teams=assign(w.state.teams,w.members);return teams&&{teams}},0)
  if(round!==(s.round||0)||s.teams?.[me]!==undefined&&team!==s.teams[me]){
    if(round>=0)waitUntil=0
    round=s.round||0;respawn()
  }
  const fl=[0,1].map(t=>flag(s['f'+t],members,now))
  const captured=s.last?.t!==seenCapture
  for(const t of [0,1]){
    const msg=news(seen[t],fl[t],t,w.name,captured&&s.last.team!==t)
    if(msg)w.toast(msg)
    place(flags[t],fl[t],t,me,dt)
  }
  seen=fl
  if(captured){
    seenCapture=s.last?.t
    if(s.last){
      // B1633: with the server's rules on (server/minigames.mjs) the server pays the prizes; else this page does.
      const ours=s.last.team===team
      if(ours&&!w.net.games?.has('ctf'))earn(w.stats,prizes.ctf.capture,'ctf')
      w.toast(w.name(s.last.by)+' tõi ära '+flagOf[1-s.last.team]+(ours?' · +'+prizes.ctf.capture+' €':''))
    }
  }
  if(s.won&&s.won.t!==seenWin){
    seenWin=s.won.t
    if(s.won.team===team&&!w.net.games?.has('ctf'))earn(w.stats,prizes.ctf.round,'ctf')
    w.toast(NAMES[s.won.team]+' võitsid vooru'+(s.won.team===team?' · +'+prizes.ctf.round+' €':''))
  }
  // A claim left over from an earlier visit is handed back instead of teleporting the flag.
  if(fresh&&!busy){
    fresh=false
    const mine=[0,1].find(t=>fl[t].by===me)
    if(mine!==undefined)commit(()=>({['f'+mine]:null}))
  }
  const waiting=now<waitUntil
  if(waiting){const at=spawn();p.x=at.x;p.z=at.z}
  if(Math.abs(p.x)>12||Math.abs(p.z)>26||p.y>5.2)respawn()
  if(!waiting&&!busy&&touch(s,team,me,p,members,now))commit(()=>touch(w.state,team,me,w.p,w.members,w.now()),0)
  dummy.visible=dummy.visible&&members.length===1
  if(members.length===1)guard()
  const own=fl[team],theirs=fl[1-team]
  const goal=waiting?'tagasi mängu '+Math.ceil((waitUntil-now)/1000)+' s pärast':
    theirs.by===me?(own.home?'vii '+names[1-team]+' oma lipu juurde':'hoia vastase lipp käes ja too enda oma tagasi'):
    own.t?'too oma lipp maast tagasi':
    own.by!==undefined?'peata '+w.name(own.by)+', ta viib su lippu':
    theirs.by!==undefined?'kaitse lipukandjat: '+w.name(theirs.by):
    'võta '+names[1-team]
  return goal[0].toUpperCase()+goal.slice(1)+' · seis '+(s.scores||[0,0]).join(' – ')+', võit '+GOAL+' lipuga · klõps tulistab · X lahku'
}
const inRound=()=>true
export {inRound as busy}
export function exit(){
  const patch=drop(w.state,team,w.net.id,w.p,w.members,w.now())
  if(patch)w.change(patch)
  w=flags=dummy=seen=null
}

// B925: a blue and a red flag on poles beside the marker.
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  for(const d of [-1,1]){
    cyl(g,ink,d*.6,1.25,0,.07,2.5,.07)
    waving({on:t.g,from:g,at:[d*.6,2.45,0],size:[.72,.46],mast:.035,look:d<0?0x3d6cff:0xe0443a,high:2.5})
  }
}
