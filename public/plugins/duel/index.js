import {box,cyl,sign,group,batch,figure,ink,white} from '../../art.js'
import {solid} from '../../city.js'
import {along,frame} from '../../venues.js'
import {HALF,GATE,corner,out,next,knock,rivals,score,covers,piece,BOT,WAIT,foe,fight,flinch,skill} from './rules.js'
import {better,easier} from '../arena/rules.js'
import {holdGun,raiseArms} from '../../guns.js'
import {shotLine} from '../../shot-line.js'
import * as sound from '../../sound.js'
import {earn} from '../../earn.js'
import {prizes} from '../../earn-rules.js'
// B925: a boxing-style ring on the open lot between the Liinivahe streets in Kopli liinid. It stands
// in the city, so the duel spot shows before anyone joins. The room keeps the ring's own frame.
export const ring=frame(-3499,-2568,0)
const gate=ring.world(GATE.x,GATE.z)
export const manifest={named:true,name:'Kahevõitlus',at:along(gate.x,gate.z),icon:'⚔',color:0xe2473b}
// The mat top is the room floor at y 0.
const MAT=.22
let w,ground,seen,shown,leaving,full,leave
// B968: the two pieces of cover (their meshes, solids and places) and the match against the computer: solo has the shape
// of a real match but stays on this page.
let blocks,walls,boxes,solo,alone,level,rival,mark,hp,raised,last
const named=id=>id===BOT?'Arvuti':w.name(id)
const match=()=>solo||w.state.duel
function setCover(d){
  w.solids=w.solids.filter(q=>!walls.includes(q))
  boxes=covers(d);walls=boxes.map(q=>solid(q.x,q.z,q.w,q.d,q.h));w.solids.push(...walls)
  boxes.forEach((q,i)=>{blocks[i].position.set(q.x,piece.h/2,q.z);blocks[i].rotation.y=q.turned?Math.PI/2:0;blocks[i].updateMatrix()})
}
// The ring in ring coordinates: a raised mat, four corner posts and three ropes a side, the sign behind.
function draw(g){
  box(g,0x37414f,0,.1,0,HALF*2+.8,.2,HALF*2+.8)
  box(g,0x2f6fa8,0,.21,0,HALF*2,.02,HALF*2)
  box(g,white,0,.225,0,.08,.01,HALF*2)
  for(const [i,[x,z]] of [[-1,1],[1,-1],[1,1],[-1,-1]].entries())cyl(g,i<2?(i?0xd63a2f:0x2f62d6):white,x*HALF,.85,z*HALF,.2,1.3,.2)
  for(const y of [.7,1.05,1.4])for(const d of [-1,1]){
    box(g,y>1.2?0xd63a2f:white,0,y,d*HALF,HALF*2,.05,.05)
    box(g,y>1.2?0xd63a2f:white,d*HALF,y,0,.05,.05,HALF*2)
  }
  for(const d of [-1,1]){
    box(g,white,0,.226,d*(HALF-.22),6.6,.01,.05)
    box(g,white,d*(HALF-.22),.226,0,.05,.01,6.6)
    for(const s of [-1,1]){
      const pad=s===d?white:d>0?0xd63a2f:0x2257b2
      box(g,pad,d*(HALF-.084),1,s*(HALF-.084),.27,1.13,.27).rotation.y=.785
      for(const y of [.7,1.05,1.4]){
        box(g,ink,d*(HALF-.49),y,s*HALF,.081,.084,.085)
        box(g,ink,d*HALF,y,s*(HALF-.49),.085,.084,.081)
      }
    }
    for(const y of [.7,1.05])for(const x of [-1.68,1.68]){
      box(g,white,x,y+.175,d*HALF,.062,.386,.033)
      box(g,white,d*HALF,y+.175,x,.033,.386,.062)
    }
  }
  for(const d of [-1,1])cyl(g,ink,d*2.6,1.6,-HALF-.9,.12,3.2,.12)
  batch(g)
  sign(g,'KAHEVÕITLUS',0,2.75,-HALF-.86,5.6,.95,'#8e1f1a','#fff4d6')
  sign(g,'Üks ühe vastu · parim kolmest',0,2,-HALF-.86,3.6,.42,'#202838','#ffffff')
}
// The tile under the marker draws the ring and keeps trees and benches off it.
export function scenery(t){
  ground=t.height(ring.x,ring.z)
  draw(group(t.g,ring.x,ground,ring.z))
  t.keep.push([ring.x,ring.z,HALF+2.5])
}
const mine=()=>match()?.pair.indexOf(w.net.id)??-1
function place(){
  const i=mine(),c=i<0?out(-1):corner(i)
  w.warp(c.x,c.z,c.a)
}
export function enter(world){
  w=world;leave=w.leave;seen=shown=null;leaving=false;full=w.now()
  if(ground==null)draw(group(w.root,0,-MAT,0))
  else{w.outside.visible=true;w.outside.position.set(-ring.x,-ground-MAT,-ring.z);w.outside.updateMatrix()} // B1703: the city root is frozen
  // The ropes hold the fighters in.
  for(const d of [-1,1])w.solids.push(solid(0,d*HALF,HALF*2,.2,1.5),solid(d*HALF,0,.2,HALF*2,1.5))
  walls=[];solo=null;alone=last=w.now();level=0
  blocks=[0xd63a2f,0x2f62d6].map(c=>box(w.root,c,0,piece.h/2,0,piece.w,piece.h,piece.d))
  setCover(w.state.duel)
  rival=figure(w.root,1);holdGun(rival,0);rival.visible=false
  sign(rival,'ARVUTI',0,2.6,0,1.6,.45,'#ad3e36','#fff',true)
  mark=sign(rival,'!',0,3.15,0,.6,.6,'#ffce36','#202838',true)
  w.warp(out(-1).x,out(-1).z,0)
}
// Ten seconds alone bring the computer; a second player sends it away.
function company(members,now){
  const d=w.state.duel,busy=d&&d.pair.includes(w.net.id)&&(!d.winner||now<d.done+1000)
  if(members.length>1||busy){
    alone=now
    if(solo){solo=null;seen=null;rival.visible=false;w.stats.health=100;place();w.toast('Tuli päris vastane · arvuti läks ära')}
  }else if(!solo&&now-alone>WAIT||solo?.winner&&now>solo.done){
    solo=next(null,[w.net.id,BOT],now).duel;shown=null
  }
}
function computer(now,dt){
  rival.visible=!!solo
  if(!solo)return
  const on=!solo.winner&&now>=solo.start
  const did=on?fight(rival.f,dt,w.p,boxes,level):''
  if(did)raised=did==='raise'
  if(!on)raised=false
  const f=rival.f
  rival.position.set(f.x,0,f.z);rival.rotation.y=f.a
  rival.userData.animate(now/1000,on&&f.path.length>0)
  mark.visible=raised;if(raised)raiseArms(rival)
  if(did==='fire'||did==='hit'){
    const aside=did==='hit'?0:Math.random()<.5?-1:1
    shotLine(w.root,rival.position,{x:w.p.x+Math.cos(f.a)*aside,y:w.p.y,z:w.p.z-Math.sin(f.a)*aside})
    sound.shot(w.distance(rival.position))
    if(did==='hit')w.damage(skill(level).hit,null,'Arvuti') // may end the round: defeat()
  }
}
export function bot(){return solo&&!solo.winner&&w.now()>=solo.start?rival.position:null}
export function hitBot(){
  if(!bot())return
  hp-=25
  if(flinch(rival.f,w.p,boxes))raised=false
  if(hp>0)return w.toast('Pihtas · arvutil '+hp+' elu')
  solo=knock(solo,BOT,w.now()).duel
  if(solo.winner)level=better(level)
}
// Losing to the computer costs nothing, as beating it pays nothing (wounds.js).
export const practice=()=>!!solo
export function enemy(id){return rivals(w.state.duel,w.net.id,id,w.now())}
export function defeat(){
  if(solo){
    const next=knock(solo,w.net.id,w.now())
    if(next){solo=next.duel;if(solo.winner)level=easier(level)}
    w.stats.health=100
    return
  }
  const patch=knock(w.state.duel,w.net.id,w.now())
  if(patch)w.change(patch)
}
export function tick(){
  const members=w.members,now=w.now(),dt=Math.min(.1,(now-last)/1000);last=now
  company(members,now)
  const d=match()
  if(!solo&&(!d||d.pair.every(id=>members.includes(id))))full=now
  if(!solo&&members[0]===w.net.id){const patch=next(d,members,now,now-full);if(patch)w.change(patch)}
  if(!d||!d.pair.includes(w.net.id)){
    if(d&&!d.winner){cover(d);return 'Vaata võitlust · '+score(d,named)+' · X lahku'}
    return 'Oota vastast · '+(members.length>1?'':'arvuti tuleb '+Math.max(1,Math.ceil((WAIT-(now-alone))/1000))+' s pärast · ')+'X lahku'
  }
  // A new round puts both fighters back in their corners with full health.
  const key=d.pair.join()+':'+d.round
  if(seen!==key){seen=key;cover(d);place();w.stats.health=100;if(solo&&!d.winner){rival.f=foe();hp=skill(level).life;raised=false}}
  computer(now,dt)
  if(!w)return
  if(d.winner){
    if(shown!==key){
      shown=key
      // B1633: with the server's rules on (server/minigames.mjs) the server pays the prize; else this page does.
      if(solo)w.toast(d.winner===BOT?'Arvuti võitis · proovi uuesti':'Võit arvuti vastu! · raha saab päris vastase võitmisest')
      else if(d.winner===w.net.id){if(!w.net.games?.has('duel'))earn(w.stats,prizes.duel,'duel');w.toast((d.forfeit?'Vastane lahkus · ':'')+'Võit! · +'+prizes.duel+' €')}
      else w.toast(w.name(d.winner)+' võitis')
    }
    // Both fighters step out of the ring at the gate, side by side.
    if(!solo&&now>d.done&&!leaving&&(leaving=true))leave()
    return 'Oota uut matši · võitis '+named(d.winner)+' · '+score(d,named)+(solo?' · uus matš kohe · X lahku':'')
  }
  const wait=Math.ceil((d.start-now)/1000)
  return (wait>0?'Valmistu · '+wait:'Tulista vastane maha · klõps tulistab')+' · voor '+(d.round+1)+' · '+score(d,named)+' · X lahku'
}
// The pieces move when a round's place differs from the one they stand in.
let stood=''
function cover(d){const key=d.pair.join()+':'+d.round;if(stood!==key){stood=key;setCover(d)}}
export const state=()=>w&&{solo,level,hp,raised,mode:rival.f?.mode,at:rival.f&&[rival.f.x,rival.f.z],boxes}
export function exit(){
  // Everyone leaves by the gate; the two fighters take its two sides.
  const i=mine(),o=ring.world(out(i).x,out(i).z)
  w.back={x:o.x,y:w.back?.y||0,z:o.z,a:out(i).a}
  w.outside.position.set(0,0,0);w.outside.updateMatrix();w=solo=rival=mark=blocks=null;stood=''
}
