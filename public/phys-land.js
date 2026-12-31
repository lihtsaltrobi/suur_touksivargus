// phys-land.js: the ground, the bridges, the houses and the posts round a moving thing, as the physics (phys.js) needs them. Built in small
// pieces, each when something comes near it, and gone with the world. Pure: the town's height, the solids and how slippery it is come from the caller.
import {kinds} from './phys.js'

export const land={cell:.3,side:8,step:.6,layers:3,deep:.5,rough:1}
const piece=land.cell*land.side,HOLE=-9999

// height(x,z,y): the floor at or under y there (town.height). walls: solids of shapes.js. rubAt(x,z): how much the ground holds, 1 for dry stone.
// Answers {round(x,z,r): builds what is missing within r metres of a point, a piece a step; pieces, layers and walls: how many there are}.
// cache: a Map that keeps the heights of pieces for the next world at the same place.
export function landOf(world,{height,walls=[],rubAt=null,cache=null}){
  const made=new Set(),stands=new Set(),n=land.side+1
  const out={pieces:0,layers:0,walls:0,round}
  // One layer of a piece: the floors at or under `under` (a number, or for each point). What is no part of it is a hole.
  function layer(x0,z0,under){
    const h=new Float64Array(n*n)
    for(let r=0;r<n;r++)for(let c=0;c<n;c++){const i=r*n+c,y=typeof under==='number'?under:under[i];h[i]=y===HOLE?HOLE:height(x0+c*land.cell,z0+r*land.cell,y);if(!Number.isFinite(h[i]))h[i]=HOLE}
    return h
  }
  // Whether another floor lies under this one: at the corners and in the middle, or where it has a step.
  function covers(h,x0,z0){
    for(const i of [0,n-1,(n*n-1)/2,n*n-n,n*n-1])if(h[i]!==HOLE&&height(x0+i%n*land.cell,z0+(i/n|0)*land.cell,h[i]-land.step)<h[i]-land.step)return true
    for(let i=0;i<n*n;i++)if(i%n&&Math.abs(h[i]-h[i-1])>land.step||i>=n&&Math.abs(h[i]-h[i-n])>land.step)return true
    return false
  }
  function ground(x0,z0,key){
    const kept=cache?.get(key)
    if(kept){for(const [h,rub] of kept){world.ground(x0,z0,land.cell,land.side,land.side,h,rub);out.layers++}return}
    const all=[],lay=(h,rub)=>{world.ground(x0,z0,land.cell,land.side,land.side,h,rub);out.layers++;all.push([h,rub])}
    cache?.set(key,all)
    const rub=rubAt?land.rough*rubAt(x0+piece/2,z0+piece/2):land.rough
    let h=layer(x0,z0,1e6)
    for(let k=0;k<land.layers;k++){
      if(k===land.layers-1||!covers(h,x0,z0)){lay(h,rub);return}
      // The upper floor alone, with holes where there is but one; under it all of the lower one.
      const low=layer(x0,z0,h.map(y=>y===HOLE?HOLE:y-land.step)),top=h.map((y,i)=>low[i]<y-land.step*.99?y:HOLE)
      // Where a bridge meets its street both layers go on one point further: a cell with a hole at its corner is none, and there would be a crack.
      const over=top.map((y,i)=>{
        if(y!==HOLE)return y
        const c=i%n,r=i/n|0
        for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){const C=c+u,R=r+v,j=R*n+C;if(C>=0&&R>=0&&C<n&&R<n&&top[j]!==HOLE&&Math.abs(h[j]-h[i])<.35)return h[i]}
        return HOLE
      })
      if(top.some(y=>y!==HOLE))lay(over,rub)
      for(let i=0;i<n*n;i++)if(top[i]===HOLE)low[i]=h[i]
      h=low
    }
  }
  // A house of lines: a thin wall along each piece of its outline, inside it, but not across a passage.
  function edge(b,line,i,x0,x1,z0,z1){
    const [ax,az]=line[i-1],[bx,bz]=line[i]
    if(Math.max(ax,bx)<x0||Math.min(ax,bx)>x1||Math.max(az,bz)<z0||Math.min(az,bz)>z1)return
    const key=line[i];if(stands.has(key))return;stands.add(key)
    const len=Math.hypot(bx-ax,bz-az);if(len<.02)return
    const dx=(bx-ax)/len,dz=(bz-az)/len,base=b.base??-50,q=[0,Math.sin(Math.atan2(-dz,dx)/2),0,Math.cos(Math.atan2(-dz,dx)/2)]
    // Which side is the house's own: the thickness goes in there.
    const mx=(ax+bx)/2,mz=(az+bz)/2,s=odd(line,mx-dz*.05,mz+dx*.05)===(line===b.line)?1:-1,t=.12
    const put=(from,to)=>{if(to-from<.05)return;const m=(from+to)/2;world.stand([kinds.box,(to-from)/2,(b.h-base)/2,t],[ax+dx*m-dz*t*s,(b.h+base)/2,az+dz*m+dx*t*s],q,.35);out.walls++}
    let from=0
    for(const [u,v] of open(b,ax,az,dx,dz,len)){put(from,u);from=Math.max(from,v)}
    put(from,len)
  }
  function box(b){
    if(stands.has(b))return;stands.add(b)
    const base=b.base??-50,a=(b.a||0)/2,round=b.w<.7&&b.d<.7
    if(b.h-base<=.02)return
    world.stand(round?[kinds.cylinder,(b.h-base)/2,Math.max(b.w,b.d)/2]:[kinds.box,b.w/2,(b.h-base)/2,b.d/2],[b.x,(b.h+base)/2,b.z],[0,Math.sin(a),0,Math.cos(a)],.35);out.walls++
  }
  function fences(x0,z0){
    const x1=x0+piece,z1=z0+piece
    for(let k=0;k<walls.length;k++){
      const b=walls[k]
      if(b.line){
        if(b.minX>x1||b.maxX<x0||b.minZ>z1||b.maxZ<z0)continue
        for(const line of b.holes?[b.line,...b.holes]:[b.line])for(let i=1;i<line.length;i++)edge(b,line,i,x0,x1,z0,z1)
      }else{const r=Math.hypot(b.w,b.d)/2;if(b.x+r>=x0&&b.x-r<=x1&&b.z+r>=z0&&b.z-r<=z1)box(b)}
    }
  }
  // One piece a step, so that no picture builds several.
  function* round(x,z,r=land.deep){
    for(let i=Math.floor((x-r)/piece);i<=Math.floor((x+r)/piece);i++)for(let j=Math.floor((z-r)/piece);j<=Math.floor((z+r)/piece);j++){
      const key=i+','+j;if(made.has(key))continue
      made.add(key);ground(i*piece,j*piece,key);fences(i*piece,j*piece);out.pieces++;yield
    }
  }
  return out
}
// Whether x,z is within a ring.
function odd(line,x,z){
  let is=false
  for(let i=1;i<line.length;i++){const [ax,az]=line[i-1],[bx,bz]=line[i];if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)is=!is}
  return is
}
// The stretches [from,to] of a wall that its house's passages leave open, in order.
function open(b,ax,az,dx,dz,len){
  const list=[]
  for(const g of b.gaps||[])for(let i=1;i<g.line.length;i++){
    // Where this piece of the passage, half metres to each side, crosses the wall.
    const [px,pz]=g.line[i-1],[qx,qz]=g.line[i],u=(px-ax)*dx+(pz-az)*dz,v=(qx-ax)*dx+(qz-az)*dz,f=-(px-ax)*dz+(pz-az)*dx,e=-(qx-ax)*dz+(qz-az)*dx
    if(f*e>0&&Math.min(Math.abs(f),Math.abs(e))>.3)continue
    const k=Math.abs(f-e)<1e-6?0:f/(f-e),at=u+(v-u)*Math.max(0,Math.min(1,k)),wide=g.half*Math.hypot(v-u,e-f)/Math.max(.2,Math.abs(e-f))
    if(at+wide>0&&at-wide<len)list.push([Math.max(0,at-wide),Math.min(len,at+wide)])
  }
  return list.sort((p,q)=>p[0]-q[0])
}
