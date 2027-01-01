// The things of the world and how they hang together (B2299): a thing has a place in its parent, a mesh has a shape and a surface on top of that.
// Names and results are three.js's (r182, with our own savings from B1674 on: what most things never use is made when first asked for).
import {EventDispatcher} from './events.js'
import {Box3,Color,Euler,Frustum,Layers,MathUtils,Matrix3,Matrix4,Quaternion,Sphere,Vector2,Vector3,Vector4} from './math.js'
import {BufferGeometry,Float32BufferAttribute,InstancedBufferAttribute,InterleavedBuffer,InterleavedBufferAttribute} from './geometry.js'
import {LineBasicMaterial,MeshBasicMaterial,PointsMaterial,SpriteMaterial} from './materials.js'
import {DataTexture} from './textures.js'
import {hitInstances,hitLine,hitMesh,hitPoints,hitSkin,hitSprite,hitTriangles,setStandIn} from './hit.js'
import {AttachedBindMode,DetachedBindMode,FloatType,RGBAFormat,UnsignedByteType,WebGLCoordinateSystem} from './constants.js'

// ---- the turn, kept two ways ----
// A thing's rotation (angles) and quaternion say the same; whichever is set, the other follows. Classes and not closures: a town has a hundred thousand things.
class TiedEuler extends Euler{
  constructor(twin){super();this.twin=twin}
  _onChangeCallback(){this.twin.setFromEuler(this,false)}
}
class TiedQuaternion extends Quaternion{
  constructor(){super();this.twin=undefined}
  _onChangeCallback(){this.twin.setFromQuaternion(this,undefined,false)}
}
// clones of them are ordinary ones, tied to nothing
TiedEuler.prototype.constructor=Euler
TiedQuaternion.prototype.constructor=Quaternion

let things=0
const added={type:'added'},removed={type:'removed'},childAdded={type:'childadded',child:null},childRemoved={type:'childremoved',child:null}
const axisX=new Vector3(1,0,0),axisY=new Vector3(0,1,0),axisZ=new Vector3(0,0,1)
const turn=new Quaternion(),along=new Vector3(),spare=new Vector3(),spare2=new Vector3(),aim=new Vector3(),spareTurn=new Quaternion(),grid=new Matrix4()

export class Object3D extends EventDispatcher{
  constructor(){
    super()
    this.isObject3D=true
    this.id=things++
    this._uuid=undefined
    this.name=''
    this.type='Object3D'
    this.parent=null
    this.children=[]
    this._up=undefined
    const position=new Vector3(),quaternion=new TiedQuaternion(),rotation=new TiedEuler(quaternion),scale=new Vector3(1,1,1)
    quaternion.twin=rotation
    this.position=position
    this.rotation=rotation
    this.quaternion=quaternion
    this.scale=scale
    this._modelViewMatrix=undefined
    this._normalMatrix=undefined
    this.matrix=new Matrix4()
    this.matrixWorld=new Matrix4()
    this.matrixAutoUpdate=Object3D.DEFAULT_MATRIX_AUTO_UPDATE
    this.matrixWorldAutoUpdate=Object3D.DEFAULT_MATRIX_WORLD_AUTO_UPDATE
    this.matrixWorldNeedsUpdate=false
    this.layers=new Layers()
    this.visible=true
    this.castShadow=false
    this.receiveShadow=false
    this.frustumCulled=true
    this.renderOrder=0
    this._animations=undefined
    this.customDepthMaterial=undefined
    this.customDistanceMaterial=undefined
    this.userData={}
    // the game's own marks (freeze.js, draw-list.js), here from the start so that every thing has one and the same shape in memory
    this.spot=undefined
    this.madeOf=undefined
    this.calm=0
    this.barren=false
  }
  get uuid(){return this._uuid===undefined?this._uuid=MathUtils.generateUUID():this._uuid}
  set uuid(v){this._uuid=v}
  get up(){return this._up===undefined?this._up=Object3D.DEFAULT_UP.clone():this._up}
  set up(v){this._up=v}
  get modelViewMatrix(){return this._modelViewMatrix===undefined?this._modelViewMatrix=new Matrix4():this._modelViewMatrix}
  set modelViewMatrix(v){this._modelViewMatrix=v}
  get normalMatrix(){return this._normalMatrix===undefined?this._normalMatrix=new Matrix3():this._normalMatrix}
  set normalMatrix(v){this._normalMatrix=v}
  get animations(){return this._animations===undefined?this._animations=[]:this._animations}
  set animations(v){this._animations=v}
  onBeforeShadow(){}
  onAfterShadow(){}
  onBeforeRender(){}
  onAfterRender(){}

