// B1617: the blank end walls of long blocks. A block of flats or a plain stone house on a long, narrow plan often has
// no windows on its short ends; facades.js draws such an end in the wall's own plaster, and ad-sites-rules.js may paint
// a big advert on it. Which ends are blank follows from the plan alone (and a hash of the wall's middle), so the wall
// and the advert agree on every client. Pure, no imports.

// height: the least height of the house; short: the end's length in metres; ratio: how far the house runs on behind
// the end, in its lengths; share: the share of fitting ends left blank; band: the plain strip of the facade texture (facades.js) above
// the windows, as v from the top of a strip, that a blank end stretches over the whole wall.
export const GABLE={height:9,short:[6,22],ratio:1.5,share:.7,band:[.082,.104]}
// The Old Town (facades.js architecture): its gables keep their look and carry no adverts.
export const oldTown=(x,z)=>Math.hypot((x-640)*1.3,z+90)<535
// The looks that may have a blank end: the general styles of plain plaster, brick and block walls and the warehouse
// (facades.js architecture), and the block and stone house types (housing-rules.js). Not wood, glass, churches,
// the Old Town's or a new building's cladding.
const styles=new Set([0,1,2,3,5,12,13]),types=new Set(['khrushchovka','panel9','functionalist','kortermaja','paneelmaja'])
function mix(x,z){
  let h=Math.imul(Math.round(x*10)|0,0x27d4eb2d)^Math.imul(Math.round(z*10)|0,0x165667b1)
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35)
  return ((h^(h>>>16))>>>0)/4294967296
}
// Whether x, z lies inside the outline (even-odd).
function within(all,x,z){
  let inn=false
  for(let i=0,j=all.length-1;i<all.length;j=i++){
    const [xi,zi]=all[i],[xj,zj]=all[j]
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)inn=!inn
  }
  return inn
}
// How far a ray from x, z along dx, dz runs before it leaves the outline.
function depth(all,x,z,dx,dz){
  let best=Infinity
  for(let i=0;i<all.length;i++){
    const [ax,az]=all[i],[bx,bz]=all[(i+1)%all.length],ex=bx-ax,ez=bz-az,den=dx*ez-dz*ex
    if(Math.abs(den)<1e-9)continue
    const t=((ax-x)*ez-(az-z)*ex)/den,u=((ax-x)*dz-(az-z)*dx)/den
    if(t>.05&&u>=0&&u<=1)best=Math.min(best,t)
  }
  return best
}
// The blank ends of a plan: {edges, walls}. An end is a wall 6 to 22 m long with square, outward corners at both
// ends and the house running on behind it at least ratio times its length: the end of a block or of a wing of one,
// also where the long sides step in and out (not the inner end of a courtyard). edges: indices into the outline
// without its closing point (an end may be several edges where the outline has a point along it), for facades.js to
// draw; walls: each end from corner to corner as [a, b], for its advert. line: [[x,z]…], closed or not; h: the
// house's height; look: {style} (the general look) or {type} (a housing type).
const none={edges:[],walls:[]}
export function blankPlan(line,h,look){
  if(!look||!(h>=GABLE.height))return none
  if(look.type?!types.has(look.type):!styles.has(look.style))return none
  const all=line.length>1&&line[0][0]===line.at(-1)[0]&&line[0][1]===line.at(-1)[1]?line.slice(0,-1):line,n=all.length
  if(n<4||oldTown(all[0][0],all[0][1]))return none
  // The corners: where the outline turns more than about 8 degrees; the walls run from corner to corner.
  const corners=all.map((p,i)=>{
    const a=all[(i+n-1)%n],b=all[(i+1)%n],ux=p[0]-a[0],uz=p[1]-a[1],vx=b[0]-p[0],vz=b[1]-p[1]
    return Math.abs(ux*vz-uz*vx)>.14*Math.hypot(ux,uz)*Math.hypot(vx,vz)?i:-1
  }).filter(i=>i>=0)
  const m=corners.length
  if(m<4)return none
  const walls=corners.map((from,k)=>{
    const to=corners[(k+1)%m],a=all[from],b=all[to],len=Math.hypot(b[0]-a[0],b[1]-a[1])
    return {from,to,a,b,len,dx:(b[0]-a[0])/len,dz:(b[1]-a[1])/len}
  })
  // Which way the outline turns round the house: an end's two corners turn that way.
  const turn=Math.sign(all.reduce((a,p,i)=>a+p[0]*all[(i+1)%n][1]-all[(i+1)%n][0]*p[1],0)),cross=(u,v)=>u.dx*v.dz-u.dz*v.dx
  const edges=[],out=[]
  walls.forEach((w,k)=>{
    const prev=walls[(k+m-1)%m],next=walls[(k+1)%m]
    if(w.len<GABLE.short[0]||w.len>GABLE.short[1])return
    if(Math.abs(w.dx*prev.dx+w.dz*prev.dz)>.3||Math.abs(w.dx*next.dx+w.dz*next.dz)>.3)return
    if(Math.sign(cross(prev,w))!==turn||Math.sign(cross(w,next))!==turn)return
    // Into the house from the middle of the end: it runs on at least ratio times the end's length.
    const mx=(w.a[0]+w.b[0])/2,mz=(w.a[1]+w.b[1])/2
    let ix=-w.dz,iz=w.dx
    if(!within(all,mx+ix*.3,mz+iz*.3)){ix=-ix;iz=-iz}
    if(!within(all,mx+ix*.3,mz+iz*.3)||depth(all,mx,mz,ix,iz)<w.len*GABLE.ratio)return
    if(mix(mx,mz)>=GABLE.share)return
    for(let i=w.from;i!==w.to;i=(i+1)%n)edges.push(i)
    out.push([w.a,w.b])
  })
  return {edges,walls:out}
}
export const blankEnds=(line,h,look)=>blankPlan(line,h,look).edges
