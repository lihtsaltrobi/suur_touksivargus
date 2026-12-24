// B1800: the horse made in Blender (tools/blender/horse.py, models/horse.glb): its coats, the figure one rides, and the shapes
// the herds are drawn with (herds-art.js). The figure is one skinned mesh of rigid parts in the shared painted material, as
// Santa's team (santa-art.js): one draw with its tack and reins. horse-gait.js says how the parts move.
import * as T from './vendor/three.module.min.js'
import {group,bakedGeometry,models,painted} from './art.js'
import {parsed} from './animal-model.js'
import {metres} from './wildlife-model.js'
import {blank,pose,legs as bones} from './horse-gait.js'

const common={ink:0x1b1a22,glint:0xffffff,blaze:0xf3ece0,hoof:0x3b332f,inner:0xc98d78,leather:0x5b3320,seat:0x74452b,cloth:0x9b2d2f,trim:0xf0e6d2,iron:0xaab0b6,strap:0x3a241a,
  white:0xf0e9dd,black:0x2f2b2c,pink:0xef9c9c,wool:0xf0e6d5,face:0x363132}
const tone=(c,k)=>new T.Color(c).multiplyScalar(k).getHex()
const coat=(name,fur,rest={})=>({name,look:{...common,fur,back:tone(fur,.86),pale:tone(fur,1.16),dark:0x2c2422,mane:0x2c2422,muzzle:0x43322c,...rest}})
// Chestnut, bay, black and the pale dun of the old Estonian horse. `plain` is the herds': each animal's own tint colours it.
export const coats=[
  coat('raudjas',0xa9592b,{dark:0x8a4522,mane:0xc98a4e,muzzle:0x7d4a33}),coat('kõrb',0x7a4526),coat('must',0x37302f,{dark:0x241f20,mane:0x1e1a1c,muzzle:0x2a2423}),
  coat('võik',0xcda66a,{dark:0x4a382c,mane:0x3d2f27,muzzle:0x6b5442})]
const plain=coat('',0xffffff,{back:0xdcdcdc,pale:0xffffff,dark:0x4a4442,mane:0x4c4644,muzzle:0x6e625c,blaze:0xffffff}).look
export const tints=[0xb8662f,0x8a4d2a,0x453b39,0xd3ad70]

let shapes=null
try{
  const scene=await parsed('horse.glb'),pieces=new Map(),at={}
  scene.traverse(o=>{
    const [piece,what]=o.name.split('_')
    if(piece==='at')at[what]=o.position.clone()
    else if(o.isMesh){if(!pieces.has(piece))pieces.set(piece,[]);pieces.get(piece).push([what,metres(o)])}
  })
  shapes={pieces,at}
}catch(e){console.warn('The Blender horse did not load, there are none to ride:',e?.message||e)}
export const horses=()=>!!shapes
export const seat=()=>shapes.at.seat

