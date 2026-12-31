// B2157: how a mapped stair becomes flights and landings: its line on the map, the number of its steps (if the map has one) and the
// ground measured along it. Pure, for tools/pack-stairs.mjs, which writes server/stairs.json.gz once, and the tests.
// All rises of a stair are equal; what differs along it is where it climbs: the measured ground says where a landing lies.
export const RISE=.155,LEAST=.09,MOST=.215 // metres a step: the usual one, and what a counted stair may have
const hyp=Math.hypot,median=l=>{const s=[...l].sort((a,b)=>a-b);return s[s.length>>1]}
export const lengths=line=>{let s=0;return line.map((p,k)=>s+=k?hyp(p[0]-line[k-1][0],p[1]-line[k-1][1]):0)}
// The point s metres along a line, on past its ends too, with the heading there.
export function pointAt(line,s,along=lengths(line)){
  let k=1;while(k<line.length-1&&along[k]<s)k++
  const [a,b]=[line[k-1],line[k]],l=along[k]-along[k-1]||1,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,t=s-along[k-1]
  return {x:a[0]+dx*t,z:a[1]+dz*t,dx,dz}
}
// How many steps: the map's count where the measured rise bears it out, else as many as the usual rise makes of it.
// {n, rise, counted: whether it is the map's}; null where there is less than two steps to climb.
// A long stair in a park climbs more than its steps do, as its treads lean (889,-419: 7 m by 30 steps on 35 m): `riser` is then less
// than the rise a step, and the tread behind it climbs the rest.
export function countOf(rise,count=0,total=0){
  if(!(rise>=.25))return null
  const r=count?rise/count:0
  if(count>1&&r>=LEAST&&r<=MOST)return {n:count,rise:r,counted:true}
  if(count>1&&r>MOST&&r<=.3&&total/count>.6&&(r-RISE)/(total/count)<.16)return {n:count,rise:r,riser:RISE,counted:true}
  const n=Math.max(2,Math.round(rise/RISE));return {n,rise:rise/n,counted:false}
}
// Where along `total` metres the stair climbs: [[s0,s1,up]…], up whether it is a flight. profile[i]: the ground's height at i*STEP metres,
// from its foot (h0) to its top (h1), n the steps. Every tread of a stair is as deep as the others; how deep, and where the landings lie,
// is what comes closest to the measured ground, a landing being worth its while only where it brings the stair clearly closer to it.
export const STEP=.25,DEPTHS=[.28,.3,.32,.35,.4,.5,.65,.85,1.1],PAD=1,WORTH=.08
// level: stretches [from,to] that must lie in a landing, for the line bends there; one at an end may leave a landing outermost. null: no room.
export function flightsOf(profile,total,n,level=[]){
  const N=Math.max(2,Math.round(total/STEP)),ds=total/N,h0=profile[0],h1=profile.at(-1),at=i=>{const u=i/N*(profile.length-1),k=Math.min(profile.length-2,Math.floor(u));return profile[k]+(profile[k+1]-profile[k])*(u-k)}
  let best=null
  const flat=Array.from({length:N},(_,i)=>level.some(([a,b])=>(i+1)*ds>a+1e-6&&i*ds<b-1e-6)),open=N-flat.filter(Boolean).length,first=flat.slice(0,2).some(Boolean),last=flat.slice(-2).some(Boolean)
  if(level.length&&open*ds<n*.24)return null
  const own=open*ds/n,tries=[open,...level.length?[open-1,open-2,open-4]:[]].filter(m=>!level.length||m>=2&&m*ds>=n*.22)
  for(const d of DEPTHS)if(d<own*.97){const m=Math.round(n*d/ds);if(m>=2&&N-m>=Math.ceil(PAD/ds)&&!tries.includes(m))tries.push(m)}
  for(const m of tries){ // m of the N pieces climb
    const pad=Math.ceil(PAD/ds),W=m+1,cost=[new Float64Array((N+1)*W).fill(Infinity),new Float64Array((N+1)*W).fill(Infinity)],from=[new Int32Array((N+1)*W),new Int32Array((N+1)*W)]
    const err=(i,j)=>{const e=h0+(h1-h0)*j/m-at(i);return e*e*ds}
    // On a flight (0) one piece at a time; a landing (1) at least PAD long, level.
    cost[0][0]=0
    if(first&&pad<N){let c=WORTH;for(let e=1;e<=pad;e++)c+=err(e,0);cost[1][pad*W]=c;from[1][pad*W]=2}
    for(let i=0;i<N;i++)for(let j=0;j<W;j++){
      const k=i*W+j,a=cost[0][k],b=cost[1][k],go=Math.min(a,b)
      if(go<Infinity&&j<m&&!flat[i]){const c=go+err(i+1,j+1),q=k+W+1;if(c<cost[0][q]){cost[0][q]=c;from[0][q]=a<=b?0:1}}
      if(b<Infinity){const c=b+err(i+1,j),q=k+W;if(c<cost[1][q]){cost[1][q]=c;from[1][q]=1}}
      if(a<Infinity&&i&&i+pad<N){let c=a+WORTH;for(let e=1;e<=pad;e++)c+=err(i+e,j);const q=k+pad*W;if(c<cost[1][q]){cost[1][q]=c;from[1][q]=2}}
    }
    const end=N*W+m,by=last&&cost[1][end]<cost[0][end]?1:0,sum=cost[by][end];if(!(sum<Infinity))continue
    if(best&&sum>=best.cost-1e-9)continue
    const runs=[];let i=N,j=m,on=by
    while(i>0){
      const was=from[on][i*W+j],step=on&&was===2?pad:1
      if(runs[0]?.[2]===!on)runs[0][0]=(i-step)*ds;else runs.unshift([(i-step)*ds,i*ds,!on])
      i-=step;if(!on)j--;on=was===2?0:on?1:was
    }
    best={cost:sum,runs}
  }
  if(!best)return null
  // A whole number of steps to a flight.
  const ups=best.runs.filter(r=>r[2]),climb=ups.reduce((s,r)=>s+r[1]-r[0],0)
  let left=n;const share=ups.map(r=>{const v=(r[1]-r[0])/climb*n,k=Math.max(1,Math.floor(v));left-=k;return {k,rest:v-k}})
  for(const q of [...share].sort((a,b)=>b.rest-a.rest))if(left>0){q.k++;left--}
  while(left<0){const q=share.reduce((a,b)=>b.k>a.k?b:a);q.k--;left++}
  let u=0;const out=best.runs.map(([a,b,up])=>({from:a,to:b,steps:up?share[u++].k:0}))
  // A single step before or after a landing goes over to the flight on its other side, where that has room for it.
  const deep=climb/n
  for(let k=0;k<out.length;k++)if(out[k].steps===1&&out.length>2)for(const e of [2,-2]){
    const q=out[k+e],pad=out[k+e/2];if(!q?.steps||pad.to-pad.from<deep+.5)continue
    if(level.some(([a,b])=>b>pad.from&&a<pad.to&&(e>0?b>pad.to-deep:a<pad.from+deep)))continue // its bend stays on it
    q.steps++;if(e>0){pad.from=out[k].from;q.from=pad.to-=deep}else{pad.to=out[k].to;q.to=pad.from+=deep}
    out.splice(k,1);const [a,b]=[out[k-1],out[k]];if(a&&b&&!a.steps&&!b.steps){a.to=b.to;out.splice(k,1)}
    k--;break
  }
  return out
}
// Its line without what only wavers: a corner nearer than `most` to the straight line between its neighbours goes.
export function straighter(line,most){
  let far=0,at=0;const [a,b]=[line[0],line.at(-1)],l=hyp(b[0]-a[0],b[1]-a[1])||1
  for(let k=1;k<line.length-1;k++){const d=Math.abs((line[k][0]-a[0])*(b[1]-a[1])-(line[k][1]-a[1])*(b[0]-a[0]))/l,u=((line[k][0]-a[0])*(b[0]-a[0])+(line[k][1]-a[1])*(b[1]-a[1]))/l,e=Math.max(d,-u,u-l);if(e>far){far=e;at=k}}
  return far<=most?[a,b]:[...straighter(line.slice(0,at+1),most).slice(0,-1),...straighter(line.slice(at),most)]
}
// Where it bends still, there is a landing, so long that the flights before and after it meet it square: [[from,to]…], null where it turns back.
export function bendsOf(line,half){
  const along=lengths(line),out=[]
  for(let k=1;k<line.length-1;k++){
    const [a,b,c]=[line[k-1],line[k],line[k+1]],t=Math.abs(Math.atan2((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]),(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])))
    if(t>2.1)return null
    const r=half*Math.tan(t/2)+.15;out.push([along[k]-r,along[k]+r])
  }
  return out
}
// The stair's line with a height at every end of a flight and at every bend: [[x,z,h]…]. line: from its foot to its top; h0, h1 there. Every
// flight is straight, its treads square to it; a bend lies on a landing, and one before the first step or after the last is left out with
// the level stretch it is on. null where its bends leave the steps no room.
export function layStair(line,h0,h1,n,profile,half=1){
  const along=lengths(line),total=along.at(-1),level=bendsOf(line,half);if(!level)return null
  const runs=flightsOf(profile,total,n,level);if(!runs)return null
  const r=(h1-h0)/n,cuts=[[0,h0]];let h=h0;for(const q of runs){h+=q.steps*r;cuts.push([q.to,h])}
  const bent=q=>!q.steps&&level.some(([a,b])=>b>q.from&&a<q.to)
  if(bent(runs[0]))cuts[0][0]=runs[0].to-Math.min(.3,Math.min(...level.map(([a,b])=>(b-a)/2))-.05)
  if(bent(runs.at(-1)))cuts.at(-1)[0]=runs.at(-1).from+Math.min(.3,Math.min(...level.map(([a,b])=>(b-a)/2))-.05)
  const high=s=>{for(let k=1;k<cuts.length;k++)if(s<=cuts[k][0]||k===cuts.length-1){const [a,b]=[cuts[k-1],cuts[k]];return a[1]+(b[1]-a[1])*Math.min(1,(s-a[0])/(b[0]-a[0]||1))}}
  const s0=cuts[0][0],s1=cuts.at(-1)[0],all=[...cuts.map(c=>c[0]),...along.slice(1,-1).filter(s=>s>s0+.02&&s<s1-.02&&!cuts.some(c=>Math.abs(c[0]-s)<.02))].sort((a,b)=>a-b)
  return all.map(s=>{const p=pointAt(line,s,along);return [p.x,p.z,high(s)]})
}
// Where the climb begins and ends: the map's line without the level stretch before its first step and after its last, but for `room` metres.
// {line, cut}: cut whether anything went. A step or two far from all the others is the slope of the street there.
export function trimmed(line,runs,room=.5){
  runs=[...runs];const lone=(q,pad)=>runs.length>3&&q.steps&&q.steps<3&&pad.to-pad.from>=3
  if(lone(runs[0],runs[1])){const [q]=runs.splice(0,1);runs[0]={...runs[0],from:q.from}}
  if(lone(runs.at(-1),runs.at(-2))){const q=runs.pop();runs.push({...runs.pop(),to:q.to})}
  const total=runs.at(-1).to,a=runs[0].steps?0:Math.max(0,runs[0].to-room),b=runs.at(-1).steps?total:Math.min(total,runs.at(-1).from+room)
  if(a<.3&&total-b<.3)return {line,cut:false}
  const along=lengths(line),on=s=>{const p=pointAt(line,s,along);return [p.x,p.z]}
  return {line:[on(a),...line.filter((_,k)=>along[k]>a+.05&&along[k]<b-.05),on(b)],cut:true}
}
// The measured ground along a line, each STEP metres, over the middle half of its width; the ends looked at a little outside, where one
// stands before the first step and after the last. ground(x,z): metres.
export function profileOf(line,ground,side=.4){
  const along=lengths(line),total=along.at(-1),n=Math.max(2,Math.round(total/STEP))
  const at=s=>{const p=pointAt(line,s,along);return median([-side,0,side].map(c=>ground(p.x-p.dz*c,p.z+p.dx*c)))}
  const out=Array.from({length:n+1},(_,i)=>at(i*total/n));out[0]=median([-1,-.6,-.2].map(at));out[n]=median([.2,.6,1].map(e=>at(total+e)));return out
}

