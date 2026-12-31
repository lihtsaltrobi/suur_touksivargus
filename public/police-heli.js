// B2123: the police helicopter, from the fifth star on: it flies in from afar, circles over the one it sees or over the ring they search,
// and sees far all round (police-sight-rules.js eyes heli), but not under roofs or trees. By night its lamp lights the ground.
import {T,group,dispose} from './art.js'
import {heliModel} from './own-craft-art.js'
import {heliAt} from './chase.js'
import {sight,theRing} from './police-sight.js'
import {lightNow} from './light-now.js'
import * as sound from './sound.js'
import {G,p,w,outside,floor,distance,onFrame,seldom,testApi} from './game.js'

export const HIGH=46,ROUND=30,FAST=42
let q=null
// One in the sky: {g, spin(dt), lamp(on, x, z)}. For this page's own chase and for those of others.
export function craft(){
  const g=group(outside),m=heliModel(g,'kotkas',0xf2f4f8),cone=new T.Mesh(new T.ConeGeometry(9,HIGH,20,1,true),new T.MeshBasicMaterial({color:0xdfeeff,transparent:true,opacity:.1,depthWrite:false,side:T.DoubleSide}))
  cone.position.y=-HIGH/2;cone.visible=false;g.add(cone)
  return {g,spin(dt){m.rotor.rotation.y+=dt*30;m.tail.rotation.z+=dt*45},lamp(on){cone.visible=on}}
}
export const dark=()=>lightNow.sky<.35
export const heli=()=>q&&!q.away&&{x:q.g.position.x,y:q.g.position.y,z:q.g.position.z,a:q.g.rotation.y,k:'heli'}
onFrame(404,dt=>{
  const on=heliAt(w.wanted)&&!w.game&&p.room==='city'&&sight.state!=='coming'
  if(!on&&!q)return seldom
  if(!q){const a=Math.random()*Math.PI*2;q=Object.assign(craft(),{turn:a,away:null});q.g.position.set(p.x+Math.cos(a)*520,floor(p.x,p.z)+HIGH+30,p.z+Math.sin(a)*520)}
  if(!on)q.away??={x:q.g.position.x-Math.sin(q.g.rotation.y)*900,z:q.g.position.z-Math.cos(q.g.rotation.y)*900};else q.away=null
  const c=q.away||theRing()||p,o=q.g.position;q.turn+=dt*.28
  const r=q.away?0:theRing()?Math.max(ROUND,c.r*.5):ROUND,x=c.x+Math.cos(q.turn)*r,z=c.z+Math.sin(q.turn)*r,dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz)||1,step=Math.min(d,FAST*Math.min(1,d/40)*dt)
  o.x+=dx/d*step;o.z+=dz/d*step;o.y+=(floor(o.x,o.z)+HIGH-o.y)*Math.min(1,dt*.8)
  const to=Math.atan2(-dx,-dz),b=Math.atan2(Math.sin(to-q.g.rotation.y),Math.cos(to-q.g.rotation.y));q.g.rotation.y+=b*Math.min(1,dt*1.4)
  q.spin(dt);q.lamp(dark()&&!q.away)
  const far=Math.hypot(o.x-p.x,o.z-p.z);sound.buzz(w.game?0:Math.max(0,1-far/260)*.7)
  if(q.away&&far>700||p.room!=='city'&&!w.game){dispose(q.g);q=null;sound.buzz(0)}
})
testApi({policeHeli:{get at(){return q&&{x:q.g.position.x,y:q.g.position.y,z:q.g.position.z,away:!!q.away}}}})
