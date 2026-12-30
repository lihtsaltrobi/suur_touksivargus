// What a shape is made of (B2299), in place of three.js's: lists of numbers with so many to a corner (attributes), the order the corners are
// joined in (index), and the box and the ball around them. The numbers are those of three.js r182 to the last bit
// (tests/kit-geometry.test.mjs), and the renderers find here all they look for: version and updateRanges, usage, the marks, the last word
// 'dispose'. There is no toJSON, no lookAt and no tangents to be computed: nobody asks for them.
import {EventDispatcher} from './events.js'
import {FloatType,StaticDrawUsage} from './constants.js'
import {Box3,DataUtils,Matrix3,Matrix4,Sphere,Vector2,Vector3,denormalize,generateUUID,normalize} from './math.js'

const {sqrt}=Math,{toHalfFloat,fromHalfFloat}=DataUtils
const v=new Vector3(),v2=new Vector2(),NONE=new Uint8Array(0)

// ---- lists of numbers ----
// needsUpdate=true counts the version up, and the renderer sends the numbers again (only updateRanges, if there are any). normalized: whole numbers
// that stand for 0..1 or -1..1; the methods give and take what they stand for.
let ids=0
export class BufferAttribute{
  constructor(array,itemSize,normalized=false){
    if(Array.isArray(array))throw new TypeError('BufferAttribute: array should be a Typed Array.')
    this.isBufferAttribute=true
    this.id=ids++
    this.name=''
    this.array=array
    this.itemSize=itemSize
    this.count=array!==undefined?array.length/itemSize:0
    this.normalized=normalized
    this.usage=StaticDrawUsage
    this.updateRanges=[]
    this.gpuType=FloatType
    this.version=0
  }
  onUploadCallback(){}
  onUpload(f){this.onUploadCallback=f;return this}
  set needsUpdate(on){if(on===true)this.version++}
  setUsage(usage){this.usage=usage;return this}
  addUpdateRange(start,count){this.updateRanges.push({start,count})}
  clearUpdateRanges(){this.updateRanges.length=0}
  copy(a){
    this.name=a.name;this.array=a.array.slice();this.itemSize=a.itemSize;this.count=a.count
    this.normalized=a.normalized;this.usage=a.usage;this.gpuType=a.gpuType
    return this
  }
  clone(){return new this.constructor(NONE,this.itemSize).copy(this)}
  set(list,at=0){this.array.set(list,at);return this}
  getComponent(i,k){const n=this.array[i*this.itemSize+k];return this.normalized?denormalize(n,this.array):n}
  setComponent(i,k,n){this.array[i*this.itemSize+k]=this.normalized?normalize(n,this.array):n;return this}
  getX(i){const n=this.array[i*this.itemSize];return this.normalized?denormalize(n,this.array):n}
  getY(i){const n=this.array[i*this.itemSize+1];return this.normalized?denormalize(n,this.array):n}
  getZ(i){const n=this.array[i*this.itemSize+2];return this.normalized?denormalize(n,this.array):n}
  getW(i){const n=this.array[i*this.itemSize+3];return this.normalized?denormalize(n,this.array):n}
  setX(i,x){this.array[i*this.itemSize]=this.normalized?normalize(x,this.array):x;return this}
  setY(i,y){this.array[i*this.itemSize+1]=this.normalized?normalize(y,this.array):y;return this}
  setZ(i,z){this.array[i*this.itemSize+2]=this.normalized?normalize(z,this.array):z;return this}
  setW(i,w){this.array[i*this.itemSize+3]=this.normalized?normalize(w,this.array):w;return this}
  setXY(i,x,y){
    const a=this.array
    i*=this.itemSize
    if(this.normalized){x=normalize(x,a);y=normalize(y,a)}
    a[i]=x;a[i+1]=y
    return this
  }
  setXYZ(i,x,y,z){
    const a=this.array
    i*=this.itemSize
    if(this.normalized){x=normalize(x,a);y=normalize(y,a);z=normalize(z,a)}
    a[i]=x;a[i+1]=y;a[i+2]=z
    return this
  }
  setXYZW(i,x,y,z,w){
    const a=this.array
    i*=this.itemSize
    if(this.normalized){x=normalize(x,a);y=normalize(y,a);z=normalize(z,a);w=normalize(w,a)}
    a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=w
    return this
  }
  applyMatrix3(m){
    if(this.itemSize===2)for(let i=0,n=this.count;i<n;i++){v2.fromBufferAttribute(this,i).applyMatrix3(m);this.setXY(i,v2.x,v2.y)}
    else if(this.itemSize===3)for(let i=0,n=this.count;i<n;i++){v.fromBufferAttribute(this,i).applyMatrix3(m);this.setXYZ(i,v.x,v.y,v.z)}
    return this
  }
  applyMatrix4(m){
    if(bare(this))move(this.array,this.count,m.elements)
    else for(let i=0,n=this.count;i<n;i++){v.fromBufferAttribute(this,i).applyMatrix4(m);this.setXYZ(i,v.x,v.y,v.z)}
    return this
  }
  applyNormalMatrix(m){
    if(bare(this))turn(this.array,this.count,m.elements)
    else for(let i=0,n=this.count;i<n;i++){v.fromBufferAttribute(this,i).applyNormalMatrix(m);this.setXYZ(i,v.x,v.y,v.z)}
    return this
  }
  transformDirection(m){
    for(let i=0,n=this.count;i<n;i++){v.fromBufferAttribute(this,i).transformDirection(m);this.setXYZ(i,v.x,v.y,v.z)}
    return this
  }
}
// Three plain numbers to a corner, as nearly all shapes have them: those are gone through without a call and a vector for each. The sums are those of
// Vector3.applyMatrix4 and applyNormalMatrix.
const bare=a=>a.itemSize===3&&!a.normalized&&a.isFloat16BufferAttribute!==true
function move(a,count,e){
  const e0=e[0],e1=e[1],e2=e[2],e3=e[3],e4=e[4],e5=e[5],e6=e[6],e7=e[7],e8=e[8],e9=e[9],e10=e[10],e11=e[11],e12=e[12],e13=e[13],e14=e[14],e15=e[15]
  for(let i=0,end=count*3;i<end;i+=3){
    const x=a[i],y=a[i+1],z=a[i+2],w=1/(e3*x+e7*y+e11*z+e15)
    a[i]=(e0*x+e4*y+e8*z+e12)*w;a[i+1]=(e1*x+e5*y+e9*z+e13)*w;a[i+2]=(e2*x+e6*y+e10*z+e14)*w
  }
}
function turn(a,count,e){
  const e0=e[0],e1=e[1],e2=e[2],e3=e[3],e4=e[4],e5=e[5],e6=e[6],e7=e[7],e8=e[8]
  for(let i=0,end=count*3;i<end;i+=3){
    const x=a[i],y=a[i+1],z=a[i+2],nx=e0*x+e3*y+e6*z,ny=e1*x+e4*y+e7*z,nz=e2*x+e5*y+e8*z,l=1/(sqrt(nx*nx+ny*ny+nz*nz)||1)
    a[i]=nx*l;a[i+1]=ny*l;a[i+2]=nz*l
  }
}

