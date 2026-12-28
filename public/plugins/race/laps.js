// The Ringrada tracks, lap rules and the made-up rival drivers, kept free of the scene so
// they can be tested (B1047). A track is a closed centre line sampled every few metres; the
// start and finish line is at its first point and cars drive in the order of the points.

// Catmull-Rom through closed control points.
function smooth(control,steps=12){
  const out=[],n=control.length
  for(let i=0;i<n;i++){
    const [p0,p1,p2,p3]=[-1,0,1,2].map(d=>control[(i+d+n)%n])
    for(let s=0;s<steps;s++){
      const t=s/steps,t2=t*t,t3=t2*t
      out.push([0,1].map(k=>.5*(2*p1[k]+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3)))
    }
  }
  return out
}
// A closed line resampled to an even spacing, starting at its first point.
export function resample(points,spacing=3){
  const n=points.length,seg=[]
  let total=0
  for(let i=0;i<n;i++){const [a,b]=points[i],[c,d]=points[(i+1)%n],l=Math.hypot(c-a,d-b);seg.push(l);total+=l}
  const count=Math.max(8,Math.round(total/spacing)),step=total/count,out=[]
  let i=0,into=0
  for(let k=0;k<count;k++){
    const want=k*step
    while(want>into+seg[i]){into+=seg[i];i=(i+1)%n}
    const t=seg[i]?(want-into)/seg[i]:0,[a,b]=points[i],[c,d]=points[(i+1)%n]
    out.push([a+(c-a)*t,b+(d-b)*t])
  }
  return out
}
// The old stadium oval: straights at x = ±R between z = ±L, half circles of radius R.
function stadium(R,L){
  const pts=[]
  for(let z=0;z<L;z+=2)pts.push([R,z])
  for(let i=0;i<40;i++){const q=Math.PI*i/40;pts.push([R*Math.cos(q),L+R*Math.sin(q)])}
  for(let z=L;z>-L;z-=2)pts.push([-R,z])
  for(let i=0;i<40;i++){const q=Math.PI+Math.PI*i/40;pts.push([R*Math.cos(q),-L+R*Math.sin(q)])}
  for(let z=-L;z<0;z+=2)pts.push([R,z])
  return pts
}
// Three short tracks: one race lasts about a minute or two.
// pull: how hard the rivals take the bends there (m/s²). B2000: 11 everywhere until the cars themselves held less in a bend;
// now so much that the best rival's race is as long as an ordinary car's well driven one, as it was (dev/handling-bench.mjs).
export const tracks=[
  {id:'ovaal',name:'Ovaal',laps:3,width:12,pull:9.4,line:resample(stadium(30,40))},
  {id:'sadam',name:'Sadama ring',laps:2,width:12,pull:9.2,line:resample(smooth([
    [60,-10],[62,40],[40,72],[5,66],[-12,40],[-36,28],[-64,42],[-90,26],[-86,-20],[-60,-52],[-22,-44],[10,-64],[48,-56],
  ]))},
  {id:'kopli',name:'Kopli kiirrada',laps:2,width:14,pull:7.9,line:resample(smooth([
    [110,-20],[112,60],[80,112],[10,118],[-50,96],[-112,100],[-140,50],[-120,-20],[-140,-80],[-90,-120],[0,-104],[70,-118],
  ]))},
]
export const track=i=>tracks[((i|0)%tracks.length+tracks.length)%tracks.length]
const lengths=new Map()
export function lapLength(t){
  if(!lengths.has(t))lengths.set(t,t.line.reduce((s,[x,z],i)=>{const [u,v]=t.line[(i+1)%t.line.length];return s+Math.hypot(u-x,v-z)},0))
  return lengths.get(t)
}
// Eight checkpoint gates, evenly along the line; gate 0 is the start and finish line.
export const gateCount=8
export const gates=t=>Array.from({length:gateCount},(_,k)=>t.line[Math.round(k*t.line.length/gateCount)%t.line.length])
export const reach=t=>t.width/2+3

