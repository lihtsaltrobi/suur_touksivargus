// B1292: eyes that move and blink. Players look at whoever stands near in front of them, otherwise they glance
// around; walkers on the street blink. The eyes themselves are parts of the figure (art.js), so nothing is
// created or thrown away here. B1109: the head turns too, for as long as the other one is near and not behind. Every screen works out who looks at whom from the same places, so nothing is sent.
import {gaze,glance,follow,notice} from './eyes-rules.js'
import {contact,twist,aside,toward} from './eye-contact-rules.js'
import {towards,step,share,setHead} from './head-turn-rules.js'
import {grudgeOf} from './grudge.js'
import {walkerFace,playerFace} from './faces.js'
import {G,onFrame,testApi,p,w,town,camera,playerOf} from './game.js'
import {close as nearby} from './near-ones.js' // B1982

const near=28,talkReach=4
let blinking=0,partner=null // partner: the walker who talks with this player
// Turns the head h (its angles kept in e.head) to [yaw,pitch] against the actor's front, or to the front.
function turnHead(e,body,to,dt,part=1){
  const h=body?.head;if(!h)return 0
  const s=e.head??={yaw:0,pitch:0,to:[0,0]}
  if(to){s.to[0]=(to[0]-body.body.rotation.y)*part;s.to[1]=to[1]*part}
  step(s,to?s.to:null,dt);setHead(h,s.yaw,s.pitch);return s.yaw+body.body.rotation.y
}
// After the players (470), the traffic with its walkers and the one held in a talk (510) have their places for this frame.
onFrame(511,dt=>{
  blinking=0
  const t=G.elapsed,all=[...G.actors]
  for(const [id,o] of all){
    const eyes=o.body?.userData.eyes
    if(!eyes)continue
    const q=playerOf(id)
    eyes.blink(t,!!o.pose||!!q?.away);playerFace(id,o,q)
    if(!eyes.look)continue
    // Seated figures and riders turn with the vehicle, so only the body's own yaw counts.
    const a=o.rotation.y,s=Math.sin(a),c=Math.cos(a)
    let best=null,close=notice,on=null
    const see=(other,u,first)=>{
      const x=u.position.x-o.position.x,z=u.position.z-o.position.z,d=first?0:Math.hypot(x,z)*(eyes.on===other?.8:1) // of two as near, the one looked at already
      if(d>=close||Math.abs(u.position.y-o.position.y)>4)return
      // Forward is (-sin a, -cos a), the figure's right is (cos a, -sin a).
      const to=towards(x*c-z*s,u.position.y-o.position.y,-x*s-z*c,eyes.on===other)
      if(to){best=to;close=d;on=other}
    }
    if(!o.pose&&!q?.aim&&!q?.act&&!q?.swimming&&!q?.away){
      if(id==='me'&&partner)see(partner.id,partner.actor,true)
      for(const [other,u] of all)if(other!==id&&u.body)see(other,u,false)
    }
    eyes.on=on
    const yaw=turnHead(eyes,o.body.userData.joints,best,dt,share(o.pace||0)),left=best?best[0]-yaw:0
    // The eyes do what the head has not (yet) turned.
    const [x,y]=(best?gaze(-Math.sin(left)*3,(best[1]-(eyes.head?.pitch||0))*3,Math.cos(left)*3):null)||glance(t,eyes.seed),now=eyes.at??=[0,0]
    now[0]=follow(now[0],x,dt);now[1]=follow(now[1],y,dt)
    eyes.look(now[0],now[1])
  }
  if(w.game||p.room!=='city')return
  const me=G.actors.get('me');let talker=null
  for(const rec of nearby().walkers){
    const {actor,id}=rec,eyes=actor.userData.eyes
    if(!eyes)continue
    if(!actor.visible||Math.abs(actor.position.x-camera.position.x)>near||Math.abs(actor.position.z-camera.position.z)>near){eyes.lids.visible=false;continue}
    eyes.blink(t,!!G.reactions.get(id)?.pose);if(eyes.lids.visible)blinking++
    if(me)meet(rec,actor,id,eyes,me,t,dt)
    walkerFace(rec,G.reactions.has(id),!!rec.contact?.wary)
    if(me&&rec.talking&&Math.hypot(actor.position.x-me.position.x,actor.position.z-me.position.z)<talkReach)talker=rec
  }
  partner=talker
})
// B1185: a passer-by meets the player's eye and turns the shoulders a little; one with a grudge looks away.
function meet(rec,actor,id,eyes,me,t,dt){
  const st=rec.contact??={at:null,done:false,tw:0,looked:false}
  const down=G.reactions.has(id),busy=rec.talking||rec.fright||down
  const a=actor.rotation.y,s=Math.sin(a),c=Math.cos(a),x=me.position.x-actor.position.x,z=me.position.z-actor.position.z
  const right=x*c-z*s,ahead=-x*s-z*c,d=Math.hypot(x,z),dy=me.position.y-actor.position.y
  const to=!busy&&Math.abs(dy)<4?gaze(right,dy-.1,ahead):null,wary=st.wary=!!to&&!!grudgeOf(id)
  const w=wary?1:contact(st,!!to,d,t,eyes.seed||0)
  if(w&&eyes.look){const [ex,ey]=wary?aside(to[0]):to;eyes.look(ex,ey);st.looked=true}
  else if(st.looked){eyes.look?.(0,0);st.looked=false}
  const joints=actor.userData.joints,body=joints?.body
  if(!body)return
  // B1109: with a head that turns, the shoulders go only a part of the way. In a talk the head stays on the player.
  const talks=rec.talking&&!down&&d<talkReach,turned=joints.head&&!wary&&(w||talks)?towards(right,dy,ahead,!!st.headOn):null
  st.headOn=!!turned
  st.tw=toward(st.tw,twist(right,ahead,d,w,wary)*(joints.head&&!wary?.4:1),dt)
  if(Math.abs(st.tw)<1e-3&&st.left==null){turnHead(st,joints,turned,dt);return}
  // poseNpc sets the yaw afresh on the frames it poses; on the others it is still the one left here.
  const base=st.left!=null&&body.rotation.y===st.left?st.base:body.rotation.y
  body.rotation.y=base+st.tw
  if(Math.abs(st.tw)<1e-3){body.rotation.y=base;st.left=null}else{st.base=base;st.left=body.rotation.y}
  turnHead(st,joints,turned,dt)
}
testApi({eyes:{get blinking(){return blinking},of:id=>G.actors.get(id)?.body?.userData.eyes}})
