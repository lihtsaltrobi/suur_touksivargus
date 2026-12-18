// B1292: eyes that move and blink. Players look at whoever stands near in front of them, otherwise they glance
// around; walkers on the street blink. The eyes themselves are parts of the figure (art.js), so nothing is
// created or thrown away here. Every screen works out who looks at whom from the same places, so nothing is sent.
import {gaze,glance,follow,notice} from './eyes-rules.js'
import {contact,twist,aside,toward} from './eye-contact-rules.js'
import {grudgeOf} from './grudge.js'
import {G,onFrame,testApi,p,w,town,camera} from './game.js'

const near=28
let blinking=0
// After the players (470) and the traffic with its walkers have their places for this frame.
onFrame(480,dt=>{
  blinking=0
  const t=G.elapsed,all=[...G.actors]
  for(const [id,o] of all){
    const eyes=o.body?.userData.eyes
    if(!eyes)continue
    const q=id==='me'?p:w.others.find(q=>q.id===id)
    eyes.blink(t,!!o.pose||!!q?.away)
    if(!eyes.look)continue
    // Seated figures and riders turn with the vehicle, so only the body's own yaw counts.
    const a=o.rotation.y,s=Math.sin(a),c=Math.cos(a)
    let best=null,close=notice
    for(const [other,u] of all){
      if(other===id||!u.body)continue
      const x=u.position.x-o.position.x,z=u.position.z-o.position.z,d=Math.hypot(x,z)
      if(d>=close||Math.abs(u.position.y-o.position.y)>4)continue
      // Forward is (-sin a, -cos a), the figure's right is (cos a, -sin a).
      const to=gaze(x*c-z*s,u.position.y-o.position.y,-x*s-z*c)
      if(to){best=to;close=d}
    }
    const [x,y]=best||glance(t,eyes.seed),now=eyes.at??=[0,0]
    now[0]=follow(now[0],x,dt);now[1]=follow(now[1],y,dt)
    eyes.look(now[0],now[1])
  }
  if(w.game||p.room!=='city')return
  const me=G.actors.get('me')
  for(const tile of town.tiles.values())for(const rec of tile.walkers){
    const {actor,id}=rec,eyes=actor.userData.eyes
    if(!eyes)continue
    if(!actor.visible||Math.abs(actor.position.x-camera.position.x)>near||Math.abs(actor.position.z-camera.position.z)>near){eyes.lids.visible=false;continue}
    eyes.blink(t,!!G.reactions.get(id)?.pose);if(eyes.lids.visible)blinking++
    if(me)meet(rec,actor,id,eyes,me,t,dt)
  }
})
// B1185: a passer-by meets the player's eye and turns the shoulders a little; one with a grudge looks away.
function meet(rec,actor,id,eyes,me,t,dt){
  const st=rec.contact??={at:null,done:false,tw:0,looked:false}
  const busy=rec.talking||rec.fright||G.reactions.has(id)
  const a=actor.rotation.y,s=Math.sin(a),c=Math.cos(a),x=me.position.x-actor.position.x,z=me.position.z-actor.position.z
  const right=x*c-z*s,ahead=-x*s-z*c,d=Math.hypot(x,z),dy=me.position.y-actor.position.y
  const to=!busy&&Math.abs(dy)<4?gaze(right,dy-.1,ahead):null,wary=!!to&&!!grudgeOf(id)
  const w=wary?1:contact(st,!!to,d,t,eyes.seed||0)
  if(w&&eyes.look){const [ex,ey]=wary?aside(to[0]):to;eyes.look(ex,ey);st.looked=true}
  else if(st.looked){eyes.look?.(0,0);st.looked=false}
  const body=actor.userData.joints?.body
  if(!body)return
  st.tw=toward(st.tw,twist(right,ahead,d,w,wary),dt)
  if(Math.abs(st.tw)<1e-3&&st.left==null)return
  // poseNpc sets the yaw afresh on the frames it poses; on the others it is still the one left here.
  const base=st.left!=null&&body.rotation.y===st.left?st.base:body.rotation.y
  body.rotation.y=base+st.tw
  if(Math.abs(st.tw)<1e-3){body.rotation.y=base;st.left=null}else{st.base=base;st.left=body.rotation.y}
}
testApi({eyes:{get blinking(){return blinking},of:id=>G.actors.get(id)?.body?.userData.eyes}})
