// Points, turns, matrices, colours and the shapes things are measured with (B2299), in place of three.js's. The names, the arguments, the
// fields and the numbers, to the last bit, are those of three.js r182 (docs/own-renderer.md): so the order of every sum below matters, and
// tests/kit-math.test.mjs compares each of them with three.js's own. What the game never asks for is not here.
// Quick means here: every field is set in the constructor and always in one order, a method makes no new things, and what it needs on the
// way lies at the top of the file. The marks (isVector3 and so on) are on the prototypes, once for all of a kind.
// The numbers of a matrix are read by code that sees nothing else (see quick-numbers.js for what a single list from a worker costs).

const {sin,cos,sqrt,abs,acos,asin,atan2,PI}=Math

// ---- plain numbers ----
export const DEG2RAD=PI/180,RAD2DEG=180/PI
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
export const euclideanModulo=(n,m)=>(n%m+m)%m
export const lerp=(a,b,t)=>(1-t)*a+t*b
export const smoothstep=(x,lo,hi)=>{
  if(x<=lo)return 0
  if(x>=hi)return 1
  x=(x-lo)/(hi-lo)
  return x*x*(3-2*x)
}
const HEX=Array.from({length:256},(_,i)=>(i<16?'0':'')+i.toString(16))
const word=()=>Math.random()*0xffffffff|0
const four=n=>HEX[n&255]+HEX[n>>8&255]+HEX[n>>16&255]+HEX[n>>24&255]
export function generateUUID(){
  const a=word(),b=word(),c=word(),d=word()
  return four(a)+'-'+HEX[b&255]+HEX[b>>8&255]+'-'+HEX[b>>16&15|64]+HEX[b>>24&255]+'-'+HEX[c&63|128]+HEX[c>>8&255]+'-'+HEX[c>>16&255]+HEX[c>>24&255]+four(d)
}
// The whole numbers of a list as 0..1 (or -1..1), and back: what an attribute with normalized holds.
export function denormalize(v,list){
  switch(list.constructor){
    case Float32Array:return v
    case Uint32Array:return v/4294967295
    case Uint16Array:return v/65535
    case Uint8Array:return v/255
    case Int32Array:return Math.max(v/2147483647,-1)
    case Int16Array:return Math.max(v/32767,-1)
    case Int8Array:return Math.max(v/127,-1)
  }
  throw new Error('Invalid component type.')
}
export function normalize(v,list){
  switch(list.constructor){
    case Float32Array:return v
    case Uint32Array:return Math.round(v*4294967295)
    case Uint16Array:return Math.round(v*65535)
    case Uint8Array:return Math.round(v*255)
    case Int32Array:return Math.round(v*2147483647)
    case Int16Array:return Math.round(v*32767)
    case Int8Array:return Math.round(v*127)
  }
  throw new Error('Invalid component type.')
}
export const MathUtils={DEG2RAD,RAD2DEG,generateUUID,clamp,euclideanModulo,lerp,smoothstep,normalize,denormalize}

// Half floats, kept in whole numbers of 16 bits. The bits that do not fit are cut off, not rounded.
const single=new Float32Array(1),bits=new Uint32Array(single.buffer)
export const DataUtils={
  toHalfFloat(v){
    if(abs(v)>65504)console.warn('DataUtils.toHalfFloat(): Value out of range.')
    single[0]=clamp(v,-65504,65504)
    const b=bits[0],sign=b>>>16&0x8000,power=(b>>>23&255)-127,m=b&0x7fffff
    if(power<-27)return sign
    if(power<-14)return (0x400>>-power-14|sign)+(m>>-power-1)
    return ((power>15?0x7c00:power+15<<10)|sign)+(m>>13)
  },
  fromHalfFloat(h){
    const sign=h&0x8000?-1:1,power=h>>10&31,m=h&1023
    if(power===31)return m?NaN:sign*Infinity
    return power?sign*(1+m/1024)*2**(power-15):sign*m*2**-24
  }
}

// ---- points ----
export class Vector2{
  constructor(x=0,y=0){this.x=x;this.y=y}
  get width(){return this.x}
  set width(v){this.x=v}
  get height(){return this.y}
  set height(v){this.y=v}
  set(x,y){this.x=x;this.y=y;return this}
  setScalar(s){this.x=s;this.y=s;return this}
  setX(x){this.x=x;return this}
  setY(y){this.y=y;return this}
  clone(){return new this.constructor(this.x,this.y)}
  copy(v){this.x=v.x;this.y=v.y;return this}
  add(v){this.x+=v.x;this.y+=v.y;return this}
  addScalar(s){this.x+=s;this.y+=s;return this}
  addVectors(a,b){this.x=a.x+b.x;this.y=a.y+b.y;return this}
  addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;return this}
  sub(v){this.x-=v.x;this.y-=v.y;return this}
  subVectors(a,b){this.x=a.x-b.x;this.y=a.y-b.y;return this}
  multiply(v){this.x*=v.x;this.y*=v.y;return this}
  multiplyScalar(s){this.x*=s;this.y*=s;return this}
  divide(v){this.x/=v.x;this.y/=v.y;return this}
  divideScalar(s){return this.multiplyScalar(1/s)}
  applyMatrix3(m){
    const {x,y}=this,e=m.elements
    this.x=e[0]*x+e[3]*y+e[6];this.y=e[1]*x+e[4]*y+e[7]
    return this
  }
  min(v){this.x=Math.min(this.x,v.x);this.y=Math.min(this.y,v.y);return this}
  max(v){this.x=Math.max(this.x,v.x);this.y=Math.max(this.y,v.y);return this}
  clamp(lo,hi){this.x=clamp(this.x,lo.x,hi.x);this.y=clamp(this.y,lo.y,hi.y);return this}
  floor(){this.x=Math.floor(this.x);this.y=Math.floor(this.y);return this}
  ceil(){this.x=Math.ceil(this.x);this.y=Math.ceil(this.y);return this}
  round(){this.x=Math.round(this.x);this.y=Math.round(this.y);return this}
  negate(){this.x=-this.x;this.y=-this.y;return this}
  dot(v){return this.x*v.x+this.y*v.y}
  cross(v){return this.x*v.y-this.y*v.x}
  lengthSq(){return this.x*this.x+this.y*this.y}
  length(){return sqrt(this.x*this.x+this.y*this.y)}
  normalize(){return this.divideScalar(this.length()||1)}
  angle(){return atan2(-this.y,-this.x)+PI}
  angleTo(v){
    const d=sqrt(this.lengthSq()*v.lengthSq())
    return d===0?PI/2:acos(clamp(this.dot(v)/d,-1,1))
  }
  distanceTo(v){return sqrt(this.distanceToSquared(v))}
  distanceToSquared(v){const x=this.x-v.x,y=this.y-v.y;return x*x+y*y}
  setLength(l){return this.normalize().multiplyScalar(l)}
  lerp(v,t){this.x+=(v.x-this.x)*t;this.y+=(v.y-this.y)*t;return this}
  lerpVectors(a,b,t){this.x=a.x+(b.x-a.x)*t;this.y=a.y+(b.y-a.y)*t;return this}
  equals(v){return v.x===this.x&&v.y===this.y}
  fromArray(list,at=0){this.x=list[at];this.y=list[at+1];return this}
  toArray(list=[],at=0){list[at]=this.x;list[at+1]=this.y;return list}
  fromBufferAttribute(a,i){this.x=a.getX(i);this.y=a.getY(i);return this}
  *[Symbol.iterator](){yield this.x;yield this.y}
}
Vector2.prototype.isVector2=true

export class Vector3{
  constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}
  set(x,y,z){if(z===undefined)z=this.z;this.x=x;this.y=y;this.z=z;return this}
  setScalar(s){this.x=s;this.y=s;this.z=s;return this}
  setX(x){this.x=x;return this}
  setY(y){this.y=y;return this}
  setZ(z){this.z=z;return this}
  clone(){return new this.constructor(this.x,this.y,this.z)}
  copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this}
  add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this}
  addScalar(s){this.x+=s;this.y+=s;this.z+=s;return this}
  addVectors(a,b){this.x=a.x+b.x;this.y=a.y+b.y;this.z=a.z+b.z;return this}
  addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;this.z+=v.z*s;return this}
  sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this}
  subVectors(a,b){this.x=a.x-b.x;this.y=a.y-b.y;this.z=a.z-b.z;return this}
  multiply(v){this.x*=v.x;this.y*=v.y;this.z*=v.z;return this}
  multiplyScalar(s){this.x*=s;this.y*=s;this.z*=s;return this}
  applyEuler(e){return this.applyQuaternion(turned.setFromEuler(e))}
  applyAxisAngle(axis,a){return this.applyQuaternion(turned.setFromAxisAngle(axis,a))}
  applyMatrix3(m){
    const {x,y,z}=this,e=m.elements
    this.x=e[0]*x+e[3]*y+e[6]*z;this.y=e[1]*x+e[4]*y+e[7]*z;this.z=e[2]*x+e[5]*y+e[8]*z
    return this
  }
  applyNormalMatrix(m){return this.applyMatrix3(m).normalize()}
  applyMatrix4(m){
    const {x,y,z}=this,e=m.elements,w=1/(e[3]*x+e[7]*y+e[11]*z+e[15])
    this.x=(e[0]*x+e[4]*y+e[8]*z+e[12])*w;this.y=(e[1]*x+e[5]*y+e[9]*z+e[13])*w;this.z=(e[2]*x+e[6]*y+e[10]*z+e[14])*w
    return this
  }
  applyQuaternion(q){
    const vx=this.x,vy=this.y,vz=this.z,{x,y,z,w}=q,tx=2*(y*vz-z*vy),ty=2*(z*vx-x*vz),tz=2*(x*vy-y*vx)
    this.x=vx+w*tx+y*tz-z*ty;this.y=vy+w*ty+z*tx-x*tz;this.z=vz+w*tz+x*ty-y*tx
    return this
  }
  project(camera){return this.applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)}
  unproject(camera){return this.applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld)}
  // A direction: turned by the matrix, not moved, and of length one again.
  transformDirection(m){
    const {x,y,z}=this,e=m.elements
    this.x=e[0]*x+e[4]*y+e[8]*z;this.y=e[1]*x+e[5]*y+e[9]*z;this.z=e[2]*x+e[6]*y+e[10]*z
    return this.normalize()
  }
  divide(v){this.x/=v.x;this.y/=v.y;this.z/=v.z;return this}
  divideScalar(s){return this.multiplyScalar(1/s)}
  min(v){this.x=Math.min(this.x,v.x);this.y=Math.min(this.y,v.y);this.z=Math.min(this.z,v.z);return this}
  max(v){this.x=Math.max(this.x,v.x);this.y=Math.max(this.y,v.y);this.z=Math.max(this.z,v.z);return this}
  clamp(lo,hi){this.x=clamp(this.x,lo.x,hi.x);this.y=clamp(this.y,lo.y,hi.y);this.z=clamp(this.z,lo.z,hi.z);return this}
  floor(){this.x=Math.floor(this.x);this.y=Math.floor(this.y);this.z=Math.floor(this.z);return this}
  ceil(){this.x=Math.ceil(this.x);this.y=Math.ceil(this.y);this.z=Math.ceil(this.z);return this}
  round(){this.x=Math.round(this.x);this.y=Math.round(this.y);this.z=Math.round(this.z);return this}
  negate(){this.x=-this.x;this.y=-this.y;this.z=-this.z;return this}
  dot(v){return this.x*v.x+this.y*v.y+this.z*v.z}
  lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}
  length(){return sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}
  normalize(){return this.divideScalar(this.length()||1)}
  setLength(l){return this.normalize().multiplyScalar(l)}
  lerp(v,t){this.x+=(v.x-this.x)*t;this.y+=(v.y-this.y)*t;this.z+=(v.z-this.z)*t;return this}
  lerpVectors(a,b,t){this.x=a.x+(b.x-a.x)*t;this.y=a.y+(b.y-a.y)*t;this.z=a.z+(b.z-a.z)*t;return this}
  cross(v){return this.crossVectors(this,v)}
  crossVectors(a,b){
    const ax=a.x,ay=a.y,az=a.z,bx=b.x,by=b.y,bz=b.z
    this.x=ay*bz-az*by;this.y=az*bx-ax*bz;this.z=ax*by-ay*bx
    return this
  }
  angleTo(v){
    const d=sqrt(this.lengthSq()*v.lengthSq())
    return d===0?PI/2:acos(clamp(this.dot(v)/d,-1,1))
  }
  distanceTo(v){return sqrt(this.distanceToSquared(v))}
  distanceToSquared(v){const x=this.x-v.x,y=this.y-v.y,z=this.z-v.z;return x*x+y*y+z*z}
  setFromMatrixPosition(m){const e=m.elements;this.x=e[12];this.y=e[13];this.z=e[14];return this}
  setFromMatrixScale(m){
    const x=this.setFromMatrixColumn(m,0).length(),y=this.setFromMatrixColumn(m,1).length(),z=this.setFromMatrixColumn(m,2).length()
    this.x=x;this.y=y;this.z=z
    return this
  }
  // (Not by fromArray, which reads lists from anywhere: quick-numbers.js.)
  setFromMatrixColumn(m,i){const e=m.elements;i*=4;this.x=e[i];this.y=e[i+1];this.z=e[i+2];return this}
  setFromMatrix3Column(m,i){const e=m.elements;i*=3;this.x=e[i];this.y=e[i+1];this.z=e[i+2];return this}
  setFromEuler(e){this.x=e._x;this.y=e._y;this.z=e._z;return this}
  equals(v){return v.x===this.x&&v.y===this.y&&v.z===this.z}
  fromArray(list,at=0){this.x=list[at];this.y=list[at+1];this.z=list[at+2];return this}
  toArray(list=[],at=0){list[at]=this.x;list[at+1]=this.y;list[at+2]=this.z;return list}
  fromBufferAttribute(a,i){this.x=a.getX(i);this.y=a.getY(i);this.z=a.getZ(i);return this}
  *[Symbol.iterator](){yield this.x;yield this.y;yield this.z}
}
Vector3.prototype.isVector3=true

