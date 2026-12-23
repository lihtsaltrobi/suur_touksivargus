import {box,sign,group,batch,bake,ink,figure,yellow} from '../../art.js'
import {solid,aside} from '../../city.js'
import {along,spot} from '../../venues.js'
import {shotLine} from '../../shot-line.js'
import {earn} from '../../earn.js'
import {prizes} from '../../earn-rules.js'
import {GOAL} from './rules.js'
import {toward,linearRate} from '../../frame-rules.js'
// Balti Jaama Turg, in the courtyard in front of the market stalls.
export const manifest={name:'Klotsisõda',at:along(-3.3,-253.5),icon:'■',color:0xffbc18}
// Blocks are 1.5 m cubes: tall enough to stop a shot fired from the floor, low enough to jump onto.
const S=1.5,HALF=S/2,REACH=1.7,EDGE=13
const START=[[0,4.5],[-3.5,5],[3.5,5.5],[9.5,1],[6,10]].flatMap(([x,z])=>[[x,z],[-x,-z]])
let w,team,round,held,busy,blocks,rects,dummy,hp,nextShot,nextSend,seenWin,slams,lastScore
const teamOf=id=>w.state.teams?.[id]??w.members.indexOf(id)%2
// Health carries across rooms, so only a knockout reset heals, not walking in.
function respawn(heal){
  team=teamOf(w.net.id)
  w.warp(0,team?-10:10,team?Math.PI:0)
  if(heal)w.stats.health=100
  held=-1;hp=100;nextShot=w.now()+2500
}
// The complete moving block follows the existing interpolated centre.
function cargo(x,z){
  const g=group(w.root,x,HALF,z)
  box(g,yellow,0,0,0,S,S,S)
  for(const d of [-1,1]){
    for(const s of [-1,1]){
      box(g,ink,d*.537,0,s*HALF,.109,S,.021)
      box(g,ink,d*.537,s*HALF,0,.109,.021,S)
      box(g,ink,d*HALF,0,s*.537,.021,S,.109)
      box(g,ink,0,d*HALF,s*.537,S,.022,.109)
    }
    box(g,0xfdf1c9,0,.061,d*HALF,.525,.328,.022)
    box(g,ink,0,.061,d*.767,.353,.068,.017)
  }
  return bake(g,'blocks-cargo')
}
export function enter(world){
  w=world;round=-1;held=-1;busy=false;rects=[];slams=new Set();seenWin=w.state.won?.t;lastScore=0;nextSend=0
  box(w.root,0xcdd3d6,0,-.12,0,27,.24,27)
  for(let i=-12;i<=12;i+=3){box(w.root,0xb4bcc1,i,.005,0,.05,.01,26);box(w.root,0xb4bcc1,0,.005,i,26,.01,.05)}
  const wall=(x,z,width,depth,h,c)=>{w.wall(x,z,width,depth,h,c);rects.push({x,z,w:width,d:depth,h})}
  for(const s of [-1,1]){
    w.wall(0,s*(EDGE+.25),27,.5,6,s===1?0x438ab1:0xdd6048)
    w.wall(s*(EDGE+.25),0,.5,27,6,0xaab3b9)
    wall(7*s,-3*s,4,3,1.5,0x8b98a1)
    wall(-4*s,8*s,4,.6,2.4,0x6f7d87)
    wall(9*s,7*s,.6,4,2.4,0x6f7d87)
    wall(11*s,-10.5*s,3,3,4.5,0x8b98a1)
    sign(w.root,s===1?'SININE':'PUNANE',0,4.4,s*(EDGE-.05),7,1.3).rotation.y=s===1?Math.PI:0
  }
  wall(0,0,3,3,3.2,0x55626c)
  const trim=group(w.root)
  for(const d of [-1,1]){
    for(const y of [.3,2.868]){
      box(trim,ink,0,y,d*1.501,3,.224,.036)
      box(trim,ink,d*1.501,y,0,.036,.224,3)
    }
    for(let i=-2;i<=2;i++){
      box(trim,yellow,i*.384,1.611,d*1.511,.165,.732,.049).rotation.z=-.42
      box(trim,yellow,d*1.511,1.611,i*.384,.049,.732,.165).rotation.x=.42
    }
  }
  batch(w.root)
  blocks=START.map(([x,z])=>{
    const body=solid(x,z,S,S,S);w.solids.push(body)
    return {x,z,body,mesh:cargo(x,z),live:null,owner:0,sliding:false}
  })
  dummy=figure(w.root,1);dummy.position.set(0,.1,-11.5)
  sign(dummy,'ARVUTI',0,2.6,0,1.4,.45,'#ad3e36','#fff',true)
  respawn()
}
export function enemy(id){return teamOf(id)!==team}
export function bot(){return dummy.visible?dummy.position:null}
function finish(winner,r=round,tries=4){
  const s=w.state
  if((s.round||0)!==r)return
  const scores=[...(s.scores||[0,0])],patch={round:r+1}
  scores[winner]++
  if(scores[winner]>=GOAL){patch.won={team:winner,t:w.now()};scores.fill(0)}
  patch.scores=scores
  START.forEach((_,i)=>patch['b'+i]=null)
  w.change(patch,null,()=>tries&&setTimeout(()=>w&&finish(winner,r,tries-1),80))
}
export function defeat(){finish(1-team);respawn()}
export function hitBot(){hp-=25;w.toast('Pihtas · arvutil '+Math.max(0,hp)+' elu');if(hp<=0)finish(team)}
export function receive(e,by){
  const [i,x,z]=Array.isArray(e.k)?e.k:[]
  if(blocks[i]&&w.state['b'+i]?.o===by&&Number.isFinite(x)&&Number.isFinite(z))blocks[i].live={x,z}
}
// What stops block i from occupying x,z: true for walls and blocks, the player or bot when a body is in the way.
function blocker(i,x,z){
  if(Math.abs(x)>EDGE-HALF||Math.abs(z)>EDGE-HALF)return true
  if(rects.some(r=>Math.abs(x-r.x)<HALF+r.w/2&&Math.abs(z-r.z)<HALF+r.d/2))return true
  if(blocks.some((b,j)=>j!==i&&Math.abs(x-b.x)<S-.02&&Math.abs(z-b.z)<S-.02))return true
  const bodies=[...w.others]
  if(dummy.visible)bodies.push({id:'bot',...dummy.position})
  return bodies.find(q=>q.y<S-.3&&Math.abs(x-q.x)<HALF+.38&&Math.abs(z-q.z)<HALF+.38)||null
}
function place(b,i,dt){
  const st=w.state['b'+i],me=w.net.id
  b.owner=st?.o&&w.members.includes(st.o)?st.o:0
  b.sliding=false
  if(held===i&&b.owner!==me&&!busy)held=-1
  if(b.owner===me&&held!==i&&!busy){
    // A stale claim, for example after rejoining the room.
    busy=true;const free=()=>{busy=false}
    w.change({['b'+i]:{x:st.x,z:st.z}},free,free)
  }
  if(b.owner&&b.owner!==me){
    const at=b.live||st;b.x=at.x;b.z=at.z
  }else if(held!==i){
    // If the holder left before their release arrived, keep the last dragged position, not the grab spot.
    if(!st?.o)b.live=null
    const [x,z]=b.live?[b.live.x,b.live.z]:st?[st.x,st.z]:START[i]
    const u=st?.t&&!b.live?Math.max(0,Math.min(1,(w.now()-st.t)/st.ms)):1
    b.sliding=u<1
    b.x=u<1?st.fx+(x-st.fx)*u:x;b.z=u<1?st.fz+(z-st.fz)*u:z
  }
  b.body.x=b.x;b.body.z=b.z
  const f=held===i?1:toward(linearRate(20),dt) // B1052: alike at any frame rate
  b.mesh.position.x+=(b.x-b.mesh.position.x)*f;b.mesh.position.z+=(b.z-b.mesh.position.z)*f
  b.mesh.position.y=HALF+(b.owner?.06:0)
}
function grab(i){
  if(busy)return
  const b=blocks[i];busy=true
  w.change({['b'+i]:{x:b.x,z:b.z,o:w.net.id}},()=>{busy=false;held=i},()=>{busy=false})
}
function drop(extra){
  if(held<0||busy)return
  const i=held,b=blocks[i];busy=true
  w.change({['b'+i]:{x:b.x,z:b.z,...extra}},()=>{busy=false;held=-1},()=>{busy=false})
}
function drag(){
  if(busy)return
  const b=blocks[held],p=w.p
  // Swing the block around the player instead of cutting straight through them.
  let a=Math.atan2(b.x-p.x,b.z-p.z),r=Math.hypot(b.x-p.x,b.z-p.z)
  let turn=p.a+Math.PI-a
  turn=Math.atan2(Math.sin(turn),Math.cos(turn))
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(turn)*REACH,Math.abs(REACH-r))/.3))
  for(let k=0;k<n;k++){
    a+=turn/n;r+=(REACH-r)/(n-k)
    const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r
    // Sliding along a wall must never pull the block into the holder, or the engine traps them.
    const step=[[x,z],[x,b.z],[b.x,z]].find(([x,z])=>(Math.abs(x-p.x)>HALF+.4||Math.abs(z-p.z)>HALF+.4)&&!blocker(held,x,z))
    if(!step)break
    b.x=step[0];b.z=step[1]
  }
  // A jump keeps the block. Climbing onto a wall or pillar lets go.
  if(Math.hypot(b.x-p.x,b.z-p.z)>3.2||p.y>S+.6)return drop()
  if(w.now()>nextSend){w.emit({k:[held,b.x,b.z]});nextSend=w.now()+50}
}
function shove(){
  if(held<0||busy)return
  const i=held,b=blocks[i],dx=-Math.sin(w.p.a)*.1,dz=-Math.cos(w.p.a)*.1
  let x=b.x,z=b.z,hit
  for(let d=0;d<10;d+=.1){
    const q=blocker(i,x+dx,z+dz)
    if(q){hit=q.id;break}
    x+=dx;z+=dz
  }
  const far=Math.hypot(x-b.x,z-b.z)
  if(far<.4)return w.toast('Siin pole ruumi lükata')
  // A slam needs a run-up, so walking a block into someone does nothing.
  if(far<1.5||hit!=='bot'&&!(hit&&enemy(hit)))hit=undefined
  const ms=Math.round(far/16*1000)
  drop({x,z,fx:b.x,fz:b.z,t:w.now(),ms,by:w.net.id,hit})
  if(hit==='bot')setTimeout(()=>w&&dummy.visible&&hitBot(),ms)
}
// Keys also work when the engine still shows the previous frame's prompt.
export function key(k){if(k==='KeyF')drop();if(k==='KeyE')shove()}
function sight(from,to){
  const n=Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.25)
  for(let k=1;k<n;k++){
    const f=k/n,x=from.x+(to.x-from.x)*f,z=from.z+(to.z-from.z)*f,y=1.25+from.y+(to.y-from.y)*f
    if(rects.some(r=>r.h>y&&Math.abs(x-r.x)<r.w/2&&Math.abs(z-r.z)<r.d/2))return false
    if(S>y&&blocks.some(b=>Math.abs(x-b.x)<HALF&&Math.abs(z-b.z)<HALF))return false
  }
  return true
}
export function tick(dt){
  const s=w.state,players=w.members,me=w.net.id,p=w.p
  if(players[0]===me&&players.some(id=>s.teams?.[id]===undefined)){
    w.change({teams:Object.fromEntries(players.map((id,i)=>[id,i%2]))})
  }
  if(round!==(s.round||0)||s.teams?.[me]!==undefined&&team!==s.teams[me]){
    // B1633: with the server's rules on (server/minigames.mjs) the server pays the prizes; else this page does.
    if(round>=0&&s.scores?.[team]>lastScore){if(!w.net.games?.has('blocks'))earn(w.stats,prizes.blocks.point,'blocks');w.toast('Punkt · +'+prizes.blocks.point+' €')}
    respawn(round>=0&&round!==(s.round||0));round=s.round||0;lastScore=s.scores?.[team]||0
  }
  if(s.won&&s.won.t!==seenWin){
    seenWin=s.won.t
    if(s.won.team===team&&!w.net.games?.has('blocks'))earn(w.stats,prizes.blocks.match,'blocks')
    w.toast((s.won.team?'Punased':'Sinised')+' võitsid mängu'+(s.won.team===team?' · +'+prizes.blocks.match+' €':''))
  }
  blocks.forEach((b,i)=>place(b,i,dt))
  if(held>=0)drag()
  for(const [i,b] of blocks.entries()){
    // A block moved by someone else can end up on top of us. Step out so the engine never traps the player.
    const dx=p.x-b.x,dz=p.z-b.z,r=HALF+.33
    if(i!==held&&p.y<S-.32&&Math.abs(dx)<r-.02&&Math.abs(dz)<r-.02){
      if(Math.abs(dx)>Math.abs(dz))p.x=b.x+(dx<0?-r:r)
      else p.z=b.z+(dz<0?-r:r)
    }
    const st=s['b'+i]
    if(st?.hit===me&&!slams.has(st.t)&&w.now()>=st.t+st.ms){
      slams.add(st.t)
      if(w.now()<st.t+st.ms+2000){w.toast(w.name(st.by)+' lükkas klotsi sulle otsa');w.damage(25,st.by)}
    }
  }
  if(Math.abs(p.x)>EDGE+.6||Math.abs(p.z)>EDGE+.6)w.warp(0,team?-10:10,team?Math.PI:0)
  if(held>=0)w.prompt('E','Lükka klots hooga minema',shove)
  else if(p.y<1){
    const near=blocks.map((b,i)=>[w.distance(b),i,b]).filter(([d,,b])=>d<2.5&&!b.owner&&!b.sliding).sort((a,b)=>a[0]-b[0])[0]
    if(near)w.prompt('F','Võta klotsist kinni',()=>grab(near[1]))
  }
  dummy.visible=players.length===1
  if(dummy.visible){
    const q=dummy.position
    q.z=team?11.5:-11.5;q.x=Math.sin(w.now()/1100)*5
    dummy.rotation.y=Math.atan2(q.x-p.x,q.z-p.z)
    dummy.userData.animate(w.now()/1000,true)
    if(w.now()>nextShot){
      nextShot=w.now()+1500
      if(sight(q,p)){shotLine(w.root,q,p);w.damage(10,null,'Arvuti')}
    }
  }
  const score=(s.scores||[0,0]).join(' – ')
  return (team?'Punased':'Sinised')+' · '+score+' · mäng '+GOAL+' punktini · '+(held>=0?'F lase lahti · E lükka':'F võta klots')+' · klõps tulistab · X lahku'
}
export function exit(){
  if(held>=0)w.change({['b'+held]:{x:blocks[held].x,z:blocks[held].z}})
  w=dummy=blocks=rects=slams=null
}

// B925: a small stack of the arena's yellow blocks beside the marker.
export function scenery(t){
  const g=aside(t,spot(manifest.at))
  for(const [x,y,z] of [[-.42,.38,0],[.42,.38,.1],[0,1.13,.05]])box(g,yellow,x,y,z,.75,.75,.75).rotation.y=x*.4
}
