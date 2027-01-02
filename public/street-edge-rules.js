// B1746: where the carriageways' edges run, all together, so that kerbs, islands and pavements are whole.
//
// flares(): a street that is wider in its next way widens to it over 10-40 m, not in one step. The narrower way carries
// the change (way.flare); flareAt(way,s,side) is the asphalt it adds beside its own width, and widthAt(way,s) its width.
// Whatever stands at a street's edge reads it from here: the asphalt, kerb and pavement (streets.js), the kerb's lift
// (kerb-rules.js), the posts, the parked cars. The lanes keep their way's width: the new one starts where it is whole.
//
// islands(): the ground left between the carriageways of a tile, measured on a grid of STEP metres over all their asphalt
// at once. What is narrower than two radii (ISLAND.round) is asphalt, so nothing sticks out through a junction as a sliver
// of grass and kerb; what is wider is an island with round points and one kerb round it, if it is ISLAND.wide somewhere. Before, each way
// measured the gap to its neighbour alone, so an island ended or was torn wherever a way did, or a third one crossed.
// Pure, for the tile worker (tile-prep-rules.js) and the tests.
import {streetAt} from './place-rules.js' // B2264
import {look} from './road-surface.js'

// B2263: 10 m along for a metre aside, as the road design norm has it at least; at 5 m a highway grew in a corner.
export const FLARE={least:.4,slope:10,min:10,max:40}
// B2448: a road outside the towns (way.sec) takes longer over it: KT 025 J13 3.5 asks 50 to 100 m, and a piece of road here is 100 m long.
export const LONG={least:.2,slope:60,min:30,max:60}
// ease: metres over which the kerb rises behind an island's point; cut: the square metres of asphalt that round a plain corner;
// under: how far the kerb runs on under the asphalt beside it.
export const ISLAND={round:.9,wide:2.5,kerb:.5,small:3,ring:140,end:14,ease:1.2,cut:.5,under:.12}
// asphalt: another carriageway's (road-joins.js measures the gap to it).
export const PAST={filled:0,ground:1,asphalt:2}
// What lies past a way's edge s metres along it, measured every metre; undefined where it was not.
export function pastEdge(way,s,side){
  const o=way?.beside?.open
  if(!o)return undefined
  const l=side<0?o.r:o.l
  return l[Math.min(l.length-1,Math.max(0,Math.round(s)))]
}
export const filledAt=(way,s,side)=>pastEdge(way,s,side)===PAST.filled
const STEP=.5,FAR=2.4,WAIST=2.5
const car=w=>w?.width>=5&&!w.passage&&w.line?.length>1,wheels=w=>w?.width>3&&!w.passage&&w.line?.length>1 // and yard lanes
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const lengthOf=line=>line.reduce((s,p,k)=>k?s+Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0,0)
const key=([x,z])=>x.toFixed(1)+','+z.toFixed(1)

// Metres of asphalt a way adds beside its width s metres along it, on its right (side -1) or left (+1).
export function flareAt(way,s,side){
  const list=way?.flare
  if(!list)return 0
  let out=0
  for(let i=0;i<list.length;i++){const f=list[i],d=f.start?s:f.total-s;if(d<f.len)out=Math.max(out,(side<0?f.r:f.l)*(1-smooth(d/f.len)))}
  return out
}
// Half a way's asphalt on the side of x,z, at the point of it nearest to there (B1745: what stands by a street).
export function halfAt(way,x,z){
  const half=way.width/2,line=way.line
  if(!way.flare)return half
  let best=Infinity,at=0,side=1,s=0
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],dx=line[k][0]-a,dz=line[k][1]-b,l=Math.hypot(dx,dz)||1,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(l*l))),d=Math.hypot(x-a-dx*f,z-b-dz*f)
    if(d<best){best=d;at=s+l*f;side=(x-a)*dz-(z-b)*dx>0?1:-1}
    s+=l
  }
  return half+flareAt(way,at,side)
}
export const widthAt=(way,s)=>way.width+flareAt(way,s,-1)+flareAt(way,s,1)
// Whether a stretch of a way from s to t metres along it touches a flare.
export const flared=(way,s,t)=>!!way?.flare?.some(f=>f.start?s<f.len:t>f.total-f.len)
// How far from its ends (start, end) a way's edges move.
export const flareEnds=way=>[true,false].map(start=>Math.max(0,...(way?.flare||[]).filter(f=>f.start===start).map(f=>f.len)))

