// B2157: the mapped stairs of a town (server/stairs.mjs) as they are drawn and walked: a line from the foot to the top with a height at
// every end of a flight, at every bend and landing. Every step of a stair rises alike. Pure, for stairs-art.js, the feet
// (foot-plant-rules.js), the walkers and the tests. The line is a prepared one of grades.js: [x,z,height,metres along it].
import {nearest} from './grades.js'

// Its flights and landings: [{from,to,h0,h1,n}], n the steps, 0 on a level piece; a bend does not part a flight.
const parts=new WeakMap()
export function runsOf(g){
  let out=parts.get(g);if(out)return out
  const line=g.line,rise=(line.at(-1)[2]-line[0][2])/g.steps;out=[]
  for(let k=1;k<line.length;k++){
    const a=line[k-1],b=line[k],up=b[2]-a[2]>.02,last=out.at(-1)
    if(last&&last.up===up){last.to=b[3];last.h1=b[2]}else out.push({from:a[3],to:b[3],h0:a[2],h1:b[2],up})
  }
  for(const r of out)r.n=r.up?Math.max(1,Math.round((r.h1-r.h0)/rise)):0
  parts.set(g,out);return out
}
// The height of the stone at s metres along it. Where the map's few steps climb a long slope (riser) a tread leans up to the next.
export function topAt(g,s){
  const runs=runsOf(g);let r=runs[0];for(let i=1;i<runs.length&&runs[i].from<=s;i++)r=runs[i]
  if(!r.n)return r.h0
  const deep=(r.to-r.from)/r.n,rise=(r.h1-r.h0)/r.n,u=Math.max(0,Math.min(r.n-1e-6,(s-r.from)/deep)),k=Math.floor(u)
  return r.h0+rise*(k+1)-(g.riser?(rise-g.riser)*(1-u+k):0)
}
// The stair of a tile over x,z, or null. What a tile has is looked up once: most have none.
const lists=new WeakMap(),none=[]
export function stairsIn(grades){
  if(!grades)return none
  let l=lists.get(grades);if(!l)lists.set(grades,l=grades.filter(g=>g.kind==='stair'));return l
}
export function stairAt(grades,x,z,more=0){
  const l=stairsIn(grades)
  for(let i=0;i<l.length;i++){
    const g=l[i],r=g.half+more,b=g.box
    if(!b)continue // as the server sent it, not yet prepared (grades.js)
    if(x<b[0]-r||x>b[2]+r||z<b[1]-r||z>b[3]+r)continue
    const p=nearest(g.line,x,z);if(p&&p.d<=r)return g
  }
  return null
}
// Whether x,z is on the steps of one, its feet at y.
export function onSteps(grades,x,z,y){
  const g=stairAt(grades,x,z);if(!g)return false
  const p=nearest(g.line,x,z);return Math.abs(p.h-y)<.8&&runsOf(g).some(r=>r.n&&p.s>=r.from&&p.s<=r.to)
}
// The edges of a stair: edge(s,side) is the point at s metres along it on its left (-1) or right (1) edge, `inset` metres in; round a bend
// the edges meet in its corner, so that the treads lie close.
export function edgesOf(g,inset=0){
  const {line}=g,w=g.half-inset,n=line.length,dir=[],climbs=k=>k>0&&k<n&&line[k][2]-line[k-1][2]>.02
  for(let k=1;k<n;k++){const [a,b]=line[k-1],[c,d]=line[k],l=Math.hypot(c-a,d-b)||1;dir.push([(c-a)/l,(d-b)/l])}
  const across=line.map((_,k)=>{
    // Square to a flight where it meets a landing.
    const one=climbs(k)!==climbs(k+1),p=dir[Math.max(0,one&&climbs(k+1)?k:k-1)],q=dir[Math.min(n-2,one&&climbs(k)?k-1:k)],x=-(p[1]+q[1]),z=p[0]+q[0],l=Math.hypot(x,z)
    if(l<.6)return [-p[1]*w,p[0]*w] // it turns back
    const m=w*Math.min(1.6,2/l);return [x/l*m,z/l*m]
  })
  return (s,side)=>{
    let k=1;while(k<n-1&&line[k][3]<s)k++
    const a=line[k-1],b=line[k],f=b[3]>a[3]?Math.max(0,Math.min(1,(s-a[3])/(b[3]-a[3]))):0,u=across[k-1],v=across[k]
    return [a[0]+(b[0]-a[0])*f+(u[0]+(v[0]-u[0])*f)*side,a[1]+(b[1]-a[1])*f+(u[1]+(v[1]-u[1])*f)*side]
  }
}
// What is laid on it, from the foot: {s0,s1,mid (bends between),front,back (heights of its top),rise (how high its front stands), step}.
export function treadsOf(g){
  const out=[],bends=g.line.slice(1,-1).map(p=>p[3])
  const put=(s0,s1,front,back,rise,step)=>out.push({s0,s1,mid:bends.filter(s=>s>s0+.01&&s<s1-.01),front,back,rise,step})
  for(const r of runsOf(g)){
    const long=r.to-r.from
    if(!r.n){const n=Math.max(1,Math.round(long/1.4));for(let k=0;k<n;k++)put(r.from+long*k/n,r.from+long*(k+1)/n,r.h0,r.h0,0,false);continue}
    const deep=long/r.n,rise=(r.h1-r.h0)/r.n,lift=g.riser||rise
    for(let k=0;k<r.n;k++)put(r.from+deep*k,r.from+deep*(k+1),r.h0+rise*k+lift,r.h0+rise*(k+1),lift,true)
  }
  return out
}
// Its handrails: [{side,at:[s…]}], the places of the posts of each run of rail. A rail goes along every flight and .3 m past it, and on over a
// short landing; free(s,side): whether a post may stand there, open(s0,s1,side): whether nobody has to get through between two.
export const RAIL={high:.95,in:[.08,.25,.42,.6,.8],apart:1.6,past:.3,over:1.7}
export function railsOf(g,free=()=>true,open=()=>true){
  if(!g.rail)return []
  const spans=[];for(const r of runsOf(g))if(r.n){const l=spans.at(-1);if(l&&r.from-l[1]<RAIL.over)l[1]=r.to;else spans.push([r.from,r.to])}
  const out=[],bends=g.line.slice(1,-1).map(p=>p[3])
  for(const side of g.rail===3?[-1,1]:[1])for(const [a,b] of spans){
    const from=Math.max(0,a-RAIL.past),to=Math.min(g.length,b+RAIL.past);if(to-from<.6)continue
    // A post at every bend and at the ends of the flights, others between them.
    const marks=[from,...[...bends,...runsOf(g).flatMap(r=>[r.from,r.to])].filter(s=>s>from+.35&&s<to-.35).sort((p,q)=>p-q).filter((s,k,l)=>!k||s-l[k-1]>.35),to],at=[from]
    for(let k=1;k<marks.length;k++){const n=Math.max(1,Math.ceil((marks[k]-marks[k-1])/RAIL.apart));for(let i=1;i<=n;i++)at.push(marks[k-1]+(marks[k]-marks[k-1])*i/n)}
    let run=[]
    const end=()=>{if(run.length>1)out.push({side,at:run});run=[]}
    for(const s of at){if(!free(s,side)){end();continue}if(run.length&&!open(run.at(-1),s,side))end();run.push(s)}
    end()
  }
  return out
}
