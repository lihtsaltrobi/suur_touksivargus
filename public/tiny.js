// B1837: a thing drawn by itself that is only a few pixels across is left out of the picture on the lower quality tiers
// (lod-rules.js TINY). three.js asks its frustum about every single mesh it may draw; while the city is drawn
// (unseen.js) that question also covers the size, and while the near shadow map is (csm.js) the least size of a caster.
// Otherwise the answer is three.js's own. What glows by itself is never left out: a lamp far off is seen at night.
import {T} from './art.js'
import {span,tiny,tinyPx,castLeast} from './lod-rules.js'

const ball=new T.Sphere(),out=new WeakSet(),stats={left:0}
let px=0,per=0,x=0,y=0,z=0,least=0
const dark=m=>!!m&&!Array.isArray(m)&&m.blending===T.NormalBlending&&m.toneMapped!==false&&!m.emissiveMap&&!(m.emissiveIntensity>0&&m.emissive?.getHex())
T.Frustum.prototype.intersectsObject=function(o){
  const own=o.boundingSphere!==undefined,g=o.geometry
  if(own){if(o.boundingSphere===null)o.computeBoundingSphere()}
  else if(g.boundingSphere===null)g.computeBoundingSphere()
  // B1982: three.js's Sphere.applyMatrix4 and intersectsSphere in one, number by number: handed from one to the other they are objects.
  const s=own?o.boundingSphere:g.boundingSphere,e=o.matrixWorld.elements,q=s.center,sx=q.x,sy=q.y,sz=q.z,w=1/(e[3]*sx+e[7]*sy+e[11]*sz+e[15])
  const bx=(e[0]*sx+e[4]*sy+e[8]*sz+e[12])*w,by=(e[1]*sx+e[5]*sy+e[9]*sz+e[13])*w,bz=(e[2]*sx+e[6]*sy+e[10]*sz+e[14])*w
  const r=s.radius*Math.sqrt(Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]))
  if(!least&&!px&&this.isWide!==true){
    const {planes}=this
    for(let i=0;i<6;i++){const p=planes[i],n=p.normal;if(n.x*bx+n.y*by+n.z*bz+p.constant<-r)return false}
    return true
  }
  ball.center.set(bx,by,bz);ball.radius=r
  if(least){if(ball.radius<least)return false}
  else if(px){
    const c=ball.center,d=Math.sqrt((c.x-x)*(c.x-x)+(c.y-y)*(c.y-y)+(c.z-z)*(c.z-z))
    if(tiny(ball.radius,d,per,px*1.2)){
      // Near the edge it stays as it was.
      const was=out.has(o),now=tiny(ball.radius,d,per,px,was)&&dark(o.material)
      if(now!==was)now?out.add(o):out.delete(o)
      if(now){stats.left++;return false}
    }
  }
  return this.intersectsSphere(ball)
}
// The picture seen from camera on this tier, `height` pixels high; end() after it.
export function begin(level,camera,height){
  px=tinyPx(level);per=span(1,1,height,camera.fov);({x,y,z}=camera.position);stats.left=0
}
export function end(){px=0}
// Whether size counts now; if not, a ball in the picture is all there is to ask.
export const sized=()=>px>0||least>0
// Draws a shadow map with only the casters large enough for this tier.
export function casting(level,draw){
  const was=px;px=0;least=castLeast(level)
  try{draw()}finally{least=0;px=was}
}
export {stats}