export class Vector4{
  constructor(x=0,y=0,z=0,w=1){this.x=x;this.y=y;this.z=z;this.w=w}
  // (As the edges of a window: x, y, width, height.)
  get width(){return this.z}
  set width(v){this.z=v}
  get height(){return this.w}
  set height(v){this.w=v}
  set(x,y,z,w){this.x=x;this.y=y;this.z=z;this.w=w;return this}
  setScalar(s){this.x=s;this.y=s;this.z=s;this.w=s;return this}
  setX(x){this.x=x;return this}
  setY(y){this.y=y;return this}
  setZ(z){this.z=z;return this}
  setW(w){this.w=w;return this}
  setComponent(i,v){
    if(i===0)this.x=v
    else if(i===1)this.y=v
    else if(i===2)this.z=v
    else if(i===3)this.w=v
    else throw new Error('index is out of range: '+i)
    return this
  }
  getComponent(i){
    if(i===0)return this.x
    if(i===1)return this.y
    if(i===2)return this.z
    if(i===3)return this.w
    throw new Error('index is out of range: '+i)
  }
  clone(){return new this.constructor(this.x,this.y,this.z,this.w)}
  copy(v){this.x=v.x;this.y=v.y;this.z=v.z;this.w=v.w===undefined?1:v.w;return this}
  add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;this.w+=v.w;return this}
  addScalar(s){this.x+=s;this.y+=s;this.z+=s;this.w+=s;return this}
  addVectors(a,b){this.x=a.x+b.x;this.y=a.y+b.y;this.z=a.z+b.z;this.w=a.w+b.w;return this}
  addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;this.z+=v.z*s;this.w+=v.w*s;return this}
  sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;this.w-=v.w;return this}
  subVectors(a,b){this.x=a.x-b.x;this.y=a.y-b.y;this.z=a.z-b.z;this.w=a.w-b.w;return this}
  multiply(v){this.x*=v.x;this.y*=v.y;this.z*=v.z;this.w*=v.w;return this}
  multiplyScalar(s){this.x*=s;this.y*=s;this.z*=s;this.w*=s;return this}
  applyMatrix4(m){
    const {x,y,z,w}=this,e=m.elements
    this.x=e[0]*x+e[4]*y+e[8]*z+e[12]*w;this.y=e[1]*x+e[5]*y+e[9]*z+e[13]*w
    this.z=e[2]*x+e[6]*y+e[10]*z+e[14]*w;this.w=e[3]*x+e[7]*y+e[11]*z+e[15]*w
    return this
  }
  divide(v){this.x/=v.x;this.y/=v.y;this.z/=v.z;this.w/=v.w;return this}
  divideScalar(s){return this.multiplyScalar(1/s)}
  setFromMatrixPosition(m){const e=m.elements;this.x=e[12];this.y=e[13];this.z=e[14];this.w=e[15];return this}
  min(v){this.x=Math.min(this.x,v.x);this.y=Math.min(this.y,v.y);this.z=Math.min(this.z,v.z);this.w=Math.min(this.w,v.w);return this}
  max(v){this.x=Math.max(this.x,v.x);this.y=Math.max(this.y,v.y);this.z=Math.max(this.z,v.z);this.w=Math.max(this.w,v.w);return this}
  clamp(lo,hi){
    this.x=clamp(this.x,lo.x,hi.x);this.y=clamp(this.y,lo.y,hi.y);this.z=clamp(this.z,lo.z,hi.z);this.w=clamp(this.w,lo.w,hi.w)
    return this
  }
  floor(){this.x=Math.floor(this.x);this.y=Math.floor(this.y);this.z=Math.floor(this.z);this.w=Math.floor(this.w);return this}
  ceil(){this.x=Math.ceil(this.x);this.y=Math.ceil(this.y);this.z=Math.ceil(this.z);this.w=Math.ceil(this.w);return this}
  round(){this.x=Math.round(this.x);this.y=Math.round(this.y);this.z=Math.round(this.z);this.w=Math.round(this.w);return this}
  negate(){this.x=-this.x;this.y=-this.y;this.z=-this.z;this.w=-this.w;return this}
  dot(v){return this.x*v.x+this.y*v.y+this.z*v.z+this.w*v.w}
  lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}
  length(){return sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}
  normalize(){return this.divideScalar(this.length()||1)}
  lerp(v,t){this.x+=(v.x-this.x)*t;this.y+=(v.y-this.y)*t;this.z+=(v.z-this.z)*t;this.w+=(v.w-this.w)*t;return this}
  lerpVectors(a,b,t){this.x=a.x+(b.x-a.x)*t;this.y=a.y+(b.y-a.y)*t;this.z=a.z+(b.z-a.z)*t;this.w=a.w+(b.w-a.w)*t;return this}
  equals(v){return v.x===this.x&&v.y===this.y&&v.z===this.z&&v.w===this.w}
  fromArray(list,at=0){this.x=list[at];this.y=list[at+1];this.z=list[at+2];this.w=list[at+3];return this}
  toArray(list=[],at=0){list[at]=this.x;list[at+1]=this.y;list[at+2]=this.z;list[at+3]=this.w;return list}
  fromBufferAttribute(a,i){this.x=a.getX(i);this.y=a.getY(i);this.z=a.getZ(i);this.w=a.getW(i);return this}
  *[Symbol.iterator](){yield this.x;yield this.y;yield this.z;yield this.w}
}
Vector4.prototype.isVector4=true

