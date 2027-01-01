// B1128, B1129, B1130: the chase camera of the vehicle you drive trembles with the road, falls back as you speed up
// and closes in as you brake, and swings out a little in a bend (ride-camera-rules.js). view.js reads G.rideCam.
// With reduced motion asked for in the system, all of it is a third as strong, and none on skis (B1887).
import {skiing} from './ski.js'
import {fresh,feel} from './lean-rules.js'
import {start,heading,surge,strength,tremble} from './ride-camera-rules.js'
import {shakeAmount} from './camera-settings.js'
import {G,onFrame,p,testApi} from './game.js'

const calm=matchMedia('(prefers-reduced-motion:reduce)')
const wrap=a=>a-2*Math.PI*Math.round(a/(2*Math.PI))
let s=null,body=null
// After the car has moved and its body leaned (lean.js 472), before the camera.
onFrame(474,dt=>{
  if(!p.ride||G.passenger||p.seat||calm.matches&&skiing(p.ride)){s=body=null;G.rideCam=null;return}
  if(!s){s=start(p.a);body=fresh(p.x,p.z,p.a)}
  feel(body,p.x,p.z,p.a,dt)
  heading(s,p.a,dt);surge(s,body.long,dt,p.speed||0);s.t+=dt
  const k=calm.matches?1/3:1,[x,y,roll]=tremble(strength(G.rough||0,p.speed||0)*shakeAmount(),s.t) // B1133
  G.rideCam={yaw:wrap(s.yaw-p.a)*k,back:s.d*k,x:x*k,y:y*k,roll:roll*k}
})
testApi({rideCam:()=>G.rideCam&&{...G.rideCam,long:body?.long}})