  // ---- place and turn ----
  applyMatrix4(m){
    if(this.matrixAutoUpdate)this.updateMatrix()
    this.matrix.premultiply(m)
    this.matrix.decompose(this.position,this.quaternion,this.scale)
  }
  applyQuaternion(q){this.quaternion.premultiply(q);return this}
  setRotationFromAxisAngle(axis,angle){this.quaternion.setFromAxisAngle(axis,angle)}
  setRotationFromEuler(e){this.quaternion.setFromEuler(e,true)}
  setRotationFromMatrix(m){this.quaternion.setFromRotationMatrix(m)}
  setRotationFromQuaternion(q){this.quaternion.copy(q)}
  rotateOnAxis(axis,angle){this.quaternion.multiply(turn.setFromAxisAngle(axis,angle));return this}
  rotateOnWorldAxis(axis,angle){this.quaternion.premultiply(turn.setFromAxisAngle(axis,angle));return this}
  rotateX(angle){return this.rotateOnAxis(axisX,angle)}
  rotateY(angle){return this.rotateOnAxis(axisY,angle)}
  rotateZ(angle){return this.rotateOnAxis(axisZ,angle)}
  translateOnAxis(axis,by){
    along.copy(axis).applyQuaternion(this.quaternion)
    this.position.add(along.multiplyScalar(by))
    return this
  }
  translateX(by){return this.translateOnAxis(axisX,by)}
  translateY(by){return this.translateOnAxis(axisY,by)}
  translateZ(by){return this.translateOnAxis(axisZ,by)}
  localToWorld(v){this.updateWorldMatrix(true,false);return v.applyMatrix4(this.matrixWorld)}
  worldToLocal(v){this.updateWorldMatrix(true,false);return v.applyMatrix4(grid.copy(this.matrixWorld).invert())}
  // Turns the thing's front towards a point of the world; a camera's and a lamp's front is its back.
  lookAt(x,y,z){
    if(x.isVector3)aim.copy(x)
    else aim.set(x,y,z)
    const parent=this.parent
    this.updateWorldMatrix(true,false)
    spare.setFromMatrixPosition(this.matrixWorld)
    if(this.isCamera||this.isLight)grid.lookAt(spare,aim,this.up)
    else grid.lookAt(aim,spare,this.up)
    this.quaternion.setFromRotationMatrix(grid)
    if(parent){
      grid.extractRotation(parent.matrixWorld)
      turn.setFromRotationMatrix(grid)
      this.quaternion.premultiply(turn.invert())
    }
  }

  // ---- the family ----
  add(thing){
    if(arguments.length>1){
      for(let i=0;i<arguments.length;i++)this.add(arguments[i])
      return this
    }
    if(thing===this){console.error('Object3D.add: a thing cannot be its own child.',thing);return this}
    if(!thing||!thing.isObject3D){console.error('Object3D.add: this is not a thing of the scene.',thing);return this}
    thing.removeFromParent()
    thing.parent=this
    this.children.push(thing)
    thing.dispatchEvent(added)
    childAdded.child=thing
    this.dispatchEvent(childAdded)
    childAdded.child=null
    return this
  }
  remove(thing){
    if(arguments.length>1){
      for(let i=0;i<arguments.length;i++)this.remove(arguments[i])
      return this
    }
    const at=this.children.indexOf(thing)
    if(at!==-1){
      thing.parent=null
      this.children.splice(at,1)
      thing.dispatchEvent(removed)
      childRemoved.child=thing
      this.dispatchEvent(childRemoved)
      childRemoved.child=null
    }
    return this
  }
  removeFromParent(){
    const parent=this.parent
    if(parent!==null)parent.remove(this)
    return this
  }
  clear(){return this.remove(...this.children)}
  // takes a thing over from another parent without its moving in the world
  attach(thing){
    this.updateWorldMatrix(true,false)
    grid.copy(this.matrixWorld).invert()
    if(thing.parent!==null){
      thing.parent.updateWorldMatrix(true,false)
      grid.multiply(thing.parent.matrixWorld)
    }
    thing.applyMatrix4(grid)
    thing.removeFromParent()
    thing.parent=this
    this.children.push(thing)
    thing.updateWorldMatrix(false,true)
    thing.dispatchEvent(added)
    childAdded.child=thing
    this.dispatchEvent(childAdded)
    childAdded.child=null
    return this
  }
  getObjectById(id){return this.getObjectByProperty('id',id)}
  getObjectByName(name){return this.getObjectByProperty('name',name)}
  getObjectByProperty(key,value){
    if(this[key]===value)return this
    const list=this.children
    for(let i=0;i<list.length;i++){
      const found=list[i].getObjectByProperty(key,value)
      if(found!==undefined)return found
    }
    return undefined
  }
  getObjectsByProperty(key,value,found=[]){
    if(this[key]===value)found.push(this)
    const list=this.children
    for(let i=0;i<list.length;i++)list[i].getObjectsByProperty(key,value,found)
    return found
  }
  traverse(fn){
    fn(this)
    const list=this.children
    for(let i=0,n=list.length;i<n;i++)list[i].traverse(fn)
  }
  traverseVisible(fn){
    if(this.visible===false)return
    fn(this)
    const list=this.children
    for(let i=0,n=list.length;i<n;i++)list[i].traverseVisible(fn)
  }
  traverseAncestors(fn){
    const parent=this.parent
    if(parent!==null){fn(parent);parent.traverseAncestors(fn)}
  }

