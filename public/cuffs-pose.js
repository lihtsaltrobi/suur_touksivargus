// B1666: the pinned and the hogtied figure (cuffs-rules.js figures), laid out the way physics.js tumble() lays
// a fallen one: each joint turned to point at the next node round a hip on the ground. Free of the page, so the
// tests can pose a figure; cuffs.js and sync.js draw with it.
import {T} from './art.js'
import {figures} from './cuffs-rules.js'
import {up as raised} from './held-up-rules.js'

const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0),rest=new T.Vector3(0,.91,0)
const V=a=>new T.Vector3(...a),mirror=(a,side)=>new T.Vector3(a[0]*side,a[1],a[2])
function orient(o,axis,from,to,parentRotation){
  const direction=to.clone().sub(from).normalize()
  if(parentRotation)direction.applyQuaternion(parentRotation.clone().invert())
  o.quaternion.setFromUnitVectors(axis,direction)
}
export function cuffPose(model,kind){
  if(kind==='up'){ // B2124: on their feet, both hands beside the head
    const j=model?.userData?.joints;if(!j?.arms)return false
    for(let i=0;i<2;i++){j.arms[i].rotation.set(...raised[i].arm);j.forearms?.[i]?.rotation.set(...raised[i].fore)}
    return true
  }
  const f=figures[kind]
  if(!f||!model?.userData?.joints)return false
  const {body,legs,shins,arms,forearms}=model.userData.joints
  const hip=V(f.hip),head=V(f.head)
  orient(body,up,hip,head)
  body.position.copy(hip).sub(rest.clone().applyQuaternion(body.quaternion))
  ;[-1,1].forEach((side,i)=>{
    const knee=mirror(f.knee,side),foot=mirror(f.foot,side),elbow=mirror(f.elbow,side),hand=mirror(f.hand,side)
    const leg=legs[i]
    leg.position.copy(hip);leg.position.x+=side*.116
    orient(leg,down,hip,knee);orient(shins[i],down,knee,foot,leg.quaternion)
    const arm=arms[i],shoulder=arm.position.clone().applyQuaternion(body.quaternion).add(body.position)
    orient(arm,down,shoulder,elbow,body.quaternion)
    if(forearms?.[i])orient(forearms[i],down,elbow,hand,body.quaternion.clone().multiply(arm.quaternion))
  })
  return true
}
