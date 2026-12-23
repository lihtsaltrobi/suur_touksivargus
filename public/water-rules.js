// B1500: water lies under roads and bridges, not over them. Pure rules, no Three.js: the even-odd test for pond
// rings, the cover of a pond cut to its tile and out of the roads over it, the cuts themselves, and how far an
// OSM bridge over water rises in its middle so the water passes under its deck.

import {late,finish} from './build-steps.js'

// Even-odd over one flat [x,z,x,z,...] ring (B860): a pond is its outline and islands together.
export function crosses(r,x,z){
  let odd=false
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    const a=r[i],b=r[i+1],u=r[j],v=r[j+1]
    if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))odd=!odd
  }
  return odd
}
export const wet=(polys,x,z)=>!!polys?.some(poly=>poly.reduce((odd,r)=>odd!==crosses(r,x,z),false))

// The water surface over the ground, and how far under a deck the water stays: the slab, the waves and some air.
export const rise=.23,clearance=.65,maxLift=2.5
// B1892: a footbridge's thin planks lie closer over the water: that keeps its hump low and the water open under it.
export const clearOf=foot=>foot?.4:clearance

// The area of a pond (flat rings, even-odd) inside box [x0,z0,x1,z1] and outside the union of the convex `cuts`
// ([[x,z],...] rings), as triangles [[x,z],[x,z],[x,z],col,row,upper]. Each lies in one triangle of a grid of `cell`
// metres split along x+z (as the ground mesh is), so a height that is linear in each of those triangles meets
// itself across every piece, and cells wholly under water are two whole triangles. The box lies on the grid.
// A scan in bands: every grid line and every vertex starts a band, and two edges crossing split one, so between
// two edges of a band the water is a trapezoid; each is cut along the columns and the cell's diagonal.
// B1734: coverSteps() is the same with pauses between the bands, for the tile build (sea.js): a lake with a long
// shore takes tens of milliseconds.
export const cover=(rings,box,cuts,cell)=>finish(coverSteps(rings,box,cuts,cell))
export function* coverSteps(rings,box,cuts=[],cell=6.25){
  const [x0,z0,x1,z1]=box,edges=[]
  const add=(ax,az,bx,bz,cut)=>{
    if(az===bz)return
    // Clockwise or not, a cut counts +1 on one side and -1 on the other, so a sum of 0 is outside every cut.
    edges.push({ax,az,bx,bz,cut,w:Math.sign(bz-az),lo:Math.min(az,bz),hi:Math.max(az,bz)})
  }
  for(const r of rings)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)add(r[j],r[j+1],r[i],r[i+1],false)
  // Only the cuts that reach the pond, whole, so the count stays right.
  const xs=rings.flatMap(r=>r.filter((_,k)=>k%2===0)),zs=rings.flatMap(r=>r.filter((_,k)=>k%2===1))
  const [px0,px1,pz0,pz1]=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]
  for(const c of cuts){
    if(c.every(p=>p[0]<px0)||c.every(p=>p[0]>px1)||c.every(p=>p[1]<pz0)||c.every(p=>p[1]>pz1))continue
    const ring=signed(c)<0?c.slice().reverse():c
    for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length];add(p[0],p[1],q[0],q[1],true)}
  }
  const ponds=edges.filter(e=>!e.cut)
  if(!ponds.length)return []
  const top=Math.max(z0,Math.min(...ponds.map(e=>e.lo))),bottom=Math.min(z1,Math.max(...ponds.map(e=>e.hi)))
  const out=[],at=(e,z)=>e.ax+(e.bx-e.ax)*(z-e.az)/(e.bz-e.az)
  for(let row=Math.floor(top/cell);row*cell<bottom;row++){
    const za=Math.max(z0,row*cell),zb=Math.min(z1,(row+1)*cell)
    if(zb-za<1e-9)continue
    const live=edges.filter(e=>e.lo<zb&&e.hi>za)
    if(!live.some(e=>!e.cut))continue
    const stops=[...new Set([za,zb,...live.flatMap(e=>[e.az,e.bz]).filter(z=>z>za&&z<zb)])].sort((a,b)=>a-b)
    const bands=[]
    for(let k=1;k<stops.length;k++){if(late())yield;split(live,stops[k-1],stops[k],bands,at,0)}
    if(late())yield
    // Per column: its pieces, and how deep the bands cover it wall to wall.
    const c0=Math.floor(x0/cell),c1=Math.ceil(x1/cell),cols=new Map()
    for(const [a,b,spans] of bands)for(const [l,r] of spans){
      const la=at(l,a),lb=at(l,b),ra=at(r,a),rb=at(r,b)
      const from=Math.max(c0,Math.floor(Math.min(la,lb)/cell)),to=Math.min(c1-1,Math.floor((Math.max(ra,rb)-1e-9)/cell))
      for(let col=from;col<=to;col++){
        const u0=Math.max(x0,col*cell),u1=Math.min(x1,(col+1)*cell)
        let c=cols.get(col)
        if(!c)cols.set(col,c={depth:0,polys:[]})
        if(Math.max(la,lb)<=u0+1e-9&&Math.min(ra,rb)>=u1-1e-9){c.depth+=b-a;c.polys.push([[u0,a],[u1,a],[u1,b],[u0,b]]);continue}
        const poly=clip(clip([[la,a],[ra,a],[rb,b],[lb,b]],p=>p[0]-u0),p=>u1-p[0])
        if(poly.length>2)c.polys.push(poly)
      }
    }
    for(const [col,{depth,polys}] of cols){
      if(late())yield
      const u0=col*cell,u1=u0+cell
      // Under water from wall to wall and edge to edge: the whole cell, as the ground mesh has it.
      if(depth>=cell-1e-9&&u0>=x0&&u1<=x1){out.push([[u0,za],[u1,za],[u0,zb],col,row,false],[[u1,za],[u1,zb],[u0,zb],col,row,true]);continue}
      const d=(col+row+1)*cell // the cell's diagonal x+z=d
      for(const poly of polys)for(const upper of [false,true]){
        const half=clip(poly,upper?p=>p[0]+p[1]-d:p=>d-p[0]-p[1])
        for(let k=2;k<half.length;k++){
          const tri=[half[0],half[k-1],half[k]]
          if(Math.abs((tri[1][0]-tri[0][0])*(tri[2][1]-tri[0][1])-(tri[2][0]-tri[0][0])*(tri[1][1]-tri[0][1]))>1e-9)out.push([...tri,col,row,upper])
        }
      }
    }
  }
  return out
}
// Band a..b of the live edges, split where two of them cross, into [a,b,[[left,right],...]]: the spans under water.
function split(live,a,b,bands,at,depth){
  const m=(a+b)/2,list=live.filter(e=>e.lo<m&&e.hi>m).sort((p,q)=>at(p,m)-at(q,m))
  if(depth<12)for(let k=1;k<list.length;k++){
    const p=list[k-1],q=list[k],da=at(q,a)-at(p,a),db=at(q,b)-at(p,b)
    if(da<-1e-7||db<-1e-7){
      // They cross: where the gap between them closes.
      const [s,t]=da<-1e-7?[a,m]:[m,b],gs=at(q,s)-at(p,s),gt=at(q,t)-at(p,t),z=s+(t-s)*gs/(gs-gt)
      if(z>a+1e-7&&z<b-1e-7){split(live,a,z,bands,at,depth+1);split(live,z,b,bands,at,depth+1);return}
    }
  }
  const spans=[]
  let odd=false,wind=0
  for(let k=0;k<list.length-1;k++){
    const e=list[k]
    if(e.cut)wind+=e.w;else odd=!odd
    if(odd&&!wind)spans.push([e,list[k+1]])
  }
  if(spans.length)bands.push([a,b,spans])
}
const signed=r=>r.reduce((s,[x,z],i)=>{const [u,v]=r[(i+1)%r.length];return s+x*v-u*z},0)/2
// Sutherland-Hodgman against one half plane, keep where side(p)>=0.
function clip(poly,side){
  if(poly.length<3)return []
  const out=[]
  let prev=poly.at(-1),d=side(prev)
  for(const p of poly){
    const e=side(p)
    if(d*e<0){const f=d/(d-e);out.push([prev[0]+(p[0]-prev[0])*f,prev[1]+(p[1]-prev[1])*f])}
    if(e>=0)out.push(p)
    prev=p;d=e
  }
  return out.filter((p,k)=>{const q=out[(k+1)%out.length];return out.length<2||Math.abs(p[0]-q[0])>1e-9||Math.abs(p[1]-q[1])>1e-9})
}