// A point dist metres along the line (lane metres to the right of it) and the yaw that
// drives along it: vehicles look down local -Z, so that yaw is atan2(-dx,-dz).
export function at(t,dist,lane=0){
  const n=t.line.length,len=lapLength(t),d=((dist%len)+len)%len,f=d/len*n,i=Math.floor(f)%n,k=f-Math.floor(f)
  const [a,b]=t.line[i],[c,e]=t.line[(i+1)%n],dx=c-a,dz=e-b,l=Math.hypot(dx,dz)||1
  return {x:a+dx*k-dz/l*lane,z:b+dz*k+dx/l*lane,a:Math.atan2(-dx,-dz),dx:dx/l,dz:dz/l}
}
// Grid slots: staggered pairs behind the start line, facing the way round.
export const grid=(t,index)=>at(t,-8-Math.floor(index/2)*7,index%2?2.6:-2.6)

// One car's progress after a frame. passed counts the gates crossed in order since the
// start; the first one is the start line itself. A gate counts within reach, in order only.
export const fresh=()=>({next:0,passed:0})
// A car facing against the way round (more than 90° off) does not count a gate, so
// driving the track backwards never adds up to laps.
export function progress(t,state,car){
  const [gx,gz]=gates(t)[state.next]
  if(Math.hypot(car.x-gx,car.z-gz)>reach(t))return state
  if(car.a!==undefined){
    const d=at(t,state.next*lapLength(t)/gateCount)
    if(-Math.sin(car.a)*d.dx-Math.cos(car.a)*d.dz<0)return state
  }
  return {next:(state.next+1)%gateCount,passed:state.passed+1}
}
export const lapsDone=state=>state.passed>0?Math.floor((state.passed-1)/gateCount):0
export const finished=(t,state)=>lapsDone(state)>=t.laps

// The radius of the bend at each point, from the circle through it and its neighbours.
export function radii(t,span=3){
  const n=t.line.length
  return t.line.map((p,i)=>{
    const a=t.line[(i-span+n)%n],c=t.line[(i+span)%n]
    const ab=Math.hypot(p[0]-a[0],p[1]-a[1]),bc=Math.hypot(c[0]-p[0],c[1]-p[1]),ca=Math.hypot(a[0]-c[0],a[1]-c[1])
    const cross=Math.abs((p[0]-a[0])*(c[1]-a[1])-(p[1]-a[1])*(c[0]-a[0]))
    return cross<1e-6?Infinity:ab*bc*ca/(2*cross)
  })
}

// The cars on the grid: players first, rivals fill the rest (B1633: the server works out the places with it too).
export const field=4
// Rivals: made-up drivers who fill the grid up to four cars. Their pace is a speed profile
// along the race (bends limit it, braking and accelerating are finite), so every client
// works out the same position from the start time alone and nothing has to be sent.
export const rivals=[
  {name:'Kiire Kalle',color:0x2f80ff,skill:.9},
  {name:'Rehvi-Riina',color:0xffc400,skill:.86},
  {name:'Turbo-Tiit',color:0x19c37d,skill:.82},
]
export function pace(t,skill,from){
  const step=2,len=lapLength(t),total=t.laps*len-from,n=Math.ceil(total/step)+1
  const r=radii(t),pts=t.line.length,limit=new Float64Array(n)
  for(let i=0;i<n;i++){
    const d=((from+i*step)%len+len)%len,ri=r[Math.floor(d/len*pts)%pts]
    limit[i]=Math.min(44,Math.sqrt(t.pull*ri))*skill
  }
  const v=new Float64Array(n)
  for(let i=1;i<n;i++)v[i]=Math.min(limit[i],Math.sqrt(v[i-1]**2+2*7*skill*step))
  for(let i=n-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*9*step))
  const time=new Float64Array(n)
  for(let i=1;i<n;i++)time[i]=time[i-1]+2*step/Math.max(.5,v[i]+v[i-1])
  return {from,step,total,time,finish:time[n-1]}
}
// Distance along the track (from the start line) after s seconds of racing.
export function distanceAt(p,s){
  const {time,step,from}=p
  if(s<=0)return from
  if(s>=p.finish)return from+p.total+(s-p.finish)*15
  let lo=0,hi=time.length-1
  while(hi-lo>1){const m=(lo+hi)>>1;if(time[m]<=s)lo=m;else hi=m}
  return from+(lo+(s-time[lo])/((time[hi]-time[lo])||1))*step
}
// Gates crossed by a rival at that distance, on the same scale as a player's passed.
export const rivalPassed=(t,dist)=>dist<0?0:Math.floor(dist/(lapLength(t)/gateCount))+1

// Lap and race times as 1:05.3.
export const clock=ms=>{const s=Math.max(0,ms)/1000,m=Math.floor(s/60);return m+':'+(s-m*60).toFixed(1).padStart(4,'0')}