// The kinds that make their list themselves, of an array or of a length.
export class Int8BufferAttribute extends BufferAttribute{constructor(list,itemSize,normalized){super(new Int8Array(list),itemSize,normalized)}}
export class Uint8BufferAttribute extends BufferAttribute{constructor(list,itemSize,normalized){super(new Uint8Array(list),itemSize,normalized)}}
export class Uint16BufferAttribute extends BufferAttribute{constructor(list,itemSize,normalized){super(new Uint16Array(list),itemSize,normalized)}}
export class Uint32BufferAttribute extends BufferAttribute{constructor(list,itemSize,normalized){super(new Uint32Array(list),itemSize,normalized)}}
export class Float32BufferAttribute extends BufferAttribute{constructor(list,itemSize,normalized){super(new Float32Array(list),itemSize,normalized)}}
// Half floats: the list holds their bits (what one gives the constructor too), the methods give and take the numbers.
export class Float16BufferAttribute extends BufferAttribute{
  constructor(list,itemSize,normalized){super(new Uint16Array(list),itemSize,normalized);this.isFloat16BufferAttribute=true}
  read(at){const n=fromHalfFloat(this.array[at]);return this.normalized?denormalize(n,this.array):n}
  write(at,n){this.array[at]=toHalfFloat(this.normalized?normalize(n,this.array):n)}
  getX(i){return this.read(i*this.itemSize)}
  getY(i){return this.read(i*this.itemSize+1)}
  getZ(i){return this.read(i*this.itemSize+2)}
  getW(i){return this.read(i*this.itemSize+3)}
  setX(i,x){this.write(i*this.itemSize,x);return this}
  setY(i,y){this.write(i*this.itemSize+1,y);return this}
  setZ(i,z){this.write(i*this.itemSize+2,z);return this}
  setW(i,w){this.write(i*this.itemSize+3,w);return this}
  setXY(i,x,y){i*=this.itemSize;this.write(i,x);this.write(i+1,y);return this}
  setXYZ(i,x,y,z){i*=this.itemSize;this.write(i,x);this.write(i+1,y);this.write(i+2,z);return this}
  setXYZW(i,x,y,z,w){i*=this.itemSize;this.write(i,x);this.write(i+1,y);this.write(i+2,z);this.write(i+3,w);return this}
}
// Not one to each corner but one to every meshPerAttribute copies of the shape.
export class InstancedBufferAttribute extends BufferAttribute{
  constructor(array,itemSize,normalized,meshPerAttribute=1){
    super(array,itemSize,normalized)
    this.isInstancedBufferAttribute=true
    this.meshPerAttribute=meshPerAttribute
  }
  copy(a){super.copy(a);this.meshPerAttribute=a.meshPerAttribute;return this}
}

