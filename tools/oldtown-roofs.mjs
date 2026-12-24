// B1963: clean roofs for the old town's houses. The national LoD2 data has the true heights, but its roofs are what a laser saw:
// a slope lies in dozens of slightly bent scraps, a dormer is a crooked wedge, a ridge wanders. Here each house keeps its plan
// and heights and gets a few whole planes instead:
//   planes()  the slopes that carry most of the roof, turned to run square to the house's own walls, a pair of them equally steep
//   split()   the plan cut by straight lines (a ridge, a hip, a valley where two planes meet, or a step along the walls) so that each
//             part lies under one plane; a cut must save more error than it costs, so scraps and dormers go
//   settle()  the slopes moved a little till those that nearly meet do (a cut's planes were judged over the whole house)
//   move()    a ridge, valley or hip that still has a low step is moved to the line where its two slopes cross
//   merged()  neighbours that came to lie in one plane joined
//   steps()   where two parts meet at different heights
//   shell()   the roofs of the parts and every upright wall between and round them: nothing overlaps, nothing is open
// Pure; tools/pack-oldtown.mjs and tools/tidy-oldtown.mjs use it. Lists are metres here, [x,z] in plan, y up.
import {ShapeUtils,Vector2} from '../public/vendor/three.module.min.js'

export const RULES={grid:.5,near:.35,cap:2.5,lie:.5,missed:.8,step:1.6,alike:.5,oblique:.5,reach:2.6,cut:9,wide:1.6,share:.012,ridge:.3,square:24,flat:6,steep:60,most:12,small:6}
const R=Math.PI/180
const area=l=>{let s=0;for(let i=0,j=l.length-1;i<l.length;j=i++)s+=l[j][0]*l[i][1]-l[i][0]*l[j][1];return s/2}
export const areaOf=loops=>loops.reduce((s,l)=>s+area(l),0)
export function inside(loops,x,z){
  let hit=false
  for(const l of loops)for(let i=0,j=l.length-1;i<l.length;j=i++)if((l[i][1]>z)!==(l[j][1]>z)&&x<(l[j][0]-l[i][0])*(z-l[i][1])/(l[j][1]-l[i][1])+l[i][0])hit=!hit
  return hit
}
// A plane as {a,b,c}: y = a·x + b·z + c.
export const at=(p,x,z)=>p.a*x+p.b*z+p.c

// The height of the packed triangles over a point.
export function surface(tris){
  const list=tris.map(([p,q,r])=>({p,q,r,d:(q[2]-r[2])*(p[0]-r[0])+(r[0]-q[0])*(p[2]-r[2]),x0:Math.min(p[0],q[0],r[0]),x1:Math.max(p[0],q[0],r[0]),z0:Math.min(p[2],q[2],r[2]),z1:Math.max(p[2],q[2],r[2])})).filter(t=>Math.abs(t.d)>1e-6)
  // slope: also how it falls there, [y, dy/dx, dy/dz].
  return (x,z,slope=false)=>{
    let top,on
    for(const t of list){const {p,q,r,d,x0,x1,z0,z1}=t
      if(x<x0||x>x1||z<z0||z>z1)continue
      const u=((q[2]-r[2])*(x-r[0])+(r[0]-q[0])*(z-r[2]))/d,v=((r[2]-p[2])*(x-r[0])+(p[0]-r[0])*(z-r[2]))/d
      if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue
      const y=u*p[1]+v*q[1]+(1-u-v)*r[1];if(!(top>=y)){top=y;on=t}
    }
    if(!slope||!on)return top
    const {p,q,r,d}=on
    return [top,((p[1]-r[1])*(q[2]-r[2])-(q[1]-r[1])*(p[2]-r[2]))/d,((q[1]-r[1])*(p[0]-r[0])-(p[1]-r[1])*(q[0]-r[0]))/d]
  }
}
// The outline under a roof, for a house whose packed plan is not its own (the survey wound some the wrong way round, and the yard
// was taken for the house): the edge of the covered ground, straightened, with its corners on those of the walls. corners: [[x,z], …].
export function outline(top,[x0,x1,z0,z1],corners,step=.25){
  const w=Math.ceil((x1-x0)/step)+2,h=Math.ceil((z1-z0)/step)+2,on=new Uint8Array(w*h)
  for(let k=1;k<h-1;k++)for(let i=1;i<w-1;i++)on[k*w+i]=top(x0+(i-.5)*step,z0+(k-.5)*step)===undefined?0:1
  const from=new Map(),put=(a,b)=>{const l=from.get(a);if(l)l.push(b);else from.set(a,[b])},W=w+1
  for(let k=1;k<h-1;k++)for(let i=1;i<w-1;i++){
    if(!on[k*w+i])continue
    const a=k*W+i,b=a+1,c=a+W+1,d=a+W
    if(!on[k*w+i-w])put(a,b);if(!on[k*w+i+1])put(b,c);if(!on[k*w+i+w])put(c,d);if(!on[k*w+i-1])put(d,a)
  }
  const loops=[]
  for(const start of [...from.keys()])while(from.get(start)?.length){
    const l=[];let p=start
    while(from.get(p)?.length){l.push([x0+(p%W-1)*step,z0+(Math.floor(p/W)-1)*step]);p=from.get(p).pop();if(p===start)break}
    if(Math.abs(area(l))>3)loops.push(l)
  }
  const off=(p,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v||1)));return Math.hypot(p[0]-a[0]-t*u,p[1]-a[1]-t*v)}
  const thin=(l,tol)=>{if(l.length<3)return l;let k=0,most=0;for(let i=1;i<l.length-1;i++){const d=off(l[i],l[0],l.at(-1));if(d>most){most=d;k=i}}return most>tol?[...thin(l.slice(0,k+1),tol).slice(0,-1),...thin(l.slice(k),tol)]:[l[0],l.at(-1)]}
  return loops.map(l=>{
    let far=0;l.forEach((p,i)=>{if(Math.hypot(p[0]-l[0][0],p[1]-l[0][1])>Math.hypot(l[far][0]-l[0][0],l[far][1]-l[0][1]))far=i})
    let near=0;l.forEach((p,i)=>{if(Math.hypot(p[0]-l[far][0],p[1]-l[far][1])>Math.hypot(l[near][0]-l[far][0],l[near][1]-l[far][1]))near=i})
    const r=[...l.slice(near),...l.slice(0,near)],m=(far-near+l.length)%l.length
    const c=[...thin(r.slice(0,m+1),step*1.3).slice(0,-1),...thin([...r.slice(m),r[0]],step*1.3).slice(0,-1)]
      .map(p=>{let best=null;for(const q of corners){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<.6&&(!best||d<best.d))best={d,q}}return best?best.q:p})
    for(;c.length>3;){let k=-1,least=.35;c.forEach((p,i)=>{const d=off(p,c.at(i-1),c[(i+1)%c.length]);if(d<least){least=d;k=i}});if(k<0)break;c.splice(k,1)}
    return c
  }).filter(l=>l.length>2&&Math.abs(area(l))>3).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))
}
// The ways the walls run, the longest first, each within 0-90° (a house is square to them), at most three.
export function ways(loops){
  const found=[]
  for(const l of loops)for(let i=0;i<l.length;i++){
    const p=l[i],q=l[(i+1)%l.length],len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len<1)continue
    let a=Math.atan2(q[1]-p[1],q[0]-p[0])/R%90;if(a<0)a+=90
    let f=found.find(f=>Math.abs((a-f.a+135)%90-45)<7)
    if(!f)found.push(f={a,len:0})
    const d=(a-f.a+135)%90-45;f.len+=len;f.a=(f.a+d*len/f.len+90)%90
  }
  const all=found.reduce((s,f)=>s+f.len,0)
  return found.sort((p,q)=>q.len-p.len).filter((f,i)=>!i||f.len>all*.14).slice(0,3).map(f=>f.a)
}
const snap=(deg,list,most)=>{let best=null;for(const w of list)for(let k=0;k<4;k++){const d=Math.abs(((deg-w-k*90)%360+540)%360-180);if(d<=most&&(!best||d<best.d))best={d,a:w+k*90}}return best?best.a:deg}
const median=l=>{const s=[...l].sort((a,b)=>a-b);return s.length?s[s.length>>1]:0}

