// B1799: whoever has their phone open in the street holds one and looks at it, seen by everybody. p.phone goes with the
// player's snapshot; the server lets it through only where a hand is free (phone-view-rules.js fits). The arm is posed as
// for the umbrella (umbrella.js), which comes first, as weapons, loads and rides do.
import {T} from './art.js'
import {painted} from './prims-art.js'
import {fits} from './phone-view-rules.js'
import {setHead} from './head-turn-rules.js'
import {lay} from './hand-place-rules.js'
import {hand as palm} from './guns.js'
import {G,onFrame,testApi,p,w,net,camera,phoneApp} from './game.js'

onFrame(466,()=>{p.phone=phoneApp.open&&!w.game&&!G.indoor?.seat&&fits(p,net.clock())||undefined}) // after the umbrella (465)

// One small mesh for all: the case and its bright screen, upright, the screen towards +z (the holder's face).
let shape=null
function phone(){
  if(shape)return shape
  const pos=[],tint=[],c=new T.Color(),box=(hex,w,h,d,z)=>{
    const g=new T.BoxGeometry(w,h,d).toNonIndexed(),a=g.attributes.position;c.set(hex)
    for(let i=0;i<a.count;i++){pos.push(a.getX(i),a.getY(i),a.getZ(i)+z);tint.push(c.r,c.g,c.b)}
  }
  box(0x202838,.088,.168,.014,0);box(0xbfe4ff,.076,.150,.003,.0075)
  shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.setAttribute('color',new T.Float32BufferAttribute(tint,3));shape.computeVertexNormals()
  return shape
}
// The palm before the chest, from the right shoulder in the way the body faces; how far the screen leans back; the head down.
const hold=[-.13,-.17,-.33],lean=-.62,nod=-.34,far=70
const list=new Map(),at=new T.Vector3(),was=[new T.Quaternion(),new T.Quaternion()],to=new T.Quaternion(),turn=new T.Quaternion(),size=new T.Vector3(),e=new T.Euler(0,0,0,'YXZ')
const drop=(id,u)=>{u.mesh?.removeFromParent();if(u.head)setHead(u.head,0,0);list.delete(id)}
function draw(id,o,q,dt){
  const joints=o.body?.userData.joints,want=!!q.phone&&!!joints&&!o.pose&&!o.act
  let u=list.get(id)
  if(!u){if(!want)return;list.set(id,u={k:0})}
  u.k=want?Math.min(1,u.k+dt*4.5):Math.max(0,u.k-dt*6)
  if(!u.k||!joints||o.pose||o.act)return drop(id,u)
  u.head=joints.head
  if(!o.visible||!o.body.visible||o.position.distanceTo(camera.position)>far){if(u.mesh)u.mesh.visible=false;return}
  const arm=joints.arms[1],fore=joints.forearms[1],k=u.k*u.k*(3-2*u.k),yaw=o.rotation.y,C=Math.cos(yaw),S=Math.sin(yaw)
  o.updateWorldMatrix(true,true);o.body.getWorldScale(size)
  was[0].copy(arm.quaternion);was[1].copy(fore.quaternion)
  at.copy(arm.position);arm.parent.localToWorld(at)
  const [x,y,z]=[hold[0]*size.x,hold[1]*size.y,hold[2]*size.z]
  at.set(at.x+x*C+z*S,at.y+y,at.z-x*S+z*C);arm.parent.worldToLocal(at).sub(arm.position)
  lay(arm,fore,at)
  arm.quaternion.slerpQuaternions(was[0],turn.copy(arm.quaternion),k);fore.quaternion.slerpQuaternions(was[1],turn.copy(fore.quaternion),k)
  // The phone stands in the palm, whatever the forearm does.
  if(u.mesh?.parent!==fore){u.mesh?.removeFromParent();u.mesh=new T.Mesh(phone(),painted);u.mesh.name='phone in hand';fore.add(u.mesh)}
  u.mesh.visible=k>.35
  fore.updateWorldMatrix(true,false);fore.getWorldQuaternion(turn).invert()
  u.mesh.quaternion.copy(turn).multiply(to.setFromEuler(e.set(lean,yaw,0)))
  u.mesh.position.set(palm[0],palm[1]-.02,palm[2]-.02).add(at.set(0,.075,.035).applyQuaternion(u.mesh.quaternion))
}
onFrame(476.5,dt=>{
  if(!w.game){
    for(const [id,o] of G.actors){
      const q=id==='me'?p:w.others.find(x=>x.id===id)
      if(q&&(q.phone||list.has(id)))draw(id,o,q,dt)
    }
  }
  for(const [id,u] of list)if(w.game||!G.actors.has(id))drop(id,u)
})
// The look down, after eyes.js (511) has turned the heads.
onFrame(512.5,()=>{for(const u of list.values())if(u.head)setHead(u.head,u.head.rotation.y*(1-u.k),nod*u.k)})
testApi({phoneHold:{hold,get list(){return [...list].map(([id,u])=>({id,k:+u.k.toFixed(2),visible:!!u.mesh?.visible}))}}})
