// Pure route following for buses, trolleybuses and trams, so node tests can import it.
// A route is a polyline in world metres with stops as distances along it.
import {lateOf,ownTime,stopTimes,isGone,LONG} from './transit-late.js' // B2238: stopped for somebody on the road
export const modes={1:'bus',2:'trolleybus',4:'tram',8:'coach',16:'train',32:'train'}
export function unpack(flat){
  const line=[];let x=0,z=0
  for(let i=0;i<flat.length;i+=2)line.push([x+=flat[i],z+=flat[i+1]])
  return line
}
// B1039: an optional sixth entry overrides the timetable of a line (coach.json): headway, offset,
// waits (seconds at each stop), tops (m/s of each leg), layover, plus names and fare.
export function route([mode,ref,to,flat,stops,o]){
  const line=unpack(flat),lengths=[0]
  for(let i=1;i<line.length;i++)lengths.push(lengths[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  return {...o,mode,ref,to,line,lengths,length:lengths.at(-1),stops}
}
// The point d metres along, side metres to the right of travel, with the travel direction.
export function point(r,d,side=0){
  const {line,lengths}=r
  d=Math.max(0,Math.min(r.length,d))
  let lo=1,hi=line.length-1
  while(lo<hi){const m=lo+hi>>1;if(lengths[m]<d)lo=m+1;else hi=m}
  // B1730: no destructuring here: asked some hundreds of times a frame.
  const p=line[lo-1],q=line[lo],a=p[0],b=p[1],u=q[0],v=q[1],len=lengths[lo]-lengths[lo-1]||1,f=(d-lengths[lo-1])/len
  const dx=(u-a)/len,dz=(v-b)/len
  return {x:a+(u-a)*f-dz*side,z:b+(v-b)*f+dx*side,dx,dz}
}
// B1418: how far right of the route's line a bus keeps at d: in the bus lane where the route has one
// (server/oneway.mjs busRuns(), r.lanes), easing over 25 m into it and out of it, else the base offset.
export function laneSide(r,d,base){
  let side=base
  if(r.lanes)for(let i=0;i<r.lanes.length;i++){
    const lane=r.lanes[i],a=lane[0],b=lane[1],s=lane[2],f=Math.min(1,Math.max(0,(d-a+25)/25),Math.max(0,(b+25-d)/25))
    if(f>0)side=Math.max(side,base+(s-base)*f*f*(3-2*f))
  }
  return side
}
// A body of the given length whose front is at d: centred between both axles, facing from rear to front.
// The yaw follows the game's convention, where a vehicle faces -z at zero.
export function pose(r,d,length,side=0){
  const f=point(r,d,side),b=point(r,d-length,side)
  const dx=f.x-b.x,dz=f.z-b.z
  return {x:(f.x+b.x)/2,z:(f.z+b.z)/2,a:Math.atan2(-dx,-dz)}
}
// The nearest point of the route to (x,z): distance along and distance off.
export function nearest(r,x,z){
  const {line,lengths}=r
  let best=Infinity,at=0
  for(let i=1;i<line.length;i++){
    const p=line[i-1],a=p[0],b=p[1],dx=line[i][0]-a,dz=line[i][1]-b,l2=dx*dx+dz*dz||1
    const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l2))
    const d=(x-a-dx*f)**2+(z-b-dz*f)**2
    if(d<best){best=d;at=lengths[i-1]+f*Math.sqrt(l2)}
  }
  return {d:at,off:Math.sqrt(best)}
}
// B1837: whether the route comes within m metres of x,z. The boxes of its line, one for each RUN pieces, are made at the
// first question; only the pieces in a box within reach are measured. All of Estonia's lines were measured whole for
// every 60 m the player went, in one frame.
const RUN=32,boxes=new WeakMap()
function boxesOf(line){
  let l=boxes.get(line)
  if(l)return l
  boxes.set(line,l=new Float64Array(Math.ceil((line.length-1)/RUN)*4))
  for(let k=0;k<l.length;k+=4){
    let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
    for(let i=k/4*RUN,e=Math.min(line.length-1,i+RUN);i<=e;i++){const [x,z]=line[i];a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}
    l[k]=a;l[k+1]=b;l[k+2]=c;l[k+3]=d
  }
  return l
}
export function passes(r,x,z,m){
  const {line}=r,l=boxesOf(line)
  for(let k=0;k<l.length;k+=4)if(x>l[k]-m&&x<l[k+1]+m&&z>l[k+2]-m&&z<l[k+3]+m)
    for(let i=k/4*RUN+1,e=Math.min(line.length-1,i+RUN-1);i<=e;i++){
      const p=line[i-1],q=line[i],a=p[0],b=p[1],dx=q[0]-a,dz=q[1]-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))),u=x-a-dx*f,v=z-b-dz*f
      if(u*u+v*v<m*m)return true
    }
  return false
}
// One step of a vehicle: it pulls away, brakes for the next stop, waits there for dwell seconds and
// keeps gap metres to whatever is ahead. v is {d,speed,wait,next}; returns 'stop' on arrival.
export function advance(v,r,dt,gap=Infinity,top=8,dwell=7){
  if(v.wait>0){v.wait=Math.max(0,v.wait-dt);v.speed=0;return v.wait?'wait':'go'}
  const stop=r.stops[v.next]??r.length
  const brake=Math.sqrt(2.4*Math.max(0,stop-v.d))+.4
  v.speed=Math.max(0,Math.min(top,v.speed+1.6*dt,brake,Math.sqrt(8*Math.max(0,gap)),gap/Math.max(dt,1e-3)))
  v.d=Math.min(stop,v.d+v.speed*dt)
  if(stop-v.d<.05){
    v.d=stop;v.speed=0
    if(v.next>=r.stops.length)return 'end'
    v.next++;v.wait=dwell
    return 'stop'
  }
  return 'drive'
}
// Index of the first stop past d.
export function nextStop(r,d){
  let i=0
  while(i<r.stops.length&&r.stops[i]<=d+.05)i++
  return i
}
// B979: one timetable for everyone. A line sends a vehicle every headway seconds of server time,
// each departure numbered k from the Unix epoch, so every browser places the same vehicle at the
// same spot from the shared clock alone: no traffic, no per-frame network. Profile as advance():
// pull away at 1.6 m/s², brake at 1.2 m/s², dwell at each stop, linger at the terminus, then gone.
export const headway=600,dwell=10,layover=20,tops={1:8.5,2:8,4:9,8:24,16:33,32:33}
const every=r=>r.headway||headway
export const wait=(r,i)=>r.waits?.[i]??dwell
const up=1.6,down=1.2,k2=1/up+1/down
// A leg of L metres from standstill to standstill: its peak speed and seconds.
function leg(L,top){
  if(L<.01)return {v:0,T:0}
  const v=Math.min(top,Math.sqrt(2*L/k2))
  return {v,T:v*k2+(L-v*v/2*k2)/v}
}
// Metres covered and speed tau seconds into a leg.
function along(L,{v,T},tau){
  if(!T)return {d:L,speed:0}
  if(tau<v/up)return {d:up*tau*tau/2,speed:up*tau}
  const r=T-tau
  if(r<v/down)return {d:L-down*Math.max(0,r)**2/2,speed:down*Math.max(0,r)}
  return {d:v*v/2/up+v*(tau-v/up),speed:v}
}
// Arrival at each stop in seconds after the departure's arrival at the first; kept on the route.
export function timetable(r){
  if(r.plan)return r.plan
  const {stops}=r,n=stops.length,arrive=[0],legs=[]
  for(let i=0;i<n;i++){
    const l=leg((i+1<n?stops[i+1]:r.length)-stops[i],r.tops?.[i]||tops[r.mode]||8)
    legs.push(l);arrive.push(arrive[i]+wait(r,i)+l.T)
  }
  // arrive[n] is the terminus at the end of the line.
  return r.plan={arrive,legs,gone:arrive[n]+(r.layover??layover)}
}
// B1035: seconds into leg l (from stop l) when the front is x metres past the stop; inverse of along().
export function reachAt(r,l,x){
  const {v,T}=timetable(r).legs[l],L=(l+1<r.stops.length?r.stops[l+1]:r.length)-r.stops[l]
  if(!T||x<=0)return 0
  if(x>=L)return T
  if(x<=v*v/2/up)return Math.sqrt(2*x/up)
  if(x<=L-v*v/2/down)return v/up+(x-v*v/2/up)/v
  return T-Math.sqrt(2*(L-x)/down)
}
// The vehicle t seconds after its departure reached the first stop, in the fields busride-rules
// reads (d, speed, next, wait, state), or null before it starts and once it has gone.
export function trip(r,t){
  const {arrive,legs,gone}=timetable(r),{stops}=r,n=stops.length
  if(!n||t<0||t>gone)return null
  if(t>=arrive[n])return {d:r.length,speed:0,next:n,wait:0,state:'end'}
  let lo=0,hi=n-1
  while(lo<hi){const m=lo+hi+1>>1;if(arrive[m]<=t)lo=m;else hi=m-1}
  const i=lo,go=arrive[i]+wait(r,i)
  if(t<go)return {d:stops[i],speed:0,next:i+1,wait:go-t,state:'wait'}
  const L=(i+1<n?stops[i+1]:r.length)-stops[i],s=along(L,legs[i],t-go)
  return {d:stops[i]+Math.min(L,s.d),speed:s.speed,next:i+1,wait:0,state:'drive'}
}
// B1919: a bus, trolleybus or coach never turns about on the spot. The bundled lines turn sharply or back on themselves in
// a few hundred places (a route that goes out a street and comes back, short spurs of a few metres, corners drawn as two
// kinks): the body, laid between the front and a point a bus length behind it on the line (pose()), spun round its middle
// there. Round each such place the line is now the track of a vehicle that steers no tighter than its turning circle
// (radius R) after a point LEAD metres ahead on the line: it cuts a kink, takes a corner in an arc and goes round in a
// loop where the line turns back. Stops, bus lanes and anything else measured along the bundled line move with it:
// r.moved(d).
export const SHARP=100,TURN=16,LEAD=9,ROAD={1:true,2:true,8:true}
// The heading change at d in radians: of the line coming in TURN to TURN/2 metres before it and going out as far after it.
function bend(r,d){
  const a=point(r,d-TURN),b=point(r,d-TURN/2),c=point(r,d+TURN/2),e=point(r,d+TURN)
  const h1=Math.atan2(b.z-a.z,b.x-a.x),h2=Math.atan2(e.z-c.z,e.x-c.x)
  let t=Math.abs(h2-h1);if(t>Math.PI)t=2*Math.PI-t
  return t
}
// The vertices where the line turns sharper than SHARP degrees, as distances along it.
export function sharpTurns(r){
  const {line,lengths}=r,out=[]
  for(let k=1;k<line.length-1;k++){
    const d=lengths[k]
    if(d<=TURN||d>=r.length-TURN)continue
    // or a spike shorter than TURN: the line turns more than 120 degrees at the vertex itself
    const p=line[k-1],q=line[k],n=line[k+1],ux=q[0]-p[0],uz=q[1]-p[1],wx=n[0]-q[0],wz=n[1]-q[1]
    if(bend(r,d)>SHARP*Math.PI/180||ux*wx+uz*wz<-.5*Math.hypot(ux,uz)*Math.hypot(wx,wz))out.push(d)
  }
  return out
}
// The track from the line at from, until it is back on the line past until: [points, where on the line it ends], or null
// when it does not get back within 600 m.
function pursue(r,from,until,R){
  const p0=point(r,from),step=.5
  let x=p0.x,z=p0.z,hx=p0.dx,hz=p0.dz,s=from
  const out=[]
  for(let i=0;i<1200;i++){
    const t=point(r,s+LEAD),tx=t.x-x,tz=t.z-z,dist=Math.hypot(tx,tz)||1
    // pure pursuit: the curvature of the arc through the aim point, at most 1/R; sin of the angle from the heading
    let sin=(hx*tz-hz*tx)/dist
    if(hx*tx+hz*tz<0)sin=sin>0?1:-1 // the aim point is behind: full lock (k>0 turns right), to the left if dead behind
    const k=Math.max(-1/R,Math.min(1/R,2*sin/dist)),c=Math.cos(k*step),n=Math.sin(k*step)
    ;[hx,hz]=[hx*c-hz*n,hx*n+hz*c]
    x+=hx*step;z+=hz*step;out.push([x,z])
    // how far along the line it is: the nearest point a little behind to the aim point
    let best=Infinity
    for(let d=s-1;d<=s+LEAD;d+=.5){const q=point(r,d),o=(q.x-x)**2+(q.z-z)**2;if(o<best){best=o;s=Math.max(s,d)}}
    if(s>=until&&best<.16){const q=point(r,s);if(hx*q.dx+hz*q.dz>.99)return [out,s]}
    if(s>=r.length-1)return null
  }
  return null
}
// The edits of route r: [from, to, points] replaces the line between from and to (metres along it) with points.
export function turnEdits(r,R=r.mode===8?10:8){
  const turns=sharpTurns(r),edits=[],M=25
  for(let i=0;i<turns.length;){
    const from=turns[i]-M;let until=turns[i]+M
    while(++i<turns.length&&turns[i]-M<until)until=turns[i]+M
    if(from<1||until>r.length-LEAD-1||edits.length&&from<edits.at(-1)[1])continue
    const got=pursue(r,from,until,R)
    if(got)edits.push([from,got[1],got[0].slice(0,-1)])
  }
  return edits
}
// Route r with its edits made: a new line and lengths, its stops moved, and moved(d) that takes a distance along the
// bundled line to the same place on the new one (inside an edit: as far through the track as through the stretch).
export function withTurns(r,edits=turnEdits(r)){
  if(!edits.length)return Object.assign(r,{moved:d=>d})
  const old={line:r.line,lengths:r.lengths,length:r.length},{line,lengths}=old,out=[],ls=[],marks=[] // [old from, old to, first index, last index]
  let k=0
  const push=([x,z])=>{
    const q=out.at(-1),l=q?Math.hypot(x-q[0],z-q[1]):0
    if(!q||l>1e-6){out.push([x,z]);ls.push(q?ls.at(-1)+l:0)}
  }
  for(const [from,to,pts] of edits){
    while(k<line.length&&lengths[k]<from)push(line[k++])
    const a=point(old,from),b=point(old,to)
    push([a.x,a.z]);const i0=out.length-1
    for(const p of pts)push(p)
    push([b.x,b.z]);marks.push([from,to,i0,out.length-1])
    while(k<line.length&&lengths[k]<=to)k++
  }
  while(k<line.length)push(line[k++])
  const moved=d=>{
    let shift=0
    for(const [f,t,i0,i1] of marks){
      if(d<f)break
      if(d<=t)return ls[i0]+(d-f)/(t-f||1)*(ls[i1]-ls[i0])
      shift=ls[i1]-t
    }
    return d+shift
  }
  let last=0
  const stops=r.stops.map(d=>last=Math.max(last,moved(d)))
  return Object.assign(r,{line:out,lengths:ls,length:ls.at(-1),stops,moved})
}
// Each line's own minute in the headway, so lines sharing a street do not move in a pack.
function spread(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)%headway}
// The bundled routes as lines: their index names vehicles, the offset is their minute. B1919: road lines never turn on
// the spot (withTurns).
export const lineOf=(x,i)=>{const r=ROAD[x[0]]?withTurns(route(x)):route(x);return Object.assign(r,{index:i,offset:r.offset??spread(i+'|'+x[1]+'|'+x[2])})}
export const lines=raw=>raw.map(lineOf)
// When departure k reaches the first stop, in server seconds.
export const start=(r,k)=>k*every(r)+(r.offset||0)
// A vehicle id: the line's index and the departure number.
export const vehicleId=(r,k)=>(r.index??0)+':'+k
export function parseId(id){const m=/^(\d{1,4}):(\d{1,10})$/.exec(id||'');return m?{index:+m[1],k:+m[2]}:null}
// Departures on the road at server time now (seconds).
export function running(r,now){
  const {gone}=timetable(r),list=[]
  for(let k=Math.ceil((now-gone-LONG-(r.offset||0))/every(r));start(r,k)<=now;k++)if(ownTime(r,k,now)<=gone&&!isGone(r,k))list.push(k)
  return list
}
// The next n arrivals at stop i of line r after now (a vehicle standing there counts): server
// seconds of arrival and departure, and the vehicle id. For timetable boards.
// B2443: those somebody has driven off with are in none of it; lost: {the seconds when one of them would have come}, in the order of the others.
export function arrivals(r,i,now,n=3,lost=null){
  const {arrive}=timetable(r),out=[]
  if(!(i>=0&&i<r.stops.length))return out
  const stay=wait(r,i)
  for(let k=Math.ceil((now-stay-LONG-arrive[i]-(r.offset||0))/every(r));out.length<n;k++){
    const late=lateOf(r,k)&&stopTimes(r,k,i),at=late?late.came:start(r,k)+arrive[i],leaves=late?late.leaves:at+stay
    if(isGone(r,k)){if(lost&&leaves>now)lost.push(at);continue}
    if(leaves>now)out.push({id:vehicleId(r,k),at,leaves})
  }
  return out
}
// Every line stopping within reach metres of (x,z), soonest first: what a stop's board shows.
export function departuresAt(routes,x,z,now,n=6,reach=40){
  const out=[]
  for(const r of routes)r.stops.forEach((d,i)=>{
    const q=point(r,d)
    if(i<r.stops.length-1&&Math.hypot(q.x-x,q.z-z)<reach)for(const a of arrivals(r,i,now,2))out.push({mode:r.mode,ref:r.ref,to:r.to,stop:i,...a})
  })
  return out.sort((a,b)=>a.at-b.at).slice(0,n)
}
// B967: the stop of route r that serves a platform at (x,z): the nearest stop within reach metres
// whose platform is on the right-hand side of travel (an island tram platform, within 4 m of the
// track, serves both directions). The terminus is left out: nobody boards there. -1 if none.
export function stopAt(r,x,z,reach=30){
  let best=-1,near=reach
  for(let i=0;i<r.stops.length-1;i++){
    const s=point(r,r.stops[i]),off=Math.hypot(x-s.x,z-s.z)
    if(off>=near)continue
    if((r.mode!==4||off>4)&&(x-s.x)*-s.dz+(z-s.z)*s.dx<0)continue
    best=i;near=off
  }
  return best
}
// B967: a stop's departure board from the shared timetable: every line calling at the platform
// at (x,z) with the seconds until its next n vehicles (0 while one stands there), soonest first.
// B1732: which lines call there does not change, and every stop of every line was looked at to find them each second.
const calling=new WeakMap()
function callers(routes,x,z,reach){
  let k=calling.get(routes)
  if(k?.n!==routes.length)calling.set(routes,k={n:routes.length,by:new Map()})
  const key=x+','+z+','+reach
  let list=k.by.get(key)
  if(!list){
    list=[];for(const r of routes){const i=stopAt(r,x,z,reach);if(i>=0)list.push([r,i])}
    k.by.set(key,list)
  }
  return list
}
export function board(routes,x,z,now,n=3,reach=30){
  const out=[]
  for(const [r,i] of callers(routes,x,z,reach)){
    const lost=[],etas=arrivals(r,i,now,n,lost).map(a=>Math.max(0,a.at-now))
    out.push({mode:r.mode,ref:r.ref,to:r.to,fare:r.fare,etas,...lost.length&&{lost:lost.map(t=>Math.max(0,t-now))}})
  }
  return out.sort((a,b)=>(a.etas[0]??Infinity)-(b.etas[0]??Infinity)||String(a.ref).localeCompare(String(b.ref),'et',{numeric:true}))
}
// B1543: whether a vehicle s (trip()'s fields) has its doors open: standing at a stop, from DOORS s after it stopped
// until DOORS s before it pulls away, so they are seen to open and to close. The same for every player (the clock).
export const DOORS=.8
export function doorsOpen(r,s){
  if(s?.state!=='wait'||!(s.next>=1))return false
  const stay=s.stay??wait(r,s.next-1)
  return stay-s.wait>=DOORS&&s.wait>=DOORS
}
// B1543: how many vehicles near the player are built as models, by the quality tier (0 the full picture).
export const fleet=[12,10,8,7,6]
export const fleetFor=level=>fleet[Math.max(0,Math.min(fleet.length-1,level|0))]