const paints=new Map(),paint=c=>{if(!paints.has(c))paints.set(c,new T.MeshBasicMaterial({color:c}));return paints.get(c)}
const REINS=2,order=[[-1,'fore'],[1,'fore'],[-1,'hind'],[1,'hind']]
// The parts standing apart, each about its own joint: trunk, neck, head, tail, four legs in two, the reins.
function build(look,tack){
  const {pieces,at}=shapes,parts=[]
  const make=(names,where,side=1)=>{
    const g=new T.Group();if(where){g.position.copy(where);g.position.x*=side}
    for(const name of names)for(const [what,geo] of pieces.get(name))g.add(new T.Mesh(geo,paint(look[what])))
    parts.push(g);return g
  }
  const trunk=make(tack?['trunk','saddle']:['trunk']),neck=make(['neck'],at.neck),head=make(tack?['head','bridle']:['head'],at.head),tail=make(['tail'],at.tail)
  const legs=order.map(([side,end])=>({side,end,upper:make([end+'u'],at[end],side),lower:make([end+'l'],at[end+'l'],side),z:at[end].z}))
  const reins=[]
  if(tack)for(let i=0;i<REINS;i++){const g=new T.Group(),m=new T.Mesh(new T.BoxGeometry(.018,.026,1),paint(look.strap));m.position.z=-.5;g.add(m);g.rotation.order='YXZ';parts.push(g);reins.push(g)}
  return {parts,trunk,neck,head,tail,legs,reins}
}
function hang(q,root){root.add(q.trunk,...q.reins);q.trunk.add(q.neck,q.tail);q.neck.add(q.head);for(const l of q.legs){q.trunk.add(l.upper);l.upper.add(l.lower)}}
export function apply(q,p){
  q.trunk.position.y=p.y;q.trunk.rotation.x=p.pitch;q.neck.rotation.x=p.neck;q.head.rotation.x=p.head;q.tail.rotation.x=p.tail
  for(let i=0;i<4;i++){const l=q.legs[i],o=p.legs[i];l.upper.position.z=l.z-o.shift;l.upper.rotation.x=o.upper;l.lower.rotation.x=o.lower}
}
// A horse to ride or to look at close by, facing -z with its hooves at y 0. show(v,phase,how) poses it (horse-gait.js), rein(l,r)
// leads the reins to two hands (points in the frame of the horse), without them they lie on its neck.
export function horse(parent,which=1,tack=true){
  const o=group(parent),key='horse:'+which+(tack?':t':''),q=build(coats[which%coats.length].look,tack);o.name='Hobune'
  if(!models.has(key)){
    const was=q.parts.map(g=>g.position.clone());for(const g of q.parts)g.position.set(0,0,0)
    models.set(key,bakedGeometry(q.parts));q.parts.forEach((g,i)=>g.position.copy(was[i]))
  }
  for(const g of q.parts)g.clear()
  hang(q,o)
  const mesh=new T.SkinnedMesh(models.get(key),painted)
  mesh.bind(new T.Skeleton(q.parts,q.parts.map(()=>new T.Matrix4())),new T.Matrix4())
  mesh.castShadow=mesh.receiveShadow=mesh.userData.walker=true
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2);o.add(mesh)
  const now=blank(),lie=shapes.at.pommel,side=[-1,1]
  return Object.assign(o.userData,{horse:q,now,mesh,
    show(v,phase,how){pose(now,v,phase,how);apply(q,now)},
    rein(hands){for(let i=0;i<q.reins.length;i++)strap(q,i,side[i],hands?hands[i]:rest.set(side[i]*.05,lie.y,lie.z).applyMatrix4(level(q)))}
  }),o
}
const rest=new T.Vector3(),bit=new T.Vector3(),span=new T.Vector3(),turn=new T.Matrix4()
const level=q=>{q.trunk.updateMatrix();return q.trunk.matrix}
function strap(q,i,side,to){
  const at=shapes.at.bit;bit.set(side*at.x,at.y,at.z)
  q.head.updateMatrix();q.neck.updateMatrix();turn.multiplyMatrices(level(q),q.neck.matrix).multiply(q.head.matrix);bit.applyMatrix4(turn)
  span.subVectors(to,bit);const l=span.length()||.01,g=q.reins[i]
  g.position.copy(bit);g.rotation.set(Math.asin(span.y/l),Math.atan2(-span.x,-span.z),0);g.scale.set(1,1,l)
}
// A shape of the herds: the horse posed for good in one geometry, white where its own tint comes.
export function posed(v,phase,how){
  const q=build(plain,false),root=new T.Group();hang(q,root);apply(q,pose(blank(),v,phase,how));return bakedGeometry([root])
}
// A whole far animal of a few faces: farhorse, farcow, farsheep.
export function farShape(name){const g=new T.Group();for(const [what,geo] of shapes.pieces.get(name))g.add(new T.Mesh(geo,paint((name==='farhorse'?plain:common)[what])));return bakedGeometry([g])}
