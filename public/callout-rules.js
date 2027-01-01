// B1790: the emergency services on a call. A police car, a fire engine or an ambulance comes from its nearest home
// (depot-rules.js): out of its own yard when that is near enough to be there in time, else in from a street on the side
// of that home, at a place no player near can see: behind houses, past the haze, or behind everybody's back. From there it
// drives along the streets (the couriers' network, couriers-rules.js); after the job it drives off towards its home and is
// taken away where nobody sees it. Pure rules for callout.js, police-play.js, dev/callout-check.mjs and the tests.
import {nearest,legOf} from './couriers-rules.js'
import {heap} from './min-heap.js'
import {laneOffset} from './traffic.js'
import {lanePath,thin} from './lane-path.js'
import {headingOf} from './facing.js'
import {inside} from './shapes.js'
import {crossing} from './police.js'

// v: m/s on a straight street; time: seconds the drive should take, so that a call lasts what it did before B1790
// (dev/callout-check.mjs compares); half: half its length, high: its top; stop: metres before the target it stands.
export const units={
  fire:{type:'Truck',v:15,time:6.6,half:4.15,wide:1.25,high:3.1,stop:8},
  ambulance:{type:'Van',v:20,time:3.1,half:2.45,wide:1,high:2.7,stop:3.5},
  squad:{type:'Van',v:21,time:3,half:2.45,wide:1,high:2.7,stop:9},
  patrol:{type:'Car',v:14,time:6.4,half:2.3,wide:.95,high:1.8,stop:9},
}
export const VIEW=365 // metres past which the haze hides everything (main.js scene.fog)
export const NEAR=30 // and nothing comes in nearer to a player than this
export const HOME=1.35 // from its own yard when that takes at most this many times the time
export const BACK=48 // behind everybody's back, in the open, not nearer than this to anybody
export const BRAKE=8,PULL=4.5

// ---- Who sees what. A viewer: {x,y,z} the feet, a the way the camera looks (0 along -z), half the picture's half angle,
// eye the camera {x,y,z} when it is known; else it is taken to stand 5 m behind the player, 2.6 m up.
export const eyeOf=q=>q.eye||{x:q.x+Math.sin(q.a||0)*5,y:(q.y||0)+2.6,z:q.z+Math.cos(q.a||0)*5}
export const HALF=70*Math.PI/180 // for another player, whose camera this page does not know
// Whether a house stands in the straight line from one point to another, {x,y,z} both.
export function blocked(a,b,walls){
  const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.2)
  if(!walls.length)return false
  for(let i=1;i<n;i++){
    const f=i/n,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f,y=a.y+(b.y-a.y)*f
    for(let k=0;k<walls.length;k++){const w=walls[k];if(w.h>y&&!(w.base>y)&&!w.fence&&inside(w,x,z,0))return true}
  }
  return false
}
// The points of a vehicle {x,y,z,a} that could show: round its outline and its middle, at its top, a little beyond it.
function corners(q,u){
  const s=Math.sin(q.a||0),c=Math.cos(q.a||0),y=(q.y||0)+u.high,out=[{x:q.x,y,z:q.z}]
  const L=u.half+.2,W=u.wide+.2
  for(let v=-L;v<=L+.01;v+=L/Math.ceil(L/.8))for(const w of [-W,W])out.push({x:q.x+w*c-v*s,y,z:q.z-w*s-v*c})
  return out
}
// How a viewer misses the vehicle: 'far', 'back' (outside the picture) or 'house', or null when it is in view.
export function missed(viewer,q,u,walls,view=VIEW){
  const eye=eyeOf(viewer),d=Math.hypot(q.x-eye.x,q.z-eye.z)
  if(d-u.half>view)return 'far'
  const points=corners(q,u),half=viewer.half??HALF,fx=-Math.sin(viewer.a||0),fz=-Math.cos(viewer.a||0)
  if(d>u.half+1&&points.every(o=>{const dx=o.x-eye.x,dz=o.z-eye.z;return dx*fx+dz*fz<Math.cos(half)*Math.hypot(dx,dz)}))return 'back'
  const near=crossing(walls,eye,q,Math.min(eye.y,(q.y||0)+u.high))
  if(near.length&&points.every(o=>blocked(eye,o,near)))return 'house'
  return null
}
// Whether nobody sees it; the worst of the viewers' misses: 'back' over 'house' over 'far', 'far' without viewers; null in view.
export function unseen(viewers,q,u,walls,view=VIEW){
  let worst='far'
  for(const v of viewers){
    const m=missed(v,q,u,walls,view)
    if(!m)return null
    if(m==='back'||m==='house'&&worst==='far')worst=m
  }
  return worst
}