// Sets way.flare where a way goes on nearly straight in a wider one. forks: their entry patches make the change there.
// Not on a side where another street leaves the node: its mouth lies there.
export function flares(ways,forks=[]){
  const at=new Map(),forked=new Set(forks.map(f=>f.key))
  for(const w of ways)if(car(w)){
    delete w.flare
    w.line.forEach((p,k)=>{
      const q=key(p),end=k===0||k===w.line.length-1
      if(!at.has(q))at.set(q,[])
      for(const n of [k-1,k+1])if(w.line[n]){const l=Math.hypot(w.line[n][0]-p[0],w.line[n][1]-p[1])||1;at.get(q).push({w,end,start:k===0,d:[(w.line[n][0]-p[0])/l,(w.line[n][1]-p[1])/l]})}
    })
  }
  const dot=(a,b)=>a.d[0]*b.d[0]+a.d[1]*b.d[1],firm=w=>look(w).paved&&!w.bridge,loose=w=>w.sec&&!look(w).paved&&!w.bridge
  for(const [q,arms] of at){
    if(arms.length<2||forked.has(q))continue
    const open=arms.filter(a=>a.end)
    for(;;){
      let best=null,straight=-.82
      for(let i=0;i<open.length;i++)for(let j=i+1;j<open.length;j++)if(open[i].w!==open[j].w){const c=dot(open[i],open[j]);if(c<straight){straight=c;best=[open[i],open[j]]}}
      if(!best)break
      for(const a of best)open.splice(open.indexOf(a),1)
      const [slim,wide]=best[0].w.width<best[1].w.width?best:[best[1],best[0]],extra=(wide.w.width-slim.w.width)/2
      const rule=slim.w.sec&&wide.w.sec?LONG:FLARE
      if(extra<rule.least||!(firm(slim.w)&&firm(wide.w)||loose(slim.w)&&loose(wide.w)))continue
      const others=arms.filter(a=>a!==slim&&a!==wide),total=lengthOf(slim.w.line)
      if(others.some(a=>dot(a,slim)>.8))continue // branches side by side
      // + where an arm leaves to the left of the way's own direction (streets.js: side +1).
      const turn=slim.start?1:-1,sideOf=a=>Math.sign(slim.d[1]*a.d[0]-slim.d[0]*a.d[1])*turn,free=side=>others.every(a=>sideOf(a)!==side)
      const len=Math.min(total/2,Math.max(rule.min,Math.min(rule.max,extra*rule.slope)))
      const r=free(-1)?extra:0,l=free(1)?extra:0
      if(r||l)(slim.w.flare??=[]).push({start:slim.start,total,len,r,l})
    }
  }
}