// The samples of a house: [x, z, y, dy/dx, dy/dz] on a grid inside its plan.
export function samples(loops,top,step=RULES.grid){
  const xs=loops.flat().map(p=>p[0]),zs=loops.flat().map(p=>p[1]),out=[]
  for(let x=Math.min(...xs)+step/2;x<Math.max(...xs);x+=step)for(let z=Math.min(...zs)+step/2;z<Math.max(...zs);z+=step)if(inside(loops,x,z)){const y=top(x,z,true);if(y!==undefined)out.push([x,z,...y])}
  return out
}
// The few planes that carry the roof. tris: the roof as it was.
export function planes(tris,pts,walls,rules=RULES){
  const cell=rules.grid**2,cands=[]
  for(const [p,q,r] of tris){
    const u=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],v=[r[0]-p[0],r[1]-p[1],r[2]-p[2]]
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const m=Math.hypot(...n);if(m/2<1.2)continue
    if(n[1]<0)n=n.map(v=>-v)
    const pitch=Math.atan2(Math.hypot(n[0],n[2]),n[1])/R,m3=[0,1,2].map(k=>(p[k]+q[k]+r[k])/3)
    if(pitch>75)continue
    cands.push({size:m/2,deg:Math.atan2(n[2],n[0])/R,pitch,at:m3})
  }
  cands.sort((a,b)=>b.size-a.size);cands.length=Math.min(cands.length,60)
  // The plane falling towards deg with this pitch, through a point; the way it falls square to a wall if it nearly is.
  const make=(deg,pitch,[x,y,z],most=rules.square)=>{
    if(pitch<rules.flat)return {a:0,b:0,c:y,pitch:0,deg:0}
    const d=snap(deg,walls,most),s=Math.tan(Math.min(pitch,rules.steep)*R),a=-Math.cos(d*R)*s,b=-Math.sin(d*R)*s
    return {a,b,c:y-a*x-b*z,pitch:Math.min(pitch,rules.steep),deg:d}
  }
  const left=new Uint8Array(pts.length).fill(1),found=[],least=Math.max(rules.small,Math.min(40,pts.length*cell*.035))
  // On a bent house a slope follows its own stretch of the wall: as it lies it needs a quarter more on it than square to the walls.
  const list=cands.flatMap(c=>{const p=make(c.deg,c.pitch,c.at),q=make(c.deg,c.pitch,c.at,0);return p.deg===q.deg?[{...p,like:1}]:[{...p,like:1},{...q,like:.8}]})
  while(found.length<rules.most&&list.length){
    let best=null
    for(const p of list){let n=0;for(let i=0;i<pts.length;i++)if(left[i]&&Math.abs(at(p,pts[i][0],pts[i][1])-pts[i][2])<rules.near)n++;if(!best||n*p.like>best.n*best.p.like)best={n,p}}
    if(!best||best.n*cell<least)break
    let p=best.p
    // Settle its pitch and height on what lies on it, twice.
    for(let k=0;k<2;k++){
      const on=pts.filter((q,i)=>left[i]&&Math.abs(at(p,q[0],q[1])-q[2])<rules.near*(k?1:1.6));if(on.length<4)break
      if(!p.pitch){p={...p,c:median(on.map(q=>q[2]))};continue}
      const w=[Math.cos(p.deg*R),Math.sin(p.deg*R)],s=on.map(q=>q[0]*w[0]+q[1]*w[1]),ms=s.reduce((a,b)=>a+b,0)/s.length,my=on.reduce((a,q)=>a+q[2],0)/on.length
      let up=0,down=0;on.forEach((q,i)=>{up+=(s[i]-ms)*(q[2]-my);down+=(s[i]-ms)**2})
      const t=down>on.length*.3?Math.max(Math.tan(rules.flat*R),Math.min(Math.tan(rules.steep*R),-up/down)):Math.tan(p.pitch*R)
      p={...p,pitch:Math.atan(t)/R,a:-w[0]*t,b:-w[1]*t};p.c=my-p.a*on.reduce((a,q)=>a+q[0],0)/on.length-p.b*on.reduce((a,q)=>a+q[1],0)/on.length
    }
    let n=0;pts.forEach((q,i)=>{if(left[i]&&Math.abs(at(p,q[0],q[1])-q[2])<rules.near*1.5){left[i]=0;n++}})
    if(!n)break
    found.push({...p,n})
  }
  // Two slopes of one gable are equally steep: each is turned about the middle of what lies on it.
  for(const p of found)p.mid=(on=>on.length?[0,1,2].map(k=>on.reduce((s,q)=>s+q[k],0)/on.length):null)(pts.filter(q=>Math.abs(at(p,q[0],q[1])-q[2])<rules.near*1.5&&found.every(o=>o===p||Math.abs(at(o,q[0],q[1])-q[2])>=Math.abs(at(p,q[0],q[1])-q[2]))))
  const steep=(p,deg)=>{const t=Math.tan(deg*R),a=-Math.cos(p.deg*R)*t,b=-Math.sin(p.deg*R)*t;return p.mid?{...p,pitch:deg,a,b,c:p.mid[1+1]-a*p.mid[0]-b*p.mid[1]}:p}
  const done=new Set()
  for(let i=0;i<found.length;i++)for(let j=i+1;j<found.length;j++){
    const p=found[i],q=found[j];if(!p.pitch||!q.pitch||done.has(i)||done.has(j)||Math.abs(((p.deg-q.deg)%360+360)%360-180)>1||Math.abs(p.pitch-q.pitch)>5)continue
    const deg=(p.pitch*p.n+q.pitch*q.n)/(p.n+q.n);found[i]=steep(p,deg);found[j]=steep(q,deg);done.add(i).add(j)
  }
  if(!found.length)found.push({a:0,b:0,c:median(pts.map(p=>p[2])),pitch:0,deg:0,n:pts.length})
  return found
}

