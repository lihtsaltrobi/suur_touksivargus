// B1183 (M115): passers-by in company. Of the walkers a stretch of street sends out, a later one may join the one
// before it (share of them, a third one now and then): it takes the leader's route, place on it, pace, hurry, habit
// and need, so the two go out and in together (throng.js), stop together (B1176) and walk side by side, beside it
// at side metres on the side away from the road (a walker's way is just off the carriageway, traffic.js lanesFor), a
// third behind between them; where the pavement is too narrow for that they go one behind the other, behind metres
// apart.
// One held back by something of its own (a player in the way, a fright, hands up) catches up slowly after.
// Pure rules for road-art.js.
export const share=.6,third=.35,side=.65,behind=1.1,catchUp=.25
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n/4294967296}
// Whether the walker id joins the group before it, which has members already (1 or 2).
export const joins=(id,members)=>members===1?hash('mate:'+id)<share:members===2?hash('third:'+id)<third:false
// B2173: where a mate walks is a function of the leader's place on the way alone, looked up every STEP seconds of it, once each: so
// every page has them in the same place at the same moment, whenever it began to look, and nothing is left to ease or to turn.
// It keeps to the houses' side of the way when that turns back, goes behind where there is no room beside within SPAN steps
// either way (so it is in file before the narrow place, not in its wall), and gets from one to the other over those steps.
export const STEP=.5,SPAN=2
const fold=(k,n)=>{k=Math.abs(k)%(2*n);return k>n?2*n-k:k} // the way back is the way out mirrored
// seconds: of the way there and back; probe(t, o): puts into o.x, o.z the metres to the place beside the way at t, 0, 0 where there is none.
export function company(seconds,speed,place,probe){
  const n=Math.max(1,Math.ceil(seconds/2/STEP)),step=seconds/2/n,raw=new Float32Array(2*n+2),even=new Float32Array(2*n+2),known=new Uint8Array(n+1)
  const o={x:0,z:0},out={x:.5,z:.5,back:.5} // back: seconds behind the leader
  const look=k=>{if(!(known[k]&1)){known[k]|=1;probe(k*step,o);raw[2*k]=o.x;raw[2*k+1]=o.z}return raw[2*k]!==0||raw[2*k+1]!==0}
  const room=k=>{for(let i=-SPAN;i<=SPAN;i++)if(!look(fold(k+i,n)))return false;return true}
  const smooth=k=>{
    if(known[k]&2)return
    known[k]|=2;let x=0,z=0
    for(let i=-SPAN;i<=SPAN;i++){const j=fold(k+i,n);if(room(j)){x+=raw[2*j];z+=raw[2*j+1]}}
    even[2*k]=x/(2*SPAN+1);even[2*k+1]=z/(2*SPAN+1)
  }
  const at=t=>{
    let u=t%seconds;if(u<0)u+=seconds
    u=Math.min(u,seconds-u)/step
    const k=Math.max(0,Math.min(n-1,Math.floor(u))),f=u-k;smooth(k);smooth(k+1)
    out.x=even[2*k]+(even[2*k+2]-even[2*k])*f;out.z=even[2*k+1]+(even[2*k+3]-even[2*k+1])*f
  }
  // t: the leader's place on the way in seconds. The answer is good till it is asked again.
  return t=>{
    at(t);out.back=behind*(place-Math.min(1,Math.sqrt(out.x*out.x+out.z*out.z)/side))/speed
    at(t-out.back);if(place>1){out.x/=place;out.z/=place}
    return out
  }
}
// Which side of a walker at x,z going hx,hz is away from the road: the nearest leg's middle line is the road's.
export function outward(legs,x,z,hx,hz){
  let best=Infinity,r=1
  for(const l of legs||[]){
    const [ax,az]=l.from,[bx,bz]=l.to,dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)||1,ux=dx/len,uz=dz/len
    const t=Math.max(0,Math.min(len,(x-ax)*ux+(z-az)*uz)),ox=x-ax-ux*t,oz=z-az-uz*t,d=Math.hypot(ox,oz)
    if(d<best){best=d;r=-hz*ox+hx*oz>=0?1:-1}
  }
  return r
}
// The mate's clock pulled towards the leader's, at most catchUp seconds a second.
export const pull=(held,lead,dt)=>held+Math.max(-catchUp*dt,Math.min(catchUp*dt,lead-held))
