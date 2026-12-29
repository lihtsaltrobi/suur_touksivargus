// A hat made for one character (the school cap of reaalkool.js, a mission's hat in mission-cast.js) sits on the head that is
// there: how high the crown is depends on the head, the hair and the body, so it is measured, not written down (andres #24021:
// the caps hung in the air above the heads of the new people).
import {T} from './art.js'

const AXIS=.1 // metres round the middle of the head that count: not a bun or a tail behind it
// What a hat is hung on, so that it goes with the head.
export const headOf=actor=>{const j=actor.userData.joints;return j.head||j.body}
// The top of a figure's head with its hair, over the middle of the body, as the head (headOf) counts: a head is a joint of its own
// with its zero at the neck.
export function crownOf(actor){
  actor.updateWorldMatrix(true,true) // from the parents down: it may have been put in its place a moment ago
  const back=actor.matrixWorld.clone().invert(),m=new T.Matrix4(),v=new T.Vector3();let top=0
  actor.traverse(o=>{ // getVertexPosition: a skinned figure's corners are where its joints hold them
    const at=o.isMesh&&o.geometry.attributes.position;if(!at)return
    m.multiplyMatrices(back,o.matrixWorld)
    for(let i=0;i<at.count;i++){o.getVertexPosition(i,v).applyMatrix4(m);if(v.y>top&&Math.hypot(v.x,v.z)<AXIS)top=v.y}
  })
  return headOf(actor).worldToLocal(v.set(0,top,0).applyMatrix4(actor.matrixWorld))
}