// Loops cut by the line n·p = d: the part where n·p < d. Edges keep their mark (loop.marks[i]: of the edge i → i+1); those on the
// cut get `mark`.
export function clip(loops,marks,n,d,mark){
  const edges=[],cross=[]
  loops.forEach((l,k)=>l.forEach((p,i)=>{
    const q=l[(i+1)%l.length],u=p[0]*n[0]+p[1]*n[1]-d,v=q[0]*n[0]+q[1]*n[1]-d,m=marks[k][i]
    if(u<0&&v<0){edges.push([p,q,m]);return}
    if(u>=0&&v>=0)return
    const t=u/(u-v),x=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
    cross.push([-x[0]*n[1]+x[1]*n[0],x])
    edges.push(u<0?[p,x,m]:[x,q,m])
  }))
  if(!edges.length)return {loops:[],marks:[]}
  // The kept part is closed along the line between each pair of crossings, from where an edge leaves to where the next comes in.
  cross.sort((a,b)=>a[0]-b[0])
  const ends=new Set(edges.map(e=>e[1])),starts=new Set(edges.map(e=>e[0]))
  for(let i=0;i+1<cross.length;i+=2){const a=cross[i][1],b=cross[i+1][1];if(ends.has(a)&&starts.has(b))edges.push([a,b,mark]);else if(ends.has(b)&&starts.has(a))edges.push([b,a,mark])}
  const from=new Map();for(const e of edges){const l=from.get(e[0]);if(l)l.push(e);else from.set(e[0],[e])}
  const out={loops:[],marks:[]}
  for(const first of edges){
    if(first.done)continue
    const l=[],m=[];let e=first
    while(e&&!e.done){e.done=true;l.push(e[0]);m.push(e[2]);e=from.get(e[1])?.find(f=>!f.done)}
    if(l.length>2){out.loops.push(l);out.marks.push(m)}
  }
  return out
}