// ---- turns ----
// A quaternion and an Euler tell of every change by _onChangeCallback: a thing's rotation and quaternion follow each other so. The numbers
// themselves lie in _x, _y, _z and _w (_order); whoever writes those tells nobody.
export class Quaternion{
  constructor(x=0,y=0,z=0,w=1){this._x=x;this._y=y;this._z=z;this._w=w}
  get x(){return this._x}
  set x(v){this._x=v;this._onChangeCallback()}
  get y(){return this._y}
  set y(v){this._y=v;this._onChangeCallback()}
  get z(){return this._z}
  set z(v){this._z=v;this._onChangeCallback()}
  get w(){return this._w}
  set w(v){this._w=v;this._onChangeCallback()}
  set(x,y,z,w){this._x=x;this._y=y;this._z=z;this._w=w;this._onChangeCallback();return this}
  clone(){return new this.constructor(this._x,this._y,this._z,this._w)}
  copy(q){this._x=q.x;this._y=q.y;this._z=q.z;this._w=q.w;this._onChangeCallback();return this}
  setFromEuler(e,tell=true){
    const x=e._x,y=e._y,z=e._z,c1=cos(x/2),c2=cos(y/2),c3=cos(z/2),s1=sin(x/2),s2=sin(y/2),s3=sin(z/2)
    switch(e._order){
      case 'XYZ':this._x=s1*c2*c3+c1*s2*s3;this._y=c1*s2*c3-s1*c2*s3;this._z=c1*c2*s3+s1*s2*c3;this._w=c1*c2*c3-s1*s2*s3;break
      case 'YXZ':this._x=s1*c2*c3+c1*s2*s3;this._y=c1*s2*c3-s1*c2*s3;this._z=c1*c2*s3-s1*s2*c3;this._w=c1*c2*c3+s1*s2*s3;break
      case 'ZXY':this._x=s1*c2*c3-c1*s2*s3;this._y=c1*s2*c3+s1*c2*s3;this._z=c1*c2*s3+s1*s2*c3;this._w=c1*c2*c3-s1*s2*s3;break
      case 'ZYX':this._x=s1*c2*c3-c1*s2*s3;this._y=c1*s2*c3+s1*c2*s3;this._z=c1*c2*s3-s1*s2*c3;this._w=c1*c2*c3+s1*s2*s3;break
      case 'YZX':this._x=s1*c2*c3+c1*s2*s3;this._y=c1*s2*c3+s1*c2*s3;this._z=c1*c2*s3-s1*s2*c3;this._w=c1*c2*c3-s1*s2*s3;break
      case 'XZY':this._x=s1*c2*c3-c1*s2*s3;this._y=c1*s2*c3-s1*c2*s3;this._z=c1*c2*s3+s1*s2*c3;this._w=c1*c2*c3+s1*s2*s3;break
      default:noOrder(e._order)
    }
    if(tell===true)this._onChangeCallback()
    return this
  }
  // (The axis must be of length one.)
  setFromAxisAngle(axis,a){
    const h=a/2,s=sin(h)
    this._x=axis.x*s;this._y=axis.y*s;this._z=axis.z*s;this._w=cos(h)
    this._onChangeCallback()
    return this
  }
  // From the upper 3 by 3 numbers of a matrix that only turns. The largest of the four is found first, for the others are divided by it.
  setFromRotationMatrix(m){
    const e=m.elements,a=e[0],b=e[4],c=e[8],d=e[1],f=e[5],g=e[9],h=e[2],i=e[6],j=e[10],sum=a+f+j
    if(sum>0){
      const s=.5/sqrt(sum+1)
      this._w=.25/s;this._x=(i-g)*s;this._y=(c-h)*s;this._z=(d-b)*s
    }else if(a>f&&a>j){
      const s=2*sqrt(1+a-f-j)
      this._w=(i-g)/s;this._x=.25*s;this._y=(b+d)/s;this._z=(c+h)/s
    }else if(f>j){
      const s=2*sqrt(1+f-a-j)
      this._w=(c-h)/s;this._x=(b+d)/s;this._y=.25*s;this._z=(g+i)/s
    }else{
      const s=2*sqrt(1+j-a-f)
      this._w=(d-b)/s;this._x=(c+h)/s;this._y=(g+i)/s;this._z=.25*s
    }
    this._onChangeCallback()
    return this
  }
  // The shortest turn from one direction to another.
  setFromUnitVectors(from,to){
    let r=from.dot(to)+1
    if(r<1e-8){ // straight back: any axis across will do
      r=0
      if(abs(from.x)>abs(from.z)){this._x=-from.y;this._y=from.x;this._z=0}
      else{this._x=0;this._y=-from.z;this._z=from.y}
    }else{
      this._x=from.y*to.z-from.z*to.y;this._y=from.z*to.x-from.x*to.z;this._z=from.x*to.y-from.y*to.x
    }
    this._w=r
    return this.normalize()
  }
  angleTo(q){return 2*acos(abs(clamp(this.dot(q),-1,1)))}
  identity(){return this.set(0,0,0,1)}
  invert(){this._x*=-1;this._y*=-1;this._z*=-1;this._onChangeCallback();return this} // (of length one)
  dot(q){return this._x*q._x+this._y*q._y+this._z*q._z+this._w*q._w}
  lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}
  length(){return sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}
  normalize(){
    let l=this.length()
    if(l===0){this._x=0;this._y=0;this._z=0;this._w=1}
    else{l=1/l;this._x=this._x*l;this._y=this._y*l;this._z=this._z*l;this._w=this._w*l}
    this._onChangeCallback()
    return this
  }
  multiply(q){return this.multiplyQuaternions(this,q)}
  premultiply(q){return this.multiplyQuaternions(q,this)}
  multiplyQuaternions(a,b){
    const ax=a._x,ay=a._y,az=a._z,aw=a._w,bx=b._x,by=b._y,bz=b._z,bw=b._w
    this._x=ax*bw+aw*bx+ay*bz-az*by;this._y=ay*bw+aw*by+az*bx-ax*bz;this._z=az*bw+aw*bz+ax*by-ay*bx;this._w=aw*bw-ax*bx-ay*by-az*bz
    this._onChangeCallback()
    return this
  }
  slerp(q,t){
    if(t<=0)return this
    if(t>=1)return this.copy(q)
    let x=q._x,y=q._y,z=q._z,w=q._w,d=this.dot(q),s=1-t
    if(d<0){x=-x;y=-y;z=-z;w=-w;d=-d} // the shorter way round
    if(d<.9995){
      const a=acos(d),n=sin(a)
      s=sin(s*a)/n;t=sin(t*a)/n
      this._x=this._x*s+x*t;this._y=this._y*s+y*t;this._z=this._z*s+z*t;this._w=this._w*s+w*t
      this._onChangeCallback()
    }else{ // so near that a straight line does
      this._x=this._x*s+x*t;this._y=this._y*s+y*t;this._z=this._z*s+z*t;this._w=this._w*s+w*t
      this.normalize()
    }
    return this
  }
  slerpQuaternions(a,b,t){return this.copy(a).slerp(b,t)}
  equals(q){return q._x===this._x&&q._y===this._y&&q._z===this._z&&q._w===this._w}
  fromArray(list,at=0){this._x=list[at];this._y=list[at+1];this._z=list[at+2];this._w=list[at+3];this._onChangeCallback();return this}
  toArray(list=[],at=0){list[at]=this._x;list[at+1]=this._y;list[at+2]=this._z;list[at+3]=this._w;return list}
  fromBufferAttribute(a,i){this._x=a.getX(i);this._y=a.getY(i);this._z=a.getZ(i);this._w=a.getW(i);this._onChangeCallback();return this}
  toJSON(){return this.toArray()}
  _onChange(f){this._onChangeCallback=f;return this}
  _onChangeCallback(){}
  *[Symbol.iterator](){yield this._x;yield this._y;yield this._z;yield this._w}
}
Quaternion.prototype.isQuaternion=true
const noOrder=o=>{throw new Error('an unknown order of turns: '+o)}
const turned=new Quaternion()

export class Euler{
  constructor(x=0,y=0,z=0,order='XYZ'){this._x=x;this._y=y;this._z=z;this._order=order}
  get x(){return this._x}
  set x(v){this._x=v;this._onChangeCallback()}
  get y(){return this._y}
  set y(v){this._y=v;this._onChangeCallback()}
  get z(){return this._z}
  set z(v){this._z=v;this._onChangeCallback()}
  get order(){return this._order}
  set order(v){this._order=v;this._onChangeCallback()}
  set(x,y,z,order=this._order){this._x=x;this._y=y;this._z=z;this._order=order;this._onChangeCallback();return this}
  clone(){return new this.constructor(this._x,this._y,this._z,this._order)}
  copy(e){this._x=e._x;this._y=e._y;this._z=e._z;this._order=e._order;this._onChangeCallback();return this}
  // From the upper 3 by 3 numbers of a matrix that only turns. Where the middle turn is a quarter, the other two are one and the same: all
  // of it goes to one of them and the other is 0.
  setFromRotationMatrix(m,order=this._order,tell=true){
    const e=m.elements,a=e[0],b=e[4],c=e[8],d=e[1],f=e[5],g=e[9],h=e[2],i=e[6],j=e[10]
    switch(order){
      case 'XYZ':
        this._y=asin(clamp(c,-1,1))
        if(abs(c)<.9999999){this._x=atan2(-g,j);this._z=atan2(-b,a)}else{this._x=atan2(i,f);this._z=0}
        break
      case 'YXZ':
        this._x=asin(-clamp(g,-1,1))
        if(abs(g)<.9999999){this._y=atan2(c,j);this._z=atan2(d,f)}else{this._y=atan2(-h,a);this._z=0}
        break
      case 'ZXY':
        this._x=asin(clamp(i,-1,1))
        if(abs(i)<.9999999){this._y=atan2(-h,j);this._z=atan2(-b,f)}else{this._y=0;this._z=atan2(d,a)}
        break
      case 'ZYX':
        this._y=asin(-clamp(h,-1,1))
        if(abs(h)<.9999999){this._x=atan2(i,j);this._z=atan2(d,a)}else{this._x=0;this._z=atan2(-b,f)}
        break
      case 'YZX':
        this._z=asin(clamp(d,-1,1))
        if(abs(d)<.9999999){this._x=atan2(-g,f);this._y=atan2(-h,a)}else{this._x=0;this._y=atan2(c,j)}
        break
      case 'XZY':
        this._z=asin(-clamp(b,-1,1))
        if(abs(b)<.9999999){this._x=atan2(i,f);this._y=atan2(c,a)}else{this._x=atan2(-g,j);this._y=0}
        break
      default:noOrder(order)
    }
    this._order=order
    if(tell===true)this._onChangeCallback()
    return this
  }
  setFromQuaternion(q,order,tell){return this.setFromRotationMatrix(turning.makeRotationFromQuaternion(q),order,tell)}
  equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}
  fromArray(list){
    this._x=list[0];this._y=list[1];this._z=list[2]
    if(list[3]!==undefined)this._order=list[3]
    this._onChangeCallback()
    return this
  }
  toArray(list=[],at=0){list[at]=this._x;list[at+1]=this._y;list[at+2]=this._z;list[at+3]=this._order;return list}
  _onChange(f){this._onChangeCallback=f;return this}
  _onChangeCallback(){}
  *[Symbol.iterator](){yield this._x;yield this._y;yield this._z;yield this._order}
}
Euler.prototype.isEuler=true
Euler.DEFAULT_ORDER='XYZ'

