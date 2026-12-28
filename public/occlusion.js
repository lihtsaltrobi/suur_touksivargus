// B1349. Only complete, opaque facade rectangles qualify. Keep the actual
// mesh as the authority, so a hidden or replaced tile cannot block a view.
export {edge} from './occlusion-rules.js'
const walls=new WeakMap()
// B1982: more than one a tile: the old town's houses are a mesh of their own (oldtown.js), and hid nothing.
export function registerWalls(root,mesh,edges){walls.set(root,[...(walls.get(root)??[]).filter(b=>b.mesh.parent===root),{mesh,edges}])}
// The eye and each edge form a plane. The whole sphere must be beyond
// the wall and inside all four planes. No sampling at just the centre.
const FAR=250 // m. B1982: 80 before, when the first walls found were asked, not the largest
export function screen(w,eye,way,near,out){
  const {tx,tz,width}=w,x=w.x-eye.x,z=w.z-eye.z
  const d=x*tz-z*tx;let l=x*tx+z*tz,r=l+width
  if(Math.abs(d)<1||d*d+Math.max(0,l,-r)**2>FAR*FAR)return false
  const b=w.bottom-eye.y,t=w.top-eye.y
  // Do not rely on a wall clipped away by the camera near plane. B1982: only on the part of it that is not: a street's houses mostly
  // begin behind the camera, and none of those hid anything.
  const from=x*way.x+z*way.z+Math.min(b*way.y,t*way.y)-near-.05,on=tx*way.x+tz*way.z,to=from+width*on
  if(from<=0&&to<=0)return false
  if(from<=0)l-=from/on;else if(to<=0)r-=to/on
  out.nx=tz*Math.sign(d);out.nz=-tx*Math.sign(d)
  out.tx=tx;out.tz=tz;out.d=Math.abs(d)
  out.l=l;out.r=r;out.b=b;out.t=t
  out.left=Math.sqrt(d*d+l*l);out.right=Math.sqrt(d*d+r*r)
  out.bottom=Math.sqrt(d*d+b*b);out.top=Math.sqrt(d*d+t*t)
  return true
}
export function covered(s,x,y,z,radius){
  const depth=s.nx*x+s.nz*z,r=radius+.08
  if(depth<=s.d+r)return false
  const along=s.d*(s.tx*x+s.tz*z)
  return along-s.l*depth>r*s.left&&s.r*depth-along>r*s.right&&
    s.d*y-s.b*depth>r*s.bottom&&s.t*depth-s.d*y>r*s.top
}

// B1529: the doorways open in a wall (interiors.js) {x,z}: such a wall hides nothing, as one sees through its door.
export const doorways=[]
const opened=e=>doorways.some(o=>{
  const x=o.x-e.x,z=o.z-e.z,l=x*e.tx+z*e.tz
  return l>-1&&l<e.width+1&&Math.abs(x*e.tz-z*e.tx)<.8
})
// B1982: about how much of the view a wall takes, as the eye sees its nearest place: the MOST largest are asked.
export const share=({d,l,r,b,t})=>{const u=Math.max(0,l,-r),n=d*d+u*u;return (r-l)*(t-b)*d/(n*Math.sqrt(n))}
const MOST=32
export function blockers(most=MOST){
  let pool=Array.from({length:most},()=>({share:0})),spare={share:0}
  let count=0,least=0
  const from={x:NaN,y:0,z:0,a:0,b:0,c:0,d:0}
  const add=()=>{
    spare.share=share(spare)
    if(count<most){const was=pool[count];pool[count++]=spare;spare=was;if(count===most)lowest();return}
    if(spare.share<=pool[least].share)return
    const was=pool[least];pool[least]=spare;spare=was;lowest()
  }
  const lowest=()=>{least=0;for(let i=1;i<most;i++)if(pool[i].share<pool[least].share)least=i}
  return {
    // Whether this is the camera they were looked for with, as it stood then.
    of({position:p,quaternion:q}){return count>0&&from.x===p.x&&from.y===p.y&&from.z===p.z&&from.a===q.x&&from.b===q.y&&from.c===q.z&&from.d===q.w},
    clear(){count=0},
    prepare(tiles,camera,way){
      count=0
      const {position:p,quaternion:q}=camera
      from.x=p.x;from.y=p.y;from.z=p.z;if(q){from.a=q.x;from.b=q.y;from.c=q.z;from.d=q.w}
      const eye=camera.position
      for(const tile of tiles.values()){
        const {g,x,z}=tile
        if(!g?.visible||Math.abs(x-eye.x)>250||Math.abs(z-eye.z)>250)continue
        const all=walls.get(g);if(!all)continue
        for(const {mesh,edges} of all){
          if(mesh.parent!==g||!mesh.visible||mesh.material.transparent)continue
          for(const e of edges)if((!doorways.length||!opened(e))&&screen(e,eye,way,camera.near,spare))add()
        }
      }
    },
    hides(eye,{center:c,radius}){
      const x=c.x-eye.x,y=c.y-eye.y,z=c.z-eye.z
      for(let i=0;i<count;i++)if(covered(pool[i],x,y,z,radius))return true
      return false
    },
    // The same of a ball in four numbers, of an eye in three.
    veils(ball,eye){
      const x=ball[0]-eye[0],y=ball[1]-eye[1],z=ball[2]-eye[2],r=ball[3]
      for(let i=0;i<count;i++)if(covered(pool[i],x,y,z,r))return true
      return false
    }
  }
}
// Those of the picture (unseen.js), also for what is drawn by itself (draw-list.js).
export const before=blockers()