// The plan cut into parts, each under one plane: [{loops,marks,plane}], and the lines of the cuts.
export function split(loops,pts,list,walls,rules=RULES){
  const cell=rules.grid**2,P=list.length,// Off by metres of height, and by lying the wrong way: a flat lid half way up a slope is no roof for it.
    E=pts.map(q=>Float32Array.from(list,p=>(Math.min(rules.cap,Math.abs(at(p,q[0],q[1])-q[2]))+rules.lie*Math.min(1,Math.hypot(p.a-q[3],p.b-q[4])))*cell))
  const best=on=>{const s=new Float64Array(P);for(const i of on)for(let p=0;p<P;p++)s[p]+=E[i][p];let k=0;for(let p=1;p<P;p++)if(s[p]<s[k])k=p;return [s[k],k,s]}
  const cuts=[],parts=[],cost=Math.max(rules.cut,Math.min(rules.cut*4,pts.length*cell*rules.share))
  const lines=[...new Set(walls.flatMap(w=>[w,w+90]))].map(w=>[Math.cos(w*R),Math.sin(w*R)])
  // Two slopes that lie almost the same way meet along a line that may run anywhere: it counts only along or across the walls.
  const oblique=n=>!lines.some(l=>Math.abs(l[0]*n[0]+l[1]*n[1])>.99),slanted=(m,n)=>m<rules.alike&&oblique(n)
  // A low step between two slopes that meet close by is their ridge or valley, not a wall: it goes to where they meet.
  const meet=(on,pick)=>{
    const {n,d}=pick,side=i=>pts[i][0]*n[0]+pts[i][1]*n[1]-d,p=list[best(on.filter(i=>side(i)<0))[1]],q=list[best(on.filter(i=>side(i)>=0))[1]],line=on.filter(i=>Math.abs(side(i))<.6)
    const a=p.a-q.a,b=p.b-q.b,c=q.c-p.c,m=Math.hypot(a,b);if(m<.12||!line.length)return pick
    if(line.reduce((s,i)=>s+Math.abs(at(p,pts[i][0],pts[i][1])-at(q,pts[i][0],pts[i][1])),0)/line.length>rules.step)return pick
    const u=[a/m,b/m],e=c/m;if(slanted(m,u))return pick
    const f=Math.sign(u[0]*n[0]+u[1]*n[1])||1
    if(line.some(i=>Math.abs(pts[i][0]*u[0]+pts[i][1]*u[1]-e)>rules.reach))return pick
    const lo=on.filter(i=>(pts[i][0]*u[0]+pts[i][1]*u[1]-e)*f<0).length
    return lo<6||on.length-lo<6?pick:{...pick,n:[u[0]*f,u[1]*f],d:e*f,ridge:true}
  }
  const go=(shape,on,depth)=>{
    const [err,plane,sum]=best(on)
    let pick=null
    // Ridges and steps along the walls come first, hips and valleys inside what they leave.
    const offer=(n,d,saved,ridge)=>{const gain=(saved-cost*(ridge?rules.ridge:1))*(ridge&&oblique(n)?rules.oblique:1);if(gain>0&&(!pick||gain>pick.gain))pick={n,d,gain,ridge}}
    if(on.length*cell>4&&depth<9){
      // Where two planes meet.
      for(let p=0;p<P;p++)for(let q=p+1;q<P;q++){
        const a=list[p].a-list[q].a,b=list[p].b-list[q].b,c=list[q].c-list[p].c,m=Math.hypot(a,b);if(m<.12)continue
        const n=[a/m,b/m],d=c/m;if(slanted(m,n))continue
        let lo=0,hi=0,l=0
        // Only the pair itself on the two sides: what a ridge or a valley is for.
        let l1=0,h1=0,u0=Infinity,u1=-Infinity
        for(const i of on){const u=pts[i][0]*n[0]+pts[i][1]*n[1];if(u<u0)u0=u;if(u>u1)u1=u;if(u<d){lo+=E[i][p];l1+=E[i][q];l++}else{hi+=E[i][q];h1+=E[i][p]}}
        if(l*cell<3||(on.length-l)*cell<3||d-u0<rules.wide||u1-d<rules.wide)continue
        offer(n,d,err-Math.min(lo+hi,l1+h1),true)
      }
      // A step along the walls: every place across the part.
      for(const n of lines){
        const bins=new Map();for(const i of on){const k=Math.floor((pts[i][0]*n[0]+pts[i][1]*n[1])/rules.grid);let s=bins.get(k);if(!s)bins.set(k,s=[new Float64Array(P),0]);for(let p=0;p<P;p++)s[0][p]+=E[i][p];s[1]++}
        const run=new Float64Array(P),order=[...bins.keys()].sort((a,b)=>a-b);let count=0
        for(const k of order){
          const [e,c]=bins.get(k);for(let p=0;p<P;p++)run[p]+=e[p];count+=c
          if(count*cell<4||(on.length-count)*cell<4||(k+1-order[0])*rules.grid<rules.wide||(order.at(-1)-k)*rules.grid<rules.wide)continue
          let lo=Infinity,hi=Infinity;for(let p=0;p<P;p++){lo=Math.min(lo,run[p]);hi=Math.min(hi,sum[p]-run[p])}
          offer(n,(k+1)*rules.grid,err-lo-hi,false)
        }
      }
    }
    if(pick&&!pick.ridge)pick=meet(on,pick)
    if(pick){
      const {n}=pick;let {d}=pick
      while(shape.loops.some(l=>l.some(p=>Math.abs(p[0]*n[0]+p[1]*n[1]-d)<1e-4)))d+=2.3e-4
      const mark=-1-cuts.length,lo=clip(shape.loops,shape.marks,n,d,mark),hi=clip(shape.loops,shape.marks,[-n[0],-n[1]],-d,mark)
      if(lo.loops.length&&hi.loops.length){
        cuts.push({n,d})
        const l=[],h=[];for(const i of on)(pts[i][0]*n[0]+pts[i][1]*n[1]<d?l:h).push(i)
        go(lo,l,depth+1);go(hi,h,depth+1);return
      }
    }
    // A slope carried on past what it was seen on may shoot up at a far corner, or run into the ground: the best plane that does neither.
    let hi=-Infinity,low=1.8;for(const i of on){hi=Math.max(hi,pts[i][2]);low=Math.min(low,pts[i][2]-1)}
    const calm=p=>shape.loops.every(l=>l.every(c=>{const y=at(p,...c);return y<hi+2&&y>low}))
    const fit=on.length?[...list.keys()].sort((a,b)=>sum[a]-sum[b]).find(k=>calm(list[k])):undefined
    parts.push({...shape,plane:fit===undefined?{a:0,b:0,c:on.length?median(on.map(i=>pts[i][2])):list[plane].c,pitch:0,deg:0}:list[fit],k:fit??-1})
  }
  let id=0
  go({loops,marks:loops.map(l=>l.map(()=>id++))},pts.map((_,i)=>i),0)
  return {parts,cuts}
}

