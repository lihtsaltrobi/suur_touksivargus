// B959, B1443: where the cars of a car park stand. Pure geometry for tools/pack-parking.mjs, in metres of the game's
// map. A bay is {x,z,a}: its middle and the way the nose of the car in it points, forward being (-sin a, -cos a).
export const deep=5,wide=2.6,long=6,body=[2.1,4.8]
const hyp=Math.hypot
export function within(ring,x,z){
  let on=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)on=!on}
  return on
}
export function away(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,f=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,hyp(x-a-dx*f,z-b-dz*f))
  }
  return best
}
export const closed=r=>r[0][0]===r.at(-1)[0]&&r[0][1]===r.at(-1)[1]?r:[...r,r[0]]
export const area=r=>Math.abs(closed(r).reduce((s,p,k,l)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2)
// Points round the edge of a car's place, w by l metres, and its middle line.
export function outline({x,z,a},[w,l]=body){
  const c=Math.cos(a),s=Math.sin(a),out=[]
  for(const u of [-.5,0,.5])for(const v of [-.5,-.25,0,.25,.5])out.push([x+c*u*w+s*v*l,z-s*u*w+c*v*l])
  return out
}
const corners=q=>{const p=outline(q);return [p[0],p[4],p[14],p[10]]}
// Whether two places lie over each other, by the separating axes of the two rectangles.
export function clash(p,q){
  if(hyp(p.x-q.x,p.z-q.z)>5.3)return false
  const A=corners(p),B=corners(q)
  for(const a of [p.a,p.a+Math.PI/2,q.a,q.a+Math.PI/2]){
    const c=Math.cos(a),s=Math.sin(a),f=([x,z])=>x*c-z*s,m=A.map(f),n=B.map(f)
    if(Math.max(...m)<=Math.min(...n)+.02||Math.max(...n)<=Math.min(...m)+.02)return false
  }
  return true
}
// The direction most of a ring's edge runs in, 0 to 90 degrees, as the angle of (dx,dz).
export function grain(ring){
  const r=closed(ring),edges=r.slice(1).map((p,i)=>[hyp(p[0]-r[i][0],p[1]-r[i][1]),Math.atan2(p[1]-r[i][1],p[0]-r[i][0])]),q=Math.PI/2
  let best=0,found=0
  for(const [,t] of edges){
    const s=edges.reduce((sum,[len,u])=>{const d=Math.abs(((u-t)%q+q*1.5)%q-q/2);return d<.12?sum+len:sum},0)
    if(s>best+.01){best=s;found=t}
  }
  return found
}
// What a car must stay clear of: ways [{line,width}] with room beside them, houses as rings, other bays.
export function free(q,{ways=[],houses=[],taken=[],room=.3,yard=.6}){
  const pts=outline(q)
  if(ways.some(w=>hyp(w.box[0]-q.x,w.box[1]-q.z)<w.box[2]+9&&pts.some(([x,z])=>away(w.line,x,z)<w.width/2+(w.width<3?.15:room))))return false
  if(houses.some(h=>hyp(h.box[0]-q.x,h.box[1]-q.z)<h.box[2]+5&&(within(h.ring,q.x,q.z)||pts.some(([x,z])=>within(h.ring,x,z)||away(h.ring,x,z)<yard))))return false
  return !taken.some(t=>clash(q,t))
}
export const box=line=>{const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;return [x,z,hyp(Math.max(...xs)-x,Math.max(...zs)-z)]}
const inLot=(rings,q)=>{const pts=outline(q,[1.9,4.4]);return pts.every(([x,z])=>within(rings[0],x,z)&&!rings.slice(1).some(h=>within(h,x,z)))}
// Cars side by side across both sides of the lanes that run through the lot.
function alongside(rings,lanes,block){
  const out=[]
  for(const {line,width} of lanes)for(let i=1;i<line.length;i++){
    const [x0,z0]=line[i-1],[x1,z1]=line[i],len=hyp(x1-x0,z1-z0);if(len<wide)continue
    const tx=(x1-x0)/len,tz=(z1-z0)/len,off=width/2+.35+deep/2
    for(const side of [-1,1])for(let s=wide/2+.2;s<len;s+=wide){
      // The nose points away from the lane.
      const nx=-tz*side,nz=tx*side,q={x:x0+tx*s+nx*off,z:z0+tz*s+nz*off,a:Math.atan2(-nx,-nz)}
      if(inLot(rings,q)&&free(q,{...block,taken:[...block.taken,...out]}))out.push(q)
    }
  }
  return out
}
// Rows on both sides of lanes six metres wide, laid over the whole lot in one direction t.
function field(rings,t,block){
  const c=Math.cos(t),s=Math.sin(t),us=rings[0].map(([x,z])=>x*c+z*s),vs=rings[0].map(([x,z])=>z*c-x*s)
  const [u0,u1,v0,v1]=[Math.min(...us),Math.max(...us),Math.min(...vs),Math.max(...vs)]
  let best=[]
  for(let shift=-13.5;shift<=3;shift+=1.5){
    const out=[]
    for(let m=0,v;(v=v0+.2+shift+16*m)<v1;m++)for(const [dv,nose] of [[2.5,-1],[13.5,1]]){
      if(v+dv<v0+2||v+dv>v1-2)continue
      for(let u=u0+wide/2+.1;u<u1-1;u+=wide){
        const V=v+dv,q={x:u*c-V*s,z:u*s+V*c,a:Math.atan2(s*nose,-c*nose)}
        if(inLot(rings,q)&&free(q,block))out.push(q)
      }
    }
    if(out.length>best.length)best=out
  }
  return best
}
// A narrow strip: one row, across it where it is deep enough, nose to tail where it is not.
function strip(rings,t,block,broad){
  const c=Math.cos(t),s=Math.sin(t),us=rings[0].map(([x,z])=>x*c+z*s),u0=Math.min(...us),u1=Math.max(...us)
  const across=broad>=4.2,step=across?wide:long,out=[]
  for(let u=u0+step/2+.1;u<u1-step/2+.4;u+=step){
    // The middle of the strip where this place is.
    const hits=[],r=closed(rings[0]);for(let i=1;i<r.length;i++){
      const a=r[i-1],b=r[i],ua=a[0]*c+a[1]*s,ub=b[0]*c+b[1]*s
      if((ua>u)!==(ub>u)){const f=(u-ua)/(ub-ua);hits.push((a[1]+(b[1]-a[1])*f)*c-(a[0]+(b[0]-a[0])*f)*s)}
    }
    if(hits.length<2)continue
    const v=(Math.min(...hits)+Math.max(...hits))/2,q={x:u*c-v*s,z:u*s+v*c,a:across?Math.atan2(s,-c):Math.atan2(-c,-s)}
    if(free(q,block))out.push(q)
  }
  return out
}
// The places in a mapped parking_space polygon: one, or a row when it stands for several.
export function spaces(ring){
  const t=grain(ring),c=Math.cos(t),s=Math.sin(t),us=ring.map(([x,z])=>x*c+z*s),vs=ring.map(([x,z])=>z*c-x*s)
  let [u0,u1,v0,v1]=[Math.min(...us),Math.max(...us),Math.min(...vs),Math.max(...vs)],turn=t
  const out=[],U=u1-u0,V=v1-v0,at=(u,v,a)=>out.push({x:u*c-v*s,z:u*s+v*c,a}),flatU=Math.atan2(-c,-s),flatV=Math.atan2(s,-c)
  if(Math.min(U,V)<1.7||area(ring)<7||area(ring)/(U*V)<.6)return out
  const [L,W]=U>V?[U,V]:[V,U],along=(d,b,a)=>U>V?at(u0+d,v0+b,a):at(u0+b,v0+d,a),end=U>V?flatU:flatV,side=U>V?flatV:flatU
  if(L<8)along(L/2,W/2,W<3.6?end:side)
  else if(W<3.8){const n=Math.max(1,Math.floor(L/5.6));for(let k=0;k<n;k++)along((k+.5)*L/n,W/2,end)}
  else if(W<8){const n=Math.floor(L/2.45);for(let k=0;k<n;k++)along((k+.5)*L/n,W/2,side)}
  return out
}
// How many metres a lot is across, on average, along its grain.
export function breadth(ring){
  const t=grain(ring),c=Math.cos(t),s=Math.sin(t),us=ring.map(([x,z])=>x*c+z*s),vs=ring.map(([x,z])=>z*c-x*s)
  const U=Math.max(...us)-Math.min(...us),V=Math.max(...vs)-Math.min(...vs),A=area(ring)
  return U>V?{t,broad:A/U,length:U}:{t:t+Math.PI/2,broad:A/V,length:V}
}
// All places of one lot. block: what free() needs, its ways those around the lot; lanes: the ones that run through it.
export function layout(rings,block,mapped=[]){
  const set=mapped.filter((q,i)=>free(q,{...block,room:0,yard:0,taken:mapped.slice(0,i)}))
  // Often only the places for the disabled or for charging are mapped: then the rest of the lot is laid out round
  // them, with room left in front of and behind each.
  if(set.length&&area(rings[0])<set.length*70)return set
  const taken=set.flatMap(q=>[0,-4.7,4.7].map(d=>({x:q.x-Math.sin(q.a)*d,z:q.z-Math.cos(q.a)*d,a:q.a})))
  return [...set,...whole(rings,{...block,taken})]
}
function whole(rings,block){
  const {t,broad}=breadth(rings[0])
  if(broad<8)return strip(rings,t,block,broad)
  const lanes=block.ways.filter(w=>w.width>=3&&w.width<5&&w.line.some((p,i)=>i&&[.2,.5,.8].some(f=>within(rings[0],w.line[i-1][0]+(p[0]-w.line[i-1][0])*f,w.line[i-1][1]+(p[1]-w.line[i-1][1])*f))))
  const byLanes=lanes.length?alongside(rings,lanes,block):[],one=field(rings,t,block),two=field(rings,t+Math.PI/2,block),open=two.length>one.length*1.15?two:one
  return byLanes.length*1.35>=open.length?byLanes:open
}
// Places that follow each other evenly become one row: [x,z,tenths of a degree,count,pitch in cm,1 when nose to tail].
export function rows(bays){
  const left=new Set(bays),out=[],cell=new Map(),key=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4)
  for(const q of bays){const k=key(q.x,q.z);cell.has(k)?cell.get(k).push(q):cell.set(k,[q])}
  const near=(x,z,r)=>{let best=null,d=r;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of cell.get(key(x+i*4,z+j*4))||[])if(left.has(q)){const e=hyp(q.x-x,q.z-z);if(e<d){d=e;best=q}}return best}
  const turn=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
  for(const q of bays){
    if(!left.has(q))continue
    left.delete(q)
    let best=[q],pitch=0,tail=0
    for(const [kind,span,[ux,uz]] of [[0,[2.2,3.3],[Math.cos(q.a),-Math.sin(q.a)]],[1,[5,7],[-Math.sin(q.a),-Math.cos(q.a)]]]){
      const run=[q];let step=0
      for(const way of [1,-1])for(;;){
        const last=way>0?run.at(-1):run[0],d=step||(span[0]+span[1])/2,next=near(last.x+ux*d*way,last.z+uz*d*way,step?.16:(span[1]-span[0])/2)
        if(!next||turn(next.a,q.a)>.03||run.includes(next))break
        const along=((next.x-last.x)*ux+(next.z-last.z)*uz)*way,off=Math.abs((next.x-last.x)*uz-(next.z-last.z)*ux)
        if(off>.14||along<span[0]||along>span[1])break
        step||=along;way>0?run.push(next):run.unshift(next)
      }
      if(run.length>best.length){best=run;tail=kind;pitch=hyp(run.at(-1).x-run[0].x,run.at(-1).z-run[0].z)/(run.length-1)}
    }
    for(const b of best)left.delete(b)
    const deg=((Math.round(q.a*1800/Math.PI)%3600)+3600)%3600
    out.push([best[0].x,best[0].z,deg,best.length,Math.round(pitch*100),tail])
  }
  return out
}
