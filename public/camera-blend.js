// B1125: after every module has placed the camera for this frame, a change of camera mode glides from where the camera
// was, kept relative to the player so a moving car does not leave it behind (camera-blend-rules.js).
import {T} from './art.js'
import {mode,glides,smooth,time,boardTime,boarded} from './camera-blend-rules.js'
import {firstPerson} from './first-person.js'
import {active} from './cutscene.js'
import {filming} from './cinema.js'
import {G,onFrame,p,w,camera,copter,testApi} from './game.js'

const from={at:new T.Vector3(),turn:new T.Quaternion(),fov:59,world:null,time},last={at:new T.Vector3(),turn:new T.Quaternion(),fov:59,x:0,y:0,z:0,key:''}
const mid=new T.Vector3(),turn=new T.Quaternion()
let t=1,started=false
onFrame(595,dt=>{
  const key=mode({ride:p.ride||'',seat:p.seat?.type||'',passenger:!!G.passenger,first:firstPerson(),drone:copter.flying,
    boat:!!G.boat,heli:!!G.heli,cabin:!!G.cabin,bino:!!G.bino,room:w.game?.manifest?.name||''})
  const moved=Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z),cuts=active()||filming() // B1135: the cinematic camera cuts
  if(started&&key!==last.key){
    if(glides(moved,cuts)){
      from.at.copy(last.at);from.turn.copy(last.turn);from.fov=last.fov;t=0
      const board=boarded(last.key,key);from.world=board?new T.Vector3(last.x,last.y,last.z).add(last.at):null;from.time=board?boardTime:time
    }else t=1
  }else if(!glides(moved,cuts))t=1
  if(t<1){
    t=Math.min(1,t+dt/from.time)
    const s=smooth(t)
    if(from.world)mid.copy(from.world) // B1153
    else mid.set(p.x+from.at.x,p.y+from.at.y,p.z+from.at.z)
    mid.lerp(camera.position,s);camera.position.copy(mid)
    turn.copy(from.turn).slerp(camera.quaternion,s);camera.quaternion.copy(turn)
    const fov=from.fov+(camera.fov-from.fov)*s
    if(Math.abs(fov-camera.fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
    // On foot the own figure shows until the camera is near the eyes, and hides while it is.
    const me=G.actors?.get('me')
    if(me&&!p.ride&&!G.passenger&&!copter.flying)me.visible=Math.hypot(camera.position.x-p.x,camera.position.y-p.y-1.6,camera.position.z-p.z)>1.03
  }
  last.at.set(camera.position.x-p.x,camera.position.y-p.y,camera.position.z-p.z);last.turn.copy(camera.quaternion);last.fov=camera.fov
  last.x=p.x;last.y=p.y;last.z=p.z;last.key=key;started=true
})
testApi({camBlend:()=>({t,key:last.key})})