// ---- matrices ----
// The numbers lie column by column; set() takes them row by row, as one writes them.
export class Matrix3{
  constructor(a,b,c,d,e,f,g,h,i){
    this.elements=[1,0,0,0,1,0,0,0,1]
    if(a!==undefined)this.set(a,b,c,d,e,f,g,h,i)
  }
  set(a,b,c,d,e,f,g,h,i){
    const m=this.elements
    m[0]=a;m[1]=d;m[2]=g;m[3]=b;m[4]=e;m[5]=h;m[6]=c;m[7]=f;m[8]=i
    return this
  }
  identity(){return this.set(1,0,0,0,1,0,0,0,1)}
  copy(m){
    const a=this.elements,b=m.elements
    a[0]=b[0];a[1]=b[1];a[2]=b[2];a[3]=b[3];a[4]=b[4];a[5]=b[5];a[6]=b[6];a[7]=b[7];a[8]=b[8]
    return this
  }
  setFromMatrix4(m){const e=m.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10])}
  multiply(m){return this.multiplyMatrices(this,m)}
  premultiply(m){return this.multiplyMatrices(m,this)}
  multiplyMatrices(p,q){
    const a=p.elements,b=q.elements,m=this.elements
    const a1=a[0],a2=a[3],a3=a[6],a4=a[1],a5=a[4],a6=a[7],a7=a[2],a8=a[5],a9=a[8]
    const b1=b[0],b2=b[3],b3=b[6],b4=b[1],b5=b[4],b6=b[7],b7=b[2],b8=b[5],b9=b[8]
    m[0]=a1*b1+a2*b4+a3*b7;m[3]=a1*b2+a2*b5+a3*b8;m[6]=a1*b3+a2*b6+a3*b9
    m[1]=a4*b1+a5*b4+a6*b7;m[4]=a4*b2+a5*b5+a6*b8;m[7]=a4*b3+a5*b6+a6*b9
    m[2]=a7*b1+a8*b4+a9*b7;m[5]=a7*b2+a8*b5+a9*b8;m[8]=a7*b3+a8*b6+a9*b9
    return this
  }
  multiplyScalar(s){
    const m=this.elements
    m[0]*=s;m[3]*=s;m[6]*=s;m[1]*=s;m[4]*=s;m[7]*=s;m[2]*=s;m[5]*=s;m[8]*=s
    return this
  }
  determinant(){
    const m=this.elements,a=m[0],b=m[1],c=m[2],d=m[3],e=m[4],f=m[5],g=m[6],h=m[7],i=m[8]
    return a*e*i-a*f*h-b*d*i+b*f*g+c*d*h-c*e*g
  }
  // (One that cannot be turned back becomes all zeros.)
  invert(){
    const m=this.elements,a=m[0],b=m[1],c=m[2],d=m[3],e=m[4],f=m[5],g=m[6],h=m[7],i=m[8]
    const x=i*e-f*h,y=f*g-i*d,z=h*d-e*g,det=a*x+b*y+c*z
    if(det===0)return this.set(0,0,0,0,0,0,0,0,0)
    const s=1/det
    m[0]=x*s;m[1]=(c*h-i*b)*s;m[2]=(f*b-c*e)*s
    m[3]=y*s;m[4]=(i*a-c*g)*s;m[5]=(c*d-f*a)*s
    m[6]=z*s;m[7]=(b*g-h*a)*s;m[8]=(e*a-b*d)*s
    return this
  }
  transpose(){
    const m=this.elements,b=m[1],c=m[2],f=m[5]
    m[1]=m[3];m[3]=b;m[2]=m[6];m[6]=c;m[5]=m[7];m[7]=f
    return this
  }
  getNormalMatrix(m){return this.setFromMatrix4(m).invert().transpose()}
  // How a picture lies on a surface: moved by tx, ty, repeated sx, sy times, turned by a about cx, cy.
  setUvTransform(tx,ty,sx,sy,a,cx,cy){
    const c=cos(a),s=sin(a)
    return this.set(sx*c,sx*s,-sx*(c*cx+s*cy)+cx+tx,-sy*s,sy*c,-sy*(-s*cx+c*cy)+cy+ty,0,0,1)
  }
  scale(x,y){return this.premultiply(change.makeScale(x,y))}
  rotate(a){return this.premultiply(change.makeRotation(-a))}
  translate(x,y){return this.premultiply(change.makeTranslation(x,y))}
  makeTranslation(x,y){return x.isVector2?this.set(1,0,x.x,0,1,x.y,0,0,1):this.set(1,0,x,0,1,y,0,0,1)}
  makeRotation(a){const c=cos(a),s=sin(a);return this.set(c,-s,0,s,c,0,0,0,1)}
  makeScale(x,y){return this.set(x,0,0,0,y,0,0,0,1)}
  equals(m){
    const a=this.elements,b=m.elements
    for(let i=0;i<9;i++)if(a[i]!==b[i])return false
    return true
  }
  fromArray(list,at=0){for(let i=0;i<9;i++)this.elements[i]=list[i+at];return this}
  toArray(list=[],at=0){
    const m=this.elements
    list[at]=m[0];list[at+1]=m[1];list[at+2]=m[2];list[at+3]=m[3];list[at+4]=m[4];list[at+5]=m[5];list[at+6]=m[6];list[at+7]=m[7];list[at+8]=m[8]
    return list
  }
  clone(){return new this.constructor().copy(this)}
}
Matrix3.prototype.isMatrix3=true
const change=new Matrix3()

