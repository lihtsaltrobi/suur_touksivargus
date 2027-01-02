// B1807: the police mind being driven into. accident.js tells react() about the player's hit on a police or MUPO car
// (physics.js lastHit), the rules are in police-ram-rules.js. A car of the traffic then stands as in any accident, for
// every player, with its officer out of the door (accident.js); after a ram it comes after the player itself
// (police-play.js takeUp). A parked one has no route to leave: its officer gets out here.
import {figure,sign,dispose} from './art.js'
import {faceToward,headingOf} from './facing.js'
import {stepNpc} from './npc-motion.js'
import {folk,isDown} from './folk.js'
import {hulls} from './thing-rules.js'
import {crimes} from './chase.js'
import {dress} from './patrol.js'
import {uniform} from './mupo.js'
import {offend,officerAt,stall} from './police-play.js'
import {verdict,counts,minds,say} from './police-ram-rules.js'
import {peopleOf,personOf} from './car-people-rules.js' // B2426
import * as sound from './sound.js'
import {G,p,w,outside,distance,floor,onFrame,testApi,seldom} from './game.js'

const last=new Map() // car → the last blow it minded
let bubble=null,guard=null,said=0
// The officer of such a car, the one who sits in it (B2426), dressed.
export function officer(root,car){const {look,profile}=personOf(peopleOf(car)[0].n,true),o=figure(root,look,profile);if(car.mupo)uniform(o);else dress(o,'POLITSEI');return o}
function shout(text,at,high,seconds=2.6){
  if(bubble)dispose(bubble.o)
  bubble={o:sign(outside,text,0,0,0,Math.min(4.2,.17*text.length+.6),.42,'#ffffff','#1851a9',true),at,high,until:G.elapsed+seconds}
  place();awake()
}
function place(){const q=bubble.at();bubble.o.position.set(q.x,(q.y??floor(q.x,q.z))+bubble.high,q.z)}

// met: what drive() met, {car} of the traffic or a parked ride. Answers the verdict when they mind it now, else null.
export function react(met,mine,theirs){
  const kind=verdict(mine,theirs),car=met.car,id=(car?'c':'r')+(car||met).id
  if(!kind||!minds(last.get(id),kind,G.elapsed))return null
  if(last.size>40)last.clear()
  last.set(id,{kind,at:G.elapsed})
  shout(say(kind,said++),car?()=>car.actor.position:()=>({x:met.x,z:met.z}),met.type==='Van'?3:2.4)
  if(kind!=='shout')sound.whistle(distance(car?car.actor.position:met))
  if(kind==='ram')for(let i=counts(mine,theirs);i>0;i--)offend(crimes.ram,true) // they were in the car: nobody has to see it
  if(car?.pursuit){if(kind!=='shout')stall(car)}
  else if(!car&&kind!=='shout'){
    const a=met.a||0,out=(hulls[met.type]?.size[0]||1.9)/2+.8,x=met.x-Math.cos(a)*out,z=met.z+Math.sin(a)*out // the driver's door, on the left
    if(kind==='ram')officerAt(x,z,1.5,met.mupo?'MUPO':undefined,peopleOf(met)[0].n)
    else if(!guard){
      const o=officer(outside,met)
      o.position.set(x,floor(x,z)+.1,z);faceToward(o,p.x,p.z)
      folk(o,{name:'Politseinik',lines:['Vaata, kuhu sõidad!']}) // B1920
      guard={o,home:{x,z},until:G.elapsed+12,next:G.elapsed+2.8}
    }
  }
  return kind
}
const awake=onFrame(107,dt=>{
  if(bubble){
    if(G.elapsed>=bubble.until||w.game){dispose(bubble.o);bubble=null}
    else place()
  }
  if(!guard)return bubble?undefined:seldom
  const {o,home}=guard,q=o.position,left=Math.hypot(home.x-q.x,home.z-q.z)
  if(isDown(o)&&!w.game&&distance(q)<=60)return
  if(w.game||w.wanted>0||distance(q)>60||G.elapsed>=guard.until&&left<.3){dispose(o);guard=null;return}
  // Up to the player who did it, as far as four metres from the car; then back in.
  const back=G.elapsed>=guard.until,goal=back?home:p,d=Math.hypot(goal.x-q.x,goal.z-q.z)
  if(back||d>2.4&&left<4){
    const step=Math.min(d,1.5*dt)
    if(d>.01){q.x+=(goal.x-q.x)/d*step;q.z+=(goal.z-q.z)/d*step;o.rotation.y=headingOf(goal.x-q.x,goal.z-q.z)}
  }else faceToward(o,p.x,p.z)
  q.y=floor(q.x,q.z)+.1;stepNpc(o,G.elapsed)
  if(!back&&G.elapsed>=guard.next){guard.next=G.elapsed+3.6;shout(say('blame',said++),()=>q,2.35)}
})
testApi({ram:{react,get bubble(){return bubble&&{until:bubble.until,x:bubble.o.position.x,z:bubble.o.position.z}},get guard(){return guard&&{x:guard.o.position.x,z:guard.o.position.z}},last}})
