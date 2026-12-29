// B1962: how an arm meets the trunk. Its joint stands a hand's breadth outside the body (every pose and grip counts on that place), so
// an arm turned as one stiff piece about it came off the body: the higher it was raised, the wider the gap. Now the first ring of
// an arm's corners lies inside the trunk and stays there, the second is the shoulder, on a joint of its own that turns half as far
// as the arm and follows it part of the way, and only the rest is the arm's. So the cloth reaches from the trunk to the arm at any angle.
// The two joints are bones of the figure's one skin and are worked out only when it is drawn (weld.js extras).
import * as T from './vendor/three.module.min.js'

const joint=[.268,1.455],lean=.129,arm=0,shoulder=1,trunk=2 // people_kit.py SHOULDER, ARM
const upright=side=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),side?lean:-lean) // how an arm hangs in the file
const rest=[0,1].map(upright),back=rest.map(q=>q.clone().invert())
// Where the arm proper begins, and how far the shoulder goes with that place.
const top=new T.Vector3(0,-.095,0),begins=rest.map(q=>top.clone().applyQuaternion(q)),follow=.6
// Marks each corner of an arm of the file with its ring: {of: arm, shoulder or trunk, home: the place in the body, mid: the
// middle of the shoulder in the arm's space}. parts: [[colour, geometry]] of one side.
export function ringsOf(parts,side){
  const v=new T.Vector3(),mid=new T.Vector3();let n=0
  const all=parts.map(([,geo])=>{
    const p=geo.attributes.position,of=new Uint8Array(p.count),home=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);const {x,y,z}=v
      v.applyQuaternion(rest[side]);v.x+=side?joint[0]:-joint[0];v.y+=joint[1];v.toArray(home,3*i)
      of[i]=Math.abs(v.x)<.14&&v.y>1.3?trunk:v.y>1.3&&(Math.abs(v.x)<.204||v.y>1.392)?shoulder:arm
      if(of[i]===shoulder){mid.x+=x;mid.y+=y;mid.z+=z;n++}
    }
    return {of,home,mid}
  })
  mid.divideScalar(n||1)
  parts.forEach(([,geo],i)=>{geo.userData={rings:all[i]}}) // an object of its own: the mirrored piece is a clone, which shares it
}
// The outline of the same piece: each corner goes where the nearest one of the piece does.
export function ringsLike(edge,parts){
  const p=edge.attributes.position,of=new Uint8Array(p.count),home=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    let best=Infinity
    for(const [,geo] of parts){
      const q=geo.attributes.position.array,r=geo.userData.rings
      for(let k=0;k<r.of.length;k++){
        const d=(q[3*k]-p.getX(i))**2+(q[3*k+1]-p.getY(i))**2+(q[3*k+2]-p.getZ(i))**2
        if(d<best){best=d;of[i]=r.of[k];for(let j=0;j<3;j++)home[3*i+j]=r.home[3*k+j]}
      }
    }
  }
  edge.userData.rings={of,home,mid:parts[0][1].userData.rings.mid}
}
const at=new T.Vector3(),half=new T.Quaternion(),one=new T.Vector3(1,1,1),local=new T.Matrix4()
// B1982: which joint a corner hangs on, one mark each for all figures, as those of the face (face-art.js).
const MARKS=[0,1].map(i=>{const g=new T.Group();g.name='shoulder '+i;g.userData.mark=true;return g})
export class Shoulders{
  // wide: what widens the trunk (person-art.js), so that the ring inside it keeps its place there.
  constructor(body,arms,wide){
    this.body=body;this.limbs=arms;this.wide=wide;this.mids=[null,null];this.marks=MARKS
    this.made=null;this.skeleton=null;this.first=0
  }
  // B1982: made when somebody first asks for them (place(), when he is drawn): most of the street's walkers never are.
  get joints(){
    if(!this.made){this.made=[0,1].map(()=>({matrixWorld:new T.Matrix4()}));if(this.skeleton)this.wear(this.skeleton,this.first)}
    return this.made
  }
  // The mesh m of an arm: which joint each corner hangs on; the corner is moved into that joint's space (weld.js, prims-art.js).
  put(m,side){
    const {body,limbs,marks,wide}=this
    const {rings}=m.geometry.userData // of one side's piece, the same for all who wear it
    this.mids[side]??=rings.out??=rings.mid.clone().applyQuaternion(rest[side])
    m.userData.moves=true
    m.userData.matrixOf=bone=>this.matrixOf(bone) // for a figure baked whole (prims-art.js bakedGeometry): a seller, one in a crowd
    m.userData.hold=(v,i,geo)=>{
      const {of,home,mid}=geo.userData.rings
      if(of[i]===arm)return limbs[side]
      if(of[i]===shoulder){v.sub(mid).applyQuaternion(rest[side]);return marks[side]}
      v.fromArray(home,3*i);wide?.fn(v);return body
    }
  }
  wear(skeleton,first){this.skeleton=skeleton;this.first=first;for(let i=0;i<2;i++)skeleton.bones[first+i]=(this.made||this.limbs)[i]}
  place(){
    const {joints}=this
    for(let i=0;i<2;i++){
      const {position,quaternion}=this.limbs[i]
      half.multiplyQuaternions(quaternion,back[i])
      if(half.w<0)half.set(-half.x,-half.y,-half.z,-half.w)
      half.w+=1;half.normalize()
      at.copy(top).applyQuaternion(quaternion).sub(begins[i]).multiplyScalar(follow).add(position).add(this.mids[i])
      joints[i].matrixWorld.multiplyMatrices(this.body.matrixWorld,local.compose(at,half,one))
    }
  }
  // The matrix of a joint put() answers with, for a figure baked in one pose (prims-art.js).
  matrixOf(bone){const i=this.marks.indexOf(bone);if(i<0)return bone.matrixWorld;this.place();return this.joints[i].matrixWorld}
}
