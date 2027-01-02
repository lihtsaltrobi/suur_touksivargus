// B2433: a pose of plea-rules.js put on a figure's joints. Its own file, for the node tests.
import {poseNpc} from './npc-motion.js'
import {hinge} from './hinge.js'
import {setHead} from './head-turn-rules.js'
export function posed(j,q,time,head={yaw:0,pitch:0}){
  poseNpc(j,0,0,time)
  for(const [i,k] of [[1,0],[0,6]]){j.arms[i].rotation.set(q[k],q[k+1],q[k+2]);j.forearms[i].rotation.set(q[k+3],q[k+4],q[k+5])}
  const sit=q[17];if(sit>.01)for(const i of [0,1]){j.legs[i].rotation.set(1.28*sit,0,(i?1:-1)*.1);j.shins[i].rotation.set(-1.2*sit,0,0)}
  const y=j.body.position.y;j.body.rotation.set(q[12],q[13],q[14]);j.body.position.set(0,y,0);hinge(j.body)
  if(j.head)setHead(j.head,Math.max(-1,Math.min(1,head.yaw+q[15])),Math.max(-.45,Math.min(.4,head.pitch+q[16])))
}