  // ---- where it is in the world ----
  getWorldPosition(to){this.updateWorldMatrix(true,false);return to.setFromMatrixPosition(this.matrixWorld)}
  getWorldQuaternion(to){this.updateWorldMatrix(true,false);this.matrixWorld.decompose(spare,to,spare2);return to}
  getWorldScale(to){this.updateWorldMatrix(true,false);this.matrixWorld.decompose(spare,spareTurn,to);return to}
  getWorldDirection(to){
    this.updateWorldMatrix(true,false)
    const e=this.matrixWorld.elements
    return to.set(e[8],e[9],e[10]).normalize()
  }
  raycast(){}
  updateMatrix(){
    this.matrix.compose(this.position,this.quaternion,this.scale)
    this.matrixWorldNeedsUpdate=true
  }
  updateMatrixWorld(force){
    if(this.matrixAutoUpdate)this.updateMatrix()
    if(this.matrixWorldNeedsUpdate||force){
      if(this.matrixWorldAutoUpdate===true){
        if(this.parent===null)this.matrixWorld.copy(this.matrix)
        else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)
      }
      this.matrixWorldNeedsUpdate=false
      force=true
    }
    const list=this.children
    for(let i=0,n=list.length;i<n;i++)list[i].updateMatrixWorld(force)
  }
  updateWorldMatrix(parents,children){
    const parent=this.parent
    if(parents===true&&parent!==null)parent.updateWorldMatrix(true,false)
    if(this.matrixAutoUpdate)this.updateMatrix()
    if(this.matrixWorldAutoUpdate===true){
      if(parent===null)this.matrixWorld.copy(this.matrix)
      else this.matrixWorld.multiplyMatrices(parent.matrixWorld,this.matrix)
    }
    if(children===true){
      const list=this.children
      for(let i=0,n=list.length;i<n;i++)list[i].updateWorldMatrix(false,true)
    }
  }
  clone(deep){return new this.constructor().copy(this,deep)}
  copy(o,deep=true){
    this.name=o.name
    if(o._up===undefined)this._up=undefined
    else this.up.copy(o._up)
    this.position.copy(o.position)
    this.rotation.order=o.rotation.order
    this.quaternion.copy(o.quaternion)
    this.scale.copy(o.scale)
    this.matrix.copy(o.matrix)
    this.matrixWorld.copy(o.matrixWorld)
    this.matrixAutoUpdate=o.matrixAutoUpdate
    this.matrixWorldAutoUpdate=o.matrixWorldAutoUpdate
    this.matrixWorldNeedsUpdate=o.matrixWorldNeedsUpdate
    this.layers.mask=o.layers.mask
    this.visible=o.visible
    this.castShadow=o.castShadow
    this.receiveShadow=o.receiveShadow
    this.frustumCulled=o.frustumCulled
    this.renderOrder=o.renderOrder
    if(o._animations!==undefined)this._animations=o._animations.slice()
    this.userData=JSON.parse(JSON.stringify(o.userData))
    if(deep===true)for(let i=0;i<o.children.length;i++)this.add(o.children[i].clone())
    return this
  }
}
Object3D.DEFAULT_UP=new Vector3(0,1,0)
Object3D.DEFAULT_MATRIX_AUTO_UPDATE=true
Object3D.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=true

export class Group extends Object3D{
  constructor(){super();this.isGroup=true;this.type='Group'}
}
export class Bone extends Object3D{
  constructor(){super();this.isBone=true;this.type='Bone'}
}
export class Scene extends Object3D{
  constructor(){
    super()
    this.isScene=true
    this.type='Scene'
    this.background=null
    this.environment=null
    this.fog=null
    this.backgroundBlurriness=0
    this.backgroundIntensity=1
    this.backgroundRotation=new Euler()
    this.environmentIntensity=1
    this.environmentRotation=new Euler()
    this.overrideMaterial=null
  }
  copy(o,deep){
    super.copy(o,deep)
    if(o.background!==null)this.background=o.background.clone()
    if(o.environment!==null)this.environment=o.environment.clone()
    if(o.fog!==null)this.fog=o.fog.clone()
    this.backgroundBlurriness=o.backgroundBlurriness
    this.backgroundIntensity=o.backgroundIntensity
    this.backgroundRotation.copy(o.backgroundRotation)
    this.environmentIntensity=o.environmentIntensity
    this.environmentRotation.copy(o.environmentRotation)
    if(o.overrideMaterial!==null)this.overrideMaterial=o.overrideMaterial.clone()
    this.matrixAutoUpdate=o.matrixAutoUpdate
    return this
  }
}
export class Fog{
  constructor(color,near=1,far=1000){
    this.isFog=true
    this.name=''
    this.color=new Color(color)
    this.near=near
    this.far=far
  }
  clone(){return new Fog(this.color,this.near,this.far)}
}

// ---- what can be drawn ----
// Shapes that melt into one another are used by nobody in the game; the renderers only ask whether a mesh has any.
const melts=thing=>{
  const forms=thing.geometry.morphAttributes,first=Object.keys(forms)[0]
  if(first===undefined||forms[first]===undefined)return
  thing.morphTargetInfluences=[]
  thing.morphTargetDictionary={}
  forms[first].forEach((form,i)=>{
    thing.morphTargetInfluences.push(0)
    thing.morphTargetDictionary[form.name||String(i)]=i
  })
}
const shapeAndSurface=(to,from)=>{
  to.material=Array.isArray(from.material)?from.material.slice():from.material
  to.geometry=from.geometry
  return to
}
const melted=new Vector3(),oneForm=new Vector3()
export class Mesh extends Object3D{
  constructor(geometry=new BufferGeometry(),material=new MeshBasicMaterial()){
    super()
    this.isMesh=true
    this.type='Mesh'
    this.geometry=geometry
    this.material=material
    this.morphTargetDictionary=undefined
    this.morphTargetInfluences=undefined
    this.count=1
    this.updateMorphTargets()
  }
  copy(o,deep){
    super.copy(o,deep)
    if(o.morphTargetInfluences!==undefined)this.morphTargetInfluences=o.morphTargetInfluences.slice()
    if(o.morphTargetDictionary!==undefined)this.morphTargetDictionary=Object.assign({},o.morphTargetDictionary)
    return shapeAndSurface(this,o)
  }
  updateMorphTargets(){melts(this)}
  getVertexPosition(i,to){
    const g=this.geometry,forms=g.morphAttributes.position,much=this.morphTargetInfluences
    to.fromBufferAttribute(g.attributes.position,i)
    if(forms&&much){
      melted.set(0,0,0)
      for(let k=0;k<forms.length;k++){
        if(much[k]===0)continue
        oneForm.fromBufferAttribute(forms[k],i)
        melted.addScaledVector(g.morphTargetsRelative?oneForm:oneForm.sub(to),much[k])
      }
      to.add(melted)
    }
    return to
  }
  raycast(caster,hits){hitMesh(this,caster,hits)}
  _computeIntersections(caster,hits,line){hitTriangles(this,caster,hits,line)}
}
setStandIn(new Mesh())