// The ways they drive on: the graph is made of these alone, so that the street nearest a point is never a footpath.
export const drivable=w=>w.width>=4
// ---- The streets round a target. Metres of driving to it for every node within `most`, and the way on from each.
export const AGAINST=1.6 // a one-way street the wrong way counts so many times its length
export function field(g,t,most){
  const dist=new Map(),via=new Map(),open=heap()
  const put=(k,c,v)=>{if(c<=most&&c<(dist.get(k)??Infinity)){dist.set(k,c);via.set(k,v);open.push(c,k)}}
  const cost=(e,len,fromA)=>len*(e.oneway&&!fromA?AGAINST:1)
  put(t.e.ka,cost(t.e,t.e.len*t.f,true),{e:t.e,fromA:true,end:true})
  put(t.e.kb,cost(t.e,t.e.len*(1-t.f),false),{e:t.e,fromA:false,end:true})
  while(open.size){
    const k=open.pop(),c=open.cost
    if(c>dist.get(k))continue
    for(const e of g.nodes.get(k)||[]){
      if(e===t.e||e.way.width<4)continue
      const fromA=e.kb===k,next=fromA?e.ka:e.kb // driven from next to k
      if(next!==k)put(next,c+cost(e,e.len,fromA),{e,fromA,next:k})
    }
  }
  return {dist,via,t,cost}
}
// The legs from a point of an edge ({e,f,x,z}, nearest()) to the field's target, or null.
export function legsTo(f,s){
  const {dist,via,t,cost}=f,pt=q=>[q.x,q.z]
  if(s.e===t.e)return [legOf(s.e,pt(s),pt(t),t.f>=s.f)]
  const a=(dist.get(s.e.ka)??Infinity)+cost(s.e,s.e.len*s.f,false),b=(dist.get(s.e.kb)??Infinity)+cost(s.e,s.e.len*(1-s.f),true)
  if(!Number.isFinite(Math.min(a,b)))return null
  const on=b<=a,legs=[legOf(s.e,pt(s),on?s.e.b:s.e.a,on)]
  let k=on?s.e.kb:s.e.ka
  for(let i=0;i<2000;i++){
    const v=via.get(k),from=v.fromA?v.e.a:v.e.b
    if(v.end){legs.push(legOf(v.e,from,pt(t),v.fromA));break}
    legs.push(legOf(v.e,from,v.fromA?v.e.b:v.e.a,v.fromA));k=v.next
  }
  return legs.filter(l=>l.len>.05)
}
// Against a one-way street it keeps to the left edge of it.
export const offsetOf=l=>l.against?Math.max(0,l.width/2-1.6):laneOffset(l,0)
export const lineOf=legs=>legs?.length?lanePath(legs,offsetOf):[]
// Legs driven the other way round.
export const turned=legs=>legs.map(l=>({...l,from:l.to,to:l.from,against:l.oneway&&!l.against,...l.cycle&&{cycle:[l.cycle[1],l.cycle[0],...l.cycle.slice(2)]},...l.park&&{park:[l.park[1],l.park[0]]}})).reverse()

