// B1385: a player's figure is built of about sixty small pieces, each with its dark outline. Drawn one by one
// they cost the graphics card 160 orders a frame for every player in sight. weld() joins the pieces of each limb
// that never move against each other. The look stays the same.
// B1739: and all the limbs into one skinned mesh and their outlines into a second, turned by the same joints as before,
// so a figure is two draws in the picture and one in the shadow, whatever it is made of.
import {late,finish} from './build-steps.js'
import * as T from './kit/shaded.js'
import {still} from './still.js'
import {shine} from './car-shine.js'

// Coloured by the corners, otherwise the same paint as the single pieces (art.js part()).
export const paint=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.92})
// B1716: the people's: the same with the walkers' own light at night (car-shine-rules.js FIGURE), in the walkers' program.
export const skinPaint=shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.92}))
// B1739: the eyelids' own, equal to it: one paint worn by a skinned mesh and a plain one in the same picture makes
// three.js look up its program again for each change.
export const lidPaint=shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.92}))
const edge=.012,kept=new Map(),most=400
// The outline is the piece grown by 12 mm to every side, about its own middle.
function grown(m){
  const bounds=m.geometry.boundingBox,centre=new T.Vector3(),size=new T.Vector3(1,1,1)
  if(bounds){bounds.getSize(size);bounds.getCenter(centre)}
  const delta=new T.Vector3(edge,edge,edge).divide(size).divide(m.scale)
  return new T.Matrix4().compose(centre.multiply(delta).negate(),new T.Quaternion(),delta.addScalar(1))
}
// list: {m, matrix} with the piece's place inside the limb. B1739: with bone (the limb's number) too, the list in the
// order of the bones, the shape can be worn by a Skin.
export const join=(list,coloured)=>finish(joining(list,coloured))
// B1982: the same in steps.
export function* joining(list,coloured=true){
  const corners=list.reduce((n,{m})=>n+m.geometry.attributes.position.count,0)
  const at=new Float32Array(corners*3),way=new Float32Array(corners*3),tint=coloured&&new Float32Array(corners*3)
  const count=list.reduce((n,{m})=>n+(m.geometry.index?.count??m.geometry.attributes.position.count),0),index=new (corners>65535?Uint32Array:Uint16Array)(count)
  const v=new T.Vector3(),turn=new T.Matrix3();let n=0,next=0
  for(const {m,matrix} of list){
    if(late())yield
    const {position,normal}=m.geometry.attributes,own=m.geometry.index,c=m.material.color;turn.getNormalMatrix(matrix)
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(at,(n+i)*3)
      v.fromBufferAttribute(normal,i).applyMatrix3(turn).normalize().toArray(way,(n+i)*3)
      if(tint)c.toArray(tint,(n+i)*3)
    }
    for(let i=0,k=own?own.count:position.count;i<k;i++)index[next++]=n+(own?own.getX(i):i)
    n+=position.count
  }
  const geo=new T.BufferGeometry();geo.setIndex(new T.BufferAttribute(index,1))
  geo.setAttribute('position',new T.BufferAttribute(at,3));geo.setAttribute('normal',new T.BufferAttribute(way,3))
  if(tint)geo.setAttribute('color',new T.BufferAttribute(tint,3))
  if(list[0]?.bone!=null)boned(geo,list)
  geo.computeBoundingSphere();return geo
}
// Each corner belongs to one limb, in that limb's own space. B1823: hold(corner) names the limb of each corner of a piece
// that hangs on several (a skirt whose waist stays with the body; at rest those limbs share one space).
// userData.limbs: each limb's part of the index and its box, {bone, from, count, box}.
function boned(geo,list){
  const {position}=geo.attributes,bones=new Uint8Array(position.count*4),weights=new Uint8Array(position.count*4),limbs=[],v=new T.Vector3()
  let n=0,from=0
  for(const {m,bone,hold} of list){
    const corners=m.geometry.attributes.position.count,count=m.geometry.index?.count??corners
    if(limbs.at(-1)?.bone!==bone)limbs.push({bone,from,count:0,box:new T.Box3()})
    const limb=limbs.at(-1);limb.count+=count;from+=count
    for(const start=n,end=n+corners;n<end;n++){
      limb.box.expandByPoint(v.fromBufferAttribute(position,n))
      bones[4*n]=hold?hold(v,n-start,m.geometry):bone;weights[4*n]=1
      if(m.userData?.moves)position.setXYZ(n,v.x,v.y,v.z) // B1962: into the space of the limb it hangs on
    }
  }
  geo.setAttribute('skinIndex',new T.BufferAttribute(bones,4));geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  geo.userData.limbs=limbs
}
// B1739: the joints as the skinned meshes see them: against the mesh and not the world. In Tartu, 118 km from the
// middle of the map, the graphics card's numbers step by 8 mm, wider than the outline; the difference is taken here.
const inverse=new T.Matrix4(),place=new T.Matrix4(),part=new T.Box3(),same=new T.Matrix4()
// One list of them for each number of bones (B1982).
const sames=[],unbound=n=>sames[n]??=Array(n).fill(same)
class Joints extends T.Skeleton{
  constructor(bones){super(bones,unbound(bones.length));this.extras=[]}
  update(){
    for(const e of this.extras)e.place()
    const {bones,boneMatrices,boneTexture}=this
    inverse.copy(this.mesh.matrixWorld).invert()
    for(let i=0;i<bones.length;i++)place.multiplyMatrices(inverse,bones[i].matrixWorld).toArray(boneMatrices,i*16)
    if(boneTexture)boneTexture.needsUpdate=true
  }
}
// B1293: a street walker's joints, against the world. Their own places are what they hang by, so nothing is multiplied.
export class Limbs extends T.Skeleton{
  constructor(bones){super(bones,unbound(bones.length));this.extras=[]}
  update(){
    const {bones,boneMatrices,boneTexture}=this
    for(const e of this.extras)e.place()
    for(let i=0;i<bones.length;i++){
      const e=bones[i].matrixWorld.elements,k=i*16;bones[i].matrixWorld.toArray(boneMatrices,k);boneMatrices[k+12]=e[12]-this.origin.x;boneMatrices[k+14]=e[14]-this.origin.z
    }
    if(boneTexture)boneTexture.needsUpdate=true
  }
}
// userData.figure marks both of a figure's meshes; the skin and the outline share the joints.
export class Skin extends T.SkinnedMesh{
  constructor(geo,material,joints,y){
    super(geo,material)
    joints.mesh??=this;this.bindMode=T.DetachedBindMode;this.bind(joints,same)
    this.position.y=y;this.userData.figure=true
    this.boundingSphere=new T.Sphere(new T.Vector3(),2.4) // every stride and a fall, about the hips
    still(this)
  }
  // Where a corner stands now, in the mesh's space (a ray that looks for what is under the pointer).
  applyBoneTransform(i,v){
    const {bones}=this.skeleton
    return v.applyMatrix4(place.copy(this.matrixWorld).invert().multiply(bones[this.geometry.attributes.skinIndex.getX(i)].matrixWorld))
  }
  // The limbs' boxes in their pose now, always worked out anew: three.js would keep that of the first one asked for.
  get boundingBox(){
    if(!this.skeleton)return null
    const {bones}=this.skeleton,box=new T.Box3();inverse.copy(this.matrixWorld).invert()
    for(const limb of this.geometry.userData.limbs)box.union(part.copy(limb.box).applyMatrix4(place.multiplyMatrices(inverse,bones[limb.bone].matrixWorld)))
    return box
  }
  set boundingBox(v){}
}
// Tells the extras where in the skeleton their joints begin.
export function wearing(joints,first,extras){
  for(const e of extras){joints.extras.push(e);e.wear(joints,first);first+=e.marks.length}
}
// limb: a group that turns as a whole. loose: the groups and pieces in it that move on their own.
function pieces(limb,loose){
  const list=[]
  const walk=(o,matrix)=>{
    for(const q of o.children){
      if(loose.has(q))continue
      q.updateMatrix();const own=matrix.clone().multiply(q.matrix)
      if(q.isMesh)list.push({m:q,matrix:own})
      walk(q,own)
    }
  }
  walk(limb,new T.Matrix4());return list
}
// name: the same for figures that look the same, so they share their meshes. The meshes hang on root, y above it (the
// hips: see-through things are drawn in the order of their middles). Without an outline only the skin.
// own: single pieces that move on their own (the pupils): each is a joint of the skin and no longer drawn itself.
// extras (face-art.js B1293, loose-art.js B1290): their marks stand in the list of the limbs, after the real ones, for joints
// that are a limb's at rest.
export function weld(name,root,limbs,loose,outline,y=0,own=[],extras=[]){
  const bones=[...limbs,...extras.flatMap(e=>e.limbs)],first=limbs.length
  if(extras.length)limbs=[...limbs,...extras.flatMap(e=>e.marks)]
  let made=kept.get(name)
  if(!made){
    const list=limbs.flatMap((limb,bone)=>pieces(limb,loose).map(q=>({...q,bone,hold:q.m.userData.hold&&((v,i,geo)=>limbs.indexOf(q.m.userData.hold(v,i,geo)))})))
    // B1823: a piece made in Blender brings its own outline (userData.edge), or null for none.
    const rim=outline?list.filter(({m})=>m.userData.edge!==undefined?m.userData.edge:m.scale.y>.12):[]
    own.forEach((m,i)=>list.push({m,matrix:same,bone:limbs.length+i}))
    made={skin:join(list),rim:rim.length&&join(rim.map(q=>q.m.userData.edge?{...q,m:{geometry:q.m.userData.edge,material:q.m.material,userData:q.m.userData}}:{...q,matrix:q.matrix.clone().multiply(grown(q.m))}),false)}
    kept.set(name,made)
    // Looks nobody has worn for long make room, on the graphics card too. A figure that still wears one simply keeps
    // its meshes, which are sent there once more.
    if(kept.size>most){
      const [old,{skin,rim}]=kept.entries().next().value
      kept.delete(old);skin.dispose();if(rim)rim.dispose()
    }
  }else{kept.delete(name);kept.set(name,made)}
  for(const limb of limbs)limb.remove(...limb.children.filter(q=>!loose.has(q)))
  for(const m of own)m.visible=false
  const joints=new Joints([...bones,...own])
  wearing(joints,first,extras)
  const skin=new Skin(made.skin,skinPaint,joints,y)
  skin.castShadow=skin.receiveShadow=true;root.add(skin)
  if(made.rim){const m=new Skin(made.rim,outline,joints,y);m.name='outline';root.add(m)}
  return skin
}
// Something of each kind of draw a figure needs, to stand unseen in the scene from the start: its programs are made with
// the rest at the loading screen (precompile.js), also when the player starts in a car, and the see-through copy's too.
export function samples(outline){
  const g=new T.Group(),limb=new T.Group();g.name='figure samples';g.visible=false;g.add(limb)
  const geo=join([{m:new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()),matrix:same,bone:0}]),joints=new Joints([limb])
  const clear=shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.92,transparent:true}))
  for(const material of [skinPaint,outline,clear]){const m=new Skin(geo,material,joints,0);m.receiveShadow=true;g.add(m)}
  return g
}