const one=new Matrix4(),identity=new Matrix4(),box=new Box3(),ball=new Sphere()
export class InstancedMesh extends Mesh{
  constructor(geometry,material,count){
    super(geometry,material)
    this.isInstancedMesh=true
    this.instanceMatrix=new InstancedBufferAttribute(new Float32Array(count*16),16)
    this.instanceColor=null
    this.morphTexture=null
    this.count=count
    this.boundingBox=null
    this.boundingSphere=null
    for(let i=0;i<count;i++)this.setMatrixAt(i,identity)
  }
  computeBoundingBox(){
    const g=this.geometry
    if(this.boundingBox===null)this.boundingBox=new Box3()
    if(g.boundingBox===null)g.computeBoundingBox()
    this.boundingBox.makeEmpty()
    for(let i=0,n=this.count;i<n;i++){
      this.getMatrixAt(i,one)
      this.boundingBox.union(box.copy(g.boundingBox).applyMatrix4(one))
    }
  }
  computeBoundingSphere(){
    const g=this.geometry
    if(this.boundingSphere===null)this.boundingSphere=new Sphere()
    if(g.boundingSphere===null)g.computeBoundingSphere()
    this.boundingSphere.makeEmpty()
    for(let i=0,n=this.count;i<n;i++){
      this.getMatrixAt(i,one)
      this.boundingSphere.union(ball.copy(g.boundingSphere).applyMatrix4(one))
    }
  }
  copy(o,deep){
    super.copy(o,deep)
    this.instanceMatrix.copy(o.instanceMatrix)
    if(o.morphTexture!==null)this.morphTexture=o.morphTexture.clone()
    if(o.instanceColor!==null)this.instanceColor=o.instanceColor.clone()
    this.count=o.count
    if(o.boundingBox!==null)this.boundingBox=o.boundingBox.clone()
    if(o.boundingSphere!==null)this.boundingSphere=o.boundingSphere.clone()
    return this
  }
  getColorAt(i,to){to.fromArray(this.instanceColor.array,i*3)}
  getMatrixAt(i,to){to.fromArray(this.instanceMatrix.array,i*16)}
  setColorAt(i,color){
    if(this.instanceColor===null)this.instanceColor=new InstancedBufferAttribute(new Float32Array(this.instanceMatrix.count*3).fill(1),3)
    color.toArray(this.instanceColor.array,i*3)
  }
  setMatrixAt(i,matrix){matrix.toArray(this.instanceMatrix.array,i*16)}
  raycast(caster,hits){hitInstances(this,caster,hits)}
  updateMorphTargets(){}
  dispose(){
    this.dispatchEvent({type:'dispose'})
    if(this.morphTexture!==null){this.morphTexture.dispose();this.morphTexture=null}
  }
}

