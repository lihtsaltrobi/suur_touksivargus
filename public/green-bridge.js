// B2284: a green bridge (an ecoduct, server/green-bridges.json): a concrete tunnel over the carriageways of a highway, its walls and
// portals, the earth on it with grass and bushes, and a fence along both edges. Its deck line (public/grades.js, green) carries who
// walks and drives there and the forest track; the road goes through under it on the ground. Every tile draws the pieces whose middle
// lies in it (one bridge lies over a seam), and what is drawn as solid stops who comes (docs/solids.md).
import {T} from './art.js'
import {strips} from './bridge-strip.js'
import {railing} from './props-rules.js'
import {growing} from './grove.js'
import {mapped} from './ground-plane.js'
import {deckAt,terrain} from './streets.js'
import {late} from './build-steps.js'
import {PAINT} from './ground-paint-rules.js'
import {frame,openings,bushes,CELL,RAISED,vault} from './green-bridge-rules.js'

const FENCE=1.35,LIP=.35
export function* greenBridges(t){
  const list=t.grid?(t.grades||[]).filter(g=>g.green):[]
  if(!list.length)return
  const ground=(x,z)=>terrain(t,x,z),mesh=strips(t,ground),here=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  const pos=[],idx=[],plants=[]
  for(const g of list){
    const f=frame(g),{half,length}=f,holes=openings(g),low=(s,u)=>{const [x,z]=f.at(s,u);return ground(x,z)},top=(s,u)=>{const [x,z]=f.at(s,u);return deckAt(t,g,x,z)??ground(x,z)}
    const p=(s,u,y)=>{const [x,z]=f.at(s,u);return [x,y,z]},along=(k,y=0)=>[f.dx*k,y,f.dz*k],out=k=>[f.ux*k,0,f.uz*k],down=[0,-1,0],up=[0,1,0]
    const mine=(s,u)=>here(...f.at(s,u))
    // The places along the line where a wall, an opening or a cell of the earth begins.
    const cuts=[...new Set([...Array.from({length:Math.ceil(length/CELL)+1},(_,k)=>Math.min(length,k*CELL)),...holes.flatMap(o=>Array.from({length:9},(_,k)=>o.a+(o.b-o.a)*k/8))].map(v=>+v.toFixed(2)))].sort((a,b)=>a-b)
    const deep=Math.max(2,Math.round(2*half/CELL)),row=k=>-half+2*half*k/deep
    // The earth; under the track it lies `sink` lower, as the ground does under a road (grades.js), eased out past the piece beside it.
    const over=(t.ways||[]).concat(t.reach||[]).filter(w=>w.width>=4&&!w.passage&&w.line?.length>1),earth=(s,u)=>{const [x,z]=f.at(s,u);return top(s,u)-(over.some(w=>near(w,x,z,CELL+.8))?.13:.02)}
    for(let i=1;i<cuts.length;i++){
      if(late())yield
      for(let k=0;k<deep;k++){
        const a=cuts[i-1],b=cuts[i],c=row(k),d=row(k+1);if(b-a<.05||!mine((a+b)/2,(c+d)/2))continue
        const n=pos.length/3;for(const [s,u] of [[a,c],[b,c],[b,d],[a,d]])pos.push(...p(s,u,earth(s,u)))
        idx.push(n,n+2,n+1,n,n+3,n+2)
      }
    }
    // The portals: the face over the openings and beside them down to the ground, a coping along its top and the fence on that.
    for(const side of [-1,1]){
      const u=side*half
      for(let i=1;i<cuts.length;i++){
        if(late())yield
        const a=cuts[i-1],b=cuts[i],m=(a+b)/2;if(b-a<.05||!mine(m,u-side*.2))continue
        const o=holes.find(o=>m>o.a&&m<o.b),foot=s=>o?vault(o,s):Math.min(low(s,u),low(s,u+side*.6))-.4,A=top(a,u),B=top(b,u),free=Math.max(A-low(a,u+side*.6),B-low(b,u+side*.6))
        if(free<RAISED)continue
        mesh.low(low(m,u))
        const front=u+side*.02
        if(A+LIP>foot(a)&&B+LIP>foot(b))mesh.quad(p(a,front,foot(a)),p(b,front,foot(b)),p(b,front,B+LIP),p(a,front,A+LIP),out(side),out(side),'concrete')
        for(const [w,n] of [[0,side],[.4,-side]])mesh.quad(p(a,u+side*(.12-w),A-.25),p(b,u+side*(.12-w),B-.25),p(b,u+side*(.12-w),B+LIP),p(a,u+side*(.12-w),A+LIP),out(n),out(n),'edge')
        mesh.quad(p(a,u+side*.12,A+LIP),p(b,u+side*.12,B+LIP),p(b,u-side*.28,B+LIP),p(a,u-side*.28,A+LIP),up,up,'edge')
        mesh.quad(p(a,u+side*.12,A-.25),p(b,u+side*.12,B-.25),p(b,u+side*.02,B-.25),p(a,u+side*.02,A-.25),down,down,'soffit')
        // What stops: the fence over an opening, the whole wall beside it.
        const [x0,,z0]=p(a,u-side*.08,0),[x1,,z1]=p(b,u-side*.08,0)
        t.railings.push(railing(x0,z0,x1,z1,.4,Math.max(A,B)+FENCE,o?Math.min(A,B)-.5:Math.min(foot(a),foot(b))))
        mesh.thin(true)
        for(const [y,h] of [[.5,.05],[.8,.05],[FENCE-.06,.06]])for(const n of [1,-1])mesh.quad(p(a,u-side*(.08-n*.02),A+y),p(b,u-side*(.08-n*.02),B+y),p(b,u-side*(.08-n*.02),B+y+h),p(a,u-side*(.08-n*.02),A+y+h),out(n),out(n),'dark')
        for(let s=Math.ceil(a/2)*2;s<b;s+=2){const [x,z]=f.at(s,u-side*.08);mesh.box(x,top(s,u)+LIP-.05,z,f.dx,f.dz,.07,FENCE-LIP+.05,.07,'dark')}
        mesh.thin(false)
      }
    }
    // The tunnels: walls, the vault and the ground between them.
    const steps=Math.max(1,Math.round(2*half/6)),at=k=>-half+2*half*k/steps
    for(const o of holes)for(let k=0;k<steps;k++){
      if(late())yield
      const c=at(k),d=at(k+1),m=(c+d)/2;if(!mine((o.a+o.b)/2,m))continue
      for(const [s,n] of [[o.a,1],[o.b,-1]]){
        const y=u=>low(s,u)-.4;mesh.low(low(s,m))
        mesh.quad(p(s,c,y(c)),p(s,d,y(d)),p(s,d,vault(o,s)),p(s,c,vault(o,s)),along(n),along(n),'concrete',.9)
        const mid=s-n*.35,[x0,z0]=f.at(mid,c),[x1,z1]=f.at(mid,d);t.railings.push(railing(x0,z0,x1,z1,.7,vault(o,s),low(s,m)-.6))
      }
      const across=cuts.filter(s=>s>o.a-.01&&s<o.b+.01) // as the portal's face over it: no slit between the two
      for(let q=1;q<across.length;q++){
        const a=across[q-1],b=across[q],tilt=s=>{const e=(vault(o,s+.1)-vault(o,s-.1))/.2,l=Math.hypot(1,e);return [f.dx*e/l,-1/l,f.dz*e/l]}
        mesh.low(vault(o,a));mesh.quad(p(a,c,vault(o,a)),p(b,c,vault(o,b)),p(b,d,vault(o,b)),p(a,d,vault(o,a)),tilt(a+.1),tilt(b-.1),'soffit',.8)
        const y=(s,u)=>low(s,u)+.05;mesh.quad(p(a,c,y(a,c)),p(b,c,y(b,c)),p(b,d,y(b,d)),p(a,d,y(a,d)),up,up,'steel',.8)
      }
    }
    for(const [s,u,kind,size] of bushes(g))if(mine(s,u)){
      const [x,z]=f.at(s,u)
      if(top(s,u)-ground(x,z)>1&&!(t.ways||[]).some(w=>!w.passage&&w.line?.length>1&&near(w,x,z)))plants.push([x,z,kind,size,g])
    }
  }
  const made=mesh.finish();if(made)made.name='Rohesild'
  if(late())yield
  if(idx.length){
    const geo=new T.BufferGeometry(),xyz=new T.Float32BufferAttribute(pos.map((v,i)=>i%3?i%3===1?v:v-t.z:v-t.x),3),uv=new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2)
    geo.setAttribute('position',xyz);geo.setAttribute('uv',uv);mapped(xyz,uv,PAINT.size);geo.setIndex(idx);geo.computeVertexNormals()
    // The tile's own ground material: the same grass, the same snow.
    const earth=new T.Mesh(geo,t.ground);earth.position.set(t.x,0,t.z);earth.receiveShadow=earth.castShadow=true;earth.userData.tileGeometry=true;earth.name='Rohesilla muld';t.g.add(earth)
  }
  if(plants.length){
    const of=new Map(plants.map(q=>[q[0]+','+q[1],q[4]]))
    yield* growing(t.g,plants.map(q=>q.slice(0,4)),(x,z)=>deckAt(t,of.get(x+','+z),x,z)-.05,()=>{})
  }
}
function near(w,x,z,far=1.6){
  const r=w.width/2+far
  for(let i=1;i<w.line.length;i++){
    const [a,b]=w.line[i-1],dx=w.line[i][0]-a,dz=w.line[i][1]-b,k=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    if(Math.hypot(x-a-dx*k,z-b-dz*k)<r)return true
  }
  return false
}
