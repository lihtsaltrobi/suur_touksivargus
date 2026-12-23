// B1765: puts the rider of a kick scooter on it (rules: scooter-pose-rules.js): the players and whoever stands behind
// them (sync.js, seats.js) and the couriers of the street (couriers.js). Every screen works it out from how the scooter
// is drawn there; nothing is sent.
import {T} from './art.js'
import {fresh,solve,joints} from './scooter-pose-rules.js'
import {lay} from './hand-place-rules.js'
import {setBehind} from './seats.js'
import {G,testApi} from './game.js'

const kept=new WeakMap(),how={},hands=[new T.Vector3(),new T.Vector3()]
// What a figure's own pose needs, once for each figure.
function state(body){
  let k=kept.get(body)
  if(!k){
    const j=body.userData.joints,s=body.scale
    kept.set(body,k={s:fresh(),out:joints(),far:null,rig:{sx:s.x,sy:s.y,sz:s.z,x:0,y:0,z:0,wide:j.legs[1].position.x,broad:j.arms[1].position.x}})
  }
  return k
}
function put(body,out,arms=true){
  const {body:torso,legs,shins,feet,arms:upper,forearms}=body.userData.joints
  torso.position.copy(out.at);torso.quaternion.fromArray(out.torso)
  for(let i=0;i<2;i++){
    legs[i].position.copy(out.hips[i]);legs[i].quaternion.fromArray(out.legs[i]);shins[i].rotation.set(out.knees[i],0,0)
    feet?.[i].quaternion.fromArray(out.feet[i])
    if(arms)lay(upper[i],forearms[i],hands[i].copy(out.arms[i]))
  }
}
// body: the figure, standing at body.position in the scooter's frame; o: what stands in the world with the place, the
// heading and the pitch; frame: what rolls with the lean (o or a group in it). Returns the roll it is drawn with.
export function rider(body,o,frame,type,lean,dt,{two=false,bars=true,sway=null}={}){
  const k=state(body),{rig,s,out}=k
  rig.x=body.position.x;rig.y=body.position.y;rig.z=body.position.z
  how.two=two;how.bars=bars;how.pillion=false;how.sway=sway;how.steer=frame.userData.steered||0;how.far=true
  solve(s,type,rig,0,out,how);put(body,out);return lean
}
// The one behind: with the rider's knees and lean, the hands on the rider's sides.
const side=new T.Vector3()
export function pillion(body,driver,type,at){
  const k=state(body),{rig,out}=k,d=driver&&kept.get(driver)
  rig.sx=body.scale.x;rig.sy=body.scale.y;rig.sz=body.scale.z
  rig.x=body.position.x+at[0];rig.y=body.position.y;rig.z=body.position.z+at[1]
  how.two=true;how.pillion=true;how.bars=false;how.sway=null;how.steer=0;how.far=true
  solve(d?.s||k.s,type,rig,0,out,how)
  const j=body.userData.joints,torso=driver?.userData.joints?.body;put(body,out,false)
  if(!torso)return
  driver.updateWorldMatrix(true,true);body.updateWorldMatrix(true,true)
  for(let i=0;i<2;i++){
    side.set((i?1:-1)*(d.rig.broad+.03),1.08,.06);torso.localToWorld(side);j.body.worldToLocal(side).sub(j.arms[i].position);lay(j.arms[i],j.forearms[i],side)
  }
}
setBehind(pillion)
testApi({scooterPose:{of(id='me'){return !!kept.get(G.actors.get(id)?.body)}}})