// ---- figures: a skin over bones ----
const corner=new Vector3(),atRest=new Vector3(),pulled=new Vector3(),which=new Vector4(),how=new Vector4(),pull=new Matrix4()
export class SkinnedMesh extends Mesh{
  constructor(geometry,material){
    super(geometry,material)
    this.isSkinnedMesh=true
    this.type='SkinnedMesh'
    this.bindMode=AttachedBindMode
    this.bindMatrix=new Matrix4()
    this.bindMatrixInverse=new Matrix4()
    this.boundingBox=null
    this.boundingSphere=null
  }
  computeBoundingBox(){
    if(this.boundingBox===null)this.boundingBox=new Box3()
    this.boundingBox.makeEmpty()
    for(let i=0,n=this.geometry.getAttribute('position').count;i<n;i++)this.boundingBox.expandByPoint(this.getVertexPosition(i,corner))
  }
  computeBoundingSphere(){
    if(this.boundingSphere===null)this.boundingSphere=new Sphere()
    this.boundingSphere.makeEmpty()
    for(let i=0,n=this.geometry.getAttribute('position').count;i<n;i++)this.boundingSphere.expandByPoint(this.getVertexPosition(i,corner))
  }
  copy(o,deep){
    super.copy(o,deep)
    this.bindMode=o.bindMode
    this.bindMatrix.copy(o.bindMatrix)
    this.bindMatrixInverse.copy(o.bindMatrixInverse)
    this.skeleton=o.skeleton
    if(o.boundingBox!==null)this.boundingBox=o.boundingBox.clone()
    if(o.boundingSphere!==null)this.boundingSphere=o.boundingSphere.clone()
    return this
  }
  raycast(caster,hits){hitSkin(this,caster,hits)}
  getVertexPosition(i,to){
    super.getVertexPosition(i,to)
    this.applyBoneTransform(i,to)
    return to
  }
  bind(skeleton,matrix){
    this.skeleton=skeleton
    if(matrix===undefined){
      this.updateMatrixWorld(true)
      this.skeleton.calculateInverses()
      matrix=this.matrixWorld
    }
    this.bindMatrix.copy(matrix)
    this.bindMatrixInverse.copy(matrix).invert()
  }
  pose(){this.skeleton.pose()}
  updateMatrixWorld(force){
    super.updateMatrixWorld(force)
    if(this.bindMode===AttachedBindMode)this.unbind()
    else if(this.bindMode===DetachedBindMode)this.bindMatrixInverse.copy(this.bindMatrix).invert()
    else console.warn('SkinnedMesh: no such bindMode: '+this.bindMode)
  }
  // B2357: the bones go to the graphics card as places in the world, in numbers that step by 1.6 cm 200 km from the middle of the map: there people and
  // animals trembled. So far out the skeleton counts from a point near it, and the way back from the world to the mesh counts from there too.
  unbind(){
    const m=this.bindMatrixInverse.copy(this.matrixWorld),e=m.elements,o=this.skeleton?.origin
    if(o){
      if(Math.abs(e[12]-o.x)>NEAR||Math.abs(e[14]-o.z)>NEAR){o.x=Math.round(e[12]/NEAR)*NEAR||0;o.z=Math.round(e[14]/NEAR)*NEAR||0}
      e[12]-=o.x;e[14]-=o.z
    }
    m.invert()
  }
  applyBoneTransform(i,to){
    const s=this.skeleton,a=this.geometry.attributes
    which.fromBufferAttribute(a.skinIndex,i)
    how.fromBufferAttribute(a.skinWeight,i)
    atRest.copy(to).applyMatrix4(this.bindMatrix)
    to.set(0,0,0)
    for(let k=0;k<4;k++){
      const w=how.getComponent(k)
      if(w===0)continue
      const b=which.getComponent(k)
      pull.multiplyMatrices(s.bones[b].matrixWorld,s.boneInverses[b])
      to.addScaledVector(pulled.copy(atRest).applyMatrix4(pull),w)
    }
    to.x-=s.origin.x;to.z-=s.origin.z
    return to.applyMatrix4(this.bindMatrixInverse)
  }
}
const NEAR=4096
export class Skeleton{
  constructor(bones=[],inverses=[]){
    this.uuid=MathUtils.generateUUID()
    this.bones=bones.slice(0)
    this.boneInverses=inverses
    this.boneMatrices=null
    this.previousBoneMatrices=null
    this.boneTexture=null
    this.origin={x:0,z:0} // what update() takes off the bones' places
    this.init()
  }
  init(){
    this.boneMatrices=new Float32Array(this.bones.length*16)
    if(this.boneInverses.length===0)this.calculateInverses()
    else if(this.boneInverses.length!==this.bones.length){
      console.warn('Skeleton: there are not as many inverse matrices as bones.')
      this.boneInverses=this.bones.map(()=>new Matrix4())
    }
  }
  calculateInverses(){
    this.boneInverses.length=0
    for(const b of this.bones){
      const m=new Matrix4()
      if(b)m.copy(b.matrixWorld).invert()
      this.boneInverses.push(m)
    }
  }
  // back to how it stood when it was bound
  pose(){
    this.bones.forEach((b,i)=>{if(b)b.matrixWorld.copy(this.boneInverses[i]).invert()})
    for(const b of this.bones){
      if(!b)continue
      if(b.parent&&b.parent.isBone)b.matrix.copy(b.parent.matrixWorld).invert().multiply(b.matrixWorld)
      else b.matrix.copy(b.matrixWorld)
      b.matrix.decompose(b.position,b.quaternion,b.scale)
    }
  }
  update(){
    const bones=this.bones,inverses=this.boneInverses,to=this.boneMatrices
    for(let i=0,n=bones.length;i<n;i++){
      pull.multiplyMatrices(bones[i]?bones[i].matrixWorld:identity,inverses[i])
      pull.elements[12]-=this.origin.x;pull.elements[14]-=this.origin.z
      pull.toArray(to,i*16)
    }
    if(this.boneTexture!==null)this.boneTexture.needsUpdate=true
  }
  clone(){return new Skeleton(this.bones,this.boneInverses)}
  // the bones as a square picture, four points to a bone
  computeBoneTexture(){
    const side=Math.max(4,4*Math.ceil(Math.sqrt(this.bones.length*4)/4)),data=new Float32Array(side*side*4)
    data.set(this.boneMatrices)
    const t=new DataTexture(data,side,side,RGBAFormat,FloatType)
    t.needsUpdate=true
    this.boneMatrices=data
    this.boneTexture=t
    return this
  }
  getBoneByName(name){return this.bones.find(b=>b.name===name)}
  dispose(){if(this.boneTexture!==null){this.boneTexture.dispose();this.boneTexture=null}}
}