// What a road keeps dry beside its carriageway: a pavement on a wide paved street, else a shoulder.
export const shoulder=w=>w.width>=6?2.2:.5
// The cuts the ways over a pond make in it, as convex rings: each piece of a way and a joint at each bend, its width
// plus the shoulder. Bridges and tunnels make none (the water passes under a bridge, over a tunnel), and `skip(w)`
// leaves out others (a way riding a measured deck). Only the ways near box [x0,z0,x1,z1].
export function cuts(ways,box,skip=()=>false){
  const out=[],[x0,z0,x1,z1]=box
  const joint=(x,z,r)=>out.push(Array.from({length:8},(_,k)=>[x+r*Math.cos((k+.5)*Math.PI/4),z+r*Math.sin((k+.5)*Math.PI/4)]))
  for(const w of ways||[]){
    if(w.bridge||w.passage||!w.line||w.line.length<2||skip(w))continue
    const r=w.width/2+shoulder(w)
    for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i]
      if(Math.max(ax,bx)<x0-r||Math.min(ax,bx)>x1+r||Math.max(az,bz)<z0-r||Math.min(az,bz)>z1+r)continue
      // Each piece with an octagon at both its ends, so a bend or a way's end leaves no wedge of water on the road.
      piece(w.line[i-1],w.line[i],r,out);joint(ax,az,r);joint(bx,bz,r)
    }
  }
  return out
}
function piece([ax,az],[bx,bz],r,out){
  const l=Math.hypot(bx-ax,bz-az)
  if(l<.01)return
  const nx=-(bz-az)/l*r,nz=(bx-ax)/l*r
  out.push([[ax+nx,az+nz],[bx+nx,bz+nz],[bx-nx,bz-nz],[ax-nx,az-nz]])
}