export class Matrix4{
  constructor(a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p){
    this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
    if(a!==undefined)this.set(a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p)
  }
  set(a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p){
    const t=this.elements
    t[0]=a;t[4]=b;t[8]=c;t[12]=d;t[1]=e;t[5]=f;t[9]=g;t[13]=h;t[2]=i;t[6]=j;t[10]=k;t[14]=l;t[3]=m;t[7]=n;t[11]=o;t[15]=p
    return this
  }
  identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)}
  clone(){return new this.constructor().copy(this)}
  copy(m){
    const a=this.elements,b=m.elements
    a[0]=b[0];a[1]=b[1];a[2]=b[2];a[3]=b[3];a[4]=b[4];a[5]=b[5];a[6]=b[6];a[7]=b[7]
    a[8]=b[8];a[9]=b[9];a[10]=b[10];a[11]=b[11];a[12]=b[12];a[13]=b[13];a[14]=b[14];a[15]=b[15]
    return this
  }
  copyPosition(m){const a=this.elements,b=m.elements;a[12]=b[12];a[13]=b[13];a[14]=b[14];return this}
  makeBasis(x,y,z){return this.set(x.x,y.x,z.x,0,x.y,y.y,z.y,0,x.z,y.z,z.z,0,0,0,0,1)}
  // Only the turn of another: the lengths of its axes are taken out.
  extractRotation(m){
    if(m.determinant()===0)return this.identity()
    const a=this.elements,b=m.elements
    const x=1/step.setFromMatrixColumn(m,0).length(),y=1/step.setFromMatrixColumn(m,1).length(),z=1/step.setFromMatrixColumn(m,2).length()
    a[0]=b[0]*x;a[1]=b[1]*x;a[2]=b[2]*x;a[3]=0
    a[4]=b[4]*y;a[5]=b[5]*y;a[6]=b[6]*y;a[7]=0
    a[8]=b[8]*z;a[9]=b[9]*z;a[10]=b[10]*z;a[11]=0
    a[12]=0;a[13]=0;a[14]=0;a[15]=1
    return this
  }
  makeRotationFromEuler(r){
    const m=this.elements,{x,y,z,order}=r,a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z)
    if(order==='XYZ'){
      const ae=a*e,af=a*f,be=b*e,bf=b*f
      m[0]=c*e;m[4]=-c*f;m[8]=d
      m[1]=af+be*d;m[5]=ae-bf*d;m[9]=-b*c
      m[2]=bf-ae*d;m[6]=be+af*d;m[10]=a*c
    }else if(order==='YXZ'){
      const ce=c*e,cf=c*f,de=d*e,df=d*f
      m[0]=ce+df*b;m[4]=de*b-cf;m[8]=a*d
      m[1]=a*f;m[5]=a*e;m[9]=-b
      m[2]=cf*b-de;m[6]=df+ce*b;m[10]=a*c
    }else if(order==='ZXY'){
      const ce=c*e,cf=c*f,de=d*e,df=d*f
      m[0]=ce-df*b;m[4]=-a*f;m[8]=de+cf*b
      m[1]=cf+de*b;m[5]=a*e;m[9]=df-ce*b
      m[2]=-a*d;m[6]=b;m[10]=a*c
    }else if(order==='ZYX'){
      const ae=a*e,af=a*f,be=b*e,bf=b*f
      m[0]=c*e;m[4]=be*d-af;m[8]=ae*d+bf
      m[1]=c*f;m[5]=bf*d+ae;m[9]=af*d-be
      m[2]=-d;m[6]=b*c;m[10]=a*c
    }else if(order==='YZX'){
      const ac=a*c,ad=a*d,bc=b*c,bd=b*d
      m[0]=c*e;m[4]=bd-ac*f;m[8]=bc*f+ad
      m[1]=f;m[5]=a*e;m[9]=-b*e
      m[2]=-d*e;m[6]=ad*f+bc;m[10]=ac-bd*f
    }else if(order==='XZY'){
      const ac=a*c,ad=a*d,bc=b*c,bd=b*d
      m[0]=c*e;m[4]=-f;m[8]=d*e
      m[1]=ac*f+bd;m[5]=a*e;m[9]=ad*f-bc
      m[2]=bc*f-ad;m[6]=b*e;m[10]=bd*f+ac
    }else noOrder(order)
    m[3]=0;m[7]=0;m[11]=0;m[12]=0;m[13]=0;m[14]=0;m[15]=1
    return this
  }
  makeRotationFromQuaternion(q){return this.compose(NOWHERE,q,FULL)}
  // Its z axis looks from target to eye (the way a camera stands). Only the turn is written, the rest of the matrix stays.
  lookAt(eye,target,up){
    const m=this.elements
    back.subVectors(eye,target)
    if(back.lengthSq()===0)back.z=1
    back.normalize();right.crossVectors(up,back)
    if(right.lengthSq()===0){ // up lies along the way: a hair to the side
      if(abs(up.z)===1)back.x+=1e-4
      else back.z+=1e-4
      back.normalize();right.crossVectors(up,back)
    }
    right.normalize();above.crossVectors(back,right)
    m[0]=right.x;m[4]=above.x;m[8]=back.x
    m[1]=right.y;m[5]=above.y;m[9]=back.y
    m[2]=right.z;m[6]=above.z;m[10]=back.z
    return this
  }
  multiply(m){return this.multiplyMatrices(this,m)}
  premultiply(m){return this.multiplyMatrices(m,this)}
  multiplyMatrices(p,q){
    const a=p.elements,b=q.elements,m=this.elements
    const a1=a[0],a2=a[4],a3=a[8],a4=a[12],a5=a[1],a6=a[5],a7=a[9],a8=a[13],a9=a[2],a10=a[6],a11=a[10],a12=a[14],a13=a[3],a14=a[7],a15=a[11],a16=a[15]
    const b1=b[0],b2=b[4],b3=b[8],b4=b[12],b5=b[1],b6=b[5],b7=b[9],b8=b[13],b9=b[2],b10=b[6],b11=b[10],b12=b[14],b13=b[3],b14=b[7],b15=b[11],b16=b[15]
    m[0]=a1*b1+a2*b5+a3*b9+a4*b13;m[4]=a1*b2+a2*b6+a3*b10+a4*b14;m[8]=a1*b3+a2*b7+a3*b11+a4*b15;m[12]=a1*b4+a2*b8+a3*b12+a4*b16
    m[1]=a5*b1+a6*b5+a7*b9+a8*b13;m[5]=a5*b2+a6*b6+a7*b10+a8*b14;m[9]=a5*b3+a6*b7+a7*b11+a8*b15;m[13]=a5*b4+a6*b8+a7*b12+a8*b16
    m[2]=a9*b1+a10*b5+a11*b9+a12*b13;m[6]=a9*b2+a10*b6+a11*b10+a12*b14;m[10]=a9*b3+a10*b7+a11*b11+a12*b15;m[14]=a9*b4+a10*b8+a11*b12+a12*b16
    m[3]=a13*b1+a14*b5+a15*b9+a16*b13;m[7]=a13*b2+a14*b6+a15*b10+a16*b14;m[11]=a13*b3+a14*b7+a15*b11+a16*b15;m[15]=a13*b4+a14*b8+a15*b12+a16*b16
    return this
  }
  multiplyScalar(s){
    const m=this.elements
    m[0]*=s;m[4]*=s;m[8]*=s;m[12]*=s;m[1]*=s;m[5]*=s;m[9]*=s;m[13]*=s;m[2]*=s;m[6]*=s;m[10]*=s;m[14]*=s;m[3]*=s;m[7]*=s;m[11]*=s;m[15]*=s
    return this
  }
  determinant(){
    const e=this.elements,a=e[0],b=e[4],c=e[8],d=e[12],f=e[1],g=e[5],h=e[9],i=e[13],j=e[2],k=e[6],l=e[10],m=e[14],n=e[3],o=e[7],p=e[11],q=e[15]
    const u=h*m-i*l,v=g*m-i*k,w=g*l-h*k,x=f*m-i*j,y=f*l-h*j,z=f*k-g*j
    return a*(o*u-p*v+q*w)-b*(n*u-p*x+q*y)+c*(n*v-o*x+q*z)-d*(n*w-o*y+p*z)
  }
  transpose(){
    const e=this.elements
    let t=e[1];e[1]=e[4];e[4]=t
    t=e[2];e[2]=e[8];e[8]=t
    t=e[6];e[6]=e[9];e[9]=t
    t=e[3];e[3]=e[12];e[12]=t
    t=e[7];e[7]=e[13];e[13]=t
    t=e[11];e[11]=e[14];e[14]=t
    return this
  }
  setPosition(x,y,z){
    const e=this.elements
    if(x.isVector3){e[12]=x.x;e[13]=x.y;e[14]=x.z}else{e[12]=x;e[13]=y;e[14]=z}
    return this
  }
  // (One that cannot be turned back becomes all zeros.)
  invert(){
    const t=this.elements,a=t[0],b=t[1],c=t[2],d=t[3],e=t[4],f=t[5],g=t[6],h=t[7],i=t[8],j=t[9],k=t[10],l=t[11],m=t[12],n=t[13],o=t[14],p=t[15]
    const w=j*o*h-n*k*h+n*g*l-f*o*l-j*g*p+f*k*p,x=m*k*h-i*o*h-m*g*l+e*o*l+i*g*p-e*k*p
    const y=i*n*h-m*j*h+m*f*l-e*n*l-i*f*p+e*j*p,z=m*j*g-i*n*g-m*f*k+e*n*k+i*f*o-e*j*o
    const det=a*w+b*x+c*y+d*z
    if(det===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0)
    const s=1/det
    t[0]=w*s;t[1]=(n*k*d-j*o*d-n*c*l+b*o*l+j*c*p-b*k*p)*s
    t[2]=(f*o*d-n*g*d+n*c*h-b*o*h-f*c*p+b*g*p)*s;t[3]=(j*g*d-f*k*d-j*c*h+b*k*h+f*c*l-b*g*l)*s
    t[4]=x*s;t[5]=(i*o*d-m*k*d+m*c*l-a*o*l-i*c*p+a*k*p)*s
    t[6]=(m*g*d-e*o*d-m*c*h+a*o*h+e*c*p-a*g*p)*s;t[7]=(e*k*d-i*g*d+i*c*h-a*k*h-e*c*l+a*g*l)*s
    t[8]=y*s;t[9]=(m*j*d-i*n*d-m*b*l+a*n*l+i*b*p-a*j*p)*s
    t[10]=(e*n*d-m*f*d+m*b*h-a*n*h-e*b*p+a*f*p)*s;t[11]=(i*f*d-e*j*d-i*b*h+a*j*h+e*b*l-a*f*l)*s
    t[12]=z*s;t[13]=(i*n*c-m*j*c+m*b*k-a*n*k-i*b*o+a*j*o)*s
    t[14]=(m*f*c-e*n*c-m*b*g+a*n*g+e*b*o-a*f*o)*s;t[15]=(e*j*c-i*f*c+i*b*g-a*j*g-e*b*k+a*f*k)*s
    return this
  }
  scale(v){
    const e=this.elements,{x,y,z}=v
    e[0]*=x;e[4]*=y;e[8]*=z;e[1]*=x;e[5]*=y;e[9]*=z;e[2]*=x;e[6]*=y;e[10]*=z;e[3]*=x;e[7]*=y;e[11]*=z
    return this
  }
  getMaxScaleOnAxis(){
    const e=this.elements
    return sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]))
  }
  makeTranslation(x,y,z){return x.isVector3?this.set(1,0,0,x.x,0,1,0,x.y,0,0,1,x.z,0,0,0,1):this.set(1,0,0,x,0,1,0,y,0,0,1,z,0,0,0,1)}
  makeRotationX(a){const c=cos(a),s=sin(a);return this.set(1,0,0,0,0,c,-s,0,0,s,c,0,0,0,0,1)}
  makeRotationY(a){const c=cos(a),s=sin(a);return this.set(c,0,s,0,0,1,0,0,-s,0,c,0,0,0,0,1)}
  makeRotationZ(a){const c=cos(a),s=sin(a);return this.set(c,-s,0,0,s,c,0,0,0,0,1,0,0,0,0,1)}
  // (The axis must be of length one.)
  makeRotationAxis(axis,a){
    const c=cos(a),s=sin(a),t=1-c,{x,y,z}=axis,tx=t*x,ty=t*y
    return this.set(tx*x+c,tx*y-s*z,tx*z+s*y,0,tx*y+s*z,ty*y+c,ty*z-s*x,0,tx*z-s*y,ty*z+s*x,t*z*z+c,0,0,0,0,1)
  }
  makeScale(x,y,z){return this.set(x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1)}
  // Where a thing is, how it is turned and how large it is, in one matrix; decompose takes them apart again.
  compose(position,q,scale){
    const m=this.elements,x=q._x,y=q._y,z=q._z,w=q._w,x2=x+x,y2=y+y,z2=z+z
    const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2,sx=scale.x,sy=scale.y,sz=scale.z
    m[0]=(1-(yy+zz))*sx;m[1]=(xy+wz)*sx;m[2]=(xz-wy)*sx;m[3]=0
    m[4]=(xy-wz)*sy;m[5]=(1-(xx+zz))*sy;m[6]=(yz+wx)*sy;m[7]=0
    m[8]=(xz+wy)*sz;m[9]=(yz-wx)*sz;m[10]=(1-(xx+yy))*sz;m[11]=0
    m[12]=position.x;m[13]=position.y;m[14]=position.z;m[15]=1
    return this
  }
  decompose(position,q,scale){
    const m=this.elements
    position.x=m[12];position.y=m[13];position.z=m[14]
    const det=this.determinant()
    if(det===0){scale.set(1,1,1);q.identity();return this}
    let sx=step.set(m[0],m[1],m[2]).length()
    const sy=step.set(m[4],m[5],m[6]).length(),sz=step.set(m[8],m[9],m[10]).length()
    if(det<0)sx=-sx // mirrored: the mirror is put on x
    bare.copy(this)
    const e=bare.elements,ix=1/sx,iy=1/sy,iz=1/sz
    e[0]*=ix;e[1]*=ix;e[2]*=ix;e[4]*=iy;e[5]*=iy;e[6]*=iy;e[8]*=iz;e[9]*=iz;e[10]*=iz
    q.setFromRotationMatrix(bare)
    scale.x=sx;scale.y=sy;scale.z=sz
    return this
  }
  // What a lens does. space: how deep the near and the far edge lie, -1..1 (2000, WebGL) or 0..1 (2001, WebGPU); reversed: 1..0.
  makePerspective(left,right,top,bottom,near,far,space=2000,reversed=false){
    const m=this.elements
    let c,d
    if(reversed){c=near/(far-near);d=far*near/(far-near)}
    else if(space===2000){c=-(far+near)/(far-near);d=-2*far*near/(far-near)}
    else if(space===2001){c=-far/(far-near);d=-far*near/(far-near)}
    else throw new Error('Matrix4.makePerspective(): Invalid coordinate system: '+space)
    m[0]=2*near/(right-left);m[4]=0;m[8]=(right+left)/(right-left);m[12]=0
    m[1]=0;m[5]=2*near/(top-bottom);m[9]=(top+bottom)/(top-bottom);m[13]=0
    m[2]=0;m[6]=0;m[10]=c;m[14]=d
    m[3]=0;m[7]=0;m[11]=-1;m[15]=0
    return this
  }
  makeOrthographic(left,right,top,bottom,near,far,space=2000,reversed=false){
    const m=this.elements
    let c,d
    if(reversed){c=1/(far-near);d=far/(far-near)}
    else if(space===2000){c=-2/(far-near);d=-(far+near)/(far-near)}
    else if(space===2001){c=-1/(far-near);d=-near/(far-near)}
    else throw new Error('Matrix4.makeOrthographic(): Invalid coordinate system: '+space)
    m[0]=2/(right-left);m[4]=0;m[8]=0;m[12]=-(right+left)/(right-left)
    m[1]=0;m[5]=2/(top-bottom);m[9]=0;m[13]=-(top+bottom)/(top-bottom)
    m[2]=0;m[6]=0;m[10]=c;m[14]=d
    m[3]=0;m[7]=0;m[11]=0;m[15]=1
    return this
  }
  equals(m){
    const a=this.elements,b=m.elements
    for(let i=0;i<16;i++)if(a[i]!==b[i])return false
    return true
  }
  fromArray(list,at=0){for(let i=0;i<16;i++)this.elements[i]=list[i+at];return this}
  toArray(list=[],at=0){
    const m=this.elements
    list[at]=m[0];list[at+1]=m[1];list[at+2]=m[2];list[at+3]=m[3];list[at+4]=m[4];list[at+5]=m[5];list[at+6]=m[6];list[at+7]=m[7]
    list[at+8]=m[8];list[at+9]=m[9];list[at+10]=m[10];list[at+11]=m[11];list[at+12]=m[12];list[at+13]=m[13];list[at+14]=m[14];list[at+15]=m[15]
    return list
  }
}
Matrix4.prototype.isMatrix4=true
const step=new Vector3(),right=new Vector3(),above=new Vector3(),back=new Vector3(),NOWHERE=new Vector3(),FULL=new Vector3(1,1,1)
const bare=new Matrix4(),turning=new Matrix4()

// ---- colours ----
// The game reckons with light as it is (srgb-linear) and writes colours as screens have them (srgb): between the two goes this curve. Its
// rounded numbers are three.js's, and the shaders have the same.
const toLight=c=>c<.04045?c*.0773993808:Math.pow(c*.9478672986+.0521327014,2.4)
const toScreen=c=>c<.0031308?c*12.92:1.055*Math.pow(c,.41666)-.055
const known=s=>{if(s!=='srgb'&&s!=='srgb-linear')throw new Error('ColorManagement: an unknown colour space: '+s)}
export const ColorManagement={
  enabled:true,workingColorSpace:'srgb-linear',
  // (No space named: the colour stays.)
  convert(c,from,to){
    if(this.enabled===false||from===to||!from||!to)return c
    known(from);known(to)
    const f=from==='srgb'?toLight:toScreen
    c.r=f(c.r);c.g=f(c.g);c.b=f(c.b)
    return c
  },
  workingToColorSpace(c,to){return this.convert(c,this.workingColorSpace,to)},
  colorSpaceToWorking(c,from){return this.convert(c,from,this.workingColorSpace)}
}