// ---- lines, dots, signs that face the eye ----
const from=new Vector3(),to=new Vector3()
export class Line extends Object3D{
  constructor(geometry=new BufferGeometry(),material=new LineBasicMaterial()){
    super()
    this.isLine=true
    this.type='Line'
    this.geometry=geometry
    this.material=material
    this.morphTargetDictionary=undefined
    this.morphTargetInfluences=undefined
    this.updateMorphTargets()
  }
  copy(o,deep){return shapeAndSurface(super.copy(o,deep),o)}
  computeLineDistances(){
    const g=this.geometry
    if(g.index!==null){console.warn('Line.computeLineDistances(): only for a geometry without an index.');return this}
    const p=g.attributes.position,far=[0]
    for(let i=1,n=p.count;i<n;i++)far[i]=far[i-1]+from.fromBufferAttribute(p,i-1).distanceTo(to.fromBufferAttribute(p,i))
    g.setAttribute('lineDistance',new Float32BufferAttribute(far,1))
    return this
  }
  raycast(caster,hits){hitLine(this,caster,hits)}
  updateMorphTargets(){melts(this)}
}
export class LineSegments extends Line{
  constructor(geometry,material){super(geometry,material);this.isLineSegments=true;this.type='LineSegments'}
  computeLineDistances(){
    const g=this.geometry
    if(g.index!==null){console.warn('LineSegments.computeLineDistances(): only for a geometry without an index.');return this}
    const p=g.attributes.position,far=[]
    for(let i=0,n=p.count;i<n;i+=2){
      far[i]=i===0?0:far[i-1]
      far[i+1]=far[i]+from.fromBufferAttribute(p,i).distanceTo(to.fromBufferAttribute(p,i+1))
    }
    g.setAttribute('lineDistance',new Float32BufferAttribute(far,1))
    return this
  }
}
export class LineLoop extends Line{
  constructor(geometry,material){super(geometry,material);this.isLineLoop=true;this.type='LineLoop'}
}
export class Points extends Object3D{
  constructor(geometry=new BufferGeometry(),material=new PointsMaterial()){
    super()
    this.isPoints=true
    this.type='Points'
    this.geometry=geometry
    this.material=material
    this.morphTargetDictionary=undefined
    this.morphTargetInfluences=undefined
    this.updateMorphTargets()
  }
  copy(o,deep){return shapeAndSurface(super.copy(o,deep),o)}
  raycast(caster,hits){hitPoints(this,caster,hits)}
  updateMorphTargets(){melts(this)}
}
// every sign is the same square
let square
const makeSquare=()=>{
  const g=new BufferGeometry(),all=new InterleavedBuffer(new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),5)
  g.setIndex([0,1,2,0,2,3])
  g.setAttribute('position',new InterleavedBufferAttribute(all,3,0,false))
  g.setAttribute('uv',new InterleavedBufferAttribute(all,2,3,false))
  return g
}
export class Sprite extends Object3D{
  constructor(material=new SpriteMaterial()){
    super()
    this.isSprite=true
    this.type='Sprite'
    this.geometry=square??=makeSquare()
    this.material=material
    this.center=new Vector2(.5,.5)
    this.count=1
  }
  copy(o,deep){
    super.copy(o,deep)
    if(o.center!==undefined)this.center.copy(o.center)
    this.material=o.material
    return this
  }
  raycast(caster,hits){hitSprite(this,caster,hits)}
}

