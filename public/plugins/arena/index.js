import {box,sign,person,ink,white} from '../../art.js'
import {aside} from '../../city.js'
import {along,spot} from '../../venues.js'
// Telliskivi Loomelinnak, the old railway depot yard off Telliskivi tänav.
export const manifest={name:'Depot 62',at:along(-305,-169),icon:'✛',color:0xff584b}
let w,dummy,hp,next,round,team
function respawn(){
  const teams=w.state.teams||{}
  team=teams[w.net.id]??(w.members.indexOf(w.net.id)%2)
  w.warp(0,team?-10:10,team?Math.PI:0)
  hp=100;next=w.now()+2600
}
export function enter(world){
  w=world;round=-1
  box(w.root,0xa5aaa7,0,-.12,0,32,.24,28)
  for(const s of [-1,1]){
    w.wall(0,s*14,32,.5,5,s===1?0x438ab1:0xdd6048)
    w.wall(s*16,0,.5,28,5,0xdfbb89)
    w.wall(6*s,0,5,2.4,2.9,0x337481)
    w.wall(-4*s,6*s,3,2,1.35,0xd18d4f)
    w.wall(12*s,-6*s,3,4,4,0xa65740)
    sign(w.root,s===1?'SININE':'PUNANE',0,3,s*13.7,7,1.3).rotation.y=s===1?Math.PI:0
  }
  dummy=person(w.root,1);dummy.position.set(0,.1,-8)
  sign(dummy,'BOT',0,2.6,0,1.4,.45,'#ad3e36','#fff',true)
  respawn()
}
export function enemy(id){return (w.state.teams?.[id]??w.members.indexOf(id)%2)!==team}
export function bot(){return dummy.visible?dummy.position:null}
function finish(winner){
  const scores=[...(w.state.scores||[0,0])]
  scores[winner]++
  w.change({scores,round:round+1,end:w.now()+60000})
}
export function defeat(){finish(1-team);respawn()}
export function hitBot(){hp-=25;w.toast('Bot · '+hp+' HP');if(hp<=0)finish(team)}
export function tick(){
  const s=w.state,players=w.members
  if(players[0]===w.net.id&&players.some(id=>s.teams?.[id]===undefined)){
    w.change({teams:Object.fromEntries(players.map((id,i)=>[id,i%2])),end:s.end||w.now()+60000})
  }
  if(round!==(s.round||0)||s.teams?.[w.net.id]!==undefined&&team!==s.teams[w.net.id]){
    if(round>=0&&s.scores?.[team]>(w.lastScore||0)){w.stats.money+=20;w.toast('Round won · +€20')}
    round=s.round||0;respawn();w.lastScore=s.scores?.[team]||0
  }
  dummy.visible=players.length===1
  if(dummy.visible){
    dummy.position.z=team?8:-8
    dummy.position.x=Math.sin(w.now()/1400)*1.6
    dummy.rotation.y=team?0:Math.PI
    if(w.now()>next){w.damage(10,null,'Bot');next=w.now()+2800}
  }
  if(s.end&&w.now()>s.end&&players[0]===w.net.id)w.change({round:round+1,end:w.now()+60000})
  return (team?'Red':'Blue')+' · Round '+(round+1)+' · '+(s.scores||[0,0]).join(' – ')+' · '+Math.max(0,Math.ceil(((s.end||w.now())-w.now())/1000))+'s · Click to fire · X leave'
}
export function exit(){w=dummy=null}

// B925: sandbags and a red and blue team board beside the marker show the shooting yard before joining.
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  for(const [x,y] of [[-.45,.18],[.45,.18],[0,.5]])box(g,0x9b8a62,x,y,0,.85,.32,.45)
  for(const d of [-1,1])box(g,ink,d*.9,1.1,-.35,.08,2.2,.08)
  sign(g,'PUNANE · SININE',0,1.85,-.32,1.9,.5,'#ad3e36','#fff')
}
