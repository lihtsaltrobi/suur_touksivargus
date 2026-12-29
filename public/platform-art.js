// B1813: the railway platforms drawn: one mesh for all that a tile holds (platform-rules.js). Concrete slabs with a pale
// edge, the yellow safety line and the ribbed tactile strip along every track side, ramps at the ends and stairs down the
// back with handrails. Its solids block the edge for whoever walks beside it; on top one stands at the plane's height.
import {T,painted} from './art.js'
import {late,finish} from './build-steps.js'
import {normalsOf} from './vertex-normals-rules.js'
import {topAt,groundAt,nearAt,farAt,rampAt,stairAt,toWorld,STAIR} from './platform-rules.js'

const C={slab:0xaeaaa2,joint:0x9d9990,coping:0xd7d3c9,line:0xffbd22,rib:0xefe3b4,groove:0xb9ad84,wall:0x8f8c85,rail:0x59636d}
// Across from a track's edge: [metres in, colour]: coping, a strip of slab, the safety line, the tactile ribs.
const strips=[[.32,C.coping],[.62,C.slab],[.74,C.line],[.88,C.slab],[.93,C.rib],[.98,C.groove],[1.03,C.rib],[1.08,C.groove],[1.13,C.rib],[1.18,C.groove],[1.23,C.rib]]
// On a narrow island between two tracks: only the coping and the line.
const few=[[.12,C.coping],[.24,C.slab],[.34,C.line]]
// B2260: where the handrails run, for their drawing and for what stops who walks into them: [u0,v0,u1,v1,h(u,v)], along both open
// sides of a ramp and of a flight down the back.
const both=d=>d.sides.length>1
export const railsOf=d=>[...d.ramps.flatMap(r=>(both(d)?[r.v0+.06,r.v1-.06]:[r.v1-.06]).map(v=>[r.u0+.1,v,r.u1-.1,v,u=>rampAt(d,r,u)])),
  ...d.stairs.filter(q=>q.sv).flatMap(q=>[q.u0+.05,q.u1-.05].map(u=>[u,q.v0-.1,u,q.v1-.1,(u,v)=>topAt(d,u)-(topAt(d,u)-groundAt(d,u))*Math.max(0,(v-q.v0)/(q.v1-q.v0))*.75]))]
