import {box,cyl,sign,group,batch,ink,white} from '../../art.js'
import {solid} from '../../city.js'
import {along,frame} from '../../venues.js'
import {HALF,GATE,corner,out,next,knock,rivals,score} from './rules.js'
import {earn} from '../../earn.js'
import {prizes} from '../../earn-rules.js'
// B925: a boxing-style ring on the open lot between the Liinivahe streets in Kopli liinid. It stands
// in the city, so the duel spot shows before anyone joins. The room keeps the ring's own frame.
export const ring=frame(-3499,-2568,0)
const gate=ring.world(GATE.x,GATE.z)
export const manifest={name:'Kahevõitlus',at:along(gate.x,gate.z),icon:'⚔',color:0xe2473b}
// The mat top is the room floor at y 0.
const MAT=.22
let w,ground,seen,shown,leaving,full,leave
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
  sign(g,'1 vs 1 · parim kolmest',0,2,-HALF-.86,3.6,.42,'#202838','#ffffff')
}
// The tile under the marker draws the ring and keeps trees and benches off it.
export function scenery(t){
  ground=t.height(ring.x,ring.z)
  draw(group(t.g,ring.x,ground,ring.z))
  t.keep.push([ring.x,ring.z,HALF+2.5])
}
const mine=()=>w.state.duel?.pair.indexOf(w.net.id)??-1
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
  w.warp(out(-1).x,out(-1).z,0)
}
export function enemy(id){return rivals(w.state.duel,w.net.id,id,w.now())}
export function defeat(){
  const patch=knock(w.state.duel,w.net.id,w.now())
  if(patch)w.change(patch)
}
export function tick(){
  const d=w.state.duel,members=w.members,now=w.now()
  if(!d||d.pair.every(id=>members.includes(id)))full=now
  if(members[0]===w.net.id){const patch=next(d,members,now,now-full);if(patch)w.change(patch)}
  if(!d||!d.pair.includes(w.net.id)){
    if(d&&!d.winner)return 'Pealtvaataja · '+score(d,w.name)+' · X leave'
    return 'Ootan vastast · '+members.length+'/2 · X leave'
  }
  // A new round puts both fighters back in their corners with full health.
  const key=d.pair.join()+':'+d.round
  if(seen!==key){seen=key;place();w.stats.health=100}
  if(d.winner){
    if(shown!==key){
      shown=key
      // B1633: with the server's rules on (server/minigames.mjs) the server pays the prize; else this page does.
      if(d.winner===w.net.id){if(!w.net.games?.has('duel'))earn(w.stats,prizes.duel,'duel');w.toast((d.forfeit?'Vastane lahkus · ':'')+'Võit! · +€'+prizes.duel)}
      else w.toast(w.name(d.winner)+' võitis')
    }
    // Both fighters step out of the ring at the gate, side by side.
    if(now>d.done&&!leaving&&(leaving=true))leave()
    return 'Võitja '+w.name(d.winner)+' · '+score(d,w.name)
  }
  const wait=Math.ceil((d.start-now)/1000)
  return (wait>0?'Valmis… '+wait:'Võitle! · Click to fire')+' · Raund '+(d.round+1)+' · '+score(d,w.name)+' · X leave'
}
export function exit(){
  // Everyone leaves by the gate; the two fighters take its two sides.
  const i=mine(),o=ring.world(out(i).x,out(i).z)
  w.back={x:o.x,y:w.back?.y||0,z:o.z,a:out(i).a}
  w.outside.position.set(0,0,0);w.outside.updateMatrix();w=null
}