// How far an OSM bridge rises over water: its deck runs level from end to end (`base(s)`, s metres along), so over
// water the elevation model leaves it at the water line. Wherever it crosses water (wet(x,z)) its deck must stand
// `clearance` over the water at ground(x,z)+rise; the lift is the most that takes, at most maxLift, eased in over
// `ramp` metres from each end (the water usually reaches almost to the ends: the 18.75 m elevation model has no
// banks), so a humped bridge. Where the ramp is still too low the water is cut (bridgeCuts). Samples every metre.
// B1892: foot: a footbridge, whose hump is never steeper than one walks over: on a short one over a ditch it is as low as
// that takes, eased in from each end to the middle.
export const steepest=.36
// B1906: isWet may say 2: no mapped water, but the drawn sheet of a lake stands over the ground there (flooded()): it
// counts only where the deck is too low for it.
export const flooded=(level,ground)=>level!==null&&level>ground+.02
export function bridgeLift(line,base,ground,isWet,foot=false){
  const cum=[0]
  for(let i=1;i<line.length;i++)cum.push(cum[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  const length=cum.at(-1)
  let need=0,over=false
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],l=cum[i]-cum[i-1],n=Math.max(1,Math.ceil(l))
    for(let k=0;k<=n;k++){
      const f=k/n,x=ax+(bx-ax)*f,z=az+(bz-az)*f
      const is=isWet(x,z)
      if(!is)continue
      const more=ground(x,z)+rise+clearOf(foot)-base(cum[i-1]+l*f,i,f)
      if(is===2&&more<=0)continue
      over=true
      need=Math.max(need,more)
    }
  }
  const lift=Math.min(maxLift,foot?steepest*length/3:Infinity,Math.max(0,need))
  return {over,lift,length,cum,ramp:rampOf(length,lift,foot)}
}
export const rampOf=(length,lift,foot=false)=>foot?Math.min(length/2,Math.max(2,lift*1.5/steepest)):Math.min(length/3,Math.max(2,lift*3))
// The lift at s metres along: eased in and out (smoothstep) over the ramp at each end.
export function liftAt({lift,length,ramp},s){
  if(!lift||!ramp)return 0
  const e=v=>{const t=Math.min(1,Math.max(0,v/ramp));return t*t*(3-2*t)}
  return lift*Math.min(e(s),e(length-s))
}