const gap=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
export const lengthOf=line=>{let d=0;for(let i=1;i<line.length;i++)d+=gap(line[i-1],line[i]);return d}
// The line cut `rest` metres before its end.
export function shorter(line,rest){
  const out=line.map(p=>p.slice())
  while(out.length>1&&rest>0){
    const b=out.at(-1),a=out.at(-2),d=gap(a,b)
    if(d>rest){const f=(d-rest)/d;b[0]=a[0]+(b[0]-a[0])*f;b[1]=a[1]+(b[1]-a[1])*f;break}
    rest-=d;out.pop()
  }
  return out
}
// The end of a line: straight on from the street to a target off it when nothing stands between, up to `stop` metres from it.
export function finish(line,target,stop,free=()=>true){
  const end=line.at(-1),d=Math.hypot(target.x-end[0],target.z-end[1])
  if(d<=stop){
    // On the street itself: cut where it comes within `stop` of the target.
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i],n=Math.ceil(gap(line[i-1],line[i])/.5)
      for(let k=0;k<=n;k++){const X=x+(u-x)*k/(n||1),Z=z+(v-z)*k/(n||1);if(Math.hypot(X-target.x,Z-target.z)<=stop){const out=line.slice(0,i);if(gap(out.at(-1),[X,Z])>.05)out.push([X,Z]);return out}}
    }
    return line
  }
  const ux=(target.x-end[0])/d,uz=(target.z-end[1])/d
  let far=0
  for(let s=1;s<=d-stop+.01;s+=1){if(![-1.1,0,1.1].every(o=>free(end[0]+ux*s-uz*o,end[1]+uz*s+ux*o)))break;far=s}
  return far>1?[...line,[end[0]+ux*far,end[1]+uz*far,.5]]:line
}
// Metres of drive that take `time` seconds for this unit, coming in at speed and stopping at the end.
export const reachOf=(u,time=u.time)=>u.v*Math.max(1,time-u.v/BRAKE/2)

