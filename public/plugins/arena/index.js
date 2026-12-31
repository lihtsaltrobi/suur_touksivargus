import {way} from '../../room-door.js'
import {box,sign,group,batch,figure,ink} from '../../art.js'
import {aside} from '../../city.js'
import {along,spot} from '../../venues.js'
import {earn} from '../../earn.js'
import {prizes} from '../../earn-rules.js'
import {holdGun,raiseArms} from '../../guns.js'
import {shotLine} from '../../shot-line.js'
import * as sound from '../../sound.js'
import {cover,foe,step,flinch,skill,better,easier,top} from './rules.js'
// Telliskivi Loomelinnak, the old railway depot yard off Telliskivi tänav.
export const manifest={name:'Depot 62',at:along(-305,-169),icon:'✛',color:0xff584b}
let w,dummy,sign_,hp,round,team,bot_,level,streak,best,last,raised,before
function respawn(){
  const teams=w.state.teams||{}
  team=teams[w.net.id]??(w.members.indexOf(w.net.id)%2)
  w.warp(0,team?-10:10,team?Math.PI:0)
  hp=skill(level).life;bot_=foe(team);raised=false
}
export function enter(world){
  w=world;round=-1;level=streak=best=0;last=w.now()
  box(w.root,0xa5aaa7,0,-.12,0,32,.24,28)
  const trim=group(w.root)
  for(const q of cover)w.wall(q.x,q.z,q.w,q.d,q.h,q.color)
  for(const s of [-1,1]){
    w.wall(0,s*14,32,.5,5,s===1?0x438ab1:0xdd6048)
    w.wall(s*16,0,.5,28,5,0xdfbb89)
    // Ribbed containers, with a different end for the locking bars.
    const bin=group(trim,6*s,0,0,s===1?0:Math.PI)
    for(const d of [-1,1]){
      for(let i=-5;i<=5;i++)box(bin,0x295967,i*.431,1.43,d*1.206,.087,2.58,.029)
      for(const y of [.115,2.79])box(bin,ink,0,y,d*1.209,5,.149,.036)
      box(bin,0x295967,-2.505,1.45,d*.581,.035,2.642,1.107)
      box(bin,0xa9bbc0,-2.538,1.443,d*.391,.042,2.512,.062)
      box(bin,0xffbd37,-2.568,1.179,d*.505,.042,.087,.316)
      for(const y of [.181,1.173])box(trim,0x714124,-4*s,y,6*s+d*1.007,2.966,.103,.034)
    }
    box(bin,0xffcf5a,1.62,1.936,1.238,.657,.511,.047)
    box(bin,ink,1.62,1.932,1.268,.079,.342,.035).rotation.z=.62
    sign(w.root,s===1?'SININE':'PUNANE',0,3,s*13.7,7,1.3).rotation.y=s===1?Math.PI:0
  }
  // B2063: the way out on the side, as far from the one team as from the other.
  way(w,-15.75,0,Math.PI/2,{half:.9,high:2.6})
  batch(w.root)
  dummy=figure(w.root,1);holdGun(dummy,0)
  sign(dummy,'ARVUTI',0,2.6,0,1.6,.45,'#ad3e36','#fff',true)
  // The sign that it is about to shoot.
  sign_=sign(dummy,'!',0,3.15,0,.6,.6,'#ffce36','#202838',true)
  respawn()
}
export function enemy(id){return (w.state.teams?.[id]??w.members.indexOf(id)%2)!==team}
export function bot(){return dummy.visible?dummy.position:null}
function finish(winner){
  const scores=[...(w.state.scores||[0,0])]
  scores[winner]++
  w.change({scores,round:round+1,end:w.now()+60000})
}
export function defeat(){lost();finish(1-team);respawn()}
export function hitBot(){
  if(hp<=0)return
  hp-=25
  if(flinch(bot_))raised=false
  if(hp>0)return w.toast('Pihtas · arvutil '+hp+' elu')
  // B968: rounds won in a row against the computer go to the shared board; each makes it better.
  streak++;best=Math.max(best,streak);level=better(level);w.score?.('arena',streak)
  finish(team)
}
function lost(){streak=0;level=easier(level)}
// The computer alone against one player (rules.js): it steps out of cover, raises its gun and shoots.
function duel(now){
  const dt=Math.min(.1,(now-last)/1000),did=step(bot_,dt,w.p,level)
  if(did==='raise'||did==='lower'||did==='fire'||did==='hit')raised=did==='raise'
  if(did==='fire'||did==='hit'){
    // A miss goes past beside the player.
    const side=did==='hit'?0:Math.random()<.5?-1.1:1.1,a=bot_.a
    shotLine(w.root,dummy.position,{x:w.p.x+Math.cos(a)*side,y:w.p.y,z:w.p.z-Math.sin(a)*side})
    sound.shot(w.distance(dummy.position))
    if(did==='hit')w.damage(skill(level).hit,null,'Arvuti')
  }
  if(!w)return
  dummy.position.set(bot_.x,.1,bot_.z);dummy.rotation.y=bot_.a
  dummy.userData.animate(now/1000,bot_.mode==='walk'||bot_.mode==='back')
  sign_.visible=raised
  if(raised)raiseArms(dummy)
}
export function tick(){
  const s=w.state,players=w.members
  if(players[0]===w.net.id&&players.some(id=>s.teams?.[id]===undefined)){
    w.change({teams:Object.fromEntries(players.map((id,i)=>[id,i%2])),end:s.end||w.now()+60000})
  }
  if(round!==(s.round||0)||s.teams?.[w.net.id]!==undefined&&team!==s.teams[w.net.id]){
    // B1633: with the server's rules on (server/minigames.mjs) the server pays the prize; else this page does.
    if(round>=0&&s.scores?.[team]>(w.lastScore||0)){if(!w.net.games?.has('arena'))earn(w.stats,prizes.arena,'arena');w.toast('Voor võidetud · +'+prizes.arena+' €')}
    // Alone, a round won or lost gives full health back; one that ran out does not, and ends the row of wins.
    if(round>=0&&players.length===1){if((s.scores||[0,0]).join()!==before)w.stats.health=100;else streak=0}
    before=(s.scores||[0,0]).join()
    round=s.round||0;respawn();w.lastScore=s.scores?.[team]||0
  }
  dummy.visible=players.length===1
  const now=w.now()
  if(dummy.visible)duel(now)
  last=now
  if(s.end&&w.now()>s.end&&players[0]===w.net.id)w.change({round:round+1,end:w.now()+60000})
  const left=Math.max(0,Math.ceil(((s.end||now)-now)/1000))+' s · klõps tulistab · X lahku'
  if(players.length===1)return 'Tulista arvuti maha · tase '+(level+1)+'/'+(top+1)+' · võite järjest '+streak+' · aega '+left
  return 'Tulista '+(team?'sinised':'punased')+' maha · voor '+(round+1)+' · '+(s.scores||[0,0]).join(' : ')+' · '+left
}
// For the browser check.
export const state=()=>w&&{level,streak,hp,raised,mode:bot_.mode}
export const busy=()=>true
export function exit(){w=dummy=sign_=bot_=null}

// B925: sandbags and a red and blue team board beside the marker show the shooting yard before joining.
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  for(const [x,y] of [[-.45,.18],[.45,.18],[0,.5]])box(g,0x9b8a62,x,y,0,.85,.32,.45)
  for(const d of [-1,1])box(g,ink,d*.9,1.1,-.35,.08,2.2,.08)
  sign(g,'PUNANE · SININE',0,1.85,-.32,1.9,.5,'#ad3e36','#fff')
}
