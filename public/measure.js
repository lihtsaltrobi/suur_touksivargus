// B1982: the box and the ball of a shape, measured in one plain loop over its numbers. three.js makes two calls and a vector
// of every corner: a square's joined houses (100 000 corners) took 15 ms and more in the one picture that first asked for them.
// To the last bit what three.js finds; whatever is not a plain list of numbers (morphs, packed or broken ones) is left to it.
import {T} from './art.js'

const {computeBoundingBox,computeBoundingSphere}=T.BufferGeometry.prototype
export const theirs={computeBoundingBox,computeBoundingSphere}
const edge=new Float64Array(6) // min x y z, max x y z
export const stats={quick:0,left:0}
// Where a shape's corners stand: {array, step, from, count}, or null.
const spot={array:null,step:3,from:0,count:0}
function corners(g){
  const a=g.attributes.position
  if(!a||a.normalized||a.itemSize<3||!(a.count>0)||g.morphAttributes.position)return null
  const inter=!!a.isInterleavedBufferAttribute,array=inter?a.data.array:a.array
  if(!inter&&!a.isBufferAttribute||a.isFloat16BufferAttribute||a.isGLBufferAttribute||!ArrayBuffer.isView(array))return null
  spot.array=array;spot.step=inter?a.data.stride:a.itemSize;spot.from=inter?a.offset:0;spot.count=a.count
  return spot.from+(spot.count-1)*spot.step+3<=array.length?spot:null
}
// false: a number that is none, or endless.
function edges({array,step,from,count}){
  let ax=Infinity,ay=Infinity,az=Infinity,bx=-Infinity,by=-Infinity,bz=-Infinity,sum=0
  for(let i=from,end=from+count*step;i<end;i+=step){
    const x=array[i],y=array[i+1],z=array[i+2]
    if(x<ax)ax=x;if(x>bx)bx=x
    if(y<ay)ay=y;if(y>by)by=y
    if(z<az)az=z;if(z>bz)bz=z
    sum+=x+y+z
  }
  if(sum-sum!==0)return false
  edge[0]=ax;edge[1]=ay;edge[2]=az;edge[3]=bx;edge[4]=by;edge[5]=bz
  return true
}
function farthest({array,step,from,count},cx,cy,cz){
  let most=0
  for(let i=from,end=from+count*step;i<end;i+=step){
    const dx=cx-array[i],dy=cy-array[i+1],dz=cz-array[i+2],d=dx*dx+dy*dy+dz*dz
    if(d>most)most=d
  }
  return most
}
T.BufferGeometry.prototype.computeBoundingBox=function(){
  const s=corners(this)
  if(!s||!edges(s)){stats.left++;return computeBoundingBox.call(this)}
  stats.quick++;this.boundingBox??=new T.Box3()
  this.boundingBox.min.set(edge[0],edge[1],edge[2]);this.boundingBox.max.set(edge[3],edge[4],edge[5])
}
T.BufferGeometry.prototype.computeBoundingSphere=function(){
  const s=corners(this)
  if(!s||!edges(s)){stats.left++;return computeBoundingSphere.call(this)}
  stats.quick++;this.boundingSphere??=new T.Sphere()
  const x=(edge[0]+edge[3])*.5,y=(edge[1]+edge[4])*.5,z=(edge[2]+edge[5])*.5
  this.boundingSphere.center.set(x,y,z);this.boundingSphere.radius=Math.sqrt(farthest(s,x,y,z))
}