// A run of wall between two heights that each change evenly along it, as an upright rectangle and the triangles left.
// put.wall(a,b,low,high,blind), put.gable(p,q,r) with [x,y,z] corners; put.out: the way the wall looks, [x,z].
function strip(a,b,[l0,l1],[h0,h1],blind,put){
  const low=Math.max(l0,l1),high=Math.min(h0,h1),P=(p,y)=>[p[0],y,p[1]],tri=(p,q,r)=>put.gable(p,q,r)
  // Too low for a window, or a fire wall: plain plaster, two triangles.
  if(blind||high-low<1.9){if(Math.abs(h0-l0)<.02){tri(P(a,l0),P(b,l1),P(b,h1));return}if(Math.abs(h1-l1)<.02){tri(P(a,l0),P(b,l1),P(a,h0));return}tri(P(a,l0),P(b,l1),P(b,h1));tri(P(a,l0),P(b,h1),P(a,h0));return}
  put.wall(a,b,low,high,blind)
  if(Math.abs(h0-h1)>.02)tri(P(a,high),P(b,high),h0>h1?P(a,h0):P(b,h1))
  if(Math.abs(l0-l1)>.02)tri(P(a,low),P(b,low),l0<l1?P(a,l0):P(b,l1))
}
const lerp=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
// How high a wall must be over a neighbour's or another part's roof to be drawn, and how far it goes down behind it.
const OVER=.12,BEHIND=.3
// Along each cut the two sides against each other: [{a,b,n,k,A,B,p,q,step,low}], from a to b, k the cut, A and B the two heights
// at both ends, p and q the parts, step the mean height between them, low: a small one between two slopes (LOW).
export const LOW=1
export function steps({parts,cuts}){
  const inner=cuts.map(()=>[]),out=[]
  for(const part of parts)part.loops.forEach((l,k)=>l.forEach((p,i)=>{
    const q=l[(i+1)%l.length],m=part.marks[k][i];if(m<0&&Math.hypot(p[0]-q[0],p[1]-q[1])>=.02)inner[-1-m].push({p,q,part,h:[at(part.plane,...p),at(part.plane,...q)]})
  }))
  inner.forEach((list,k)=>{
    const {n}=cuts[k],s=p=>-p[0]*n[1]+p[1]*n[0],E=list.map(e=>{let a=s(e.p),b=s(e.q),[h,g]=e.h,flip=a>b;if(flip)[a,b,h,g]=[b,a,g,h];return {a,b,h,g,lo:flip,part:e.part,p:flip?e.q:e.p,q:flip?e.p:e.q}})
    const marks=[...new Set(E.flatMap(e=>[e.a,e.b]))].sort((a,b)=>a-b).filter((v,i,l)=>!i||v-l[i-1]>.02)
    for(let i=1;i<marks.length;i++){
      const u=marks[i-1],v=marks[i],m=(u+v)/2,on=E.filter(e=>e.a<m&&e.b>m),A=on.find(e=>e.lo),B=on.find(e=>!e.lo);if(!A||!B)continue
      const y=(e,t)=>e.h+(e.g-e.h)*(t-e.a)/(e.b-e.a),pt=t=>lerp(A.p,A.q,(t-A.a)/(A.b-A.a)),d=[y(A,u)-y(B,u),y(A,v)-y(B,v)],most=Math.max(...d.map(Math.abs))
      const step=d[0]*d[1]<0?(d[0]**2+d[1]**2)/2/(Math.abs(d[0])+Math.abs(d[1])):Math.abs(d[0]+d[1])/2
      out.push({a:pt(u),b:pt(v),len:v-u,n,k,A:[y(A,u),y(A,v)],B:[y(B,u),y(B,v)],p:A.part,q:B.part,step,low:!!A.part.plane.pitch&&!!B.part.plane.pitch&&step>.03&&most<LOW*1.5&&step<LOW})
    }
  })
  return out
}
// The walls and roofs of a house cut into parts. next(x,z): the neighbour's roof height just outside, or undefined; floor: 0.
export function shell({parts,cuts},next,put){
  // Outer walls, a whole side of the plan at a time.
  const sides=new Map()
  for(const part of parts)part.loops.forEach((l,k)=>l.forEach((p,i)=>{
    const q=l[(i+1)%l.length],m=part.marks[k][i],e={p,q,part,h:[at(part.plane,...p),at(part.plane,...q)]}
    if(Math.hypot(p[0]-q[0],p[1]-q[1])<.02)return
    if(m>=0){const s=sides.get(m);if(s)s.push(e);else sides.set(m,[e])}
  }))
  for(const list of sides.values()){
    // In order along the side, then broken where the neighbour's cover begins or its roof bends.
    const way=list[0],s=e=>e.p[0]*(way.q[0]-way.p[0])+e.p[1]*(way.q[1]-way.p[1]);list.sort((a,b)=>s(a)-s(b))
    const runs=[]
    for(const {p,q,h} of list){
      const len=Math.hypot(q[0]-p[0],q[1]-p[1]),out=[(q[1]-p[1])/len,-(q[0]-p[0])/len],n=Math.max(1,Math.ceil(len/1.5)),nb=t=>{const x=lerp(p,q,Math.min(1-.05/Math.max(len,.1),Math.max(.05/Math.max(len,.1),t)));let y;for(const o of [.25,.7]){const v=next(x[0]+out[0]*o,x[1]+out[1]*o);if(v!==undefined)y=Math.max(y??-Infinity,v)}return y}
      const c=Array.from({length:n+1},(_,i)=>nb(i/n))
      for(let i=0;i<n;i++){
        const a=lerp(p,q,i/n),b=lerp(p,q,(i+1)/n),free=c[i]===undefined||c[i+1]===undefined
        runs.push({out,a,b,h:[h[0]+(h[1]-h[0])*i/n,h[0]+(h[1]-h[0])*(i+1)/n],low:free?[0,0]:[c[i]-BEHIND,c[i+1]-BEHIND],free})
      }
    }
    // Neighbouring runs in one straight line, above and below, are one.
    const line=(u,v,w,la,lb,off=.06)=>Math.abs(v-(u+(w-u)*la/(la+lb)))<off
    const joined=[]
    for(const r of runs){
      const o=joined.at(-1),L=r=>Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1])
      if(o&&o.free===r.free&&Math.abs(o.h[1]-r.h[0])<.03&&line(o.h[0],o.h[1],r.h[1],L(o),L(r))&&Math.abs(o.low[1]-r.low[0])<.03&&line(o.low[0],o.low[1],r.low[1],L(o),L(r),BEHIND/3)){o.b=r.b;o.h=[o.h[0],r.h[1]];o.low=[o.low[0],r.low[1]]}
      else joined.push({...r})
    }
    // Free runs whose tops meet stand as one front to the lowest eaves, so its windows are in one row; the gable is over it.
    for(let i=0;i<joined.length;){
      const r=joined[i];put.out=r.out
      if(!r.free){
        const over=[r.h[0]-r.low[0],r.h[1]-r.low[1]]
        if(Math.max(...over)>OVER+BEHIND){
          if(Math.min(...over)>=0)strip(r.a,r.b,r.low.map(v=>Math.max(0,v)),r.h,1,put)
          else{const t=over[0]/(over[0]-over[1]),m=lerp(r.a,r.b,t),y=r.h[0]+(r.h[1]-r.h[0])*t;over[0]>0?strip(r.a,m,[Math.max(0,r.low[0]),y],[r.h[0],y],1,put):strip(m,r.b,[y,Math.max(0,r.low[1])],[y,r.h[1]],1,put)}
        }
        i++;continue
      }
      let j=i+1;while(j<joined.length&&joined[j].free&&Math.abs(joined[j-1].h[1]-joined[j].h[0])<.6)j++
      const front=joined.slice(i,j),low=Math.min(...front.flatMap(r=>r.h))
      if(low<2.2){for(const r of front)strip(r.a,r.b,[0,0],r.h,0,put)}
      else{put.wall(front[0].a,front.at(-1).b,0,low,0);for(const r of front)if(Math.max(...r.h)-low>.02)strip(r.a,r.b,[low,low],r.h,0,{...put,wall:(a,b,l,h)=>{put.gable([a[0],l,a[1]],[b[0],l,b[1]],[b[0],h,b[1]]);put.gable([a[0],l,a[1]],[b[0],h,b[1]],[a[0],h,a[1]])}})}
      i=j
    }
  }
  // The steps between the parts. A low one between two slopes is part of the roof and wears its tiles (put.step), any other is wall.
  for(const r of steps({parts,cuts})){
    const {n}=r,d=[r.A[0]-r.B[0],r.A[1]-r.B[1]],own=r.low&&put.step?{...put,gable:put.step,wall:(a,b,l,h)=>{put.step([a[0],l,a[1]],[b[0],l,b[1]],[b[0],h,b[1]]);put.step([a[0],l,a[1]],[b[0],h,b[1]],[a[0],h,a[1]])}}:put
    const face=(a,b,p,q)=>{const up=p[0]+p[1]>q[0]+q[1],[hi,lo]=up?[p,q]:[q,p];if(Math.max(hi[0]-lo[0],hi[1]-lo[1])>.03)put.out=up?[-n[0],-n[1]]:n;strip(a,b,lo,hi,0,own)}
    if(d[0]*d[1]<-1e-4){const t=d[0]/(d[0]-d[1]),m=lerp(r.a,r.b,t),y=r.A[0]+(r.A[1]-r.A[0])*t;face(r.a,m,[r.A[0],y],[r.B[0],y]);face(m,r.b,[y,r.A[1]],[y,r.B[1]])}
    else face(r.a,r.b,r.A,r.B)
  }
  // The roofs themselves.
  for(const part of parts){
    const V=l=>l.map(p=>new Vector2(...p)),big=area(part.loops.reduce((a,l)=>Math.abs(area(l))>Math.abs(area(a))?l:a)),sign=Math.sign(big)
    const outer=part.loops.filter(l=>area(l)*sign>0),holes=part.loops.filter(l=>area(l)*sign<0)
    for(const l of outer){
      const mine=holes.filter(h=>outer.length===1||inside([l],...h[0])),pts=[l,...mine].flat()
      const flat=ShapeUtils.triangulateShape(V(l),mine.map(V))
      for(const t of flat)put.roof(part.plane.pitch?0:1,...t.map(i=>[pts[i][0],at(part.plane,...pts[i]),pts[i][1]]))
    }
  }
}

