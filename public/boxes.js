// B1982: whether a thing whose ball reaches into the picture lies beside it all the same, by its box. A house is long and flat and a square's road
// is a sheet: their balls reach far past them, and a phone held upright sees a narrow strip. Of the 110 things drawn there in the centre 31 put
// nothing on the screen, a sixth of all the triangles. The card left those out by itself, but only after it was told of each.
// The box is turned with the thing and asked against the camera's planes, MARGIN metres larger to every side for what sways in the wind.
import {T} from './art.js'
import {BEYOND,SPREAD} from './keep-rules.js'

const MARGIN=1,FEW=64 // up to so many instances each is asked by itself, of more only the box round them all
export const stats={on:true,asked:0,out:0}
const shapes=new WeakMap(),crowds=new WeakMap()
// The middle and the half size of a shape, in its own metres; null: it cannot be told. What is written over again and again (a flag), what
// has shapes to change between, and a ball that was set by hand to reach further than the corners do (there the shader moves them) stay with the ball.
function shapeOf(g){
  const a=g.attributes.position,list=a?.isInterleavedBufferAttribute?a.data:a
  let q=shapes.get(g)
  if(q){if(q.box&&(q.list!==list||q.version!==list.version))q.box=null;return q.box}
  shapes.set(g,q={list,version:list?.version,box:null})
  if(!list||a.isGLBufferAttribute||list.usage!==T.StaticDrawUsage||g.morphAttributes.position)return null
  if(!g.boundingBox)g.computeBoundingBox()
  const {min,max}=g.boundingBox,x=(max.x-min.x)/2,y=(max.y-min.y)/2,z=(max.z-min.z)/2
  if(!(x>=0&&y>=0&&z>=0&&x+y+z<Infinity))return null
  const s=g.boundingSphere
  if(s&&!(s.radius<=Math.sqrt(x*x+y*y+z*z)*1.001+.001))return null
  return q.box=new Float64Array([(min.x+max.x)/2,(min.y+max.y)/2,(min.z+max.z)/2,x,y,z])
}
// The box round all the instances, in the frame of their mesh; null: they change too often for it to be worth measuring.
function crowdOf(o,b){
  const {instanceMatrix:a,count}=o
  let q=crowds.get(o)
  if(!q)crowds.set(o,q={list:null,version:-1,count:-1,box:new Float64Array(6),asked:0,made:0})
  q.asked++
  if(q.list===a&&q.version===a.version&&q.count===count)return q.box
  if(q.made>4&&q.made*16>q.asked)return null
  q.list=a;q.version=a.version;q.count=count;q.made++
  const m=a.array;let ax=Infinity,ay=Infinity,az=Infinity,bx=-Infinity,by=-Infinity,bz=-Infinity
  for(let i=0,k=0;i<count;i++,k+=16){
    const x=m[k]*b[0]+m[k+4]*b[1]+m[k+8]*b[2]+m[k+12],y=m[k+1]*b[0]+m[k+5]*b[1]+m[k+9]*b[2]+m[k+13],z=m[k+2]*b[0]+m[k+6]*b[1]+m[k+10]*b[2]+m[k+14]
    const u=Math.abs(m[k])*b[3]+Math.abs(m[k+4])*b[4]+Math.abs(m[k+8])*b[5],v=Math.abs(m[k+1])*b[3]+Math.abs(m[k+5])*b[4]+Math.abs(m[k+9])*b[5],w=Math.abs(m[k+2])*b[3]+Math.abs(m[k+6])*b[4]+Math.abs(m[k+10])*b[5]
    if(x-u<ax)ax=x-u;if(x+u>bx)bx=x+u
    if(y-v<ay)ay=y-v;if(y+v>by)by=y+v
    if(z-w<az)az=z-w;if(z+w>bz)bz=z+w
  }
  const c=q.box;c[0]=(ax+bx)/2;c[1]=(ay+by)/2;c[2]=(az+bz)/2;c[3]=(bx-ax)/2;c[4]=(by-ay)/2;c[5]=(bz-az)/2
  return c
}
// Whether the box b, put into the world by the numbers m, lies wholly outside one of the planes (four numbers each: draw-list.js).
// skip: the plane not asked about, or -1: the far one (FAR) for the far town, whose shader brings it nearer than the farthest the camera sees (skyline.js).
// The near one counts for it too (B2422): a square of 2400 m behind one's back is across both sides and was drawn, trees and all.
// eye: the camera's place, where the choice is to hold for the pictures after this one too (keep-rules.js), or null; way: where it is going.
const spare=new Float64Array(1) // B1982: the margin: handed over by itself it was an object each time, some 300 a picture
const FAR=16 // the fifth of three.js's planes
function beside(b,m,planes,eye,skip,way){
  const x=m[0]*b[0]+m[4]*b[1]+m[8]*b[2]+m[12],y=m[1]*b[0]+m[5]*b[1]+m[9]*b[2]+m[13],z=m[2]*b[0]+m[6]*b[1]+m[10]*b[2]+m[14]
  const ux=m[0]*b[3],uy=m[1]*b[3],uz=m[2]*b[3],vx=m[4]*b[4],vy=m[5]*b[4],vz=m[6]*b[4],wx=m[8]*b[5],wy=m[9]*b[5],wz=m[10]*b[5]
  let more=spare[0]
  if(eye){
    // (farthest() and widen() of keep-rules.js written out: some hundreds of times a picture, and each number handed over by itself is an object.)
    const p=x-eye[0],q=y-eye[1],r=z-eye[2];let far=p*p+q*q+r*r
    if(way){const a=p-way.x,b=q-way.y,c=r-way.z,d=a*a+b*b+c*c;if(d>far)far=d}
    more+=BEYOND+SPREAD*(BEYOND+Math.sqrt(far)+Math.sqrt(ux*ux+uy*uy+uz*uz+vx*vx+vy*vy+vz*vz+wx*wx+wy*wy+wz*wz))
  }
  for(let i=0;i<24;i+=4){
    if(i===skip)continue
    const a=planes[i],c=planes[i+1],d=planes[i+2]
    if(a*x+c*y+d*z+planes[i+3]<-(more+Math.abs(a*ux+c*uy+d*uz)+Math.abs(a*vx+c*vy+d*vz)+Math.abs(a*wx+c*wy+d*wz)))return true
  }
  return false
}
const one=new Float64Array(16)
export function boxOutside(o,planes,eye=null,way=null){
  if(!stats.on||!o.isMesh||o.isSkinnedMesh||o.isBatchedMesh||o.material.isShaderMaterial)return false
  if(o.userData.anyway)return false // B2154: drawn wherever it is, so that it goes to the card now and not when one turns round (middle.js)
  const {facadeKit,reach}=o.userData,margin=MARGIN+(reach||0) // (the houses' parts are pushed out of their boxes: facade-kits.js)
  if(facadeKit&&!(reach>=0))return false
  const b=shapeOf(o.geometry)
  if(!b)return false
  stats.asked++
  const skip=o.userData.byBox==='sides'?FAR:-1
  spare[0]=margin
  const w=o.matrixWorld.elements
  let out
  if(!o.isInstancedMesh)out=beside(b,w,planes,eye,skip,way)
  else if(o.count>FEW){const c=crowdOf(o,b);out=!!c&&beside(c,w,planes,eye,skip,way)}
  else{
    const a=o.instanceMatrix.array;out=true
    for(let i=0,k=0;i<o.count&&out;i++,k+=16){
      for(let c=0;c<16;c+=4){const p=a[k+c],q=a[k+c+1],r=a[k+c+2];for(let d=0;d<3;d++)one[c+d]=w[d]*p+w[d+4]*q+w[d+8]*r+(c===12?w[d+12]:0)}
      out=beside(b,one,planes,eye,skip,way)
    }
  }
  if(out)stats.out++
  return out
}
