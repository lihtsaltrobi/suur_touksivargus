// B2206: the cow of wildlife.glb with joints, for the one or two a player stands close to: one skinned mesh in the shared painted
// material, one draw. The neck bends softly, everything else is stiff between its joints. cow-pose.js says how she holds herself. The
// herds draw their sleeping ones with shapes made from the same figure (posed), so that nothing changes when one takes the other's place.
import * as T from './kit/shaded.js'
import {bakedGeometry,models,painted} from './art.js'
import {beast} from './wildlife-model.js'
import {mid,legs,sideOfLeg,blank,feet} from './cow-pose.js'

// The joints, where they are when she stands: [parent, x, y, z].
const joints=[[-1,0,mid.y,-mid.f],[0,0,1.12,-.36],[1,0,1.40,-.55],[2,-.13,1.46,-.54],[2,.13,1.46,-.54],[2,0,1.363,-.69],[2,0,1.363,-.69],[0,0,1.33,1.0],
  ...legs.map((l,i)=>[0,sideOfLeg(i)*l.x,l.y,-l.f]),...legs.map((l,i)=>[8+i,sideOfLeg(i)*l.x,l.joint[1],-l.joint[0]])]
const TRUNK=0,NECK=1,HEAD=2,EAR=3,LID=5,WIDE=6,TAIL=7,LEG=8,SHIN=12
const smooth=(v,a,b)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u)}
// The eyes: lids that come over them and the whites one sees when she stares.
function eyes(g){
  const ball=new T.SphereGeometry(1,8,6),add=(c,x,y,z,w,h,l,part)=>{const m=new T.Mesh(ball,new T.MeshBasicMaterial({color:c}));m.position.set(x,y,z);m.scale.set(w,h,l);m.userData.joint=part;g.add(m)}
  for(const s of [-1,1]){
    add(0x8d7770,s*.158,1.363,-.69,.036,.054,.05,LID);add(0x1b1a22,s*.166,1.338,-.692,.032,.010,.044,LID) // a lid and its lashes
    add(0xfbf7ee,s*.137,1.366,-.688,.036,.068,.062,WIDE)
  }
  return g
}
// The pieces of an area that hang together: for each of its faces the box of its piece.
function boxes(a){
  const n=a.length/9,up=Array.from({length:n},(_,i)=>i),at=new Map(),root=i=>up[i]===i?i:(up[i]=root(up[i])),out=[]
  for(let i=0;i<a.length;i+=3){const k=Math.round(a[i]*2e3)+','+Math.round(a[i+1]*2e3)+','+Math.round(a[i+2]*2e3),t=Math.floor(i/9);if(at.has(k))up[root(t)]=root(at.get(k));else at.set(k,t)}
  for(let t=0;t<n;t++){const b=out[root(t)]??={x0:9,x1:-9,z0:9,z1:-9};for(let i=t*9;i<t*9+9;i+=3){b.x0=Math.min(b.x0,a[i]);b.x1=Math.max(b.x1,a[i]);b.z0=Math.min(b.z0,a[i+2]);b.z1=Math.max(b.z1,a[i+2])}}
  return Array.from({length:n},(_,t)=>out[root(t)])
}
// Which joints a corner hangs on: [joint, another, its share, a third, its share]. All of the skin goes by the place alone, so that two areas
// that meet stay together however she turns: the head before a slanting line through the throat, the neck, and the chest below stays. b: the box of its piece.
const onHead=new Set(['glint','ink','nostril','horn'])
function hang(area,b,x,y,z){
  if(typeof area==='number')return [area,area,0]
  if(onHead.has(area))return [HEAD,HEAD,0]
  if(area==='tag')return [EAR,EAR,0]
  if(area==='leg'||area==='hoof'){const i=(z<.2?0:2)+(x>0?1:0),j=legs[i].joint[1];return [SHIN+i,LEG+i,smooth(y,j-.05,j+.05)]}
  if(b.z0>.9)return [TAIL,TAIL,0]
  if(b.z1<-.4&&(b.x0>.1||b.x1<-.1))return [x<0?EAR:EAR+1,HEAD,0]
  const head=smooth(-z-.43-.42*(1.55-y),-.05,.06)*smooth(y,.93,1.05),neck=(1-head)*smooth(-z,.22,.46)*smooth(y,.66,1.04)
  return [TRUNK,NECK,neck,HEAD,head]
}
// The whole animal at rest with its joints; tag: the colour of its ear tag.
export function shape(tag){
  const name='cow:'+tag;if(models.has(name))return models.get(name)
  const g=new T.Group(),inner=new T.Group();inner.rotation.y=Math.PI;g.add(inner);beast(inner,'lehm',tag)
  const list=[];g.traverse(m=>{if(m.isMesh)list.push([m.userData.area,m.geometry.attributes.position.count])})
  const pieces=eyes(new T.Group()),geo=bakedGeometry([g]),lids=pieces.children.map(m=>({geo:bakedGeometry([wrap(m)]),list:[[m.userData.joint,m.geometry.index.count]]}))
  const total=[geo,...lids.map(l=>l.geo)].reduce((n,q)=>n+q.attributes.position.count,0),out=new T.BufferGeometry()
  const lists={position:new Float32Array(total*3),normal:new Float32Array(total*3),color:new Float32Array(total*3)},bones=new Uint8Array(total*4),shares=new Float32Array(total*4)
  let k=0
  for(const {geo:q,list:areas} of [{geo,list},...lids]){
    for(const n in lists)lists[n].set(q.attributes[n].array,k*3)
    let from=0
    for(const [area,n] of areas){
      const p=q.attributes.position.array.subarray(from*3,(from+n)*3),box=typeof area==='string'?boxes(p):null;from+=n
      for(let i=0;i<p.length;i+=3,k++){const [a,b,u,c=0,v=0]=hang(area,box?.[Math.floor(i/9)],p[i],p[i+1],p[i+2]);bones.set([a,b,c],4*k);shares.set([1-u-v,u,v],4*k)}
    }
  }
  for(const n in lists)out.setAttribute(n,new T.BufferAttribute(lists[n],3))
  out.setAttribute('skinIndex',new T.BufferAttribute(bones,4));out.setAttribute('skinWeight',new T.BufferAttribute(shares,4))
  models.set(name,out);return out
}
const wrap=m=>{const g=new T.Group();g.add(m.clone());return g}
// A cow looking along -z, her hooves at y 0. userData.apply(pose) holds her as a pose of cow-pose.js says.
export function cow(parent,tag=0xffd23f){
  const o=new T.Group(),sway=new T.Group(),bones=[];o.name='Lehm';o.add(sway)
  for(const [up,x,y,z] of joints){
    const b=new T.Group(),[,u,v,w]=up<0?[0,0,0,0]:joints[up];b.position.set(x-u,y-v,z-w);b.userData.rest=b.position.clone();(up<0?sway:bones[up]).add(b);bones.push(b)
  }
  const mesh=new T.SkinnedMesh(shape(tag),painted);mesh.bind(new T.Skeleton(bones,joints.map(([,x,y,z])=>new T.Matrix4().makeTranslation(-x,-y,-z))),new T.Matrix4())
  mesh.castShadow=mesh.receiveShadow=mesh.userData.walker=true;mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.8,0),2.6);o.add(mesh)
  const pose=blank()
  Object.assign(o.userData,{pose,bones,sway,mesh,over:2.0,apply(q=pose){apply(bones,sway,q)},drop(){o.removeFromParent();mesh.skeleton.dispose()}})
  apply(bones,sway,feet(pose));parent?.add(o);return o
}
function apply(b,sway,q){
  sway.position.set(q.x,q.y,0);sway.rotation.z=-q.roll
  b[TRUNK].rotation.x=q.pitch;b[TRUNK].scale.set(1+q.breath,1+q.breath*.5,1)
  b[NECK].rotation.set(...q.neck,'YXZ');b[HEAD].rotation.set(...q.head,'YXZ')
  // A neck let down is a longer one.
  const r=b[HEAD].userData.rest,l=Math.max(0,-q.neck[0])*.16;b[HEAD].position.set(r.x,r.y-l*.2,r.z-l)
  for(let k=0;k<2;k++){const s=k?1:-1,d=q.ears[k];b[EAR+k].rotation.set(d<0?0:-.25*d,s*(d<0?-.9*d:.35*d),-s*(d>0?1.05*d:.7*d),'YXZ')}
  // Lids and whites are drawn in, not hidden: they are part of the one mesh.
  b[LID].scale.set(1,Math.max(.01,q.lid),Math.max(.01,q.lid)*.4+.6);b[LID].position.x=0;if(q.lid<.02)b[LID].scale.set(.5,.01,.5)
  const w=q.wide*(1-q.lid);b[WIDE].scale.set(w>.02?.94+.1*w:.5,Math.max(.01,w),w>.02?.7+.3*w:.5)
  b[TAIL].rotation.set(q.tail[0],0,q.tail[1])
  for(let i=0;i<4;i++){const l=q.legs[i],u=b[LEG+i];u.position.z=u.userData.rest.z-l.shift;u.rotation.set(l.upper,0,l.out);b[SHIN+i].rotation.x=l.lower}
}
// A shape for the herds: the cow in one pose for good.
export function posed(how,tag=0xffd23f){
  const o=cow(null,tag),{mesh,pose}=o.userData;feet(pose,how);o.userData.apply();o.updateMatrixWorld(true);mesh.skeleton.update()
  const geo=new T.BufferGeometry(),src=mesh.geometry.attributes,n=src.position.count,at=new Float32Array(n*3),v=new T.Vector3()
  for(let i=0;i<n;i++)mesh.applyBoneTransform(i,v.fromBufferAttribute(src.position,i)).toArray(at,i*3)
  geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('color',new T.BufferAttribute(src.color.array.slice(),3));geo.computeVertexNormals()
  mesh.skeleton.dispose();return geo
}
