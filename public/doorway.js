// B1815: the mesh of a vehicle with its doors open: its body with the doorways and the saloon cut out (doorway-rules.js)
// and the inside seen through them, all in one, so a standing vehicle is no draw more than a driving one. Made when
// doors of that kind first open and shared by all.
import * as T from './vendor/three.module.min.js'
import {cut} from './doorway-rules.js'

const cube=new T.BoxGeometry().toNonIndexed(),tube=new T.CylinderGeometry(.5,.5,1,6).toNonIndexed(),made=new Map()
const P=new T.Vector3(),K=new T.Color(),turn=new T.Matrix3(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler()
// The saloon is in the body's own shadow, so its colours are laid on brighter, tops more than undersides; the red also
// carries the lamps' kind (car-shine.js, 3: glows by its own colour from dusk on), so the saloon is lit at night.
const LAMP=3
export const shade=(ny,y,floor,ceil)=>.8+.3*Math.max(0,ny)-.15*Math.max(0,-ny)+.2*Math.max(0,Math.min(1,(y-floor)/(ceil-floor)))
export function opened(key,shut,plan){
  if(made.has(key))return made.get(key)
  const flat=shut.index?shut.toNonIndexed():shut,{holes,parts,panes,floor,ceil,axis=0}=plan()
  const {at,tint}=cut(flat.attributes.position.array,flat.attributes.color.array,holes,panes,axis)
  for(const o of parts){
    const {position,normal}=(o.s==='tube'?tube:cube).attributes
    m.compose(P.set(o.x,o.y,o.z),q.setFromEuler(e.set(o.rx||0,o.ry||0,o.rz||0,'YXZ')),new T.Vector3(o.w,o.h,o.d));turn.getNormalMatrix(m);K.set(o.c)
    for(let i=0;i<position.count;i+=3){
      const ny=P.fromBufferAttribute(normal,i).applyMatrix3(turn).normalize().y
      for(let j=i;j<i+3;j++){
        P.fromBufferAttribute(position,j).applyMatrix4(m);at.push(P.x,P.y,P.z)
        const k=o.glow?1.6:o.inside?shade(ny,P.y,floor,ceil)*(Math.max(K.r,K.g,K.b)>.55?.68:1):1 // pale walls would burn out under the lamps
        tint.push(Math.min(1.9,K.r*k)+(o.inside?2*LAMP:0),K.g*k,K.b*k)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geo.computeVertexNormals();geo.computeBoundingSphere();made.set(key,geo);return geo
}
// The mesh takes the open shape or its own again. One mesh all the time: whoever hides it (buswalk.js) hides both.
export function doorsOn(mesh,key,plan){
  const shut=mesh.geometry
  return open=>{mesh.geometry=open?opened(key,shut,plan):shut}
}