const colour=new T.Color()
export const platformMesh=(...a)=>finish(layingPlatforms(...a))
// B1982: a piece at a time, for the tile build: the six of Balti jaam took over 20 ms in one go.
function* layingPlatforms(decks,ox,oy,oz){
  const at=[],tint=[]
  // A quad by its corners in the deck's own (u, height, v), counterclockwise seen from outside.
  const quad=(d,c,...q)=>{
    colour.set(c);const p=q.map(([u,y,v])=>{const [x,z]=toWorld(d,u,v);return [x-ox,y-oy,z-oz]})
    for(const i of [0,1,2,0,2,3]){at.push(...p[i]);tint.push(colour.r,colour.g,colour.b)}
  }
  // A flat piece from u0 to u1, v at both its ends, by a height function; up faces the sky.
  const flat=(d,c,u0,u1,[a,b],[e,f],h)=>quad(d,c,[u0,h(u0),a],[u0,h(u0),b],[u1,h(u1),f],[u1,h(u1),e])
  // An upright face from (u0,v0) to (u1,v1), its outside on the right of that way; top and foot by u.
  const wall=(d,c,u0,v0,u1,v1,top,foot)=>quad(d,c,[u0,foot(u0),v0],[u1,foot(u1),v1],[u1,top(u1),v1],[u0,top(u0),v0])
  const bar=(d,c,u,y,v,w,h,l)=>{ // a small box, upright or along, its middle at u,y,v
    const [a,b,e,f,g,k]=[u-w/2,u+w/2,y-h/2,y+h/2,v-l/2,v+l/2]
    quad(d,c,[a,f,g],[a,f,k],[b,f,k],[b,f,g]);quad(d,c,[a,e,k],[b,e,k],[b,f,k],[a,f,k]);quad(d,c,[b,e,g],[a,e,g],[a,f,g],[b,f,g]);quad(d,c,[b,e,k],[b,e,g],[b,f,g],[b,f,k]);quad(d,c,[a,e,g],[a,e,k],[a,f,k],[a,f,g])
  }
  // A handrail from (u0,v0) to (u1,v1) over the height h(u,v).
  const rail=(d,u0,v0,u1,v1,h)=>{
    const l=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(l/1.85)),p=f=>[u0+(u1-u0)*f,v0+(v1-v0)*f]
    for(let i=0;i<=n;i++){const [u,v]=p(i/n);bar(d,C.rail,u,h(u,v)+.45,v,.05,.9,.05)}
    for(const y of [.92,.5]){
      const w=.025,[s,t]=u1===u0?[w,0]:[0,w],e=[u0,h(u0,v0)+y,v0],f=[u1,h(u1,v1)+y,v1],q=(k,j,a)=>[a[0]+k*s,a[1]+j*w,a[2]+k*t]
      for(const [k,j,m,o] of [[-1,1,1,1],[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1]]){const a=[q(k,j,e),q(m,o,e),q(m,o,f),q(k,j,f)];quad(d,C.rail,...a);quad(d,C.rail,...a.reverse())}
    }
  }
  for(const d of decks){
    const n=d.near.length-1,U=i=>d.u0+(d.u1-d.u0)*i/n,h=u=>topAt(d,u),foot=u=>groundAt(d,u)-.6,lines=both(d)&&Math.min(...d.far.map((v,i)=>v-d.near[i]))<3?few:strips
    for(let i=0;i<n;i++){
      if(late())yield
      const u0=U(i),u1=U(i+1),a=[d.near[i],d.near[i+1]],b=[d.far[i],d.far[i+1]];let x=0,y=0
      for(const [m,c] of lines){flat(d,c,u0,u1,[a[0]+x,a[0]+m],[a[1]+x,a[1]+m],h);x=m}
      if(both(d))for(const [m,c] of lines){flat(d,c,u0,u1,[b[0]-m,b[0]-y],[b[1]-m,b[1]-y],h);y=m}
      // The slabs, a darker joint every second metre.
      flat(d,C.joint,u0,u0+.04,[a[0]+x,b[0]-y],[a[0]+x,b[0]-y],h);flat(d,C.slab,u0+.04,u1,[a[0]+x,b[0]-y],[a[1]+x,b[1]-y],h)
      wall(d,C.wall,u1,a[1],u0,a[0],h,foot);wall(d,C.wall,u0,b[0],u1,b[1],h,foot)
    }
    wall(d,C.wall,d.u0,d.near[0],d.u0,d.far[0],h,foot);wall(d,C.wall,d.u1,d.far.at(-1),d.u1,d.near.at(-1),h,foot)
    for(const r of d.ramps){
      if(late())yield
      const y=u=>rampAt(d,r,u);flat(d,C.slab,r.u0,r.u1,[r.v0,r.v1],[r.v0,r.v1],y)
      // The ribs across its top and its foot.
      for(const [e,f] of [[r.s<0?r.u1-.4:r.u0+.05,.35],[r.s<0?r.u0+.05:r.u1-.4,.35]])flat(d,C.rib,e,e+f,[r.v0+.1,r.v1-.1],[r.v0+.1,r.v1-.1],u=>y(u)+.006)
      wall(d,C.wall,r.u1,r.v0,r.u0,r.v0,y,foot);wall(d,C.wall,r.u0,r.v1,r.u1,r.v1,y,foot)
      const e=r.s<0?r.u0:r.u1;r.s<0?wall(d,C.wall,e,r.v0,e,r.v1,y,foot):wall(d,C.wall,e,r.v1,e,r.v0,y,foot)
    }
    for(const q of d.stairs){
      if(late())yield
      const len=(q.sv?q.v1-q.v0:q.u1-q.u0)/STAIR.n
      for(let k=0;k<STAIR.n;k++){
        const [a,b,e,f]=q.sv?[q.u0,q.u1,q.v0+k*len,q.v0+(k+1)*len]:q.su>0?[q.u0+k*len,q.u0+(k+1)*len,q.v0,q.v1]:[q.u1-(k+1)*len,q.u1-k*len,q.v0,q.v1]
        const y=u=>stairAt(d,q,q.sv?u:(a+b)/2,(e+f)/2)
        flat(d,C.coping,a,b,[e,f],[e,f],y);wall(d,C.wall,a,f,b,f,y,foot);wall(d,C.wall,b,e,a,e,y,foot);wall(d,C.wall,a,e,a,f,y,foot);wall(d,C.wall,b,f,b,e,y,foot)
      }
    }
    for(const q of railsOf(d)){if(late())yield;rail(d,...q)}
  }
  if(late())yield
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  if(late())yield
  geo.setAttribute('normal',new T.BufferAttribute(yield* normalsOf(geo.attributes.position.array),3));if(late())yield
  geo.computeBoundingSphere()
  const mesh=new T.Mesh(geo,painted);mesh.name='raudteeperroon';mesh.castShadow=mesh.receiveShadow=true;mesh.userData.tileGeometry=true
  return mesh
}
// The decks as things one bumps into from below and stands on from above: pieces along the edge, the ramps and flights.
export function platformSolids(t,d){
  const put=(u0,u1,v0,v1,at)=>{const u=(u0+u1)/2,[x,z]=toWorld(d,u,(v0+v1)/2),h=Math.max(at(u0,v0),at(u1,v0));t.solids.push({x,z,w:u1-u0,d:v1-v0,h,a:d.a,c:Math.cos(d.a),s:Math.sin(d.a),platform:true,roofAt:(X,Z)=>{const dx=X-d.x,dz=Z-d.z;return at(dx*Math.cos(d.a)-dz*Math.sin(d.a),dx*Math.sin(d.a)+dz*Math.cos(d.a))}})}
  const n=Math.max(1,Math.round((d.u1-d.u0)/8))
  for(let i=0;i<n;i++){const a=d.u0+(d.u1-d.u0)*i/n,b=d.u0+(d.u1-d.u0)*(i+1)/n,m=(a+b)/2;put(a,b,nearAt(d,m),farAt(d,m),u=>topAt(d,u))}
  for(const r of d.ramps)put(r.u0,r.u1,r.v0,r.v1,u=>rampAt(d,r,u))
  for(const q of d.stairs)put(q.u0,q.u1,q.v0,q.v1,(u,v)=>stairAt(d,q,u,v))
  // A rail stands a little outside what it guards, so that a narrow ramp keeps its width for a walker.
  for(const [u0,v0,u1,v1,h] of railsOf(d)){
    const w=.06,m=(v0+v1)/2,mid=[...d.ramps,...d.stairs].reduce((a,q)=>{const c=[(q.u0+q.u1)/2,(q.v0+q.v1)/2];return !a||Math.hypot(c[0]-(u0+u1)/2,c[1]-m)<Math.hypot(a[0]-(u0+u1)/2,a[1]-m)?c:a},null)
    if(v0===v1){const v=v0+Math.sign(v0-mid[1])*.09;put(u0,u1,v-w/2,v+w/2,u=>h(u,v0)+.95)}
    else{const u=u0+Math.sign(u0-mid[0])*.08;put(u-w/2,u+w/2,v0,v1,(_,v)=>h(u0,v)+.95)}
  }
}
export const platforms=(t,decks)=>finish(platformSteps(t,decks))
export function* platformSteps(t,decks){
  if(!decks.length)return null
  const d=decks[0],mesh=yield* layingPlatforms(decks,d.x,d.y,d.z);mesh.position.set(d.x,d.y,d.z);t.g.add(mesh)
  for(const d of decks)platformSolids(t,d)
  return mesh
}
