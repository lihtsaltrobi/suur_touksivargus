// B1381: cuts a baked model (art.js bake) into its body and the pieces that move on their own. Each cut is made
// once a model and shared by every vehicle of that look. dry (B1704): the wipers rest, so they stay in the body.
import {T,turned,painted} from './art.js'
import {still} from './still.js'
import {faded} from './fade-art.js'
import {OnKey} from './on-key.js'

const cuts=new OnKey(),dim=new T.Color(0x444253).lerp(new T.Color(0xdce9f6),.34)
function slice(geo,ranges){
  const out=new T.BufferGeometry()
  for(const name of ['position','normal','color']){
    const from=geo.attributes[name].array,size=ranges.reduce((n,[,count])=>n+count*3,0),to=new Float32Array(size);let at=0
    for(const [first,count] of ranges){to.set(from.subarray(first*3,(first+count)*3),at);at+=count*3}
    out.setAttribute(name,new T.BufferAttribute(to,3))
  }
  return out
}
// The same wheel going fast: its spokes melt into one grey face round a dark hub.
export function blur({attributes:{position:q,color}},radius){
  const out=color.clone()
  for(let i=0;i<q.count;i++){
    const r=Math.hypot(q.getY(i),q.getZ(i))/radius
    if(r<.64&&!(r<.4&&color.getX(i)<.03))out.setXYZ(i,dim.r,dim.g,dim.b)
  }
  return out
}
// Whether split() has it already, so it costs nothing.
export const parted=(geo,dry=false)=>!!cuts.get(geo)?.[dry&&geo.userData.pieces.some(q=>q.kind==='wiper')?'dry':'wet']
export function split(geo,dry=false){
  if(!cuts.has(geo)){
    cuts.set(geo,{})
    // B1783: the bent body of a car (dents.js) goes one day, and what was cut from it with it.
    geo.addEventListener('dispose',()=>{
      for(const {rest,pieces,joined} of Object.values(cuts.get(geo)||{})){if(rest!==geo)rest.dispose();joined?.dispose();for(const q of pieces)q.geometry.dispose()}
      cuts.delete(geo)
    })
  }
  const made=cuts.get(geo),name=dry&&geo.userData.pieces.some(q=>q.kind==='wiper')?'dry':'wet'
  return made[name]??=cutUp(geo,geo.userData.pieces.filter(q=>name==='wet'||q.kind!=='wiper'))
}
function cutUp(geo,own){
  const total=geo.attributes.position.count,ranges=[];let at=0
  const pieces=own.flatMap(({from,count,matrix,...part})=>{
    if(from>at)ranges.push([at,from-at])
    at=from+count
    if(part.kind==='stand')return [] // B1822: folded away while one rides
    const geometry=slice(geo,[[from,count]]).applyMatrix4(matrix.clone().invert())
    return {...part,matrix,geometry}
  })
  if(total>at)ranges.push([at,total-at])
  return {rest:pieces.length?slice(geo,ranges):geo,pieces}
}
// B1982: all that moves on a vehicle in one mesh. Four wheels and two wipers were six draws a car in the picture and four in each map
// of the sun: in the rain some fifty of the eighty moving things in sight. Each piece is a joint of it, and a wheel two:
// as it is and going fast, one of them drawn into a point. The corners stay where they are at rest, so whoever reads the shape
// without its joints (a ray, a box) finds each piece in its place. The wipers come last: they cast no shadow (B1704: 3 cm wide,
// less than a texel of the sun's map).
const steady=q=>q.kind!=='wiper'
export function joined(cut){
  if(cut.joined)return cut.joined
  const list=[],{pieces}=cut;let bones=pieces.length
  for(const [bone,q] of pieces.entries())if(steady(q)){
    list.push({q,bone,color:q.geometry.attributes.color})
    if(q.kind==='wheel')list.push({q,bone:bones++,color:blur(q.geometry,q.radius)})
  }
  const casts=list.reduce((n,{q})=>n+q.geometry.attributes.position.count,0)
  for(const [bone,q] of pieces.entries())if(!steady(q))list.push({q,bone,color:q.geometry.attributes.color})
  const total=list.reduce((n,{q})=>n+q.geometry.attributes.position.count,0),geo=new T.BufferGeometry(),index=new Uint8Array(total*4),weight=new Uint8Array(total*4)
  const at=new T.BufferAttribute(new Float32Array(total*3),3),way=new T.BufferAttribute(new Float32Array(total*3),3),tint=new T.BufferAttribute(new Float32Array(total*3),3);let n=0
  for(const {q,bone,color} of list){
    const rest=q.geometry.clone().applyMatrix4(q.matrix),{position,normal}=rest.attributes,{count}=position
    at.array.set(position.array,n*3);way.array.set(normal.array,n*3);tint.array.set(color.array,n*3)
    for(let i=n;i<n+count;i++){index[i*4]=bone;weight[i*4]=1}
    n+=count
  }
  geo.setAttribute('position',at);geo.setAttribute('normal',way);geo.setAttribute('color',tint)
  geo.setAttribute('skinIndex',new T.BufferAttribute(index,4));geo.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
  geo.computeBoundingBox();geo.computeBoundingSphere()
  geo.userData.casts=casts
  return cut.joined=geo
}
const same=new T.Matrix4(),place=new T.Matrix4()
// pieces: [{m, matrix, kind, fast, ...}]: m (an Object3D that hangs on nothing) says where the piece is now, matrix where at rest.
class Turning extends T.Skeleton{
  constructor(pieces){
    const wheels=pieces.filter(q=>q.kind==='wheel'),bones=Array.from({length:pieces.length+wheels.length},()=>new T.Bone())
    super(bones,bones.map(()=>same))
    this.pieces=pieces;this.back=pieces.map(q=>q.matrix.clone().invert())
  }
  update(){
    const {pieces,back,boneMatrices:to,boneTexture}=this;let fast=pieces.length
    for(let i=0;i<pieces.length;i++){
      const q=pieces[i],{m}=q
      m.updateMatrix();place.multiplyMatrices(m.matrix,back[i])
      if(q.kind!=='wheel'){place.toArray(to,i*16);continue}
      const on=q.fast?fast:i,off=q.fast?i:fast
      place.toArray(to,on*16);to.fill(0,off*16,off*16+16);fast++
    }
    if(boneTexture)boneTexture.needsUpdate=true
  }
}
export class Turned extends T.SkinnedMesh{
  constructor(cut,pieces,material){
    const geo=joined(cut);super(geo,turned(material,pieces.some(q=>q.kind==='steer')))
    this.bindMode=T.DetachedBindMode;this.bind(new Turning(pieces),same)
    this.receiveShadow=true;this.castShadow=geo.userData.casts>0;this.userData.rolls=true
    this.userData.farShadow=false // the further maps have the bodies alone, as when each wheel was too small for them
    // Up and down on its springs and turned out a little beside the body.
    this.boundingSphere=geo.boundingSphere.clone();this.boundingSphere.radius+=.3;this.boundingBox=geo.boundingBox
    const {casts}=geo.userData
    if(casts<geo.attributes.position.count){this.onBeforeShadow=()=>geo.setDrawRange(0,casts);this.onAfterShadow=()=>geo.setDrawRange(0,Infinity)}
    still(this)
  }
  applyBoneTransform(i,v){return v}
  dispose(){this.skeleton.dispose()}
}
// The one of a vehicle that is cut up, or null where nothing is cut off: of a tram only its wipers move, and they rest while it is dry.
// Such a mesh has no corners and no joints, and WebGPU makes neither a program nor a buffer for a list of none.
export const turnedOn=(cut,pieces,material)=>pieces.length?new Turned(cut,pieces,material):null
// B1982: two of them that nobody sees, all their corners in one point: whole and fading. While the town loads they stand in the
// scene, so that their programs are made then: where no walker had been near, the first car would have come without its wheels.
export function turnedSamples(){
  const one=new T.BufferGeometry()
  for(const k of ['position','normal','color'])one.setAttribute(k,new T.BufferAttribute(new Float32Array(9),3))
  const cut={pieces:[{kind:'wheel',radius:1,geometry:one,matrix:new T.Matrix4()}]}
  return [0,.5].map(v=>{
    const m=new Turned(cut,[{...cut.pieces[0],m:new T.Object3D(),fast:false}],painted)
    m.material=faded(m.material,v);m.frustumCulled=false;return m
  })
}