// ---- several to a corner side by side in one list ----
// stride: how many numbers a corner has in all; each InterleavedBufferAttribute is itemSize of them from offset on.
export class InterleavedBuffer{
  constructor(array,stride){
    this.isInterleavedBuffer=true
    this.array=array
    this.stride=stride
    this.count=array!==undefined?array.length/stride:0
    this.usage=StaticDrawUsage
    this.updateRanges=[]
    this.version=0
    this.uuid=generateUUID()
  }
  onUploadCallback(){}
  onUpload(f){this.onUploadCallback=f;return this}
  set needsUpdate(on){if(on===true)this.version++}
  setUsage(usage){this.usage=usage;return this}
  addUpdateRange(start,count){this.updateRanges.push({start,count})}
  clearUpdateRanges(){this.updateRanges.length=0}
  copy(b){this.array=b.array.slice();this.count=b.count;this.stride=b.stride;this.usage=b.usage;return this}
  clone(){return new this.constructor(NONE,this.stride).copy(this)}
  set(list,at=0){this.array.set(list,at);return this}
}
export class InstancedInterleavedBuffer extends InterleavedBuffer{
  constructor(array,stride,meshPerAttribute=1){
    super(array,stride)
    this.isInstancedInterleavedBuffer=true
    this.meshPerAttribute=meshPerAttribute
  }
  copy(b){super.copy(b);this.meshPerAttribute=b.meshPerAttribute;return this}
}
export class InterleavedBufferAttribute{
  constructor(data,itemSize,offset,normalized=false){
    this.isInterleavedBufferAttribute=true
    this.name=''
    this.data=data
    this.itemSize=itemSize
    this.offset=offset
    this.normalized=normalized
  }
  get count(){return this.data.count}
  get array(){return this.data.array}
  set needsUpdate(on){this.data.needsUpdate=on}
  // Beside the same others: shared holds the copies of the buffers already made (BufferGeometry.copy). Alone it becomes a list of its own.
  clone(shared){
    const {data,itemSize,offset,normalized}=this
    if(shared!==undefined){
      let own=shared.get(data);if(own===undefined)shared.set(data,own=data.clone())
      return new InterleavedBufferAttribute(own,itemSize,offset,normalized)
    }
    const a=new data.array.constructor(data.count*itemSize)
    for(let i=0,at=0;i<data.count;i++)for(let k=0;k<itemSize;k++)a[at++]=data.array[i*data.stride+offset+k]
    return new BufferAttribute(a,itemSize,normalized)
  }
  getComponent(i,k){const {array,stride}=this.data,n=array[i*stride+this.offset+k];return this.normalized?denormalize(n,array):n}
  setComponent(i,k,n){const {array,stride}=this.data;array[i*stride+this.offset+k]=this.normalized?normalize(n,array):n;return this}
  getX(i){return this.getComponent(i,0)}
  getY(i){return this.getComponent(i,1)}
  getZ(i){return this.getComponent(i,2)}
  getW(i){return this.getComponent(i,3)}
  setX(i,x){return this.setComponent(i,0,x)}
  setY(i,y){return this.setComponent(i,1,y)}
  setZ(i,z){return this.setComponent(i,2,z)}
  setW(i,w){return this.setComponent(i,3,w)}
  setXY(i,x,y){return this.setComponent(i,0,x).setComponent(i,1,y)}
  setXYZ(i,x,y,z){return this.setComponent(i,0,x).setComponent(i,1,y).setComponent(i,2,z)}
  setXYZW(i,x,y,z,w){return this.setComponent(i,0,x).setComponent(i,1,y).setComponent(i,2,z).setComponent(i,3,w)}
  applyMatrix4(m){for(let i=0,n=this.count;i<n;i++){v.fromBufferAttribute(this,i).applyMatrix4(m);this.setXYZ(i,v.x,v.y,v.z)}return this}
  applyNormalMatrix(m){for(let i=0,n=this.count;i<n;i++){v.fromBufferAttribute(this,i).applyNormalMatrix(m);this.setXYZ(i,v.x,v.y,v.z)}return this}
  transformDirection(m){for(let i=0,n=this.count;i<n;i++){v.fromBufferAttribute(this,i).transformDirection(m);this.setXYZ(i,v.x,v.y,v.z)}return this}
}

