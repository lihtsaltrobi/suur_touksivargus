// B1548: a church plan from nothing but its mapped outline, for every building=church of Estonia
// (server/churches.json.gz) the way landmarks.json plans Kaarli kirik by hand: the nave along the outline's long
// side under a steep gabled roof, a half-round apse where one end is rounded, and one tall front tower with a
// belfry and a spire, standing out of the front where the outline has a narrow square bit there. Pure: the server
// turns each church into a landmarks.json entry (server/churches.mjs), public/church.js draws it.

const area=l=>l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const median=a=>{const s=[...a].sort((p,q)=>p-q);return s.length?s[s.length>>1]:0}
function hull(pts){
  pts=[...new Map(pts.map(p=>[p.join(),p])).values()].sort((p,q)=>p[0]-q[0]||p[1]-q[1])
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=list=>{
    const out=[]
    for(const p of list){while(out.length>=2&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p)}
    return out.slice(0,-1)
  }
  return [...half(pts),...half([...pts].reverse())]
}
// The smallest rectangle round the outline, its long side as the axis ax and t across it (axis = [t1,-t0], as
// landmark-rules.js has it).
export function frame(line){
  const h=hull(line)
  let best=null
  for(let k=0;k<h.length;k++){
    const [a,b]=[h[k],h[(k+1)%h.length]],len=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(len<.01)continue
    const d=[(b[0]-a[0])/len,(b[1]-a[1])/len],n=[-d[1],d[0]]
    const us=h.map(p=>p[0]*d[0]+p[1]*d[1]),vs=h.map(p=>p[0]*n[0]+p[1]*n[1])
    const du=Math.max(...us)-Math.min(...us),dv=Math.max(...vs)-Math.min(...vs)
    if(!best||du*dv<best.size)best={size:du*dv,ax:du>=dv?d:n}
  }
  const ax=best.ax,t=[-ax[1],ax[0]]
  return {ax,t}
}
// The outline's width across the axis at u, in (u,v) metres: [min v, max v] or null.
function across(loc,u){
  let lo=Infinity,hi=-Infinity
  for(let k=1;k<loc.length;k++){
    const [u0,v0]=loc[k-1],[u1,v1]=loc[k]
    if((u0<=u)!==(u1<=u)){const v=v0+(v1-v0)*(u-u0)/(u1-u0);lo=Math.min(lo,v);hi=Math.max(hi,v)}
  }
  return lo<hi?[lo,hi]:null
}
// How rounded the end of the outline near u is: corners of short edges that turn a little (an apse drawn as an arc).
function curve(loc,u,reach){
  let n=0
  for(let k=1;k<loc.length-1;k++){
    const [p,q,r]=[loc[k-1],loc[k],loc[k+1]]
    if(Math.abs(q[0]-u)>reach)continue
    const a=Math.hypot(q[0]-p[0],q[1]-p[1]),b=Math.hypot(r[0]-q[0],r[1]-q[1])
    if(a>2.5||b>2.5||a<.05||b<.05)continue
    const turn=Math.acos(clamp(((q[0]-p[0])*(r[0]-q[0])+(q[1]-p[1])*(r[1]-q[1]))/a/b,-1,1))
    if(turn<.7&&turn>.01)n++
  }
  return n
}
// The plan of a church on this outline (closed ring of [x,z] game metres): {front,nave,apse,towers,single,porch}
// as landmark-rules.js reads it, or null for an outline too small or odd for one. h is the mapped height (the
// spire's tip when 22 m or more, else the roof's), west the world direction a front faces when nothing else tells.
export function churchFromFootprint(line,{h=null}={}){
  if(!Array.isArray(line)||line.length<4||Math.abs(area(line))<60)return null
  const {ax,t}=frame(line)
  let loc=line.map(([x,z])=>[x*ax[0]+z*ax[1],x*t[0]+z*t[1]])
  const us=loc.map(p=>p[0]),u0=Math.min(...us),u1=Math.max(...us),len=u1-u0
  if(len<12)return null
  // Half-metre slices across the axis; the nave is the median slice of the middle half.
  const step=.5,slices=[]
  for(let u=u0+step/2;u<u1;u+=step){const s=across(loc,u);if(s)slices.push({u,lo:s[0],hi:s[1],w:s[1]-s[0]})}
  const mid=slices.filter(s=>s.u>u0+len*.25&&s.u<u1-len*.25),W=median(mid.map(s=>s.w)),vc=median(mid.map(s=>(s.lo+s.hi)/2))
  if(!(W>=6)||len<W*.9)return null
  // From each end inwards, how far the outline stays narrower than the nave, and how wide it is there.
  const narrow=list=>{const out=[];for(const s of list){if(s.w>=W*.8)break;out.push(s)}return {d:out.length*step,w:median(out.map(s=>s.w))}}
  const ends=[narrow(slices),narrow([...slices].reverse())]
  const round=[curve(loc,u0,Math.min(W/2,len*.25)),curve(loc,u1,Math.min(W/2,len*.25))]
  const towerish=e=>e.d>=2&&e.d<=14&&e.w>=4&&e.w<=W*.75
  // The rounded end is the apse at the back; else the end with a square tower bit; else the west end.
  let flip
  if(Math.abs(round[0]-round[1])>=3)flip=round[0]>round[1]
  else if(towerish(ends[0])!==towerish(ends[1]))flip=towerish(ends[1])
  else{const xs=[u0,u1].map(u=>u*ax[0]+vc*t[0]);flip=xs[1]<xs[0]}
  const A=flip?[-ax[0],-ax[1]]:ax,Tt=[-A[1],A[0]]
  // Seen from the other end, u and v both turn round.
  const [front,back]=flip?[ends[1],ends[0]]:ends,start=flip?-u1:u0,vMid=flip?-vc:vc
  const porch=towerish(front)?front.d:0
  const side=porch?clamp(front.w,5,Math.min(12,W*.6)):clamp(W*.38,5,10)
  const apse=back.d>=2&&back.d<=W*.6+2&&Math.max(...round)>=3?Math.min(back.d,W/2):0
  const L=len-porch-apse
  if(L<8)return null
  // Heights: a steep nave roof on walls half as high as the nave is wide; a mapped height of 22 m or more is the spire.
  let eaves=clamp(W*.5,6,16),ridge=eaves+clamp(W*.45,3,14),tip
  if(h>=22){ridge=Math.min(ridge,h-10);eaves=Math.min(eaves,ridge-3);tip=h}
  else{if(h>eaves+3)ridge=Math.min(h,eaves+W*.8);tip=Math.max(ridge+10,(h||ridge)*1.6)}
  const shaft=clamp(tip*.58,ridge+2,tip-4)
  const at=(u,v)=>[+(A[0]*u+Tt[0]*v).toFixed(2),+(A[1]*u+Tt[1]*v).toFixed(2)]
  const uf=start+porch,a=at(uf,vMid-W/2),b=at(uf,vMid+W/2)
  const r=v=>+v.toFixed(2)
  return {front:[a,b],nave:[r(L),r(eaves),r(ridge)],apse:r(apse),towers:[r(side),r(shaft),r(tip)],single:true,porch:r(porch)}
}
// Wall and roof colours: mapped ones first, then a hand list (Tartu Peetri kirik is red brick), then the material.
const named={red:'#9a4b3a',brown:'#7d5a44',white:'#ece8df',yellow:'#e0c98a',grey:'#a9a9a4',gray:'#a9a9a4',green:'#3f6b55',black:'#2f3336',blue:'#4d6680'}
const hex=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c.toLowerCase():named[String(c||'').toLowerCase()]||null
export function churchLook({colour,roofColour,material,denomination}={}){
  const wall=hex(colour)||(/brick/.test(material||'')?'#9a4b3a':/wood/.test(material||'')?'#b8a07a':denomination==='orthodox'?'#ece4cf':'#ddd5c2')
  const roof=hex(roofColour)||(denomination==='orthodox'?'#3f6b55':'#4f5559')
  return {wall,roofColour:roof}
}