// The islands of a square of 2*half metres round `at`: {rings, fill}.
// rings: [{way, inner, outer}] kerbs: their points along the ground and along the asphalt, a pair at each corner, split
//   where the way whose edge it is changes. Only where the way has no pavement there (bits): that has its own kerb.
// fill: [{way, polys, top}] asphalt over the ground that is no island, as [corners, x, z, x, z, …] one after another; top: over a pavement that runs into it as well (not
//   in the plain corner of two streets).
// tips: [x,z] where an island comes to a point, for the kerb's lift (kerb-rules.js).
// And each way's way.beside gets open.r and open.l, what lies past its edge every metre (PAST).
export function islands(ways,forks,at,bits,half=168){
  const out={rings:[],fill:[],tips:[]},cars=ways.filter(wheels)
  // Bridges by themselves, for what lies between two of them.
  for(const deck of [false,true])if(!deck||cars.filter(w=>w.bridge&&w.width>=5).length>1)layer(cars,forks||[],at,bits,half,deck,out)
  // Two points that touch are one island's waist: the kerb runs on there.
  out.tips=out.tips.filter((p,i)=>!out.tips.some((q,k)=>k!==i&&Math.hypot(p[0]-q[0],p[1]-q[1])<WAIST))
  return out
}
// The grids, used again from tile to tile (5 MB; making them anew took longer than filling them).
let grids=null
const n2=v=>Math.round(v*100)/100
// Rows of grid points inside a convex shape given as half planes [a,b,c]: a x + b z + c >= 0, all in grid steps.
function rows(n,z0,z1,planes,visit){
  for(let j=Math.max(0,Math.ceil(z0)),e=Math.min(n-1,Math.floor(z1));j<=e;j++){
    let lo=0,hi=n-1
    for(let k=0;k<planes.length;k+=3){
      const a=planes[k],c=planes[k+1]*j+planes[k+2]
      if(a>1e-9)lo=Math.max(lo,-c/a);else if(a<-1e-9)hi=Math.min(hi,-c/a);else if(c<0){hi=-1;break}
    }
    for(let i=Math.ceil(lo);i<=hi;i++)visit(i,j)
  }
}
function layer(cars,forks,[cx,cz],bits,half,deck,out){
  const R=ISLAND.round,n=Math.ceil(2*half/STEP)+1,x0=cx-half,z0=cz-half,S=STEP
  if(grids?.D.length!==n*n)grids={D:new Float32Array(n*n),own:new Int32Array(n*n),N:new Float32Array(n*n),top:new Uint8Array(n*n),next:new Int32Array(2*n*n),ahead:new Uint8Array(2*n*n)}
  const {D,own,N,top,next,ahead}=grids;D.fill(9);own.fill(-1);N.fill(9);top.fill(0) // metres to the nearest asphalt (0 and less: on it), and to which piece
  const span=(a,b,o)=>[Math.max(0,Math.ceil((a-o)/S)),Math.min(n-1,Math.floor((b-o)/S))]
  const table=[] // the pieces: [carriageway, start x, z, direction x, z, length, metres along the way]
  // Marks the ground beside the straight from ax,az on, from metre f0 to f1 along it: how far it lies from the asphalt.
  // lo, hi: whether the asphalt ends there. wide(t,side): its half width, t 0..1 along.
  const strip=(A,ax,az,dx,dz,len,lo,hi,reach,wide,id,add)=>{
    const X=(ax-x0)/S,Z=(az-z0)/S,w=reach/S,f0=lo?-FAR/S:0,f1=(hi?len+FAR:len)/S,far=add
    const zs=[Z+dz*f0-dx*w,Z+dz*f0+dx*w,Z+dz*f1-dx*w,Z+dz*f1+dx*w]
    rows(n,Math.min(...zs),Math.max(...zs),[dx,dz,-X*dx-Z*dz-f0+1e-6,-dx,-dz,X*dx+Z*dz+f1+1e-6,dz,-dx,-X*dz+Z*dx+w,-dz,dx,X*dz-Z*dx+w],(i,j)=>{
      const u=(i-X)*S,v=(j-Z)*S,f=u*dx+v*dz,lat=u*dz-v*dx,over=Math.abs(lat)-(typeof wide==='number'?wide:wide(Math.max(0,Math.min(1,f/len)),lat)),past=Math.max(lo?-f:-1,hi?f-len:-1)
      const d=over>0&&past>0?Math.sqrt(over*over+past*past):Math.max(over,past),q=j*n+i
      if(d<far&&d<A[q]){A[q]=d;if(id>=0)own[q]=id}
    })
  }
  // And round a corner of a line, past the end of the piece along dx,dz and before the start of the one along ux,uz.
  const corner=(A,[x,z],dx,dz,ux,uz,r,id,far)=>{
    const X=(x-x0)/S,Z=(z-z0)/S,w=(r+far)/S
    rows(n,Z-w,Z+w,[dx,dz,-X*dx-Z*dz,-ux,-uz,X*ux+Z*uz,1,0,w-X,-1,0,w+X],(i,j)=>{const u=i-X,v=j-Z,d=Math.sqrt(u*u+v*v)*S-r,q=j*n+i;if(d<far&&d<A[q]){A[q]=d;if(id>=0)own[q]=id}})
  }
  const ends=new Map() // node -> the carriageways that end or pass there
  for(const [id,w] of cars.entries())w.line.forEach((p,k)=>{const q=key(p);let l=ends.get(q);if(!l)ends.set(q,l=[]);l.push(id,k===0?1:k===w.line.length-1?-1:0)})
  const mine=id=>!!cars[id].bridge===deck,ours=id=>!deck||mine(id),starts=new Map() // ours: by the ground's layer the bridges' first metres too
  for(const [id,w] of cars.entries()){
    // Of the other level only the first metres past a node both share, so an island runs on over a bridge's end.
    const near=mine(id)?null:[w.line[0],w.line.at(-1)].map(p=>ends.get(key(p)).some((o,k)=>k%2===0&&mine(o)))
    if(near&&!near[0]&&!near[1])continue
    const total=lengthOf(w.line),hw=w.width/2,last=w.line.length-1
    let s=0,before=null
    for(let k=1;k<=last;k++){
      const [x,z]=w.line[k-1],[u,v]=w.line[k],len=Math.hypot(u-x,v-z)
      if(len<.02)continue
      const dx=(u-x)/len,dz=(v-z)/len,move=flared(w,s,s+len),far=hw+FAR
      if(near&&!(near[0]&&s<15||near[1]&&s+len>total-15)||Math.min(x,u)>cx+half+far||Math.max(x,u)<cx-half-far||Math.min(z,v)>cz+half+far||Math.max(z,v)<cz-half-far){s+=len;before=null;continue}
      const at=table.length
      table.push([id,x,z,dx,dz,len,s])
      const s1=s,wide=move?(t,lat)=>hw+flareAt(w,s1+t*len,lat>0?1:-1):hw,most=move?hw+Math.max(...w.flare.map(f=>Math.max(f.r,f.l))):hw
      strip(D,x,z,dx,dz,len,k===1,k===last,most+FAR,wide,at,FAR)
      if(before)corner(D,w.line[k-1],before[0],before[1],dx,dz,hw+(move?flareAt(w,s,before[0]*dz-before[1]*dx>0?-1:1):0),at,FAR)
      if(k===1)starts.set(id,[at])
      if(k===last){if(!starts.has(id))starts.set(id,[]);starts.get(id)[1]=at}
      before=[dx,dz];s+=len
    }
  }
  // Where a way goes on as the next the bend between them is closed (road-bends.js), as wide as the narrower.
  for(const [q,list] of ends)if(list.length>2){
    const here=[];for(let k=0;k<list.length;k+=2)if(!here.includes(list[k]))here.push(list[k])
    if(here.length<2||!list.some((e,k)=>k%2&&e&&mine(list[k-1])))continue
    here.sort((a,b)=>cars[b].width-cars[a].width)
    const id=here[1],at=starts.get(id)?.find(v=>v!==undefined)
    if(at!==undefined){const p=q.split(',').map(Number);corner(D,p,0,0,0,0,cars[id].width/2,at,FAR)}
  }
  // A fork's entry (road-joins.js).
  for(const f of forks)if(f.patch&&!!f.a.way.bridge===deck){
    const at=starts.get(cars.indexOf(f.a.way))?.find(v=>v!==undefined),P=f.patch,turn=Math.sign(P.reduce((s,p,i)=>{const q=P[(i+1)%4];return s+p[0]*q[1]-q[0]*p[1]},0)),planes=[]
    if(at===undefined)continue
    P.forEach((p,k)=>{const q=P[(k+1)%4],a=-(q[1]-p[1])*turn,b=(q[0]-p[0])*turn;planes.push(a,b,(a*(x0-p[0])+b*(z0-p[1]))/S)})
    rows(n,(Math.min(...P.map(p=>p[1]))-z0)/S,(Math.max(...P.map(p=>p[1]))-z0)/S,planes,(i,j)=>{const q=j*n+i;if(D[q]>-.5){D[q]=-.5;own[q]=at}})
  }

  // The line R metres in from the asphalt, the ground past it on its left: round pieces of ground at least 2 R wide.
  const from0=[] // next: an edge of the grid -> the next one, plus 1; both are empty again when the lines are followed
  const cross=e=>{const i=e>>1,a=D[i],b=D[e&1?i+n:i+1],t=(R-a)/(b-a),x=x0+i%n*STEP,z=z0+Math.floor(i/n)*STEP;return e&1?[x,z+t*STEP]:[x+t*STEP,z]}
  for(let j=0;j<n-1;j++)for(let i=0,a=j*n,l=D[a]>R,m=D[a+n]>R;i<n-1;i++,a++){
    const o=D[a+1]>R,p=D[a+1+n]>R,plain=l===m&&o===p&&l===o,c=plain?0:(l?1:0)|(o?2:0)|(p?4:0)|(m?8:0)
    l=o;m=p
    if(plain)continue
    const E=[2*a,2*(a+1)+1,2*(a+n),2*a+1],into=k=>!(c>>k&1)&&(c>>((k+1)&3)&1),from=k=>(c>>k&1)&&!(c>>((k+1)&3)&1)
    for(let k=0;k<4;k++)if(from(k)){let m=(k+3)&3;while(!into(m))m=(m+3)&3;next[E[k]]=E[m]+1;ahead[E[m]]=1;from0.push(E[k])}
  }
  const lines=[],middle=(l,f)=>{const [i0,i1]=span(Math.min(...l.map(p=>p[0])),Math.max(...l.map(p=>p[0])),x0),[j0,j1]=span(Math.min(...l.map(p=>p[1])),Math.max(...l.map(p=>p[1])),z0);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)f(j*n+i)}
  const follow=e=>{const l=[cross(e)];for(let q=next[e];q;q=next[e]){next[e]=0;e=q-1;l.push(cross(e))}return {line:l,end:e}}
  for(const e of from0)if(!ahead[e])lines.push({...follow(e),closed:false})
  for(const e of from0)if(next[e])lines.push({...follow(e),closed:true})
  for(const e of from0)ahead[e]=0
  for(const l of lines)if(!l.closed)ahead[l.end]=0
  // N: metres to that line
  for(const l of lines){
    const area=l.closed?l.line.reduce((s,p,i)=>{const q=l.line[(i+1)%l.line.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2:Infinity
    l.around=l.closed&&area>0?lengthOf(l.line):Infinity
    if(area>0&&l.closed){
      let wide=0
      if(area<200&&area>=ISLAND.small)middle(l.line,q=>{if(wide<ISLAND.wide/2&&D[q]>wide&&inside(l.line,x0+q%n*STEP,z0+Math.floor(q/n)*STEP))wide=D[q]})
      if(area<200&&(area<ISLAND.small||wide<ISLAND.wide/2)){ // too small or too narrow to be one
        middle(l.line,q=>{if(D[q]>R&&inside(l.line,x0+q%n*STEP,z0+Math.floor(q/n)*STEP))D[q]=R-.01})
        l.gone=true;continue
      }
    }
    l.line=slim(l.line,.05)
    let was=null
    const L=l.line,far=R+.8,go=k=>{
      const [x,z]=L[k-1],[u,v]=L[k],len=Math.hypot(u-x,v-z)
      if(len<.01)return null
      const dx=(u-x)/len,dz=(v-z)/len
      strip(N,x,z,dx,dz,len,false,false,far,0,-1,far)
      if(was)corner(N,L[k-1],was[0],was[1],dx,dz,0,-1,far)
      return was=[dx,dz]
    }
    for(let k=1;k<L.length;k++)go(k)
    if(l.closed&&was&&L.length>2){const [x,z]=L[0],[u,v]=L[1],len=Math.hypot(u-x,v-z)||1;corner(N,L[0],was[0],was[1],(u-x)/len,(v-z)/len,0,-1,far)}
  }
  const off=i=>D[i]>R?0:N[i] // metres from the ground that stays
  // The filled ground: pieces of it, the small ones in the corners of two streets left out.
  const bare=q=>D[q]<=R&&D[q]>0&&N[q]>R+.04,todo=[],filled=[]
  for(let q0=n;q0<n*n-n;q0++)if(!top[q0]&&bare(q0)){
    todo.length=0;todo.push(q0);top[q0]=1
    for(let h=0;h<todo.length;h++)for(const q of [todo[h]+1,todo[h]-1,todo[h]+n,todo[h]-n])if(q>=0&&q<n*n&&!top[q]&&bare(q)){top[q]=1;todo.push(q)}
    // Between yards' lanes, and by a road that is not paved, the ground stays as it is.
    let street=false,rough=false
    for(const q of todo)if(own[q]>=0){ // B2263: the middle of a small island that is none can lie past every way's reach
      const w=cars[table[own[q]][0]];if(w.width>=5)street=true;if(!look(w).paved)rough=true}
    if(rough||!street){for(const q of todo)top[q]=3;continue}
    if(todo.length*STEP*STEP<ISLAND.cut)for(const q of todo)top[q]=2
    // And its rim, up to the kerb.
    for(const q of todo)for(const o of [1,-1,n,-n,n+1,n-1,1-n,-1-n]){const p=q+o;if(p>=0&&p<n*n&&!top[p]&&D[p]>-.1&&D[p]<=R&&N[p]>R-.03){top[p]=top[q];filled.push(p)}}
    for(const q of todo)filled.push(q)
  }
  // Whether each way has ground past its edge.
  for(const [id,w] of cars.entries())if(mine(id)&&w.beside){
    const m=Math.floor(lengthOf(w.line))+1,open=w.beside.open={r:new Uint8Array(m).fill(1),l:new Uint8Array(m).fill(1)}
    let k=1,s0=0,len=Math.hypot(w.line[1][0]-w.line[0][0],w.line[1][1]-w.line[0][1])
    for(let s=0;s<m;s++){
      while(k<w.line.length-1&&s>s0+len){s0+=len;k++;len=Math.hypot(w.line[k][0]-w.line[k-1][0],w.line[k][1]-w.line[k-1][1])}
      const [x,z]=w.line[k-1],dx=(w.line[k][0]-x)/(len||1),dz=(w.line[k][1]-z)/(len||1)
      for(const side of [-1,1]){
        const o=side*(w.width/2+flareAt(w,s,side)+.3),X=(x+dx*(s-s0)+dz*o-x0)/STEP,Z=(z+dz*(s-s0)-dx*o-z0)/STEP,a=Math.floor(X),b=Math.floor(Z)
        if(a<4||b<4||a>n-6||b>n-6)continue
        const u=X-a,v=Z-b,q=b*n+a,e=(off(q)*(1-u)+off(q+1)*u)*(1-v)+(off(q+n)*(1-u)+off(q+n+1)*u)*v
        const on=(D[q]*(1-u)+D[q+1]*u)*(1-v)+(D[q+n]*(1-u)+D[q+n+1]*u)*v
        if(on<.05)open[side<0?'r':'l'][s]=PAST.asphalt
        else if(e>R&&[q,q+1,q+n,q+n+1].some(q=>top[q]===1))open[side<0?'r':'l'][s]=PAST.filled
      }
    }
  }
  // The kerbs. A small island by a street has one all round, a street narrower than 6 m has none beside an open lawn.
  for(const l of lines)if(!l.gone){
    const parts=[],whole=l.around<ISLAND.ring&&l.line.some(p=>{const id=own[Math.min(n-1,Math.max(0,Math.round((p[1]-z0)/S)))*n+Math.min(n-1,Math.max(0,Math.round((p[0]-x0)/S)))];return id>=0&&cars[table[id][0]].width>=6})
    for(let k=1;k<l.line.length;k++){
      const [x,z]=l.line[k-1],[u,v]=l.line[k],len=Math.hypot(u-x,v-z)
      if(len<.01)continue
      const nx=(v-z)/len,nz=-(u-x)/len,m=Math.max(1,Math.ceil(len)) // the normal to the asphalt
      for(let a=0;a<m;a++){
        const at=f=>[x+(u-x)*f,z+(v-z)*f],p=at(a/m),q=at((a+1)/m),X=(p[0]+q[0])/2+nx*R*.6,Z=(p[1]+q[1])/2+nz*R*.6
        const id=own[Math.min(n-1,Math.max(0,Math.round((Z-z0)/STEP)))*n+Math.min(n-1,Math.max(0,Math.round((X-x0)/STEP)))],near=id>=0?table[id]:null,mine_=near&&ours(near[0])?cars[near[0]]:null
        const w=mine_&&!whole&&countryside(mine_,near,X,Z)?null:mine_,way=!w||!look(w).paved||!whole&&w.width<6||walked(w,near,X,Z,bits)?null:w,last=parts.at(-1)
        if(a&&last.way===way)last.q=q
        else parts.push({p,q,nx,nz,way,by:w&&look(w).paved&&(whole||w.width>=6)?w:null,lane:w&&look(w).paved&&w.width<6?w:null})
      }
    }
    // The short end of a median where a yard's lane comes through it has a kerb too.
    const count=parts.length
    for(let i=0;i<count;i++)if(!parts[i].way&&parts[i].lane&&(l.closed||i)&&parts[(i+count-1)%count].way){
      let j=i,len=0
      while(j-i<count&&parts[j%count].lane&&!parts[j%count].way){len+=Math.hypot(parts[j%count].q[0]-parts[j%count].p[0],parts[j%count].q[1]-parts[j%count].p[1]);j++}
      if(parts[j%count].way&&(l.closed||j<count)&&len<ISLAND.end)for(let k=i;k<j;k++)parts[k%count].way=parts[k%count].by=parts[k%count].lane
    }
    const at=(X,Z)=>Math.min(n-1,Math.max(0,Math.round((Z-z0)/STEP)))*n+Math.min(n-1,Math.max(0,Math.round((X-x0)/STEP)))
    const first=parts[0],near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.02
    let run=null
    const past=(s,q,turn)=>{const o=R*Math.tan(Math.max(-1.6,Math.min(1.6,turn))/2);return [q[0]-s.nz*o,q[1]+s.nx*o]}
    const pair=(p,nx,nz)=>{run.inner.push([n2(p[0]+nx*(R-ISLAND.kerb)),n2(p[1]+nz*(R-ISLAND.kerb))]);run.outer.push([n2(p[0]+nx*(R+ISLAND.under)),n2(p[1]+nz*(R+ISLAND.under))])}
    parts.forEach((s,i)=>{
      if(!s.way)run=null
      else{
        if(run?.way!==s.way){
          // On to the corner itself where the kerb round it is a pavement's.
          const o=parts[i-1],b=o&&!o.way?Math.atan2(o.nx*s.nz-o.nz*s.nx,o.nx*s.nx+o.nz*s.nz):0
          out.rings.push(run={way:s.way,inner:[],outer:[]});if(b>.1)pair(past(s,s.p,-b),s.nx,s.nz);pair(s.p,s.nx,s.nz)
        }
        pair(s.q,s.nx,s.nz)
      }
      const t=parts[i+1]||(l.closed&&near(s.q,first.p)?first:null)
      if(!t)return
      const turn=Math.atan2(s.nx*t.nz-s.nz*t.nx,s.nx*t.nx+s.nz*t.nz),m=Math.ceil(turn/.4)
      // A point of the island: round, with a kerb though the pavements of its sides meet there.
      const over=turn>.1&&s.by&&t.by&&[R+.2,R+.6].some(o=>{const a=Math.atan2(s.nz+t.nz,s.nx+t.nx);return top[at(s.q[0]+Math.cos(a)*o,s.q[1]+Math.sin(a)*o)]===1})
      if(over){
        out.tips.push([n2(s.q[0]),n2(s.q[1])])
        if(!run){out.rings.push(run={way:s.by,inner:[],outer:[]});pair(s.q,s.nx,s.nz)}
      }else if(!s.way||!t.way){if(s.way&&turn>.1)pair(past(s,s.q,turn),s.nx,s.nz);return}
      if(turn>.01)for(let k=1;k<=m;k++){const c=Math.cos(turn*k/m),e=Math.sin(turn*k/m);pair(s.q,s.nx*c-s.nz*e,s.nx*e+s.nz*c)} // round
      else if(turn<-.01)run=null // the next starts across this one's end
    })
  }
  // The asphalt over what is too narrow: squares as big as fit, cut to the kerb's middle beside an island.
  // A plain corner's lies under the kerb, to its middle; the rest over whatever runs into it, to the kerb's outer edge.
  const must=i=>top[i]===1||top[i]===2,not=i=>D[i]>R||N[i]<=R-.03&&D[i]>-.2
  const emit=(poly,i)=>{const id=own[i]>=0?table[own[i]][0]:-1,w=cars[id];if(!w||!ours(id)||!look(w).paved)return;let f=fills.get(w);if(!f)fills.set(w,f=[[],[]]);f[high?1:0].push(poly.length);for(const [a,b] of poly)f[high?1:0].push(x0+a*STEP,z0+b*STEP)}
  let high=false
  const fills=new Map(),blocks=new Set()
  const square=(a,b,size)=>{
    let some=-1,bad=false
    for(let j=b;j<=b+size&&!(bad&&some>=0);j++)for(let i=a;i<=a+size;i++){const q=j*n+i;if(some<0&&must(q))some=q;if(!bad&&(not(q)||D[q]>=9))bad=true}
    if(some<0)return
    high=false
    for(let j=b;j<=b+size&&!high;j++)for(let i=a;i<=a+size;i++)if(top[j*n+i]===1){high=true;break}
    if(!bad)return emit([[a,b],[a,b+size],[a+size,b+size],[a+size,b]],some)
    if(size>1){const h=size/2;square(a,b,h);square(a+h,b,h);square(a,b+h,h);square(a+h,b+h,h);return}
    const c=[[a,b],[a,b+1],[a+1,b+1],[a+1,b]],g=c.map(([i,j])=>{const q=j*n+i;return (D[q]>R?-.3:N[q]>=9&&D[q]<=0?.5:Math.min(N[q],2*R))-(high?R-.03:R-ISLAND.kerb/2)}),poly=[]
    for(let k=0;k<4;k++){
      const p=c[k],q=c[(k+1)%4],e=g[k],f=g[(k+1)%4]
      if(e>=0)poly.push(p)
      if(e*f<0){const t=e/(e-f);poly.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
    }
    if(poly.length>2)emit(poly,some)
  }
  for(const q of filled){const i=q%n,j=Math.floor(q/n);for(const [a,b] of [[i,j],[i-1,j],[i,j-1],[i-1,j-1]])if(a>=0&&b>=0)blocks.add((b>>3)*1024+(a>>3))}
  for(const k of blocks){const a=(k&1023)*8,b=(k>>10)*8;if(a+8<n&&b+8<n)square(a,b,8)}
  for(const [way,l] of fills)for(const k of [0,1])if(l[k].length)out.fill.push({way,top:!!k,polys:Float32Array.from(l[k])})
}
// B2264: a road outside a settlement of streets runs into its shoulder and the grass: no kerb, but round a small island.
const countryside=(w,[,ax,az,dx,dz,len,s],x,z)=>!!w.rural&&!w.bridge&&!streetAt(w,s+Math.max(0,Math.min(len,(x-ax)*dx+(z-az)*dz)))
// Whether the way has a pavement on the side of x,z there, asked at the middle of the piece of it (road-art.js roads()).
function walked(w,[,ax,az,dx,dz,len,s],x,z,bits){
  if(w.width<6)return false
  const f=Math.max(0,Math.min(len,(x-ax)*dx+(z-az)*dz)),side=(x-ax)*dz-(z-az)*dx>0?1:-1,m=Math.ceil(len/10),j=Math.min(m-1,Math.floor(f/len*m))
  return (bits(w,s+len/m*(j+.5))&(side>0?8:4))!==0&&!filledAt(w,s+f-1.5,side)&&!filledAt(w,s+f,side)&&!filledAt(w,s+f+1.5,side)
}
function inside(line,x,z){
  let hit=false
  for(let i=0,p=line[line.length-1];i<line.length;i++){const q=line[i],b=q[1],d=p[1];if((b>z)!==(d>z)&&x<(p[0]-q[0])*(z-b)/(d-b)+q[0])hit=!hit;p=q}
  return hit
}
// Fewer points for the same line, at most `off` metres from it.
function slim(line,off){
  const n=line.length,keep=new Uint8Array(n),todo=[[0,n-1]],P=new Float64Array(2*n)
  for(let k=0;k<n;k++){P[2*k]=line[k][0];P[2*k+1]=line[k][1]}
  keep[0]=keep[line.length-1]=1
  while(todo.length){
    const [a,b]=todo.pop(),[x,z]=line[a],dx=line[b][0]-x,dz=line[b][1]-z,l=Math.hypot(dx,dz)
    let far=off,at=-1
    if(l<.01){for(let k=a+1;k<b;k++){const d=Math.hypot(P[2*k]-x,P[2*k+1]-z);if(d>far){far=d;at=k}}}
    else for(let k=a+1;k<b;k++){const d=Math.abs((P[2*k]-x)*dz-(P[2*k+1]-z)*dx)/l;if(d>far){far=d;at=k}}
    if(at>0){keep[at]=1;todo.push([a,at],[at,b])}
  }
  return line.filter((_,k)=>keep[k])
}