// ---- the shape ----
const by=new Matrix4(),upright=new Matrix3(),box=new Box3(),low=new Vector3()
const a=new Vector3(),b=new Vector3(),c=new Vector3(),na=new Vector3(),nb=new Vector3(),nc=new Vector3(),across=new Vector3(),along=new Vector3()
// An index of whole numbers up to 65534 fits into 16 bits (65535 is the mark of a new strip).
const long=list=>{for(let i=list.length-1;i>=0;i--)if(list[i]>=65535)return true;return false}
let shapes=0
export class BufferGeometry extends EventDispatcher{
  constructor(){
    super()
    this.isBufferGeometry=true
    this.id=shapes++
    this.uuid=generateUUID()
    this.name=''
    this.type='BufferGeometry'
    this.index=null
    this.indirect=null
    this.indirectOffset=0
    this.attributes={}
    this.morphAttributes={}
    this.morphTargetsRelative=false
    this.groups=[]
    this.boundingBox=null
    this.boundingSphere=null
    this.drawRange={start:0,count:Infinity}
    this.userData={}
  }
  getIndex(){return this.index}
  setIndex(index){this.index=Array.isArray(index)?new (long(index)?Uint32BufferAttribute:Uint16BufferAttribute)(index,1):index;return this}
  getIndirect(){return this.indirect}
  getAttribute(name){return this.attributes[name]}
  setAttribute(name,attribute){this.attributes[name]=attribute;return this}
  deleteAttribute(name){delete this.attributes[name];return this}
  hasAttribute(name){return this.attributes[name]!==undefined}
  // A part of its own material: so many corners (of the index, if there is one) from start on.
  addGroup(start,count,materialIndex=0){this.groups.push({start,count,materialIndex})}
  clearGroups(){this.groups=[]}
  setDrawRange(start,count){this.drawRange.start=start;this.drawRange.count=count}
  // The corners themselves are moved. The box and the ball are measured again, if they have been already.
  applyMatrix4(m){
    const {position,normal,tangent}=this.attributes
    if(position!==undefined){position.applyMatrix4(m);position.needsUpdate=true}
    if(normal!==undefined){normal.applyNormalMatrix(upright.getNormalMatrix(m));normal.needsUpdate=true}
    if(tangent!==undefined){tangent.transformDirection(m);tangent.needsUpdate=true}
    if(this.boundingBox!==null)this.computeBoundingBox()
    if(this.boundingSphere!==null)this.computeBoundingSphere()
    return this
  }
  rotateX(angle){return this.applyMatrix4(by.makeRotationX(angle))}
  rotateY(angle){return this.applyMatrix4(by.makeRotationY(angle))}
  rotateZ(angle){return this.applyMatrix4(by.makeRotationZ(angle))}
  translate(x,y,z){return this.applyMatrix4(by.makeTranslation(x,y,z))}
  scale(x,y,z){return this.applyMatrix4(by.makeScale(x,y,z))}
  center(){
    this.computeBoundingBox()
    this.boundingBox.getCenter(low).negate()
    return this.translate(low.x,low.y,low.z)
  }
  // New places for the corners there are already, or as many corners as there are points.
  setFromPoints(list){
    const p=this.getAttribute('position')
    if(p===undefined){
      const to=new Float32Array(list.length*3)
      for(let i=0;i<list.length;i++){const q=list[i];to[i*3]=q.x;to[i*3+1]=q.y;to[i*3+2]=q.z||0}
      return this.setAttribute('position',new BufferAttribute(to,3))
    }
    for(let i=0,n=Math.min(list.length,p.count);i<n;i++){const q=list[i];p.setXYZ(i,q.x,q.y,q.z||0)}
    if(list.length>p.count)console.warn('BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.')
    p.needsUpdate=true
    return this
  }
  computeBoundingBox(){
    this.boundingBox??=new Box3()
    boxOf(this,this.boundingBox)
    const {min}=this.boundingBox
    if(isNaN(min.x)||isNaN(min.y)||isNaN(min.z))console.error('BufferGeometry.computeBoundingBox(): the "position" attribute has NaN values.',this)
  }
  // Round the middle of the box, as far as the farthest corner.
  computeBoundingSphere(){
    this.boundingSphere??=new Sphere()
    const p=this.attributes.position,moved=this.morphAttributes.position,{center}=this.boundingSphere
    if(!p)return
    boxOf(this,box);box.getCenter(center)
    let most=0
    for(let i=0,n=p.count;i<n;i++)most=Math.max(most,center.distanceToSquared(v.fromBufferAttribute(p,i)))
    if(moved)for(const m of moved)for(let i=0,n=m.count;i<n;i++){
      v.fromBufferAttribute(m,i)
      if(this.morphTargetsRelative)v.add(low.fromBufferAttribute(p,i))
      most=Math.max(most,center.distanceToSquared(v))
    }
    this.boundingSphere.radius=sqrt(most)
    if(isNaN(this.boundingSphere.radius))console.error('BufferGeometry.computeBoundingSphere(): the "position" attribute has NaN values.',this)
  }
  // Every corner looks the way its triangles do together, a large one more than a small one; without an index each triangle has corners of its own.
  computeVertexNormals(){
    const {index}=this,p=this.getAttribute('position')
    if(p===undefined)return
    let n=this.getAttribute('normal')
    if(n===undefined)this.setAttribute('normal',n=new BufferAttribute(new Float32Array(p.count*3),3))
    else for(let i=0;i<n.count;i++)n.setXYZ(i,0,0,0)
    if(index)for(let k=0;k<index.count;k+=3){
      const i=index.getX(k),j=index.getX(k+1),l=index.getX(k+2)
      cross(p,i,j,l)
      na.fromBufferAttribute(n,i).add(across);nb.fromBufferAttribute(n,j).add(across);nc.fromBufferAttribute(n,l).add(across)
      n.setXYZ(i,na.x,na.y,na.z);n.setXYZ(j,nb.x,nb.y,nb.z);n.setXYZ(l,nc.x,nc.y,nc.z)
    }else for(let i=0;i<p.count;i+=3){
      const {x,y,z}=cross(p,i,i+1,i+2)
      n.setXYZ(i,x,y,z);n.setXYZ(i+1,x,y,z);n.setXYZ(i+2,x,y,z)
    }
    this.normalizeNormals()
    n.needsUpdate=true
  }
  normalizeNormals(){
    const n=this.attributes.normal
    for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i).normalize();n.setXYZ(i,v.x,v.y,v.z)}
  }
  // Every triangle with three corners of its own.
  toNonIndexed(){
    if(this.index===null){console.warn('BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.');return this}
    const g=new BufferGeometry(),order=this.index.array
    for(const k in this.attributes)g.setAttribute(k,spread(this.attributes[k],order))
    for(const k in this.morphAttributes)g.morphAttributes[k]=this.morphAttributes[k].map(m=>spread(m,order))
    g.morphTargetsRelative=this.morphTargetsRelative
    for(const q of this.groups)g.addGroup(q.start,q.count,q.materialIndex)
    return g
  }
  clone(){return new this.constructor().copy(this)}
  // (userData is the same one, not a copy.)
  copy(g){
    this.index=null;this.attributes={};this.morphAttributes={};this.groups=[];this.boundingBox=null;this.boundingSphere=null
    const shared=new Map()
    this.name=g.name
    if(g.index!==null)this.setIndex(g.index.clone())
    for(const k in g.attributes)this.setAttribute(k,g.attributes[k].clone(shared))
    for(const k in g.morphAttributes)this.morphAttributes[k]=g.morphAttributes[k].map(m=>m.clone(shared))
    this.morphTargetsRelative=g.morphTargetsRelative
    for(const q of g.groups)this.addGroup(q.start,q.count,q.materialIndex)
    if(g.boundingBox!==null)this.boundingBox=g.boundingBox.clone()
    if(g.boundingSphere!==null)this.boundingSphere=g.boundingSphere.clone()
    this.drawRange.start=g.drawRange.start;this.drawRange.count=g.drawRange.count
    this.userData=g.userData
    return this
  }
  dispose(){this.dispatchEvent({type:'dispose'})}
}
// The box of the corners, and of where the morphs can take them.
function boxOf(g,to){
  const p=g.attributes.position,moved=g.morphAttributes.position
  if(!p){to.makeEmpty();return}
  to.setFromBufferAttribute(p)
  if(moved)for(const m of moved){
    reach.setFromBufferAttribute(m)
    if(g.morphTargetsRelative){to.expandByPoint(low.addVectors(to.min,reach.min));to.expandByPoint(low.addVectors(to.max,reach.max))}
    else{to.expandByPoint(reach.min);to.expandByPoint(reach.max)}
  }
}
const reach=new Box3()
// Straight out of the triangle i, j, l, as long as it is large (twice).
function cross(p,i,j,l){
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,j);c.fromBufferAttribute(p,l)
  across.subVectors(c,b);along.subVectors(a,b)
  return across.cross(along)
}
function spread(of,order){
  const {array,itemSize,normalized}=of,step=of.isInterleavedBufferAttribute?of.data.stride:itemSize,from=of.isInterleavedBufferAttribute?of.offset:0
  const to=new array.constructor(order.length*itemSize)
  for(let i=0,at=0;i<order.length;i++)for(let k=0,q=order[i]*step+from;k<itemSize;k++)to[at++]=array[q++]
  return new BufferAttribute(to,itemSize,normalized)
}

// One shape drawn instanceCount times, each with its own of the instanced attributes.
export class InstancedBufferGeometry extends BufferGeometry{
  constructor(){
    super()
    this.isInstancedBufferGeometry=true
    this.type='InstancedBufferGeometry'
    this.instanceCount=Infinity
  }
  copy(g){super.copy(g);this.instanceCount=g.instanceCount;return this}
}