// The sixteen first names of the web. The game writes its colours in numbers; another name is told of and changes nothing.
const NAMES={
  black:0,silver:0xc0c0c0,gray:0x808080,white:0xffffff,maroon:0x800000,red:0xff0000,purple:0x800080,fuchsia:0xff00ff,
  green:0x8000,lime:0xff00,olive:0x808000,yellow:0xffff00,navy:0x80,blue:0xff,teal:0x8080,aqua:0xffff
}
const hue=(p,q,t)=>{
  if(t<0)t+=1
  if(t>1)t-=1
  return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*6*(2/3-t):p
}
const RGB=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/,PART=/^\s*(\d+)%\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*(\d*\.?\d+)\s*)?$/
const HSL=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)%\s*,\s*(\d*\.?\d+)%\s*(?:,\s*(\d*\.?\d+)\s*)?$/
const clear=(a,style)=>{if(a!==undefined&&parseFloat(a)<1)console.warn('Color: Alpha component of '+style+' will be ignored.')}

export class Color{
  constructor(r,g,b){this.r=1;this.g=1;this.b=1;this.set(r,g,b)}
  // Three numbers, or one of: a colour, 0xrrggbb, '#rrggbb', 'rgb(...)', a name.
  set(r,g,b){
    if(g!==undefined||b!==undefined)this.setRGB(r,g,b)
    else if(typeof r==='number')this.setHex(r)
    else if(typeof r==='string')this.setStyle(r)
    else if(r&&r.isColor)this.copy(r)
    return this
  }
  setScalar(s){this.r=s;this.g=s;this.b=s;return this}
  setHex(hex,space='srgb'){
    hex=Math.floor(hex)
    this.r=(hex>>16&255)/255;this.g=(hex>>8&255)/255;this.b=(hex&255)/255
    ColorManagement.colorSpaceToWorking(this,space)
    return this
  }
  setRGB(r,g,b,space=ColorManagement.workingColorSpace){
    this.r=r;this.g=g;this.b=b
    ColorManagement.colorSpaceToWorking(this,space)
    return this
  }
  setHSL(h,s,l,space=ColorManagement.workingColorSpace){
    h=euclideanModulo(h,1);s=clamp(s,0,1);l=clamp(l,0,1)
    if(s===0)this.r=this.g=this.b=l
    else{
      const q=l<=.5?l*(1+s):l+s-l*s,p=2*l-q
      this.r=hue(p,q,h+1/3);this.g=hue(p,q,h);this.b=hue(p,q,h-1/3)
    }
    ColorManagement.colorSpaceToWorking(this,space)
    return this
  }
  setStyle(style,space='srgb'){
    let m=/^(\w+)\(([^)]*)\)/.exec(style),n
    if(m){
      const kind=m[1],of=m[2]
      if(kind==='rgb'||kind==='rgba'){
        if(n=RGB.exec(of)){
          clear(n[4],style)
          return this.setRGB(Math.min(255,parseInt(n[1],10))/255,Math.min(255,parseInt(n[2],10))/255,Math.min(255,parseInt(n[3],10))/255,space)
        }
        if(n=PART.exec(of)){
          clear(n[4],style)
          return this.setRGB(Math.min(100,parseInt(n[1],10))/100,Math.min(100,parseInt(n[2],10))/100,Math.min(100,parseInt(n[3],10))/100,space)
        }
      }else if(kind==='hsl'||kind==='hsla'){
        if(n=HSL.exec(of)){clear(n[4],style);return this.setHSL(parseFloat(n[1])/360,parseFloat(n[2])/100,parseFloat(n[3])/100,space)}
      }else console.warn('Color: Unknown color model '+style)
    }else if(m=/^#([A-Fa-f\d]+)$/.exec(style)){
      const h=m[1]
      if(h.length===3)return this.setRGB(parseInt(h[0],16)/15,parseInt(h[1],16)/15,parseInt(h[2],16)/15,space)
      if(h.length===6)return this.setHex(parseInt(h,16),space)
      console.warn('Color: Invalid hex color '+style)
    }else if(style){
      const hex=Object.hasOwn(NAMES,style.toLowerCase())?NAMES[style.toLowerCase()]:undefined
      if(hex===undefined)console.warn('Color: Unknown color '+style)
      else this.setHex(hex,space)
    }
    return this
  }
  clone(){return new this.constructor(this.r,this.g,this.b)}
  copy(c){this.r=c.r;this.g=c.g;this.b=c.b;return this}
  convertSRGBToLinear(){this.r=toLight(this.r);this.g=toLight(this.g);this.b=toLight(this.b);return this}
  convertLinearToSRGB(){this.r=toScreen(this.r);this.g=toScreen(this.g);this.b=toScreen(this.b);return this}
  getHex(space='srgb'){
    ColorManagement.workingToColorSpace(shown.copy(this),space)
    return Math.round(clamp(shown.r*255,0,255))*65536+Math.round(clamp(shown.g*255,0,255))*256+Math.round(clamp(shown.b*255,0,255))
  }
  getHexString(space='srgb'){return ('000000'+this.getHex(space).toString(16)).slice(-6)}
  getHSL(to,space=ColorManagement.workingColorSpace){
    ColorManagement.workingToColorSpace(shown.copy(this),space)
    const {r,g,b}=shown,max=Math.max(r,g,b),min=Math.min(r,g,b),l=(min+max)/2
    let h=0,s=0
    if(min!==max){
      const d=max-min
      s=l<=.5?d/(max+min):d/(2-max-min)
      h=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4
      h/=6
    }
    to.h=h;to.s=s;to.l=l
    return to
  }
  getRGB(to,space=ColorManagement.workingColorSpace){
    ColorManagement.workingToColorSpace(shown.copy(this),space)
    to.r=shown.r;to.g=shown.g;to.b=shown.b
    return to
  }
  offsetHSL(h,s,l){this.getHSL(tone);return this.setHSL(tone.h+h,tone.s+s,tone.l+l)}
  add(c){this.r+=c.r;this.g+=c.g;this.b+=c.b;return this}
  addScalar(s){this.r+=s;this.g+=s;this.b+=s;return this}
  sub(c){this.r=Math.max(0,this.r-c.r);this.g=Math.max(0,this.g-c.g);this.b=Math.max(0,this.b-c.b);return this}
  multiply(c){this.r*=c.r;this.g*=c.g;this.b*=c.b;return this}
  multiplyScalar(s){this.r*=s;this.g*=s;this.b*=s;return this}
  lerp(c,t){this.r+=(c.r-this.r)*t;this.g+=(c.g-this.g)*t;this.b+=(c.b-this.b)*t;return this}
  lerpColors(a,b,t){this.r=a.r+(b.r-a.r)*t;this.g=a.g+(b.g-a.g)*t;this.b=a.b+(b.b-a.b)*t;return this}
  applyMatrix3(m){
    const {r,g,b}=this,e=m.elements
    this.r=e[0]*r+e[3]*g+e[6]*b;this.g=e[1]*r+e[4]*g+e[7]*b;this.b=e[2]*r+e[5]*g+e[8]*b
    return this
  }
  equals(c){return c.r===this.r&&c.g===this.g&&c.b===this.b}
  fromArray(list,at=0){this.r=list[at];this.g=list[at+1];this.b=list[at+2];return this}
  toArray(list=[],at=0){list[at]=this.r;list[at+1]=this.g;list[at+2]=this.b;return list}
  fromBufferAttribute(a,i){this.r=a.getX(i);this.g=a.getY(i);this.b=a.getZ(i);return this}
  toJSON(){return this.getHex()}
  *[Symbol.iterator](){yield this.r;yield this.g;yield this.b}
}
Color.prototype.isColor=true
const shown=new Color(),tone={h:0,s:0,l:0}

// ---- what things are measured with ----
// An empty box has its edges the wrong way round, infinitely far: the first point put into it sets both.
export class Box2{
  constructor(min=new Vector2(Infinity,Infinity),max=new Vector2(-Infinity,-Infinity)){this.min=min;this.max=max}
  set(min,max){this.min.copy(min);this.max.copy(max);return this}
  setFromPoints(list){this.makeEmpty();for(let i=0;i<list.length;i++)this.expandByPoint(list[i]);return this}
  clone(){return new this.constructor().copy(this)}
  copy(b){this.min.copy(b.min);this.max.copy(b.max);return this}
  makeEmpty(){this.min.x=this.min.y=Infinity;this.max.x=this.max.y=-Infinity;return this}
  isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y}
  getCenter(to){return this.isEmpty()?to.set(0,0):to.addVectors(this.min,this.max).multiplyScalar(.5)}
  getSize(to){return this.isEmpty()?to.set(0,0):to.subVectors(this.max,this.min)}
  expandByPoint(p){this.min.min(p);this.max.max(p);return this}
  expandByVector(v){this.min.sub(v);this.max.add(v);return this}
  expandByScalar(s){this.min.addScalar(-s);this.max.addScalar(s);return this}
  containsPoint(p){return p.x>=this.min.x&&p.x<=this.max.x&&p.y>=this.min.y&&p.y<=this.max.y}
  containsBox(b){return this.min.x<=b.min.x&&b.max.x<=this.max.x&&this.min.y<=b.min.y&&b.max.y<=this.max.y}
  intersectsBox(b){return b.max.x>=this.min.x&&b.min.x<=this.max.x&&b.max.y>=this.min.y&&b.min.y<=this.max.y}
  clampPoint(p,to){return to.copy(p).clamp(this.min,this.max)}
  distanceToPoint(p){return this.clampPoint(p,near2).distanceTo(p)}
  union(b){this.min.min(b.min);this.max.max(b.max);return this}
  translate(v){this.min.add(v);this.max.add(v);return this}
  equals(b){return b.min.equals(this.min)&&b.max.equals(this.max)}
}
Box2.prototype.isBox2=true
const near2=new Vector2()

