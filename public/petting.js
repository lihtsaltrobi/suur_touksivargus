// B1082: petting a cat or a dog on the street. E stops the animal, brings the player beside it and plays
// the scene 'pet' of acts.js; the others get the event and stop their copy of the animal too.
import {inside} from './city.js'
import {girth} from './animals.js'
import {length,near,strip,standoff,validPet,pause} from './stroke-rules.js'
import {stops} from './props-rules.js'
import {toast} from './hud.js'
import {G,onFrame,onPrompt,onEvent,ask,testApi,p,w,net,town,acts,distance,down,seldom} from './game.js'

const {actors}=G
let step=null
const animals=()=>[...town.tiles.values()].flatMap(t=>t.animals).filter(a=>a.kind==='cat'||a.kind==='dog')
// Every game builds a tile's animals in the same order.
const idOf=f=>{for(const [k,t] of town.tiles){const i=t.animals.indexOf(f);if(i>=0)return k+':'+i}return ''}
const byId=id=>{const [k,i]=id.split(':');return town.tiles.get(k)?.animals[+i]}
const shape=(kind,q,actor)=>({...actor?.userData.girth??girth(kind),x:q.x,y:q.y,z:q.z,a:q.a})
const placed=f=>shape(f.kind,{...f.actor.position,x:f.actor.position.x,y:f.actor.userData.ground,z:f.actor.position.z,a:f.actor.rotation.y},f.actor)
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
// The walk to where the hand reaches it, and the turn towards it. B1785: for the crocodile too (anne-beach.js).
export const approach=to=>{step={from:{x:p.x,z:p.z,a:p.a},to,at:G.elapsed};stepping()}
function stroke(friend){
  const me=actors.get('me')
  if(!me?.body||me.act||friend.last===null)return
  friend.until=net.now()/1000+length
  const s=placed(friend),to=standoff(s,p)
  approach(to)
  acts.pet(me,strip(s,to),s.back,G.elapsed)
  net.emit({act:'pet',kind:friend.kind,id:idOf(friend),held:+friend.held.toFixed(3),last:+friend.last.toFixed(3),until:+friend.until.toFixed(3),x:+s.x.toFixed(2),y:+s.y.toFixed(2),z:+s.z.toFixed(2),a:+s.a.toFixed(2)})
  toast(friend.kind==='cat'?'Nurr':'Auh')
}
// Pet an animal only when no vehicle action applies.
onPrompt(190,()=>{
  if(actors.get('me')?.act?.kind==='pet')return true
  const friend=animals().find(a=>distance(a.actor.position)<1.6&&Math.abs(a.actor.position.y-p.y)<1)
  return !!friend&&ask('E',friend.kind==='cat'?'Paita kassi':'Paita koera',()=>stroke(friend))
})
// The last steps to the animal, unless something solid is in the way; walking off ends the scene.
const stepping=onFrame(221,()=>{
  if(!step)return seldom
  const u=(G.elapsed-step.at)/near,me=actors.get('me')
  if(w.game||p.moving||p.ride||p.jump||down()){if(me)acts.stop(me,'pet');step=null;return}
  const k=Math.min(1,u),e=k*k*(3-2*k),x=step.from.x+(step.to.x-step.from.x)*e,z=step.from.z+(step.to.z-step.from.z)*e
  if(!G.walls.some(b=>b.h>p.y+.32&&inside(b,x,z,.3))&&!stops(G.props,inside,p.x,p.z,x,z,p.y)){p.x=x;p.z=z}
  p.a=step.from.a+turn(step.from.a,step.to.a)*e
  if(me?.act?.kind!=='pet'&&u>1)step=null
})
onEvent(141,(e,by)=>{
  const now=net.now()/1000
  if(e.act!=='pet'||by===net.id||w.game||!validPet(e,now))return
  // This game's copy of the animal stops where the sender's did, and stays in step with it afterwards.
  const friend=byId(e.id)
  if(friend?.kind===e.kind){friend.held=pause(e,friend.last??now);friend.until=e.until}
  const o=actors.get(by),s=shape(e.kind,e,friend?.kind===e.kind?friend.actor:null)
  if(o)acts.pet(o,strip(s,o.position),s.back,G.elapsed)
})
testApi({petting:{animals,placed,stroke}})
