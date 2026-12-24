// B1800: a rider on a horse as everybody sees them (sync.js calls it for the player and the others alike): the horse goes by the ground its
// figure covers, so nothing but the usual place and heading is sent; the rider moves with it, the reins in both hands.
import {T,person} from './art.js'
import {horse,horses,seat} from './horse-model.js'
import {onward} from './horse-gait.js'
import {astride,jump} from './riding-rules.js'
import {settle} from './cycle-pose.js'
import {hoof} from './horse-sound.js'
import {G,camera,floor,town} from './game.js'

const hips=.09-.91,grip=[new T.Vector3(),new T.Vector3()],back=new T.Matrix4()
// The hooves that came down since the last picture, heard near by.
export function clop(u,x,z,own=false){
  const d=Math.hypot(x-camera.position.x,z-camera.position.z);let hard
  for(let i=0;i<4;i++){const l=u.now.legs[i],was=u.downs?.[i];(u.downs??=[])[i]=l.down;if(l.down&&was===false&&d<45)hoof(hard??=town.onRoad(x,z),d,own)}
}
export function saddle(o,q){
  if(horses())o.horse=horse(o,(q.color||1)-1)
  o.body=person(o,q.look,q.profile);o.body.userData.outline()
  o.going={phase:Math.random(),v:0,vy:0,x:q.x,y:q.y,z:q.z,tilt:0}
}
const how={air:-1,t:0}
// After the rest of the figure's pose.
export function ride(o,q,dt,own){
  const g=o.going;if(!g||!o.body||o.pose)return
  const {x,y,z}=o.position,sin=Math.sin(o.rotation.y),cos=Math.cos(o.rotation.y)
  if(dt>0){
    const dx=x-g.x,dz=z-g.z,way=-(dx*sin+dz*cos),far=Math.abs(way)>4
    const v=far?0:way/dt;g.v+=(v-g.v)*Math.min(1,dt*10);g.vy+=((far?0:(y-g.y)/dt)-g.vy)*Math.min(1,dt*18)
    if(!far)g.phase=onward(g.phase,g.v,way)
    g.x=x;g.y=y;g.z=z
  }
  const ground=floor(x,z,y+.3),high=y-ground
  how.air=high>.10?Math.max(0,Math.min(1,.5-g.vy/(2*jump.up))):-1;how.t=G.elapsed;g.aloft=high>.10 // contact.js: no shade under its hooves then
  // It stands along the slope; in the air level.
  const want=how.air>=0?0:Math.atan2(floor(x-sin*.8,z-cos*.8,y+.6)-floor(x+sin*.8,z+cos*.8,y+.6),1.6)*.85
  g.tilt+=(Math.max(-.5,Math.min(.5,want))-g.tilt)*Math.min(1,dt*7);o.rotation.set(g.tilt,o.rotation.y,0,'YXZ')
  const u=o.horse?.userData,s=Math.abs(g.v)<.12?0:g.v
  u?.show(s,g.phase,how)
  const now=u?.now,at=seat(),j=o.body.userData.joints
  settle(j,astride(at.y+hips,s,g.phase,how.air))
  o.body.position.set(0,now?now.y:0,at.z);o.body.rotation.set(now?now.pitch:0,0,0)
  if(!u)return
  o.updateWorldMatrix(true,true);back.copy(o.horse.matrixWorld).invert()
  for(let i=0;i<2;i++)grip[i].set(0,-.30,0).applyMatrix4(j.forearms[i].matrixWorld).applyMatrix4(back)
  u.rein(grip)
  if(how.air<0)clop(u,x,z,own)
}
