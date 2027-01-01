// B2388: a car of the traffic at the wheel (road-art.js): the clock and the queues say where on its way it should be and how fast it may go, this
// steers the body there (drive-rules.js). Its way is the line of its lane; `to` m to the right of it where it changes lanes, goes round something or
// makes room. Numbers only, and nothing is made while it drives.
import {specOf,put,steerFor,sight,roll,room,about,box,X,Z,A,V,SIZE} from './drive-rules.js'
import {nearbyPeople,unmoved} from './spacing.js'

// behind: m the body may lag behind its place by the clock before that waits for it.
// EVEN: m each way over which the lane's yaw is taken. LATERAL: m/s at which the line it steers for moves over.
const BEHIND=1.4,CATCH=1.2,LATERAL=1.8,EVEN=1.5
// How the streets hold now (1 dry), the same for everybody: weather and season (city.js sets it).
export const grip={now:1}
const at={x:0,z:0,dx:0,dz:0,pace:1},far={x:0,z:0,dx:0,dz:0,pace:1}
let way=null,side=0,lag=0
const line=(m,out)=>{way.on(m-lag,out);out.x-=out.dz*side;out.z+=out.dx*side;return out}
// on: whether the body is where b says; lag: m it is behind the place the clock has it at; off: m it is to the right of its lane; lat: the line it steers for;
// back: m it still goes straight back, to have room to go round something; foot: its place on the line of its lane and the lane's yaw there.
export const wheel=type=>({k:specOf(type),b:new Float64Array(SIZE),on:false,lag:0,off:0,lat:0,back:0,foot:new Float64Array(3)})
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
// One picture: dt s; speed: what it may go now on a straight way; to: m to the right of its lane it wants to be; gap: m free before it; hold: the grip.
export function drive(w,path,dt,speed,to,gap,hold){
  const {b,k}=w,steps=Math.min(40,Math.ceil(dt/.05)),h=dt/Math.max(1,steps)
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
    const pace=Math.min(at.pace,far.pace),more=speed>.1?Math.max(-.5*speed,Math.min(Math.min(1.8,.5+speed*.4),w.lag*CATCH)):0
    roll(b,k,h,steerFor(b,k,far.x,far.z),Math.max(0,Math.min(speed*pace+more,gap<8?Math.sqrt(9*Math.max(0,gap-.3)):Infinity)),hold)
    w.lag-=b[V]*h
  }
  measure(w,path)
}
// The share of its time the place by the clock waits for the body.
export const waits=w=>w.back>0?1:Math.max(0,Math.min(1,(w.lag-BEHIND*.5)/(BEHIND*.5)))
// What stands or goes about it, as boxes: for room(). moving: also what drives.
const list=[]
export function look(obstacles,w,seat,y,moving=true){
  about.n=0
  nearbyPeople(obstacles,w.b[X],w.b[Z],16,list)
  for(let i=0;i<list.length;i++){
    const p=list[i]
    if(p.stop!==undefined||p.claim||p.sweep!==undefined||p.seat>=0&&p.seat===seat||Math.abs((p.y??y)-y)>1.65)continue
    if(!moving&&!unmoved(p))continue
    if(p.ride)box(p.x,p.z,p.a??w.b[A],p.half??(p.type?2.2:2.35),p.hard&&p.type?1.27:.95)
    else box(p.x,p.z,w.b[A],.55,.55)
  }
  list.length=0
}
// m it can drive for the line `to` m right of its lane before it touches anything that stands there now; after: m it first backs.
export function roomOn(w,path,to,reach,after=0){way=path;side=to;lag=w.lag;return room(w.b,w.k,line,reach,after)}
// How far back it has to go to get past on the line `to`, 0 when not at all, or -1 when that does not help either.
export function backFor(w,path,to,reach){
  for(let m=0;m<7;m+=1.4)if(roomOn(w,path,to,reach+m,m)>=reach+m-.4)return m
  return -1
}