// ---- eyes ----
export class Camera extends Object3D{
  constructor(){
    super()
    this.isCamera=true
    this.type='Camera'
    this.matrixWorldInverse=new Matrix4()
    this.projectionMatrix=new Matrix4()
    this.projectionMatrixInverse=new Matrix4()
    this.coordinateSystem=WebGLCoordinateSystem
    this._reversedDepth=false
  }
  get reversedDepth(){return this._reversedDepth}
  copy(o,deep){
    super.copy(o,deep)
    this.matrixWorldInverse.copy(o.matrixWorldInverse)
    this.projectionMatrix.copy(o.projectionMatrix)
    this.projectionMatrixInverse.copy(o.projectionMatrixInverse)
    this.coordinateSystem=o.coordinateSystem
    return this
  }
  getWorldDirection(to){return super.getWorldDirection(to).negate()}
  updateMatrixWorld(force){
    super.updateMatrixWorld(force)
    this.matrixWorldInverse.copy(this.matrixWorld).invert()
  }
  updateWorldMatrix(parents,children){
    super.updateWorldMatrix(parents,children)
    this.matrixWorldInverse.copy(this.matrixWorld).invert()
  }
  clone(){return new this.constructor().copy(this)}
}
// a part of a larger picture: where it begins and how large it is
const partOf=(camera,fullWidth,fullHeight,x,y,width,height)=>{
  if(camera.view===null)camera.view={enabled:true,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}
  const v=camera.view
  v.enabled=true
  v.fullWidth=fullWidth
  v.fullHeight=fullHeight
  v.offsetX=x
  v.offsetY=y
  v.width=width
  v.height=height
  camera.updateProjectionMatrix()
}
const low=new Vector3(),high=new Vector2(),high2=new Vector2()
const RAD=MathUtils.DEG2RAD,DEG=MathUtils.RAD2DEG
export class PerspectiveCamera extends Camera{
  constructor(fov=50,aspect=1,near=.1,far=2000){
    super()
    this.isPerspectiveCamera=true
    this.type='PerspectiveCamera'
    this.fov=fov
    this.zoom=1
    this.near=near
    this.far=far
    this.focus=10
    this.aspect=aspect
    this.view=null
    this.filmGauge=35
    this.filmOffset=0
    this.updateProjectionMatrix()
  }
  copy(o,deep){
    super.copy(o,deep)
    this.fov=o.fov
    this.zoom=o.zoom
    this.near=o.near
    this.far=o.far
    this.focus=o.focus
    this.aspect=o.aspect
    this.view=o.view===null?null:Object.assign({},o.view)
    this.filmGauge=o.filmGauge
    this.filmOffset=o.filmOffset
    return this
  }
  setFocalLength(f){this.fov=DEG*2*Math.atan(.5*this.getFilmHeight()/f);this.updateProjectionMatrix()}
  getFocalLength(){return .5*this.getFilmHeight()/Math.tan(.5*RAD*this.fov)}
  getEffectiveFOV(){return 2*DEG*Math.atan(Math.tan(.5*RAD*this.fov)/this.zoom)}
  getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}
  getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}
  getViewBounds(distance,min,max){
    low.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse)
    min.set(low.x,low.y).multiplyScalar(-distance/low.z)
    low.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse)
    max.set(low.x,low.y).multiplyScalar(-distance/low.z)
  }
  getViewSize(distance,to){this.getViewBounds(distance,high,high2);return to.subVectors(high2,high)}
  setViewOffset(fullWidth,fullHeight,x,y,width,height){
    this.aspect=fullWidth/fullHeight
    partOf(this,fullWidth,fullHeight,x,y,width,height)
  }
  clearViewOffset(){
    if(this.view!==null)this.view.enabled=false
    this.updateProjectionMatrix()
  }
  updateProjectionMatrix(){
    const near=this.near,v=this.view
    let top=near*Math.tan(.5*RAD*this.fov)/this.zoom,height=2*top,width=this.aspect*height,left=-.5*width
    if(v!==null&&v.enabled){
      left+=v.offsetX*width/v.fullWidth
      top-=v.offsetY*height/v.fullHeight
      width*=v.width/v.fullWidth
      height*=v.height/v.fullHeight
    }
    const skew=this.filmOffset
    if(skew!==0)left+=near*skew/this.getFilmWidth()
    this.projectionMatrix.makePerspective(left,left+width,top,top-height,near,this.far,this.coordinateSystem,this.reversedDepth)
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert()
  }
}
export class OrthographicCamera extends Camera{
  constructor(left=-1,right=1,top=1,bottom=-1,near=.1,far=2000){
    super()
    this.isOrthographicCamera=true
    this.type='OrthographicCamera'
    this.zoom=1
    this.view=null
    this.left=left
    this.right=right
    this.top=top
    this.bottom=bottom
    this.near=near
    this.far=far
    this.updateProjectionMatrix()
  }
  copy(o,deep){
    super.copy(o,deep)
    this.left=o.left
    this.right=o.right
    this.top=o.top
    this.bottom=o.bottom
    this.near=o.near
    this.far=o.far
    this.zoom=o.zoom
    this.view=o.view===null?null:Object.assign({},o.view)
    return this
  }
  setViewOffset(fullWidth,fullHeight,x,y,width,height){partOf(this,fullWidth,fullHeight,x,y,width,height)}
  clearViewOffset(){
    if(this.view!==null)this.view.enabled=false
    this.updateProjectionMatrix()
  }
  updateProjectionMatrix(){
    const halfX=(this.right-this.left)/(2*this.zoom),halfY=(this.top-this.bottom)/(2*this.zoom),midX=(this.right+this.left)/2,midY=(this.top+this.bottom)/2,v=this.view
    let left=midX-halfX,right=midX+halfX,top=midY+halfY,bottom=midY-halfY
    if(v!==null&&v.enabled){
      const x=(this.right-this.left)/v.fullWidth/this.zoom,y=(this.top-this.bottom)/v.fullHeight/this.zoom
      left+=x*v.offsetX
      right=left+x*v.width
      top-=y*v.offsetY
      bottom=top-y*v.height
    }
    this.projectionMatrix.makeOrthographic(left,right,top,bottom,this.near,this.far,this.coordinateSystem,this.reversedDepth)
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert()
  }
}