export class Box3{
  constructor(min=new Vector3(Infinity,Infinity,Infinity),max=new Vector3(-Infinity,-Infinity,-Infinity)){this.min=min;this.max=max}
  set(min,max){this.min.copy(min);this.max.copy(max);return this}
  setFromArray(list){this.makeEmpty();for(let i=0;i<list.length;i+=3)this.expandByPoint(spot.fromArray(list,i));return this}
  setFromBufferAttribute(a){this.makeEmpty();for(let i=0,n=a.count;i<n;i++)this.expandByPoint(spot.fromBufferAttribute(a,i));return this}
  setFromPoints(list){this.makeEmpty();for(let i=0;i<list.length;i++)this.expandByPoint(list[i]);return this}
  setFromObject(o,precise=false){return this.makeEmpty().expandByObject(o,precise)}
  clone(){return new this.constructor().copy(this)}
  copy(b){this.min.copy(b.min);this.max.copy(b.max);return this}
  makeEmpty(){this.min.x=this.min.y=this.min.z=Infinity;this.max.x=this.max.y=this.max.z=-Infinity;return this}
  isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}
  getCenter(to){return this.isEmpty()?to.set(0,0,0):to.addVectors(this.min,this.max).multiplyScalar(.5)}
  getSize(to){return this.isEmpty()?to.set(0,0,0):to.subVectors(this.max,this.min)}
  expandByPoint(p){this.min.min(p);this.max.max(p);return this}
  expandByVector(v){this.min.sub(v);this.max.add(v);return this}
  expandByScalar(s){this.min.addScalar(-s);this.max.addScalar(s);return this}
  // The thing and all it carries, where they stand in the world. precise: by every corner, not by the box of the shape, which grows as it is
  // turned (a skinned thing's corners where its bones have them).
  expandByObject(o,precise=false){
    o.updateWorldMatrix(false,false)
    const g=o.geometry
    if(g!==undefined){
      const p=g.getAttribute('position')
      if(precise===true&&p!==undefined&&o.isInstancedMesh!==true)for(let i=0,n=p.count;i<n;i++){
        if(o.isMesh===true)o.getVertexPosition(i,spot)
        else spot.fromBufferAttribute(p,i)
        this.expandByPoint(spot.applyMatrix4(o.matrixWorld))
      }else{
        // (Things that measure themselves have a box of their own, null until it is asked for.)
        const of=o.boundingBox!==undefined?o:g
        if(of.boundingBox===null)of.computeBoundingBox()
        this.union(whole.copy(of.boundingBox).applyMatrix4(o.matrixWorld))
      }
    }
    const list=o.children
    for(let i=0,n=list.length;i<n;i++)this.expandByObject(list[i],precise)
    return this
  }
  containsPoint(p){return p.x>=this.min.x&&p.x<=this.max.x&&p.y>=this.min.y&&p.y<=this.max.y&&p.z>=this.min.z&&p.z<=this.max.z}
  containsBox(b){
    return this.min.x<=b.min.x&&b.max.x<=this.max.x&&this.min.y<=b.min.y&&b.max.y<=this.max.y&&this.min.z<=b.min.z&&b.max.z<=this.max.z
  }
  intersectsBox(b){
    return b.max.x>=this.min.x&&b.min.x<=this.max.x&&b.max.y>=this.min.y&&b.min.y<=this.max.y&&b.max.z>=this.min.z&&b.min.z<=this.max.z
  }
  intersectsSphere(s){this.clampPoint(s.center,spot);return spot.distanceToSquared(s.center)<=s.radius*s.radius}
  clampPoint(p,to){return to.copy(p).clamp(this.min,this.max)}
  distanceToPoint(p){return this.clampPoint(p,spot).distanceTo(p)}
  getBoundingSphere(to){
    if(this.isEmpty())return to.makeEmpty()
    this.getCenter(to.center);to.radius=this.getSize(spot).length()*.5
    return to
  }
  intersect(b){this.min.max(b.min);this.max.min(b.max);if(this.isEmpty())this.makeEmpty();return this}
  union(b){this.min.min(b.min);this.max.max(b.max);return this}
  // The box of its eight corners.
  applyMatrix4(m){
    if(this.isEmpty())return this
    const {min,max}=this
    for(let i=0;i<8;i++)corners[i].set(i&4?max.x:min.x,i&2?max.y:min.y,i&1?max.z:min.z).applyMatrix4(m)
    return this.setFromPoints(corners)
  }
  translate(v){this.min.add(v);this.max.add(v);return this}
  equals(b){return b.min.equals(this.min)&&b.max.equals(this.max)}
}
Box3.prototype.isBox3=true
const spot=new Vector3(),whole=new Box3(),corners=Array.from({length:8},()=>new Vector3())

// (An empty ball has the radius -1.)
export class Sphere{
  constructor(center=new Vector3(),radius=-1){this.center=center;this.radius=radius}
  set(center,radius){this.center.copy(center);this.radius=radius;return this}
  setFromPoints(list,center){
    const c=this.center
    if(center!==undefined)c.copy(center)
    else around.setFromPoints(list).getCenter(c)
    let most=0
    for(let i=0;i<list.length;i++)most=Math.max(most,c.distanceToSquared(list[i]))
    this.radius=sqrt(most)
    return this
  }
  copy(s){this.center.copy(s.center);this.radius=s.radius;return this}
  isEmpty(){return this.radius<0}
  makeEmpty(){this.center.set(0,0,0);this.radius=-1;return this}
  containsPoint(p){return p.distanceToSquared(this.center)<=this.radius*this.radius}
  distanceToPoint(p){return p.distanceTo(this.center)-this.radius}
  intersectsSphere(s){const r=this.radius+s.radius;return s.center.distanceToSquared(this.center)<=r*r}
  intersectsBox(b){return b.intersectsSphere(this)}
  getBoundingBox(to){return this.isEmpty()?to.makeEmpty():to.set(this.center,this.center).expandByScalar(this.radius)}
  applyMatrix4(m){this.center.applyMatrix4(m);this.radius=this.radius*m.getMaxScaleOnAxis();return this}
  translate(v){this.center.add(v);return this}
  expandByPoint(p){
    if(this.isEmpty()){this.center.copy(p);this.radius=0;return this}
    out.subVectors(p,this.center)
    const far=out.lengthSq()
    if(far>this.radius*this.radius){ // half the way that is missing, on both sides
      const l=sqrt(far),more=(l-this.radius)*.5
      this.center.addScaledVector(out,more/l);this.radius+=more
    }
    return this
  }
  union(s){
    if(s.isEmpty())return this
    if(this.isEmpty())return this.copy(s)
    if(this.center.equals(s.center)===true)this.radius=Math.max(this.radius,s.radius)
    else{
      edge.subVectors(s.center,this.center).setLength(s.radius)
      this.expandByPoint(out.copy(s.center).add(edge));this.expandByPoint(out.copy(s.center).sub(edge))
    }
    return this
  }
  equals(s){return s.center.equals(this.center)&&s.radius===this.radius}
  clone(){return new this.constructor().copy(this)}
}
Sphere.prototype.isSphere=true
const around=new Box3(),out=new Vector3(),edge=new Vector3()

export class Plane{
  constructor(normal=new Vector3(1,0,0),constant=0){this.normal=normal;this.constant=constant}
  set(normal,constant){this.normal.copy(normal);this.constant=constant;return this}
  setComponents(x,y,z,w){this.normal.set(x,y,z);this.constant=w;return this}
  setFromNormalAndCoplanarPoint(normal,p){this.normal.copy(normal);this.constant=-p.dot(this.normal);return this}
  copy(p){this.normal.copy(p.normal);this.constant=p.constant;return this}
  normalize(){const l=1/this.normal.length();this.normal.multiplyScalar(l);this.constant*=l;return this}
  negate(){this.constant*=-1;this.normal.negate();return this}
  distanceToPoint(p){return this.normal.dot(p)+this.constant}
  coplanarPoint(to){return to.copy(this.normal).multiplyScalar(-this.constant)}
  applyMatrix4(m,normals){
    const by=normals||upright.getNormalMatrix(m),p=this.coplanarPoint(on).applyMatrix4(m),n=this.normal.applyMatrix3(by).normalize()
    this.constant=-p.dot(n)
    return this
  }
  equals(p){return p.normal.equals(this.normal)&&p.constant===this.constant}
  clone(){return new this.constructor().copy(this)}
}
Plane.prototype.isPlane=true
const upright=new Matrix3(),on=new Vector3()

// What a camera sees: the six planes around it, looking inwards.
export class Frustum{
  constructor(a=new Plane(),b=new Plane(),c=new Plane(),d=new Plane(),e=new Plane(),f=new Plane()){this.planes=[a,b,c,d,e,f]}
  copy(f){const to=this.planes;for(let i=0;i<6;i++)to[i].copy(f.planes[i]);return this}
  clone(){return new this.constructor().copy(this)}
  setFromProjectionMatrix(matrix,space=2000,reversed=false){
    const s=this.planes,t=matrix.elements
    const a=t[0],b=t[1],c=t[2],d=t[3],e=t[4],f=t[5],g=t[6],h=t[7],i=t[8],j=t[9],k=t[10],l=t[11],m=t[12],n=t[13],o=t[14],p=t[15]
    s[0].setComponents(d-a,h-e,l-i,p-m).normalize();s[1].setComponents(d+a,h+e,l+i,p+m).normalize()
    s[2].setComponents(d+b,h+f,l+j,p+n).normalize();s[3].setComponents(d-b,h-f,l-j,p-n).normalize()
    if(reversed){s[4].setComponents(c,g,k,o).normalize();s[5].setComponents(d-c,h-g,l-k,p-o).normalize();return this}
    s[4].setComponents(d-c,h-g,l-k,p-o).normalize()
    if(space===2000)s[5].setComponents(d+c,h+g,l+k,p+o).normalize()
    else if(space===2001)s[5].setComponents(c,g,k,o).normalize()
    else throw new Error('Frustum.setFromProjectionMatrix(): Invalid coordinate system: '+space)
    return this
  }
  intersectsObject(o){
    // (Things that measure themselves have a ball of their own, null until it is asked for.)
    const of=o.boundingSphere!==undefined?o:o.geometry
    if(of.boundingSphere===null)of.computeBoundingSphere()
    return this.intersectsSphere(ball.copy(of.boundingSphere).applyMatrix4(o.matrixWorld))
  }
  intersectsSprite(o){
    ball.center.set(0,0,0);ball.radius=.7071067811865476+middle.distanceTo(o.center)
    return this.intersectsSphere(ball.applyMatrix4(o.matrixWorld))
  }
  intersectsSphere(s){
    const {planes}=this,c=s.center,r=-s.radius
    for(let i=0;i<6;i++)if(planes[i].distanceToPoint(c)<r)return false
    return true
  }
  intersectsBox(b){
    const {planes}=this
    for(let i=0;i<6;i++){ // the corner that lies furthest inwards
      const p=planes[i],n=p.normal
      far.x=n.x>0?b.max.x:b.min.x;far.y=n.y>0?b.max.y:b.min.y;far.z=n.z>0?b.max.z:b.min.z
      if(p.distanceToPoint(far)<0)return false
    }
    return true
  }
  containsPoint(p){
    const {planes}=this
    for(let i=0;i<6;i++)if(planes[i].distanceToPoint(p)<0)return false
    return true
  }
}
const ball=new Sphere(),middle=new Vector2(.5,.5),far=new Vector3()

