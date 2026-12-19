// B1183 (M115): passers-by in company. Of the walkers a stretch of street sends out, a later one may join the one
// before it (share of them, a third one now and then): it takes the leader's route, place on it, pace, hurry, habit
// and need, so the two go out and in together (throng.js), stop together (B1176) and walk side by side, beside it
// at side metres on the side away from the road (a walker's way is just off the carriageway, traffic.js lanesFor), a
// third behind between them; where the pavement is too narrow for that they go one behind the other, behind metres
// apart.
// One held back by something of its own (a player in the way, a fright, hands up) catches up slowly after.
// Pure rules for road-art.js.
export const share=.6,third=.35,side=.65,behind=1.1,ease=.9,catchUp=.25,every=.5
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n/4294967296}
// Whether the walker id joins the group before it, which has members already (1 or 2).
export const joins=(id,members)=>members===1?hash('mate:'+id)<share:members===2?hash('third:'+id)<third:false
// Where a mate walks from its leader's spot on the way, across (+ the leader's right) and back along it in metres:
// place 1 the first mate, 2 a third; out +1 when away from the road is the leader's right, -1 its left.
export const spot=(place,wide,out)=>!wide?{across:0,back:behind*place}:place===1?{across:out*side,back:0}:{across:out*side/2,back:behind}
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
// The heading the mate's place is taken from, turned towards the way's at most turn radians a second, so at a
// corner or where a route turns back the mate goes round its leader instead of jumping to the other side.
export const turn=3
export function swing(now,to,dt){
  const d=((to-now+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI
  return now+Math.max(-turn*dt,Math.min(turn*dt,d))
}
// A move eased towards the wanted one at ease metres a second.
export const towards=(now,to,dt)=>now+Math.max(-ease*dt,Math.min(ease*dt,to-now))