// How far from the cut the two slopes of a step meet, if they do within REACH at both its ends: a ridge, a valley or a hip a little off its place.
const REACH=1.5
const tilt=(s,x)=>at(s.p.plane,...x)-at(s.q.plane,...x)
function crossing(s,reach=REACH){
  const g=Math.abs((s.p.plane.a-s.q.plane.a)*s.n[0]+(s.p.plane.b-s.q.plane.b)*s.n[1])
  return g>.3&&[s.a,s.b].every(x=>Math.abs(tilt(s,x))/g<reach)
}
// Ridges, valleys and hips moved to where their slopes meet: the strip between the cut and that line goes under the other slope.
// Further than REACH (up to FAR) only where the survey's own points (pts) say so.
const FAR=4
export function move(model,pts=[]){
  const parts=[...model.parts],cuts=[...model.cuts],tried=new Set()
  // A part cut in two by n·x = d.
  const cut=(part,n,d)=>{
    while(part.loops.some(l=>l.some(p=>Math.abs(p[0]*n[0]+p[1]*n[1]-d)<1e-4)))d+=2.3e-4
    const mark=-1-cuts.length,[lo,hi]=[clip(part.loops,part.marks,n,d,mark),clip(part.loops,part.marks,[-n[0],-n[1]],-d,mark)]
    if(!lo.loops.length||!hi.loops.length)return null
    cuts.push({n,d});return [{...part,...lo},{...part,...hi}]
  }
  for(let round=0;round<400;round++){
    const s=steps({parts,cuts}).find(s=>s.p.plane.pitch&&s.q.plane.pitch&&s.step>.03&&s.step<JOIN*1.4&&s.len>.3&&crossing(s,pts.length?FAR:REACH)&&!tried.has([s.k,...s.a,...s.b].map(v=>v.toFixed(2)).join()))
    if(!s)break
    tried.add([s.k,...s.a,...s.b].map(v=>v.toFixed(2)).join())
    // Where the step changes sides each half is its own.
    const e=[tilt(s,s.a),tilt(s,s.b)],mid=lerp(s.a,s.b,Math.abs(e[0])>Math.abs(e[1])?.02:.98),f=tilt(s,mid)
    const a=s.p.plane.a-s.q.plane.a,b=s.p.plane.b-s.q.plane.b,c=s.p.plane.c-s.q.plane.c,m=Math.hypot(a,b),n=[a/m*Math.sign(f),b/m*Math.sign(f)],d=-c/m*Math.sign(f)
    // The strip lies in the part into which the two come nearer.
    const w=inside(s.p.loops,mid[0]+s.n[0]*.03,mid[1]+s.n[1]*.03)?1:-1,mine=(n[0]*s.n[0]+n[1]*s.n[1])*w<0?s.p:s.q,other=mine===s.p?s.q:s.p
    const got=cut(mine,n,d);if(!got)continue
    let [rest,strip]=got;const more=[rest],along=[-s.n[1],s.n[0]],t=x=>x[0]*along[0]+x[1]*along[1],[u,v]=[t(s.a),t(s.b)].sort((a,b)=>a-b)
    // Only as far as the other slope lies along it.
    for(const [n,d] of [[along,v],[along.map(k=>-k),-u]])if(strip&&strip.loops.some(l=>l.some(x=>x[0]*n[0]+x[1]*n[1]>d+.05))){const g=cut(strip,n,d);if(g){strip=g[0];more.push(g[1])}}
    if(Math.abs(areaOf(strip.loops))<.02)continue
    if(!crossing(s)){let was=0,now=0;for(const q of pts)if(inside(strip.loops,q[0],q[1])){was+=Math.abs(at(mine.plane,q[0],q[1])-q[2]);now+=Math.abs(at(other.plane,q[0],q[1])-q[2])}if(now>was)continue}
    parts.splice(parts.indexOf(mine),1,...more,{...strip,plane:other.plane,k:other.k})
  }
  return merged({parts,cuts})
}
// Neighbouring parts of one slope are one part.
export function merged({parts,cuts}){
  parts=[...parts]
  const key=p=>Math.round(p[0]*500)+','+Math.round(p[1]*500),size=p=>Math.abs(areaOf(p.loops)),tried=new Set(),name=new Map(),id=p=>{if(!name.has(p))name.set(p,name.size);return name.get(p)}
  for(;;){
    const s=steps({parts,cuts}).find(s=>s.p!==s.q&&!s.p.plane.pitch===!s.q.plane.pitch&&!tried.has(id(s.p)+' '+id(s.q))&&[s.p,s.q].every(p=>p.loops.every(l=>l.every(x=>Math.abs(tilt(s,x))<.02))))
    if(!s)return {parts:parts.filter(p=>p.loops.length),cuts}
    tried.add(id(s.p)+' '+id(s.q))
    // Every edge broken at the corners of the other part on it; what both have, one each way, goes.
    const all=[s.p,s.q].flatMap(p=>p.loops.flatMap((l,k)=>l.map((a,i)=>[a,l[(i+1)%l.length],p.marks[k][i]]))),corners=all.map(e=>e[0]),edges=new Map()
    for(const [a,b,m] of all){
      const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.003)continue
      const on=m<0?corners.map(c=>[((c[0]-a[0])*(b[0]-a[0])+(c[1]-a[1])*(b[1]-a[1]))/L/L,c]).filter(([t,c])=>t*L>.004&&(1-t)*L>.004&&Math.hypot(a[0]+(b[0]-a[0])*t-c[0],a[1]+(b[1]-a[1])*t-c[1])<.004).sort((p,q)=>p[0]-q[0]):[]
      const line=[a,...on.map(o=>o[1]),b];for(let i=1;i<line.length;i++){const u=key(line[i-1]),v=key(line[i]);if(u===v)continue;if(edges.has(v+' '+u))edges.delete(v+' '+u);else edges.set(u+' '+v,[line[i-1],line[i],m,u,v])}
    }
    const from=new Map();for(const e of edges.values()){const l=from.get(e[3]);if(l)l.push(e);else from.set(e[3],[e])}
    const loops=[],marks=[];let whole=true
    for(const first of edges.values()){
      if(first.done)continue
      const l=[],m=[];let e=first;while(e&&!e.done){e.done=true;l.push(e);e=from.get(e[4])?.find(f=>!f.done)}
      if(l.at(-1)[4]!==first[3]){whole=false;break}
      // A corner in the middle of a straight cut goes.
      for(let i=0;i<l.length&&l.length>3;i++){const a=l.at(i-1),b=l[i];if(a[2]===b[2]&&a[2]<0){const u=[a[1][0]-a[0][0],a[1][1]-a[0][1]],v=[b[1][0]-b[0][0],b[1][1]-b[0][1]];if(Math.abs(u[0]*v[1]-u[1]*v[0])<.002*Math.hypot(...u)*Math.hypot(...v)&&u[0]*v[0]+u[1]*v[1]>0){b[0]=a[0];b[3]=a[3];l.splice((i-1+l.length)%l.length,1);i--}}}
      if(l.length>2){loops.push(l.map(e=>e[0]));marks.push(l.map(e=>e[2]))}
    }
    const [big,small]=size(s.p)>size(s.q)?[s.p,s.q]:[s.q,s.p]
    if(!whole||!loops.length||Math.abs(Math.abs(areaOf(loops))-size(big)-size(small))>.03)continue
    parts.splice(parts.indexOf(small),1);parts[parts.indexOf(big)]={...big,loops,marks}
  }
}
// The slopes made to meet. split() judges a cut before it knows the parts that will lie along it, so the two slopes of a gable could
// end up to a metre apart at their ridge. Here every slope may move up or down and grow a little steeper or flatter (never turn: the rows
// of tiles stay along the eaves), the smaller the easier, till each step under JOIN between two slopes is gone. A step that the slopes
// cannot close (they run at different angles along it) stays, so it does not bend the others.
export const JOIN=1.2
export function settle(model,pts,rules=RULES){
  const parts=model.parts.filter(p=>p.plane.pitch),at0=new Map(parts.map((p,i)=>[p,i])),n=parts.length*2;if(n<4)return model
  let pairs=steps(model).filter(s=>at0.has(s.p)&&at0.has(s.q)&&s.step<JOIN&&s.len>.3);if(!pairs.some(s=>s.step>.03))return model
  const was=parts.map(p=>p.plane),cell=rules.grid**2,fall=was.map(p=>[-Math.cos(p.deg*R),-Math.sin(p.deg*R)])
  const own=parts.map((p,i)=>{const s=pts.filter(q=>inside(p.loops,q[0],q[1])).map(q=>q[0]*fall[i][0]+q[1]*fall[i][1]);if(!s.length)for(const q of p.loops.flat())s.push(q[0]*fall[i][0]+q[1]*fall[i][1]);const m=s.reduce((a,b)=>a+b,0)/s.length;return {m,area:Math.max(1,s.length*cell),turn:Math.max(1,s.reduce((a,v)=>a+(v-m)**2,0)*cell)}})
  const solve=()=>{
    const M=Array.from({length:n},()=>new Float64Array(n+1));own.forEach((o,i)=>{M[2*i][2*i]=o.area;M[2*i+1][2*i+1]=o.turn*4})
    for(const s of pairs)for(const e of [0,1]){
      const x=e?s.b:s.a,i=at0.get(s.p),j=at0.get(s.q),w=s.len*200,c=[[2*i,1],[2*i+1,x[0]*fall[i][0]+x[1]*fall[i][1]-own[i].m],[2*j,-1],[2*j+1,own[j].m-x[0]*fall[j][0]-x[1]*fall[j][1]]],d=s.B[e]-s.A[e]
      for(const [k,u] of c){for(const [l,v] of c)M[k][l]+=w*u*v;M[k][n]+=w*u*d}
    }
    for(let k=0;k<n;k++){
      let r=k;for(let i=k+1;i<n;i++)if(Math.abs(M[i][k])>Math.abs(M[r][k]))r=i;[M[k],M[r]]=[M[r],M[k]]
      for(let i=k+1;i<n;i++){const f=M[i][k]/M[k][k];if(f)for(let l=k;l<=n;l++)M[i][l]-=f*M[k][l]}
    }
    const v=new Float64Array(n);for(let k=n;k--;){let t=M[k][n];for(let l=k+1;l<n;l++)t-=M[k][l]*v[l];v[k]=t/M[k][k]}
    parts.forEach((p,i)=>{
      const o=was[i],t=Math.tan(o.pitch*R)+v[2*i+1],[a,b]=fall[i].map(u=>u*t)
      p.plane={...o,a,b,c:o.c+v[2*i]-v[2*i+1]*own[i].m,pitch:Math.atan(t)/R}
    })
  }
  // What meets already is to stay so; then one join at a time, ridges and the longest first, kept if it leaves less open.
  const all=pairs.filter(s=>!crossing(s)),kind=s=>{const [p,q]=[s.p.plane,s.q.plane].map(o=>o.a*s.n[0]+o.b*s.n[1]);return p*q<-.02?2:Math.abs(p)>.1&&Math.abs(q)>.1?1:.6}
  const open=()=>all.reduce((t,s)=>{const d=Math.max(...[s.a,s.b].map(x=>Math.abs(at(s.p.plane,...x)-at(s.q.plane,...x))));return t+s.weight*Math.min(1,Math.max(0,d-.03)/.12)},0)
  const bent=()=>parts.some((p,i)=>p.plane.pitch<rules.flat/2||p.plane.pitch>rules.steep+3||Math.abs(p.plane.pitch-was[i].pitch)>9||p.loops.some(l=>l.some(c=>Math.abs(at(p.plane,...c)-at(was[i],...c))>JOIN)))
  for(const s of all)s.weight=s.len*kind(s)
  pairs=all.filter(s=>s.step<=.03);let least=open(),kept=was
  const wait=all.filter(s=>s.step>.03).sort((a,b)=>b.weight-a.weight)
  for(const s of wait){
    if([s.a,s.b].every(x=>Math.abs(at(s.p.plane,...x)-at(s.q.plane,...x))<.03)){pairs.push(s);continue}
    pairs.push(s);solve()
    const now=open();if(now<least-.05&&!bent()){least=now;kept=parts.map(p=>p.plane)}else{pairs.pop();parts.forEach((p,i)=>p.plane=kept[i])}
  }
  return model
}

