// B2425: a road as the smooth curve through its map nodes. OpenStreetMap draws a highway's bend as straight pieces of 20 to 100 m with
// a corner of 3 to 12 degrees at each node; a real one turns evenly. curve() lays a line through the nodes that has one direction at
// each and turns as evenly between them as they allow, in pieces so short that no two turn more than STEP. A node that other ways share
// stays where it is, so junctions, tiles and ways go on meeting there; any other may give way by NUDGE, which the map is no truer than. Pure: the server bends the streets and their height lines by it (server/curves.mjs). docs/roads.md.
const RAD=Math.PI/180
export const STEP=1.9*RAD,FLAT=.01 // in a tight bend more a piece, as long as it leaves the curve by no more than FLAT metres
const MOST=10*RAD
// A node that turns more is a real corner, unless its neighbours turn on with it, as round a roundabout.
const CORNER=35*RAD,ROUND=80*RAD
// What keeps the curve at its chord: a long straight before a bend stays one (see solve()).
const KEEP=1e-4
// The archives left out the nodes that lay half a metre beside their chord (tools/pack-cities.mjs): none is truer than that.
const NUDGE=.5,STIFF=4e-5
// An even arc leaves its chord by BULGE metres at most; what is left to turn lies near the nodes.
const BULGE=3
// Where only one end of a chord has to turn, it does so near that end, and swings out of the chord no further than SWING metres.
const SWING=.5,LEAST=8
// What the line does at an end: it goes on into `before`/`after`; nothing says how it runs there (FREE); or it leaves along its chord (STRAIGHT).
export const FREE=0,STRAIGHT=1