// ---- a ray and a triangle ----
// (The direction is of length one.) What a ray does not meet gives null, otherwise the place is written into `to`.
export class Ray{
  constructor(origin=new Vector3(),direction=new Vector3(0,0,-1)){this.origin=origin;this.direction=direction}
  set(origin,direction){this.origin.copy(origin);this.direction.copy(direction);return this}
  copy(r){this.origin.copy(r.origin);this.direction.copy(r.direction);return this}
  clone(){return new this.constructor().copy(this)}
  at(t,to){return to.copy(this.origin).addScaledVector(this.direction,t)}
  recast(t){this.origin.copy(this.at(t,r0));return this}
  closestPointToPoint(p,to){
    to.subVectors(p,this.origin)
    const d=to.dot(this.direction)
    to.copy(this.origin)
    return d<0?to:to.addScaledVector(this.direction,d)
  }
  distanceToPoint(p){return sqrt(this.distanceSqToPoint(p))}
  distanceSqToPoint(p){
    const d=r0.subVectors(p,this.origin).dot(this.direction)
    if(d<0)return this.origin.distanceToSquared(p)
    return r0.copy(this.origin).addScaledVector(this.direction,d).distanceToSquared(p)
  }
  // To the piece from a to b; the nearest places on the ray and on the piece are written where they are asked for.
  distanceSqToSegment(a,b,onRay,onPiece){
    r1.copy(a).add(b).multiplyScalar(.5);r2.copy(b).sub(a).normalize();r3.copy(this.origin).sub(r1)
    const half=a.distanceTo(b)*.5,k=-this.direction.dot(r2),p=r3.dot(this.direction),q=-r3.dot(r2),c=r3.lengthSq(),det=abs(1-k*k)
    let s,t,d
    if(det>0){
      s=k*q-p;t=k*p-q
      const end=half*det
      if(s>=0){
        if(t>=-end){
          if(t<=end){ // both nearest places lie within
            const i=1/det
            s*=i;t*=i
            d=s*(s+k*t+2*p)+t*(k*s+t+2*q)+c
          }else{t=half;s=Math.max(0,-(k*t+p));d=-s*s+t*(t+2*q)+c}
        }else{t=-half;s=Math.max(0,-(k*t+p));d=-s*s+t*(t+2*q)+c}
      }else if(t<=-end){
        s=Math.max(0,-(-k*half+p));t=s>0?-half:Math.min(Math.max(-half,-q),half);d=-s*s+t*(t+2*q)+c
      }else if(t<=end){
        s=0;t=Math.min(Math.max(-half,-q),half);d=t*(t+2*q)+c
      }else{
        s=Math.max(0,-(k*half+p));t=s>0?half:Math.min(Math.max(-half,-q),half);d=-s*s+t*(t+2*q)+c
      }
    }else{t=k>0?-half:half;s=Math.max(0,-(k*t+p));d=-s*s+t*(t+2*q)+c} // side by side
    if(onRay)onRay.copy(this.origin).addScaledVector(this.direction,s)
    if(onPiece)onPiece.copy(r1).addScaledVector(r2,t)
    return d
  }
  intersectSphere(s,to){
    r0.subVectors(s.center,this.origin)
    const mid=r0.dot(this.direction),d=r0.dot(r0)-mid*mid,rr=s.radius*s.radius
    if(d>rr)return null
    const h=sqrt(rr-d),first=mid-h,last=mid+h
    if(last<0)return null
    return this.at(first<0?last:first,to)
  }
  intersectsSphere(s){return s.radius<0?false:this.distanceSqToPoint(s.center)<=s.radius*s.radius}
  distanceToPlane(p){
    const d=p.normal.dot(this.direction)
    if(d===0)return p.distanceToPoint(this.origin)===0?0:null
    const t=-(this.origin.dot(p.normal)+p.constant)/d
    return t>=0?t:null
  }
  intersectPlane(p,to){const t=this.distanceToPlane(p);return t===null?null:this.at(t,to)}
  intersectsPlane(p){const d=p.distanceToPoint(this.origin);return d===0||p.normal.dot(this.direction)*d<0}
  intersectBox(b,to){
    const o=this.origin,d=this.direction,x=1/d.x,y=1/d.y,z=1/d.z,{min,max}=b
    let lo=((x>=0?min.x:max.x)-o.x)*x,hi=((x>=0?max.x:min.x)-o.x)*x
    const y0=((y>=0?min.y:max.y)-o.y)*y,y1=((y>=0?max.y:min.y)-o.y)*y
    if(lo>y1||y0>hi)return null
    // (0*Infinity is no number: the ray runs along that side, and the other axes decide.)
    if(y0>lo||isNaN(lo))lo=y0
    if(y1<hi||isNaN(hi))hi=y1
    const z0=((z>=0?min.z:max.z)-o.z)*z,z1=((z>=0?max.z:min.z)-o.z)*z
    if(lo>z1||z0>hi)return null
    if(z0>lo||lo!==lo)lo=z0
    if(z1<hi||hi!==hi)hi=z1
    return hi<0?null:this.at(lo>=0?lo:hi,to)
  }
  intersectsBox(b){return this.intersectBox(b,r0)!==null}
  // culled: from behind it is not met.
  intersectTriangle(a,b,c,culled,to){
    r2.subVectors(b,a);r3.subVectors(c,a);r4.crossVectors(r2,r3)
    let d=this.direction.dot(r4),sign
    if(d>0){if(culled)return null;sign=1}
    else if(d<0){sign=-1;d=-d}
    else return null
    r1.subVectors(this.origin,a)
    const u=sign*this.direction.dot(r3.crossVectors(r1,r3))
    if(u<0)return null
    const v=sign*this.direction.dot(r2.cross(r1))
    if(v<0||u+v>d)return null
    const t=-sign*r1.dot(r4)
    return t<0?null:this.at(t/d,to)
  }
  applyMatrix4(m){this.origin.applyMatrix4(m);this.direction.transformDirection(m);return this}
  equals(r){return r.origin.equals(this.origin)&&r.direction.equals(this.direction)}
}
const r0=new Vector3(),r1=new Vector3(),r2=new Vector3(),r3=new Vector3(),r4=new Vector3()

export class Triangle{
  constructor(a=new Vector3(),b=new Vector3(),c=new Vector3()){this.a=a;this.b=b;this.c=c}
  static getNormal(a,b,c,to){
    to.subVectors(c,b);t0.subVectors(a,b);to.cross(t0)
    const l=to.lengthSq()
    return l>0?to.multiplyScalar(1/sqrt(l)):to.set(0,0,0)
  }
  // How much of each corner there is in the place p; null for a triangle that is a line.
  static getBarycoord(p,a,b,c,to){
    t0.subVectors(c,a);t1.subVectors(b,a);t2.subVectors(p,a)
    const cc=t0.dot(t0),cb=t0.dot(t1),cp=t0.dot(t2),bb=t1.dot(t1),bp=t1.dot(t2),det=cc*bb-cb*cb
    if(det===0){to.set(0,0,0);return null}
    const i=1/det,u=(bb*cp-cb*bp)*i,v=(cc*bp-cb*cp)*i
    return to.set(1-u-v,v,u)
  }
  static containsPoint(p,a,b,c){return this.getBarycoord(p,a,b,c,share)!==null&&share.x>=0&&share.y>=0&&share.x+share.y<=1}
  // The values va, vb, vc of the corners, mixed for the place p.
  static getInterpolation(p,a,b,c,va,vb,vc,to){
    if(this.getBarycoord(p,a,b,c,share)===null){
      to.x=0;to.y=0
      if('z' in to)to.z=0
      if('w' in to)to.w=0
      return null
    }
    return to.setScalar(0).addScaledVector(va,share.x).addScaledVector(vb,share.y).addScaledVector(vc,share.z)
  }
  static getInterpolatedAttribute(attribute,i,j,k,shares,to){
    f0.setScalar(0);f1.setScalar(0);f2.setScalar(0)
    f0.fromBufferAttribute(attribute,i);f1.fromBufferAttribute(attribute,j);f2.fromBufferAttribute(attribute,k)
    return to.setScalar(0).addScaledVector(f0,shares.x).addScaledVector(f1,shares.y).addScaledVector(f2,shares.z)
  }
  static isFrontFacing(a,b,c,way){return t0.subVectors(c,b).cross(t1.subVectors(a,b)).dot(way)<0}
  set(a,b,c){this.a.copy(a);this.b.copy(b);this.c.copy(c);return this}
  copy(t){this.a.copy(t.a);this.b.copy(t.b);this.c.copy(t.c);return this}
  clone(){return new this.constructor().copy(this)}
  getArea(){return t0.subVectors(this.c,this.b).cross(t1.subVectors(this.a,this.b)).length()*.5}
  getNormal(to){return Triangle.getNormal(this.a,this.b,this.c,to)}
  getBarycoord(p,to){return Triangle.getBarycoord(p,this.a,this.b,this.c,to)}
  containsPoint(p){return Triangle.containsPoint(p,this.a,this.b,this.c)}
  // The nearest place on it: a corner, a place on a side, or one within.
  closestPointToPoint(p,to){
    const {a,b,c}=this
    t0.subVectors(b,a);t1.subVectors(c,a);t2.subVectors(p,a)
    const d1=t0.dot(t2),d2=t1.dot(t2)
    if(d1<=0&&d2<=0)return to.copy(a)
    t2.subVectors(p,b)
    const d3=t0.dot(t2),d4=t1.dot(t2)
    if(d3>=0&&d4<=d3)return to.copy(b)
    const vc=d1*d4-d3*d2
    if(vc<=0&&d1>=0&&d3<=0)return to.copy(a).addScaledVector(t0,d1/(d1-d3))
    t2.subVectors(p,c)
    const d5=t0.dot(t2),d6=t1.dot(t2)
    if(d6>=0&&d5<=d6)return to.copy(c)
    const vb=d5*d2-d1*d6
    if(vb<=0&&d2>=0&&d6<=0)return to.copy(a).addScaledVector(t1,d2/(d2-d6))
    const va=d3*d6-d5*d4
    if(va<=0&&d4-d3>=0&&d5-d6>=0){
      t2.subVectors(c,b)
      return to.copy(b).addScaledVector(t2,(d4-d3)/(d4-d3+(d5-d6)))
    }
    const i=1/(va+vb+vc)
    return to.copy(a).addScaledVector(t0,vb*i).addScaledVector(t1,vc*i)
  }
  equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}
}
const t0=new Vector3(),t1=new Vector3(),t2=new Vector3(),share=new Vector3(),f0=new Vector4(),f1=new Vector4(),f2=new Vector4()

// Which layers a thing is on and a camera sees: a bit for each of 32.
export class Layers{
  constructor(){this.mask=1}
  set(i){this.mask=1<<i>>>0}
  enable(i){this.mask|=1<<i}
  enableAll(){this.mask=-1}
  disable(i){this.mask&=~(1<<i)}
  disableAll(){this.mask=0}
  test(l){return (this.mask&l.mask)!==0}
}