// Where the vehicle starts and how it goes: {line, from: 'home' or 'street', side: whether it is the home's side,
// hidden: unseen()'s word, length} or null when there is no street, or no place nobody sees now.
// target {x,z}; home of depot-rules.js or null; at(x,z): the height there; free(x,z): no wall for the last bit;
// ok(x,z): a place the chase allows (pursuit-rules.js fair).
export function enter(g,{unit,target,home=null,viewers=[],walls=[],at=()=>0,free,ok=null,time=unit.time,view=VIEW}){
  const t=g&&nearest(g,target.x,target.z,70)
  if(!t)return null
  const want=reachOf(unit,time),longest=want*2.4,f=field(g,t,Math.max(longest,want+140)+60)
  if(home?.bays.length&&home.out){
    const s=nearest(g,home.out[0],home.out[1],8),legs=s&&legsTo(f,s)
    if(legs){
      const bay=home.bays[home.bays.length>>1],line=finish(join([bay.x,bay.z],lineOf(legs)),target,unit.stop,free),length=lengthOf(line)
      if(length<=want*HOME&&length>8)return {line,from:'home',side:true,hidden:'home',length,bay:home.bays.indexOf(bay)}
    }
  }
  // Every six metres of the streets round, the best first; the first nobody sees is taken.
  const backs=viewers.map(v=>v.back??BACK),spots=[],hx=home?home.x-target.x:0,hz=home?home.z-target.z:0,hd=Math.hypot(hx,hz)||1
  for(const e of g.edges){
    if(e.way.width<4||e.way.bridge&&e.len>40||e.way.tunnel||e.way.passage)continue
    const a=f.dist.get(e.ka),b=f.dist.get(e.kb)
    if(a===undefined&&b===undefined)continue
    const n=Math.max(1,Math.ceil(e.len/6))
    for(let i=0;i<n;i++){
      const k=(i+.5)/n,L=e===t.e?Math.abs(k-t.f)*e.len:Math.min((a??Infinity)+e.len*k,(b??Infinity)+e.len*(1-k))
      if(L<unit.stop+14||L>longest)continue
      const x=e.a[0]+(e.b[0]-e.a[0])*k,z=e.a[1]+(e.b[1]-e.a[1])*k,d=Math.hypot(x-target.x,z-target.z)||1
      const cos=home&&hd>60?((x-target.x)*hx+(z-target.z)*hz)/d/hd:1
      if(ok&&!ok(x,z))continue
      spots.push({e,f:k,x,z,cos,score:Math.abs(L-want)*(L<want?1.3:1)+(cos<0?45:0)+(1-cos)*12})
    }
  }
  spots.sort((a,b)=>a.score-b.score)
  let best=null,tries=0
  for(const s of spots){
    if(best&&s.score>=best.score)break
    if(viewers.some(v=>Math.hypot(v.x-s.x,v.z-s.z)<NEAR))continue
    const legs=legsTo(f,s)
    if(!legs?.length)continue
    const p=lineOf(legs)
    if(p.length<2)continue
    // Where it stands in its lane, its rear and its front on the street.
    const q={x:p[0][0],z:p[0][1],y:at(p[0][0],p[0][1]),a:headingOf(p[1][0]-p[0][0],p[1][1]-p[0][1])}
    if(walls.some(b=>!(b.base>q.y+3)&&b.h>q.y+.5&&inside(b,q.x,q.z,1.2)))continue
    let hidden=unseen(viewers,q,unit,walls,view)
    // As it will stand there: on a bend it already swings the way its axles do.
    if(hidden)hidden=unseen(viewers,{...tripOf(p.slice(0,8),unit.v,{half:unit.half}).at(0),y:q.y},unit,walls,view)
    if(hidden==='back'&&viewers.some((v,i)=>Math.hypot(v.x-s.x,v.z-s.z)<backs[i]))continue
    if(hidden){const score=s.score+(hidden==='back'?35:0);if(!best||score<best.score)best={score,s,p,hidden}}
    if(++tries>160)break
  }
  if(!best)return null
  const line=finish(best.p,target,unit.stop,free)
  return {line,from:'street',side:best.s.cos>=0,hidden:best.hidden,length:lengthOf(line)}
}
// Where no street serves (a field, a dead end with somebody looking down it): the open ground nobody sees, nearest `far`
// metres off, the side of the home first. {x,z,hidden} or null; ok(x,z) as in enter(); free(x,z): when given, only from where the
// straight way to the target is free.
export function offRoad({unit,target,home=null,viewers=[],walls=[],at=()=>0,ok=null,free=null,far=50,view=VIEW}){
  let best=null,score=Infinity
  const open=(x,z,d)=>{for(let s=unit.stop;s<=d;s++)for(const o of [-1.1,0,1.1]){const ux=(x-target.x)/d,uz=(z-target.z)/d;if(!free(target.x+ux*s-uz*o,target.z+uz*s+ux*o))return false}return true}
  const to=home?Math.atan2(home.x-target.x,home.z-target.z):0
  for(const d of [far,far*1.4,far*2,far*3])for(let i=0;i<24;i++){
    const a=to+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/12,x=target.x+Math.sin(a)*d,z=target.z+Math.cos(a)*d,s=d+i*1.5
    if(s>=score||viewers.some(v=>Math.hypot(v.x-x,v.z-z)<NEAR)||ok&&!ok(x,z)||walls.some(b=>!(b.base>3)&&inside(b,x,z,2.5))||free&&!open(x,z,d))continue
    const hidden=unseen(viewers,{x,z,y:at(x,z),a:headingOf(target.x-x,target.z-z)},unit,walls,view)
    if(hidden){best={x,z,hidden};score=s}
  }
  return best
}
// The speed that makes the drive last nearest the unit's time: at most a quarter slower or a third faster than its own.
export function paced(line,u,time=u.time,rest=false){
  let best=u.v,off=Infinity
  for(const f of [.75,.87,1,1.12,1.23,1.33]){const d=Math.abs(tripOf(line,u.v*f,{rest,half:u.half}).seconds-time);if(d<off-.05){off=d;best=u.v*f}}
  return best
}
// A yard's place joined to the street line it leaves by.
const join=(p,line)=>line.length?gap(p,line[0])>.3?[[...p,.6],...line]:line:[p]
// The way home from the point it stands at: into its yard when the streets loaded reach it, else as far towards it as they
// do, at most `most` metres: {line, bay} (bay: true when it ends in the yard).
export function homeward(g,{from,home,most=650}){
  const t=g&&nearest(g,from.x,from.z,70)
  if(!t)return null
  const f=field(g,t,most),to=(legs,end)=>join([from.x,from.z],[...lineOf(turned(legs)),...end])
  if(home?.out&&home.bays.length){
    const s=nearest(g,home.out[0],home.out[1],8),legs=s&&legsTo(f,s),bay=home.bays[home.bays.length>>1]
    if(legs)return {line:to(legs,[[bay.x,bay.z,.5]]),bay:true}
  }
  let best=null,score=Infinity
  for(const [k,c] of f.dist){
    const edge=g.nodes.get(k)?.[0]
    if(!edge)continue
    const at=edge.ka===k?edge.a:edge.b,s=(home?Math.hypot(at[0]-home.x,at[1]-home.z):0)-c*.25+(c<120?200-c:0)
    if(s<score){score=s;best={e:edge,f:edge.ka===k?0:1,x:at[0],z:at[1]}}
  }
  const legs=best&&legsTo(f,best)
  return legs?.length?{line:to(legs,[]),bay:false}:null
}

