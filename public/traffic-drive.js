// B2388: a car of the traffic at the wheel (road-art.js): the clock and the queues say where on its way it should be and how fast it may go, this
// steers the body there (drive-rules.js). Its way is the line of its lane; `to` m to the right of it where it changes lanes, goes round something or
// makes room. Numbers only, and nothing is made while it drives.
import {specOf,put,steerFor,sight,roll,room,about,box,MAN,X,Z,A,V,SIZE} from './drive-rules.js'
import {nearbyPeople,unmoved} from './spacing.js'

// BEHIND: m the body may lag behind its place by the clock before that begins to wait for it, WAITS: and m more till it stands. A free road with its corners
// never brings it to BEHIND: two pages must not part over that.
// EVEN: m each way over which the lane's yaw is taken. LATERAL: m/s at which the line it steers for moves over.
const BEHIND=2.3,WAITS=1.4,CATCH=1.2,AHEAD=2.5,LATERAL=1.8,EVEN=1.5
// How the streets hold now (1 dry), the same for everybody: weather and season (city.js sets it).
export const grip={now:1}
const at={x:0,z:0,dx:0,dz:0,pace:1},far={x:0,z:0,dx:0,dz:0,pace:1}
let way=null,side=0,lag=0
const line=(m,out)=>{way.on(m-lag,out);out.x-=out.dz*side;out.z+=out.dx*side;return out}
// on: whether the body is where b says; lag: m it is behind the place the clock has it at; off: m it is to the right of its lane; lat: the line it steers for;
// back: m it still goes straight back, to have room to go round something; foot: its place on the line of its lane and the lane's yaw there.
export const wheel=type=>({k:specOf(type),b:new Float64Array(SIZE),on:false,lag:0,off:0,lat:0,back:0,quick:null,foot:new Float64Array(3)})
export function place(w,x,z,a,v=0,off=0){put(w.b,x,z,a,v);w.on=true;w.lag=0;w.off=w.lat=off;w.back=0;return w}
// Where it is now against its lane (path: traffic.js, asked about its place by the clock just before).
function measure(w,path){
  const b=w.b
  for(let n=0;n<2;n++){
    path.on(-w.lag,at)
    const on=(b[X]-at.x)*at.dx+(b[Z]-at.z)*at.dz
    w.lag-=on;if(Math.abs(on)<.05)break
  }
  w.off=(b[Z]-at.z)*at.dx-(b[X]-at.x)*at.dz
  const f=w.foot,x=at.x,z=at.z;path.on(EVEN-w.lag,at);path.on(-EVEN-w.lag,far)
  f[0]=x;f[1]=z;f[2]=Math.atan2(far.x-at.x,far.z-at.z)
}
// One picture: dt s; told: it goes after another page's word: speed is then what that one's body goes, its corners in it, and it makes up more quickly.
// speed: what it may go now on a straight way; to: m to the right of its lane it wants to be; gap: m free before it; hold: the grip.
export function drive(w,path,dt,speed,to,gap,hold,told=false){
  const b=w.b,k=told?w.quick??={...w.k,up:w.k.up*1.7}:w.k,steps=Math.min(40,Math.ceil(dt/.05));dt=Math.min(dt,2)
  const h=dt/Math.max(1,steps)
  way=path
  for(let n=0;n<steps;n++){
    if(n===0)measure(w,path)
    w.lat+=Math.max(-LATERAL*h,Math.min(LATERAL*h,to-w.lat))
    if(w.back>0){
      roll(b,k,h,0,-1.6,hold);w.back+=b[V]*h;w.lag-=b[V]*h
      if(w.back<=0)w.back=0
      continue
    }
    const s=sight(k,b[V]);side=w.lat;lag=w.lag;line(s-k.back,far);path.on(-w.lag,at)
    // Behind its place it drives a little faster, before it a little slower; where it must stand it stands.
    const pace=told?1:Math.min(at.pace,far.pace),more=speed>.1?Math.min(told?4:1.8,.5+speed*.4,w.lag*(w.lag<0?AHEAD:CATCH)):0
    roll(b,k,h,steerFor(b,k,far.x,far.z),Math.max(0,Math.min(speed*pace+more,gap<8?Math.sqrt(9*Math.max(0,gap-.3)):Infinity)),hold)
    w.lag-=b[V]*h
  }
  measure(w,path)
}
// The share of its time the place by the clock waits for the body.
export const waits=w=>w.back>0?1:Math.max(0,Math.min(1,(w.lag-BEHIND)/WAITS))
// What stands or goes about it, as boxes: for room(). moving: also what drives, or of that only what goes ACROSS its way: a bus that turns.
// through: without the traffic that faces it or stands across: the last way out of a knot.
// BODIES: everything on wheels, standing or not, and nobody on foot.
export const ACROSS=2,BODIES=3
const list=[],bodies=[]
// Whom the last roomOn() came to, or null.
export const met=()=>about.hit<0?null:bodies[about.hit]
// The last look put by and brought back (s: a list of one's own): another one looks meanwhile.
export const sights=()=>({n:0,b:new Float64Array(about.b.length),who:[]})
export function putBy(s){s.n=about.n;s.b.set(about.b);s.who.length=0;for(let i=0;i<bodies.length;i++)s.who.push(bodies[i])}
export function bringBack(s){about.n=s.n;about.b.set(s.b);bodies.length=0;for(let i=0;i<s.who.length;i++)bodies.push(s.who[i])}
// What the box n of the last look() is, when it is somebody and no wall.
export const bodyOf=n=>bodies[n]
// on: m further ahead it looks, for one that goes fast. after: where those that drive will be so many seconds later, as they go now.
export function look(obstacles,w,seat,y,moving=true,through=false,on=0,after=0){
  about.n=0;bodies.length=0
  nearbyPeople(obstacles,w.b[X]-Math.sin(w.b[A])*on*.5,w.b[Z]-Math.cos(w.b[A])*on*.5,16+on*.5,list)
  for(let i=0;i<list.length;i++){
    const p=list[i]
    if(p.stop!==undefined||p.claim||p.sweep!==undefined||p.seat>=0&&p.seat===seat||Math.abs((p.y??y)-y)>1.65)continue
    if(moving===BODIES&&!p.ride)continue
    // Who drives by a line of its own has no seat: itself, as the list has it from the last picture.
    if(seat===-2&&p.ride&&!(p.seat>=0)&&p.a!==undefined&&(p.x-w.b[X])*(p.x-w.b[X])+(p.z-w.b[Z])*(p.z-w.b[Z])<1.5&&Math.cos(p.a-w.b[A])>.9)continue
    if(moving!==true&&moving!==BODIES&&!unmoved(p)&&!(moving===ACROSS&&p.ride&&p.a!==undefined&&Math.abs(Math.cos(p.a-w.b[A]))<.8)||through&&p.flow&&Math.cos(p.a-w.b[A])<.6)continue
    bodies[about.n]=p
    const far=after&&p.ride&&p.a!==undefined?(p.v??p.pace??p.speed??0)*after:0
    if(p.ride)box(far?p.x-Math.sin(p.a)*far:p.x,far?p.z-Math.cos(p.a)*far:p.z,p.a??w.b[A],p.half??(p.type?2.2:2.35),p.half||p.hard&&p.type?1.25:.95)
    else box(p.x,p.z,w.b[A],MAN,MAN)
  }
  list.length=0
}
// How far ahead of its middle the middle of p is; and whether the two are side by side: that is no queue, whoever of them waits.
export const ahead=(w,p)=>-(p.x-w.b[X])*Math.sin(w.b[A])-(p.z-w.b[Z])*Math.cos(w.b[A])
export const abreast=(w,p)=>Math.abs(ahead(w,p))<w.k.long+(p.half??2.3)-.3
// m it can drive for the line `to` m right of its lane before it touches anything that stands there now; after: m it first backs.
export function roomOn(w,path,to,reach,after=0,air=.12){way=path;side=to;lag=w.lag;return room(w.b,w.k,line,reach,after,air)}
// How far back it has to go to get past on the line `to`, 0 when not at all, or -1 when that does not help either. some: also where it only gets GAIN m further.
const GAIN=.6
export function backFor(w,path,to,reach,some=false){
  let most=0,best=-1
  for(let m=0;m<7;m+=.7){
    const far=roomOn(w,path,to,reach+m,m)
    if(far>=reach+m-.4)return m
    if(!m)most=far+GAIN
    else if(!far)break // no further back
    else if(some&&far-m>=most){most=far-m+.5;best=m}
  }
  return best
}
// How far to the right (left below 0) it keeps for who comes towards it on or too near its lane, seen along its way from `from` to FAR m, in time to
// steer: two lanes of a divided road can lie in one another.
const FAR=30,BESIDE=2.15,CORNER=1.2,coming=[]
export function meets(w,path,obstacles,y){
  const b=w.b,fx=-Math.sin(b[A]),fz=-Math.cos(b[A]);let most=0
  nearbyPeople(obstacles,b[X]+fx*11,b[Z]+fz*11,19,coming)
  for(let i=0;i<coming.length;i++){
    const p=coming[i]
    if(!p.ride||p.a===undefined||p.claim||p.stop!==undefined||p.sweep!==undefined||!(p.flow||p.speed!==undefined&&unmoved(p))||Math.abs((p.y??y)-y)>1.65)continue
    const hx=-Math.sin(p.a),hz=-Math.cos(p.a)
    if(hx*fx+hz*fz>.3)continue
    let m=Math.hypot(p.x-b[X],p.z-b[Z]);if((p.x-b[X])*fx+(p.z-b[Z])*fz<0)m=-m
    if(m<-5||m>FAR)continue
    for(let n=0;n<3;n++){path.on(m-w.lag,at);m+=Math.max(-8,Math.min(8,(p.x-at.x)*at.dx+(p.z-at.z)*at.dz))}
    path.on(m-w.lag,at)
    if(m<-5||m>FAR||hx*at.dx+hz*at.dz>-.85)continue
    const right=(p.z-at.z)*at.dx-(p.x-at.x)*at.dz,by=BESIDE+(p.half?.25:0)+Math.max(0,w.k.wide-1)
    if(Math.abs(right)>=by)continue
    let move=right>.8?right-by:right+by
    // Round a corner no further than this: people stand there.
    if(at.dx*fx+at.dz*fz<.94)move=Math.max(-CORNER,Math.min(CORNER,move))
    if(Math.abs(move)>Math.abs(most))most=move
  }
  coming.length=0
  return most
}