// Whether the line bends on through node k, one of a curve's many, rather than turns or ends there: what is counted along a street by its
// straight pieces (where its cars start, its boards stand) goes on over such a node.
const LEFT=Math.cos(3.5*RAD),EVEN=Math.cos(.05*RAD)
export function bendsOn(line,k){
  if(k<1||k>line.length-2)return false
  const p=line[k-1],q=line[k],r=line[k+1],a=q[0]-p[0],b=q[1]-p[1],c=r[0]-q[0],d=r[1]-q[1],cos=(a*c+b*d)/Math.sqrt((a*a+b*b)*(c*c+d*d))
  return cos>LEFT&&cos<EVEN
}

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// The turn at each node, and which of them are corners. Lists as long as the line.
export function turns(line){
  const n=line.length,dir=new Float64Array(n),len=new Float64Array(n),turn=new Float64Array(n),corner=new Uint8Array(n)
  for(let k=0;k<n-1;k++){const dx=line[k+1][0]-line[k][0],dz=line[k+1][1]-line[k][1];len[k]=Math.hypot(dx,dz);dir[k]=Math.atan2(dz,dx)}
  for(let k=1;k<n-1;k++)turn[k]=wrap(dir[k]-dir[k-1])
  for(let k=1;k<n-1;k++){
    const t=Math.abs(turn[k]);if(t<=CORNER)continue
    const on=i=>i<1||i>n-2||turn[i]*turn[k]>0&&Math.abs(turn[i])>t*.5&&Math.abs(turn[i])<=ROUND
    corner[k]=n>3&&t<=ROUND&&on(k-1)&&on(k+1)?0:1
  }
  return {dir,len,turn,corner}
}
// The nodes moved by up to NUDGE so that the line turns more evenly: the least sum of turn² / length, a turn of one node being shared
// with its neighbours. fixed[k]: this one stays.
function even(line,fixed,most=NUDGE){
  const n=line.length,{len,dir,turn,corner}=turns(line),d=new Float64Array(n),t=turn.slice(),own=new Float64Array(n),inv=k=>1/Math.max(2,len[k])
  let any=false
  for(let k=1;k<n-1;k++){own[k]=corner[k]?0:2/Math.max(4,len[k-1]+len[k]);if(!fixed[k]&&!corner[k])any=true}
  if(!any)return line
  // d[k] to the inner side of a positive turn: the node's own turn falls by d (1/before + 1/after), its neighbours' grow by their part.
  const move=(k,v)=>{const e=v-d[k];d[k]=v;t[k]-=e*(inv(k-1)+inv(k));if(k>1)t[k-1]+=e*inv(k-1);if(k<n-2)t[k+1]+=e*inv(k)}
  for(let round=0;round<30;round++)for(let j=1;j<n-1;j++){
    const k=round&1?n-1-j:j;if(fixed[k]||corner[k])continue
    const m=inv(k-1)+inv(k),p=k>1?inv(k-1):0,q=k<n-2?inv(k):0
    const up=own[k]*t[k]*m-(p?own[k-1]*t[k-1]*p:0)-(q?own[k+1]*t[k+1]*q:0)-STIFF*d[k],down=own[k]*m*m+(p?own[k-1]*p*p:0)+(q?own[k+1]*q*q:0)+STIFF
    move(k,Math.max(-most,Math.min(most,d[k]+up/down)))
  }
  return line.map((p,k)=>{
    if(Math.abs(d[k])<.005)return p
    const h=dir[k-1]+turn[k]/2 // to the left of the way there, where a positive turn goes
    return [Math.round((p[0]-Math.sin(h)*d[k])*100)/100,Math.round((p[1]+Math.cos(h)*d[k])*100)/100]
  })
}
// How the turn of each node is shared between the chord before it and the one after: in[k] + out[k] = turn[k]. The least bending of
// the whole line (on a chord of length L whose ends turn by a and b: 4/L (aa - ab + bb)), and the less a chord's middle leaves it the
// better: KEEP (L (a + b) / 8)². Neither share is less than nothing, or the road would swing to the wrong side first.
// pinned(k): a node whose tangent is one of its chords': 1 the one before, 2 the one after.
function solve({len,turn,corner},ends,pinned){
  const n=turn.length,a=new Float64Array(n),b=new Float64Array(n),next=new Float64Array(n)
  for(let k=1;k<n-1;k++){a[k]=turn[k]/2;b[k]=turn[k]-a[k]}
  const pull=L=>L*L*KEEP/32
  for(let round=0;round<40;round++){
    for(let k=1;k<n-1;k++){
      if(corner[k])continue
      if(pinned[k]){next[k]=pinned[k]===1?0:turn[k];continue}
      const p=Math.max(.3,len[k-1]),q=Math.max(.3,len[k]),cp=pull(p),cq=pull(q)
      // The far end of each chord: another node's share, or an end or corner that follows with half of this one's (FREE).
      let mid=0,right=0
      const far=(L,c,node,share,first)=>{
        if(node===0&&first||node===n-1&&!first||corner[node]){
          if(!corner[node]&&ends[first?0:1]===STRAIGHT)return [8/L+2*c,0]
          return [L<80?6/L+4.5*c:8/L+2*c,0]
        }
        return [8/L+2*c,(4/L-2*c)*share]
      }
      const [mp,rp]=far(p,cp,k-1,b[k-1],true),[mq,rq]=far(q,cq,k+1,a[k+1],false)
      mid=mp+mq;right=rp+mq*turn[k]-rq
      const v=right/mid,t=turn[k]
      next[k]=t>=0?Math.max(0,Math.min(t,v)):Math.min(0,Math.max(t,v))
    }
    let most=0
    for(let k=1;k<n-1;k++)if(!corner[k]){const v=(a[k]+next[k])/2;most=Math.max(most,Math.abs(v-a[k]));a[k]=v;b[k]=turn[k]-v}
    if(most<1e-7)break
  }
  for(let k=1;k<n-1;k++)if(corner[k])a[k]=b[k]=0
  // Ends and corners follow.
  const loose=k=>corner[k]||k===0&&ends[0]!==STRAIGHT||k===n-1&&ends[1]!==STRAIGHT
  for(let k=0;k<n-1;k++){const v=2/len[k],half=a=>Math.max(-v,Math.min(v,a/2));if(loose(k)&&!loose(k+1))b[k]=half(a[k+1]);if(loose(k+1)&&!loose(k))a[k+1]=half(b[k])}
  return {a,b}
}
// The points between the ends of one chord, which leave it by b (at its start) and come back by a (at its end), radians.
function between(from,to,b,a,give,out){
  const dx=to[0]-from[0],dz=to[1]-from[1],L=Math.hypot(dx,dz)
  if(L<1||Math.abs(a)+Math.abs(b)<.25*RAD)return
  // An even arc for what both ends turn alike, and a swing near the end for what one of them turns more.
  const both=a*b>0?Math.sign(a)*Math.min(Math.abs(a),Math.abs(b),4*BULGE*give/L):0,f=b-both,g=a-both
  const reach=v=>Math.min(L,Math.max(LEAST,SWING*give/(.148*Math.max(1e-6,Math.abs(v))))),F=reach(f),G=reach(g)
  const heading=s=>{
    let h=both*(2*s/L-1)
    if(f&&s<F){const v=s/F;h-=f*(1-4*v+3*v*v)}
    if(g&&s>L-G){const w=1-(L-s)/G;h+=g*(3*w*w-2*w)}
    return h
  }
  const n=Math.max(16,Math.min(400,Math.ceil(L))),h=L/n,X=new Float64Array(n+1),Z=new Float64Array(n+1),need=new Float64Array(n+1)
  let was=heading(0)
  for(let k=1;k<=n;k++){
    const mid=heading((k-.5)*h),now=heading(k*h),bend=Math.abs(now-was)/h
    X[k]=X[k-1]+Math.cos(mid)*h;Z[k]=Z[k-1]+Math.sin(mid)*h
    need[k]=need[k-1]+bend*h/Math.min(MOST,Math.max(STEP,Math.sqrt(8*FLAT*bend)))
    was=now
  }
  // A chord whose turn is all at one end is cut once at least: that node has its neighbour's half a piece to turn as well.
  const pieces=Math.min(Math.max(Math.ceil(need[n]-.05),Math.max(Math.abs(a),Math.abs(b))>STEP*.6?2:1),Math.floor(L/.8));if(pieces<2)return
  // Turned and stretched by the trace that is left, so that it ends at the node itself.
  const e=X[n]*X[n]+Z[n]*Z[n],c=(dx*X[n]+dz*Z[n])/e,s=(dz*X[n]-dx*Z[n])/e
  for(let i=1,k=1;i<pieces;i++){
    const want=need[n]*i/pieces;while(need[k]<want&&k<n)k++
    const t=need[k]>need[k-1]?(want-need[k-1])/(need[k]-need[k-1]):1,x=X[k-1]+(X[k]-X[k-1])*t,z=Z[k-1]+(Z[k]-Z[k-1])*t
    out.push([Math.round((from[0]+c*x-s*z)*100)/100,Math.round((from[1]+s*x+c*z)*100)/100])
  }
}
// before and after: up to PAST nodes [x, z, fixed] of the roads the line goes on as, in its own direction, or FREE or STRAIGHT.
// fixed(k): whether the line's node k stays where it is (its ends always do).
// straight: the ends' chords that stay as they are, a bridge's (1 before the line, 2 after it).
// give: how much of BULGE, SWING and NUDGE it may take, less where something stands close by.
// {line, at}: the curve, and where in it each node of the line is. The very same line when there is nothing to bend.
export const PAST=3
export function curve(line,{before=FREE,after=FREE,straight=0,fixed=()=>false,give=1}={}){
  const n=line.length,A=Array.isArray(before)?before:[],B=Array.isArray(after)?after:[],off=A.length
  let all=A.length||B.length?[...A,...line,...B]:line
  if(all.length<3)return {line,at:null}
  let t=turns(all),some=false
  for(let k=1;k<all.length-1;k++)if(!t.corner[k]&&Math.abs(t.turn[k])>.5*RAD){some=true;break}
  if(!some)return {line,at:null}
  all=even(all,all.map((p,k)=>k===0||k===all.length-1||(k>=off&&k<off+n?k===off||k===off+n-1||fixed(k-off):!!p[2])),NUDGE*give);t=turns(all)
  const pinned=new Uint8Array(all.length)
  if(straight&1&&off)pinned[off]=1
  if(straight&2&&B.length)pinned[off+n-1]=2
  const {a,b}=solve(t,[Array.isArray(before)?FREE:before,Array.isArray(after)?FREE:after],pinned)
  const out=[line[0]],at=[0]
  for(let k=1;k<n;k++){between(all[off+k-1],all[off+k],b[off+k-1],a[off+k],give,out);at.push(out.length);out.push(k<n-1?all[off+k]:line[k])}
  return {line:out,at}
}