// ---- A drive along a line as a function of time, the same on every page: up to v, slower round the corners (the third
// number of a point), from standing when `rest`, to a stop at the end. at(t) → {x, z, a: rotation.y, v, d}.
export function tripOf(line,v,{rest=false,half=2.4}={}){
  const pts=[]
  for(let i=0;i<line.length;i++){
    const [x,z,pace=1]=line[i],next=line[i+1]
    if(!next){pts.push([x,z,v*pace]);break}
    const n=Math.max(1,Math.ceil(gap(line[i],next)/2)),p=Math.min(pace,next[2]??1)
    for(let k=0;k<n;k++)pts.push([x+(next[0]-x)*k/n,z+(next[1]-z)*k/n,v*(k?p:pace)])
  }
  const n=pts.length,cum=[0],speed=pts.map(p=>p[2]),when=[0]
  for(let i=1;i<n;i++)cum.push(cum[i-1]+gap(pts[i-1],pts[i]))
  if(rest)speed[0]=0
  speed[n-1]=0
  for(let i=1;i<n;i++)speed[i]=Math.min(speed[i],Math.sqrt(speed[i-1]**2+2*PULL*(cum[i]-cum[i-1])))
  for(let i=n-2;i>=0;i--)speed[i]=Math.min(speed[i],Math.sqrt(speed[i+1]**2+2*BRAKE*(cum[i+1]-cum[i])))
  for(let i=1;i<n;i++)when.push(when[i-1]+2*(cum[i]-cum[i-1])/Math.max(.4,speed[i]+speed[i-1]))
  const length=cum[n-1],find=(list,q)=>{let lo=0,hi=n-1;while(lo+1<hi){const m=(lo+hi)>>1;if(list[m]<=q)lo=m;else hi=m}return lo}
  const spot=d=>{
    d=Math.max(0,Math.min(length,d))
    if(n<2)return [pts[0][0],pts[0][1]]
    const i=find(cum,d),f=(d-cum[i])/(cum[i+1]-cum[i]||1)
    return [pts[i][0]+(pts[i+1][0]-pts[i][0])*f,pts[i][1]+(pts[i+1][1]-pts[i][1])*f]
  }
  return {line,length,seconds:when[n-1],at(t,out={}){
    let d=length,now=0
    if(n>1&&t<when[n-1]){
      const i=find(when,Math.max(0,t)),s=Math.max(0,t)-when[i],T=when[i+1]-when[i]||1
      const a=(speed[i+1]-speed[i])/T
      d=Math.min(cum[i+1],cum[i]+Math.min(1,s/T)*(cum[i+1]-cum[i])*(speed[i]+a*s/2+.2)/((speed[i]+speed[i+1])/2+.2));now=speed[i]+a*s
    }
    ;[out.x,out.z]=spot(d);out.v=now;out.d=d
    // Its axles on the line: it swings round a corner like a car.
    const w=Math.min(half*.7,length/2),[bx,bz]=spot(Math.max(0,Math.min(length-2*w,d-w))),[fx,fz]=spot(Math.min(length,Math.max(2*w,d+w)))
    out.a=headingOf(fx-bx,fz-bz)
    return out
  }}
}
// ---- One call as everybody plays it by the shared clock (seconds): coming, at work, and the way home.
export const work={fire:9,ambulance:3} // seconds it stays there
export const TURN=2.2 // seconds after it has set out for home from when on it may be gone once nobody looks
// B2388: how long it has driven and worked by now: it stands while something is in its way. c.stops: [{at, go, over}] from then on it slows down to a stand
// (go 0) or drives on (1), evenly over `over` seconds. The page that sent it says so to all (callout.js).
export function elapsed(c,now){
  let s=0,t=c.t0,rate=1,to=1,over=1
  const upto=end=>{
    const T=Math.max(0,end-t),r=Math.min(T,over),last=over>0?rate+(to-rate)*r/over:to
    s+=(rate+last)/2*r+to*(T-r);rate=r<over?last:to;t=Math.max(t,end)
  }
  if(c.stops)for(const e of c.stops){if(e.at>=now)break;upto(e.at);to=e.go;over=e.over}
  upto(now);c.rate=rate;return s
}
export const phaseOf=(c,now)=>{
  const s=elapsed(c,now)
  return s<c.come.seconds?'come':s<c.come.seconds+c.stay?'work':'leave'
}
// B2388: the way home begins with its turning round in the street (vehicle-trip.js from).
// out.v: how fast it goes, out.full: how fast it would if nothing held it up. Who stands must not tell the others that it drives: they would reckon it gone.
export function placeOf(c,now,out={}){
  const s=elapsed(c,now),left=s-c.come.seconds-c.stay
  if(left<=0||!c.back)c.come.at(Math.min(s,c.come.seconds),out)
  else c.back.at(left,out)
  out.full=out.v;out.v*=c.rate
  return out
}
// B2388: the rest of a way from `from` m on, `off` m to the right of itself round what stands `at` m along it: [[x, z, pace]].
export function round(way,from,at,off,long=5){
  const out=[],p={},steps=Math.max(2,Math.ceil((way.length-from)/1.5))
  for(let i=0;i<=steps;i++){
    const m=from+(way.length-from)*i/steps;way.on(m,p)
    const near=m-at,f=near<-long-4?0:near<-long+2?(near+long+4)/6:near<long+1?1:near<long+8?1-(near-long-1)/7:0,o=off*f*f*(3-2*f)
    out.push([p.x-p.dz*o,p.z+p.dx*o,f>0?Math.min(.45,p.pace):p.pace])
  }
  return out
}
// A line as whole numbers for the wire: tenths of a metre, each from the one before, the pace in twentieths.
export function pack(line,most=90){
  let off=.15,l=line
  while(l.length>most&&off<3){l=thin(line,()=>false,off);off*=1.6}
  const out=[];let x=0,z=0
  for(const [u,v,p=1] of l.slice(0,most)){const X=Math.round(u*10),Z=Math.round(v*10);out.push(X-x,Z-z,Math.round(p*20));x=X;z=Z}
  return out
}
export function unpack(flat){
  if(!Array.isArray(flat)||flat.length<6||flat.length>420||flat.length%3||!flat.every(Number.isFinite))return null
  const out=[];let x=0,z=0
  for(let i=0;i<flat.length;i+=3)out.push([(x+=flat[i])/10,(z+=flat[i+1])/10,Math.max(.1,Math.min(1,flat[i+2]/20))])
  return out
}
// Which player's page sends the engine to a fire all of them see: the one with the lowest number within reach.
export const mine=(id,x,z,others,reach)=>!others.some(q=>q.id<id&&Math.hypot(q.x-x,q.z-z)<=reach)
