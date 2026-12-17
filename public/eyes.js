// B1292: eyes that move and blink. Players look at whoever stands near in front of them, otherwise they glance
// around; walkers on the street blink. The eyes themselves are parts of the figure (art.js), so nothing is
// created or thrown away here. Every screen works out who looks at whom from the same places, so nothing is sent.
import {gaze,glance,follow,notice} from './eyes-rules.js'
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
  for(const tile of town.tiles.values())for(const {actor,id} of tile.walkers){
    const eyes=actor.userData.eyes
    if(!eyes)continue
    if(!actor.visible||Math.abs(actor.position.x-camera.position.x)>near||Math.abs(actor.position.z-camera.position.z)>near){eyes.lids.visible=false;continue}
    eyes.blink(t,!!G.reactions.get(id)?.pose);if(eyes.lids.visible)blinking++
  }
})
testApi({eyes:{get blinking(){return blinking},of:id=>G.actors.get(id)?.body?.userData.eyes}})