// ---- lights ----
export class Light extends Object3D{
  constructor(color,intensity=1){
    super()
    this.isLight=true
    this.type='Light'
    this.color=new Color(color)
    this.intensity=intensity
  }
  dispose(){this.dispatchEvent({type:'dispose'})}
  copy(o,deep){
    super.copy(o,deep)
    this.color.copy(o.color)
    this.intensity=o.intensity
    return this
  }
}
// How a light's shadow is taken: its own eye, the map, and where a point of the world falls on that map.
const seen=new Matrix4(),lamp=new Vector3(),lit=new Vector3()
class LightShadow{
  constructor(camera){
    this.camera=camera
    this.intensity=1
    this.bias=0
    this.normalBias=0
    this.radius=1
    this.blurSamples=8
    this.mapSize=new Vector2(512,512)
    this.mapType=UnsignedByteType
    this.map=null
    this.mapPass=null
    this.matrix=new Matrix4()
    this.autoUpdate=true
    this.needsUpdate=false
    this._frustum=new Frustum()
    this._frameExtents=new Vector2(1,1)
    this._viewportCount=1
    this._viewports=[new Vector4(0,0,1,1)]
  }
  getViewportCount(){return this._viewportCount}
  getFrustum(){return this._frustum}
  updateMatrices(light){
    const eye=this.camera
    lamp.setFromMatrixPosition(light.matrixWorld)
    eye.position.copy(lamp)
    lit.setFromMatrixPosition(light.target.matrixWorld)
    eye.lookAt(lit)
    eye.updateMatrixWorld()
    seen.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
    this._frustum.setFromProjectionMatrix(seen,eye.coordinateSystem,eye.reversedDepth)
    if(eye.reversedDepth)this.matrix.set(.5,0,0,.5, 0,.5,0,.5, 0,0,1,0, 0,0,0,1)
    else this.matrix.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1)
    this.matrix.multiply(seen)
  }
  getViewport(i){return this._viewports[i]}
  getFrameExtents(){return this._frameExtents}
  dispose(){
    if(this.map)this.map.dispose()
    if(this.mapPass)this.mapPass.dispose()
  }
  copy(o){
    this.camera=o.camera.clone()
    this.intensity=o.intensity
    this.bias=o.bias
    this.radius=o.radius
    this.autoUpdate=o.autoUpdate
    this.needsUpdate=o.needsUpdate
    this.normalBias=o.normalBias
    this.blurSamples=o.blurSamples
    this.mapSize.copy(o.mapSize)
    return this
  }
  clone(){return new this.constructor().copy(this)}
}
class DirectionalLightShadow extends LightShadow{
  constructor(){super(new OrthographicCamera(-5,5,5,-5,.5,500));this.isDirectionalLightShadow=true}
}
class PointLightShadow extends LightShadow{
  constructor(){super(new PerspectiveCamera(90,1,.5,500));this.isPointLightShadow=true}
}
class SpotLightShadow extends LightShadow{
  constructor(){
    super(new PerspectiveCamera(50,1,.5,500))
    this.isSpotLightShadow=true
    this.focus=1
    this.aspect=1
  }
  updateMatrices(light){
    const eye=this.camera,fov=2*DEG*light.angle*this.focus,aspect=this.mapSize.width/this.mapSize.height*this.aspect,far=light.distance||eye.far
    if(fov!==eye.fov||aspect!==eye.aspect||far!==eye.far){
      eye.fov=fov
      eye.aspect=aspect
      eye.far=far
      eye.updateProjectionMatrix()
    }
    super.updateMatrices(light)
  }
  copy(o){super.copy(o);this.focus=o.focus;return this}
}
const above=light=>{light.position.copy(Object3D.DEFAULT_UP);light.updateMatrix()}
export class DirectionalLight extends Light{
  constructor(color,intensity){
    super(color,intensity)
    this.isDirectionalLight=true
    this.type='DirectionalLight'
    above(this)
    this.target=new Object3D()
    this.shadow=new DirectionalLightShadow()
  }
  dispose(){super.dispose();this.shadow.dispose()}
  copy(o){
    super.copy(o)
    this.target=o.target.clone()
    this.shadow=o.shadow.clone()
    return this
  }
}
export class HemisphereLight extends Light{
  constructor(sky,ground,intensity){
    super(sky,intensity)
    this.isHemisphereLight=true
    this.type='HemisphereLight'
    above(this)
    this.groundColor=new Color(ground)
  }
  copy(o,deep){
    super.copy(o,deep)
    this.groundColor.copy(o.groundColor)
    return this
  }
}
export class AmbientLight extends Light{
  constructor(color,intensity){super(color,intensity);this.isAmbientLight=true;this.type='AmbientLight'}
}
export class PointLight extends Light{
  constructor(color,intensity,distance=0,decay=2){
    super(color,intensity)
    this.isPointLight=true
    this.type='PointLight'
    this.distance=distance
    this.decay=decay
    this.shadow=new PointLightShadow()
  }
  get power(){return this.intensity*4*Math.PI}
  set power(v){this.intensity=v/(4*Math.PI)}
  dispose(){super.dispose();this.shadow.dispose()}
  copy(o,deep){
    super.copy(o,deep)
    this.distance=o.distance
    this.decay=o.decay
    this.shadow=o.shadow.clone()
    return this
  }
}
export class SpotLight extends Light{
  constructor(color,intensity,distance=0,angle=Math.PI/3,penumbra=0,decay=2){
    super(color,intensity)
    this.isSpotLight=true
    this.type='SpotLight'
    above(this)
    this.target=new Object3D()
    this.distance=distance
    this.angle=angle
    this.penumbra=penumbra
    this.decay=decay
    this.map=null
    this.shadow=new SpotLightShadow()
  }
  get power(){return this.intensity*Math.PI}
  set power(v){this.intensity=v/Math.PI}
  dispose(){super.dispose();this.shadow.dispose()}
  copy(o,deep){
    super.copy(o,deep)
    this.distance=o.distance
    this.angle=o.angle
    this.penumbra=o.penumbra
    this.decay=o.decay
    this.target=o.target.clone()
    this.map=o.map
    this.shadow=o.shadow.clone()
    return this
  }
}
// Light from all round, told by nine colours (spherical harmonics); the game fills them from the sky (skylight.js).
export class SphericalHarmonics3{
  constructor(){
    this.isSphericalHarmonics3=true
    this.coefficients=[]
    for(let i=0;i<9;i++)this.coefficients.push(new Vector3())
  }
  set(list){for(let i=0;i<9;i++)this.coefficients[i].copy(list[i]);return this}
  zero(){for(const c of this.coefficients)c.set(0,0,0);return this}
  scale(by){for(const c of this.coefficients)c.multiplyScalar(by);return this}
  copy(o){return this.set(o.coefficients)}
  clone(){return new this.constructor().copy(this)}
  fromArray(list,at=0){for(let i=0;i<9;i++)this.coefficients[i].fromArray(list,at+i*3);return this}
  toArray(list=[],at=0){for(let i=0;i<9;i++)this.coefficients[i].toArray(list,at+i*3);return list}
}
export class LightProbe extends Light{
  constructor(sh=new SphericalHarmonics3(),intensity=1){
    super(undefined,intensity)
    this.isLightProbe=true
    this.sh=sh
  }
  copy(o){super.copy(o);this.sh.copy(o.sh);return this}
}
