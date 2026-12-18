// B1349. Only complete, opaque facade rectangles qualify. Keep the actual
// mesh as the authority, so a hidden or replaced tile cannot block a view.
const walls=new WeakMap()
export function registerWalls(root,mesh,edges){walls.set(root,{mesh,edges})}
export function edge([x,z],[u,v],bottom,top,width){
  return {x,z,tx:(u-x)/width,tz:(v-z)/width,width,bottom,top}
}

// The eye and each edge form a plane. The whole sphere must be beyond
// the wall and inside all four planes. No sampling at just the centre.
export function screen(w,eye,way,near,out){
  const {tx,tz,width}=w,x=w.x-eye.x,z=w.z-eye.z
  const d=x*tz-z*tx,l=x*tx+z*tz,r=l+width
  if(Math.abs(d)<1||d*d+Math.max(0,l,-r)**2>80**2)return false
  const b=w.bottom-eye.y,t=w.top-eye.y
  // Do not rely on a wall clipped away by the camera near plane.
  if(x*way.x+z*way.z+Math.min(0,width*(tx*way.x+tz*way.z))+Math.min(b*way.y,t*way.y)<=near)return false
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
export function blockers(){
  const pool=Array.from({length:32},()=>({}))
  let count=0
  return {
    prepare(tiles,camera,way){
      count=0
      const eye=camera.position
      for(const tile of tiles.values()){
        const {g,x,z}=tile
        if(!g?.visible||Math.abs(x-eye.x)>250||Math.abs(z-eye.z)>250)continue
        const batch=walls.get(g)
        if(!batch||batch.mesh.parent!==g||!batch.mesh.visible||batch.mesh.material.transparent)continue
        for(const e of batch.edges){
          if((!doorways.length||!opened(e))&&screen(e,eye,way,camera.near,pool[count])&&++count===pool.length)return
        }
      }
    },
    hides(eye,{center:c,radius}){
      const x=c.x-eye.x,y=c.y-eye.y,z=c.z-eye.z
      for(let i=0;i<count;i++)if(covered(pool[i],x,y,z,radius))return true
      return false
    }
  }
}