// The whole roof over one plan (loops: the outline and its yards, wound against each other).
export function roofed(loops,tris,rules=RULES){
  loops=loops.map((l,i)=>area(l)>0===!i?l:[...l].reverse()) // the outline one way round and its yards the other: the outside is on the right
  const pts=samples(loops,surface(tris),rules.grid),walls=ways(loops)
  let list=pts.length?planes(tris,pts,walls,rules):[{a:0,b:0,c:2.5,pitch:0,deg:0}],model=split(loops,pts,list,walls,rules)
  const off=m=>pts.map(q=>{const p=m.parts.find(p=>inside(p.loops,q[0],q[1]));return p?Math.abs(at(p.plane,q[0],q[1])-q[2]):0}),sum=l=>l.reduce((a,b)=>a+b,0)
  let wrong=off(model)
  // Where the roof is still a storey's part off, slopes were missed: look for them there alone, and keep them if they help.
  for(let round=0;round<3;round++){
    const rest=pts.filter((_,i)=>wrong[i]>rules.missed);if(rest.length*rules.grid**2<rules.small*2)break
    const more=[...list,...planes(tris,rest,walls,rules).filter(p=>!list.some(q=>Math.hypot(p.a-q.a,p.b-q.b)<.05&&Math.abs(at(p,...rest[0])-at(q,...rest[0]))<.3))];if(more.length===list.length)break
    const next=split(loops,pts,more,walls,rules),now=off(next);if(sum(now)>sum(wrong)*.97)break
    list=more;model=next;wrong=now
  }
  model=move(settle(model,pts,rules),pts);wrong=off(model)
  return {...model,planes:list,error:sum(wrong)/Math.max(1,pts.length)}
}