// ---- The ground round the stairs ----
// The page's ground is a mesh with a corner each CELL metres (streets.js), the elevation model under it one each 19 m: a bank eight metres
// high is a gentle slope there. So round every stair the corners take the measured heights, eased out into the model, and under the steps
// they go down as far as it takes that the mesh stays under every tread.
export const CELL=300/96,nodeAt=(I,J)=>[-150+I*CELL,-150+J*CELL],nodeOf=v=>(v+150)/CELL
export const soft=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// The three corners of the mesh's triangle a point lies in, with their shares: [[I,J,share],…] (as streets.js terrain()).
export function corners(x,z){
  const u=nodeOf(x),v=nodeOf(z),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  return a+b<=1?[[i,j,1-a-b],[i+1,j,a],[i,j+1,b]]:[[i+1,j+1,a+b-1],[i+1,j,1-b],[i,j+1,1-a]]
}
// The streets one drives on, and which corners of a tile's mesh their ground hangs on, kerb and all: those keep the heights they had, or the
// street would lean by the stair. Over FADE metres from there the measured ground comes in.
export const KERB=.5,FADE=5,drivable=w=>w.width>=4&&!w.bridge&&!w.passage
export function underStreets(ways,x0,z0){ // x0,z0 the tile's middle: Uint8Array of 97×97 corners
  const out=new Uint8Array(97*97),I0=Math.round(nodeOf(x0-150)),J0=Math.round(nodeOf(z0-150))
  for(const w of ways)if(drivable(w)){
    const al=lengths(w.line),T=al.at(-1),r=w.width/2+KERB+.15,n=Math.ceil(T/.45),m=Math.ceil(2*r/.45)
    for(let i=0;i<=n;i++){const p=pointAt(w.line,T*i/n,al);if(Math.abs(p.x-x0)>150+r||Math.abs(p.z-z0)>150+r)continue
      for(let k=0;k<=m;k++){const c=-r+2*r*k/m;for(const [I,J,s] of corners(p.x-p.dz*c,p.z+p.dx*c)){const u=I-I0,v=J-J0;if(s>1e-6&&u>=0&&v>=0&&u<97&&v<97)out[v*97+u]=1}}}
  }
  return out
}
export const onStreet=(ways,x,z,r=KERB)=>ways.some(w=>drivable(w)&&nearestOn(w.line,x,z)?.d<w.width/2+r)
export function nearestOn(line,x,z){
  let best=null,s=0
  for(let k=1;k<line.length;k++){
    const [a,b,h=0]=line[k-1],[c,d,i=0]=line[k],dx=c-a,dz=d-b,l=hyp(dx,dz);if(l<1e-6)continue
    const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l/l)),e=hyp(x-a-dx*f,z-b-dz*f)
    if(!best||e<best.d)best={d:e,s:s+l*f,h:h+(i-h)*f,dx:dx/l,dz:dz/l};s+=l
  }
  return best
}
// Points over a stair's footprint, a little past its edges, with the height the mesh may have there at most. under: how far below the line
// over the treads' inner edges, so that what is painted on the ground stays hidden too; nothing at the very ends, where it is the ground.
export const UNDER=.1
export function* footprint(line,half,step=.4){
  const along=lengths(line),total=along.at(-1),n=Math.ceil(total/step)
  for(let i=0;i<=n;i++){
    const s=total*i/n,p=pointAt(line,s,along),h=nearestOn(line,p.x,p.z).h,most=h-UNDER*Math.min(1,s/.5,(total-s)/.5)
    for(const c of [-half-.05,-half/2,0,half/2,half+.05])yield {x:p.x-p.dz*c,z:p.z+p.dx*c,most,s,h}
  }
}
// nodes: Map 'I,J' → {h, free (0–1: how gladly it is moved), low, top (no lower, no higher than this)}. Moves the corners until nowhere at
// the points the mesh stands over `most`, nor under `least` (the ground at a stair's ends). Returns by how much it still stands over at the
// worst, metres. Where a wall stands by the end both cannot be: after `both` rounds the steps come first, then by `slack` less than asked. A point
// that hangs almost wholly on corners that stay is let be: the rest would have to go metres down for it.
export function fitUnder(points,nodes,rounds=700,both=450){
  const list=[...points].map(q=>({most:q.most,slack:q.slack||0,least:q.least??-Infinity,at:corners(q.x,q.z).map(([i,j,w])=>[nodes.get(i+','+j),w]).filter(([n,w])=>n&&w>1e-6)})).filter(q=>q.at.reduce((s,[n,w])=>s+(n.free?w:0),0)>.25),ends=list.some(q=>q.least>-Infinity)
  let worst=0
  for(let r=ends?0:both;r<rounds;r++){
    const late=r>=both;worst=0
    for(const {most,slack,least,at} of list){
      let h=0,k=0;for(const [n,w] of at){h+=n.h*w;k+=w*w*n.free}
      const low=!late&&h<least-.002,over=low?h-least:h-most-(late&&ends?slack:0);if(!low&&over<=.002||k<1e-9)continue
      if(low){worst=Math.max(worst,-over);for(const [n,w] of at)n.h=Math.min(Math.max(n.h,n.top??Infinity),n.h-over*w*n.free/k);continue}
      worst=Math.max(worst,over);for(const [n,w] of at)n.h=Math.max(Math.min(n.h,n.low??-Infinity),n.h-(over+.002)*w*n.free/k)
    }
    if(worst<.005){if(late)break;r=both-1}
  }
  return worst
}
