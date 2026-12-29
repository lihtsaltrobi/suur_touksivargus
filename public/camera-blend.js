// B1125: after every module has placed the camera for this frame, a change of camera mode glides from where the camera
// was, kept relative to the player so a moving car does not leave it behind (camera-blend-rules.js).
import {T} from './art.js'
import {mode,glides,smooth,time,boardTime,boarded,phoneTime,most,eyesOnly,way,overRoof} from './camera-blend-rules.js'
import {firstPerson,lent} from './first-person.js'
import {nearby} from './shoulder.js'
import {inside} from './shapes.js'
import {active} from './cutscene.js'
import {filming} from './cinema.js'
import {G,onFrame,p,w,camera,copter,roof,testApi} from './game.js'

const from={at:new T.Vector3(),turn:new T.Quaternion(),fov:59,world:null,time,over:null,eye:'b'},last={at:new T.Vector3(),turn:new T.Quaternion(),fov:59,x:0,y:0,z:0,key:'',lent:false,film:false,game:null}
const box=new T.Box3(),mid=new T.Vector3(),turn=new T.Quaternion()
let t=1,started=false
const still=matchMedia('(prefers-reduced-motion:reduce)')
// B1958: the phone's own glide, from last to where the camera is now, beside the player; false: it cuts.
function phoneGlide(up){
  from.time=phoneTime;from.eye=up?'b':'a';from.over=null
  if(still.matches||last.film||last.turn.angleTo(camera.quaternion)>most)return false
  const a=from.at,b={x:camera.position.x-p.x,y:camera.position.y-p.y,z:camera.position.z-p.z},own=p.ride&&G.actors?.get('me')
  if(own){box.setFromObject(own);from.over=overRoof(a,b,from.eye,box.max.y-p.y,Math.max(p.x-box.min.x,box.max.x-p.x,p.z-box.min.z,box.max.z-p.z))}
  const far=Math.hypot(b.x-a.x,b.z-a.z)+1,near=[...nearby(G.walls||[],p.x,p.z,far),...nearby(G.lids||[],p.x,p.z,far),...p.ride?[]:nearby(G.footCars||[],p.x,p.z,far)]
  for(let s=.1;s<1;s+=.1){
    const q=way(a,b,s,from.over,from.eye),x=q.x+p.x,y=q.y+p.y,z=q.z+p.z
    if(G.indoor&&y>G.indoor.y0+G.indoor.h-.1||near.some(w=>y>(w.base??-1e9)-.1&&y<Math.min(w.h,roof(w,x,z))+.1&&inside(w,x,z,.08)))return false
  }
  return true
}
onFrame(595,dt=>{
  const key=mode({ride:p.ride||'',seat:p.seat?.type||'',passenger:!!G.passenger,first:firstPerson(),drone:copter.flying,
    boat:!!(G.boat||G.wheel),heli:!!G.heli,cabin:!!G.cabin,bino:!!G.bino,room:w.game?.manifest?.name||''})
  const phone=lent()
  const moved=Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z),cuts=active()||filming() // B1135: the cinematic camera cuts
  if(started&&key!==last.key){
    if(glides(moved,cuts)&&last.game===w.game){ // B2147: into a room and out of it cuts, or it would come down through the ceiling
      from.at.copy(last.at);from.turn.copy(last.turn);from.fov=last.fov;t=0
      const board=boarded(last.key,key);from.world=board?new T.Vector3(last.x,last.y,last.z).add(last.at):null;from.time=board?boardTime:time;from.over=null
      if(phone!==last.lent&&eyesOnly(last.key,key)&&!phoneGlide(phone))t=1
    }else t=1
  }else if(!glides(moved,cuts))t=1
  if(t<1){
    t=Math.min(1,t+dt/from.time)
    const s=smooth(t)
    if(from.world)mid.copy(from.world) // B1153
    else mid.set(p.x+from.at.x,p.y+from.at.y,p.z+from.at.z)
    if(from.over!=null)mid.copy(way(mid,camera.position,s,p.y+from.over,from.eye)) // B1958
    else mid.lerp(camera.position,s)
    camera.position.copy(mid)
    turn.copy(from.turn).slerp(camera.quaternion,s);camera.quaternion.copy(turn)
    const fov=from.fov+(camera.fov-from.fov)*s
    if(Math.abs(fov-camera.fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
    // On foot the own figure shows until the camera is near the eyes, and hides while it is.
    const me=G.actors?.get('me')
    if(me&&!p.ride&&!G.passenger&&!copter.flying)me.visible=Math.hypot(camera.position.x-p.x,camera.position.y-p.y-1.6,camera.position.z-p.z)>1.03
  }
  last.at.set(camera.position.x-p.x,camera.position.y-p.y,camera.position.z-p.z);last.turn.copy(camera.quaternion);last.fov=camera.fov
  last.x=p.x;last.y=p.y;last.z=p.z;last.key=key;last.game=w.game;last.lent=phone;last.film=filming();started=true
})
testApi({camBlend:()=>({t,key:last.key})})
