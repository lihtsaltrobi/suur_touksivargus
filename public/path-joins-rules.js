// B1745: how footpaths meet. Each path was laid to its last point with a square end, so a light path ended in a square
// patch on top of a brown one, and the corners of a wide one stuck out over the grass beside a narrow one.
//
// pathJoins(ways,rank) gives for each path that ends at another one how its end is cut: Map way -> {total, start, end},
// an end {extend, planes, near, within}: it is laid `extend` metres on past its last point and cut by the planes [a,b,c], where
// a x + b z + c >= 0 stays, in its last `within` metres. At a node two paths go on (one that passes through, else the straightest two), the others
// stop there: one that is paved or a good deal wider (PATH.more) reaches across to the far edge, a lower one lies under them up to their middle, where
// streets.js lay() cuts it along their edge (near: the planes at that edge). Of two that go on in each other the wider one narrows to the other.
// rank(way): the paved and the wider path lies over the other (streets.js). Pure, for streets.js, the tool and tests.
export const PATH={most:3,look:1.5,flat:.2,over:.1,taper:1.5,more:.7,slant:.6}
export const isPath=w=>w?.width<=PATH.most&&!w.passage&&w.line?.length>1
const key=p=>p[0].toFixed(1)+','+p[1].toFixed(1)
// The way's direction out of point k (step +1 or -1), taken over PATH.look metres.
function heading(line,k,step){
  const [x,z]=line[k]
  let u=0,v=0,l=0
  for(let i=k+step;i>=0&&i<line.length&&l<PATH.look;i+=step){u=line[i][0]-x;v=line[i][1]-z;l=Math.hypot(u,v)}
  return l>.05?[u/l,v/l]:null
}
export function pathJoins(ways,rank=w=>w.width){
  const at=new Map(),out=new Map()
  for(const w of ways)if(isPath(w))for(const p of [w.line[0],w.line.at(-1)])at.set(key(p),[])
  if(!at.size)return out
  const roads=new Set()
  for(const w of ways){
    if(!(w?.line?.length>1))continue
    const path=isPath(w),last=w.line.length-1
    for(let k=0;k<=last;k++){
      const list=at.get(key(w.line[k]))
      if(!list)continue
      if(!path){if(!w.passage)roads.add(list);continue}
      const end=k===0||k===last
      for(const step of [1,-1]){const d=heading(w.line,k,step);if(d)list.push({w,d,end,start:k===0,p:w.line[k],mate:k*2+(end?step:0)})}
    }
  }
  for(const arms of at.values()){
    // Under a street's asphalt nothing shows.
    if(arms.length<2||roads.has(arms))continue
    let pair=null,best=-Infinity
    for(let i=0;i<arms.length;i++)for(let j=i+1;j<arms.length;j++){
      const a=arms[i],b=arms[j],through=a.w===b.w&&!a.end&&!b.end&&a.mate===b.mate
      const s=through?1000+rank(a.w):-(a.d[0]*b.d[0]+a.d[1]*b.d[1])
      if(s>best){best=s;pair=[a,b]}
    }
    const [A,B]=pair
    if(A.end&&B.end&&A.w!==B.w&&A.w.width!==B.w.width)taper(A.w.width>B.w.width?A:B,Math.min(A.w.width,B.w.width)/2)
    let tx=A.d[0]-B.d[0],tz=A.d[1]-B.d[1]
    const tl=Math.hypot(tx,tz) // 2 where the two run on straight
    if(tl<.1)continue // both out the same way
    tx/=tl;tz/=tl
    const theirs=Math.max(rank(A.w),rank(B.w))
    for(const P of arms)if(P.end&&P!==A&&P!==B){
      const half=P.w.width/2,cross=P.d[0]*tz-P.d[1]*tx,sin=Math.abs(cross),cot=Math.abs(P.d[0]*tx+P.d[1]*tz)/Math.max(sin,PATH.flat)
      const mine=rank(P.w),wins=mine>theirs+PATH.more&&(sin>PATH.slant||tl<1.85),planes=[]
      // About as wide and on top of it, or at a sharp angle (across, it would lie as a long wedge on the other): only up to its near edge, where the other goes on straight.
      const near=Math.max(A.w.width,B.w.width)/2,back=!wins&&mine>=theirs&&tl>1.85?(PATH.over-near)*tl/2:0
      let reach=0
      for(const [d,h] of wins?[[A.d,A.w.width/2],[B.d,B.w.width/2]]:[[[tx,tz],back]]){
        const c=P.d[0]*d[1]-P.d[1]*d[0]
        if(Math.abs(c)<PATH.flat)continue
        // The line along the other path, h metres past its middle, seen from this one.
        const a=d[1]*Math.sign(c),b=-d[0]*Math.sign(c)
        planes.push([a,b,h-a*P.p[0]-b*P.p[1]]);reach=Math.max(reach,h,0)
      }
      if(planes.length)end(P,Math.min(2*P.w.width+reach,reach/Math.max(sin,PATH.flat)+half*cot),planes,wins?planes:planes.map(([a,b,c])=>[a,b,c-near-back]))
    }
  }
  function end(arm,extend,planes,near=planes,far=near===planes?0:PATH.most*2){
    let e=out.get(arm.w)
    if(!e)out.set(arm.w,e={total:arm.w.line.reduce((s,p,k,l)=>k?s+Math.hypot(p[0]-l[k-1][0],p[1]-l[k-1][1]):0,0),start:null,end:null})
    e[arm.start?'start':'end']={extend,planes,near,within:Math.max(extend,far)+arm.w.width/2+.5}
  }
  // The wider path's corners cut away to the other's width.
  function taper(arm,to){
    const half=arm.w.width/2,back=(half-to)*PATH.taper,l=Math.hypot(half-to,back),[dx,dz]=arm.d,[x,z]=arm.p
    end(arm,0,[1,-1].map(s=>{
      // Through `to` metres aside at the node and `half` aside `back` metres on.
      const nx=dz*s*-back/l+dx*(half-to)/l,nz=-dx*s*-back/l+dz*(half-to)/l
      return [nx,nz,-nx*(x+dz*s*to)-nz*(z-dx*s*to)]
    }),undefined,back)
  }
  return out
}
// What of a convex polygon lies on the kept side of the planes.
export function clipTo(poly,planes){
  for(const [a,b,c] of planes){
    const out=[]
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],d=a*p[0]+b*p[1]+c,e=a*q[0]+b*q[1]+c
      if(d>=0)out.push(p)
      if(d>=0!==e>=0){const f=d/(d-e);out.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}
    }
    poly=out
    if(poly.length<3)return []
  }
  return poly
}
