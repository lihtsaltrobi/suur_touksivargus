// B2388: a whole drive along a line, worked out at once by the vehicle's wheels (drive-rules.js): out of the yard, round the corners,
// to a stop at the end, and before it, where it stands the wrong way round, a turn in the street in as many goes as it needs. What comes out is where
// it is at each second of the clock, the same numbers on every page: a fire engine or an ambulance on its call (callout.js), a patrol car on its way home,
// and the cars that leave a ferry. Numbers only.
import {specOf,put,steerFor,sight,roll,wrap,X,Z,A,S,V,SIZE} from './drive-rules.js'

// H: s of one step, EACH: of them one is kept. BRAKE, PULL: m/s². SIDE: m/s² in a bend. BAND: m each way of the line that it takes to turn round.
const H=.05,EACH=2,BRAKE=3.2,PULL=2,SIDE=2.6,BAND=3.1,MOST=14000
// A line of [x, z, pace] as a way: on(m, out) the place m along (straight on past its ends), its direction and the pace there; from: where a look last was, so that it is quick.
export function wayOf(line){
  const n=line.length,cum=new Float64Array(n);let i=0
  for(let k=1;k<n;k++)cum[k]=cum[k-1]+Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1])
  return {line,length:cum[n-1]||0,on(m,out){
    while(i<n-2&&cum[i+1]<=m)i++
    while(i>0&&cum[i]>m)i--
    const a=line[i],b=line[Math.min(n-1,i+1)],l=(cum[i+1]??cum[i])-cum[i]
    if(!(l>1e-6)){out.x=a[0];out.z=a[1];out.pace=a[2]??1;if(out.dx===undefined){out.dx=0;out.dz=-1}return out}
    const u=m-cum[i],f=u/l;out.dx=(b[0]-a[0])/l;out.dz=(b[1]-a[1])/l
    out.x=a[0]+out.dx*u;out.z=a[1]+out.dz*u;out.pace=Math.min(a[2]??1,f>.05?b[2]??1:1)
    return out
  },
  // Where along it the place x, z is, looked for from `from` on, `span` m each way.
  nearest(x,z,from,span){
    let best=from,far=Infinity
    for(let k=0;k<n-1;k++){
      if(cum[k+1]<from-span||cum[k]>from+span)continue
      const a=line[k],b=line[k+1],l=cum[k+1]-cum[k];if(!(l>1e-6))continue
      const t=Math.max(0,Math.min(l,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/l)),d=Math.hypot(a[0]+(b[0]-a[0])*t/l-x,a[1]+(b[1]-a[1])*t/l-z)
      if(d<far-1e-9){far=d;best=cum[k]+t}
    }
    return best
  }}
}
// How fast it may be at each metre: v by the line's own pace, slower where it bends, and in time for what comes.
function profile(way,v,tight){
  const n=Math.ceil(way.length)+1,s=new Float64Array(n),p={},q={}
  for(let m=0;m<n;m++){
    way.on(m-2,p);way.on(m+2,q);const bend=Math.abs(wrap(Math.atan2(q.dx,q.dz)-Math.atan2(p.dx,p.dz)))/4
    s[m]=Math.min(v*Math.min(p.pace,q.pace),bend>.01?Math.max(2.2,Math.sqrt(SIDE/Math.min(bend,1/tight))):Infinity)
  }
  for(let m=n-2;m>=0;m--)s[m]=Math.min(s[m],Math.sqrt(s[m+1]*s[m+1]+2*BRAKE))
  return s
}
// line: [[x, z, pace]]; v: m/s. rest: it stands at the beginning. from: {x, z, a} where it stands now, when that is not the line's own beginning.
// back: m it first goes straight back. Answers {line, length, seconds, at(t, out)}: x, z, a (rotation.y), v and d, the metres of the line behind it.
export function drivenTrip(line,v,{type='Car',k=specOf(type),rest=false,from=null,back=0}={}){
  const way=wayOf(line),top=profile(way,v,k.tight),b=new Float64Array(SIZE),p={},q={},rows=[],L=way.length
  way.on(0,p);way.on(Math.min(L,k.base),q)
  const lineA=()=>Math.atan2(-p.dx,-p.dz)
  if(from)put(b,from.x,from.z,from.a);else put(b,p.x,p.z,Math.atan2(p.x-q.x,p.z-q.z)||lineA(),rest?0:Math.min(top[0],v))
  let d=0,turn=from&&L>2?1:0,leg=0,way_=1,wait=0
  const keep=()=>rows.push(b[X],b[Z],b[A],b[V],d)
  keep()
  for(let n=1,left=back;left>0&&n<800;n++){const v=left>.3?-1.5:0;if(!v&&b[V]>-.02){b[V]=0;break}left+=roll(b,k,H,0,v)[V]*H;if(n%EACH===0)keep()}
  for(let n=1;n<MOST;n++){
    d=way.nearest(b[X],b[Z],d,6);way.on(d,p)
    const left=L-d
    if(turn){
      const off=(b[Z]-p.z)*p.dx-(b[X]-p.x)*p.dz,err=wrap(lineA()-b[A])
      if(Math.abs(err)<.8)turn=0
      else{
        // In goes: forward with the wheels one way, back with them the other, each till its end is BAND m off the line, or has gone far enough.
        const to=err>0?1:-1,reach=way_*k.long,end=off+Math.cos(b[A]-lineA()+Math.PI/2)*reach,far=Math.abs(end)>BAND&&leg>2
        if(far||leg>9){if(Math.abs(b[V])<.05){way_=-way_;leg=0}else{roll(b,k,H,b[S],0);if(n%EACH===0)keep();continue}}
        const was=b[V];roll(b,k,H,k.lock*to*way_,(Math.abs(b[S]-k.lock*to*way_)<.35?2:.4)*way_);leg+=Math.abs(was+b[V])/2*H
        if(n%EACH===0)keep()
        continue
      }
    }
    if(left<.15||left<1&&b[V]<.08&&n>40){if(b[V]>0){roll(b,k,H,b[S],0);if(n%EACH===0)keep();if(b[V]>0)continue}break}
    const i=Math.min(top.length-1,Math.floor(d)),s=sight(k,b[V])
    way.on(d-k.back+s,q)
    const go=Math.min(top[i],Math.sqrt(2*BRAKE*Math.max(.01,left-.05)),b[V]+PULL*H)
    roll(b,k,H,steerFor(b,k,q.x,q.z),Math.max(.12,go))
    if(n%EACH===0)keep()
    if(++wait>MOST)break
  }
  keep()
  const F=5,T=H*EACH,count=rows.length/F,data=Float64Array.from(rows)
  return {line,length:L,seconds:(count-1)*T,at(t,out={}){
    const u=Math.max(0,Math.min(count-1,t/T)),i=Math.min(count-2,Math.floor(u)),f=u-i,o=Math.max(0,i)*F,e=Math.min(count-1,i+1)*F
    out.x=data[o]+(data[e]-data[o])*f;out.z=data[o+1]+(data[e+1]-data[o+1])*f;out.a=data[o+2]+(data[e+2]-data[o+2])*f
    out.v=u>=count-1?0:data[o+3]+(data[e+3]-data[o+3])*f;out.d=data[o+4]+(data[e+4]-data[o+4])*f
    return out
  }}
}
// A vehicle that other code moves from point to point (a firm's lorry between its streets, a plough in a yard): the body drives after those points, forward or,
// where `back` says so, backwards, and is at most some metres behind them. go(x, z, a, back, dt) answers its list (drive-rules.js).
const TRAIL=64,FREE=14
export function leash(type,k=specOf(type)){
  const b=new Float64Array(SIZE),px=new Float64Array(TRAIL),pz=new Float64Array(TRAIL);let n=0,was=null
  const last=()=>(n-1)%TRAIL,add=(x,z)=>{px[n%TRAIL]=x;pz[n%TRAIL]=z;n++}
  return {b,k,go(x,z,a,back,dt){
    if(!n||Math.hypot(x-b[X],z-b[Z])>FREE){put(b,x,z,a);n=0;add(x,z);was=back;return b}
    if(back!==was){was=back;n=0;add(b[X],b[Z])} // it stands and goes the other way
    if(Math.hypot(x-px[last()],z-pz[last()])>.25)add(x,z)
    const left=Math.hypot(x-b[X],z-b[Z]),dir=back?-1:1,steps=Math.min(20,Math.ceil(dt/.05)),h=dt/Math.max(1,steps)
    for(let i=0;i<steps;i++){
      const s=Math.sin(b[A]),c=Math.cos(b[A]),rx=b[X]+s*k.back,rz=b[Z]+c*k.back,far=sight(k,b[V])+(back?k.back:0)
      const on=-((x-b[X])*s+(z-b[Z])*c)*dir // m it still has to go to be where it should
      // The first point of the trail at least that far from its rear axle, else straight on past the newest.
      let u=x,v=z,found=false
      for(let j=Math.max(0,n-TRAIL);j<n;j++){const q=j%TRAIL;if(-((px[q]-rx)*s+(pz[q]-rz)*c)*dir>0&&Math.hypot(px[q]-rx,pz[q]-rz)>=far){u=px[q];v=pz[q];found=true;break}}
      if(!found){const gx=x-rx,gz=z-rz,l=Math.hypot(gx,gz)||1,m=Math.max(0,far-l),hx=-Math.sin(a)*dir,hz=-Math.cos(a)*dir;u=x+hx*m;v=z+hz*m}
      let steer=0
      const dx=u-rx,dz=v-rz,side=-(dx*c-dz*s),d2=dx*dx+dz*dz
      if(d2>.01)steer=Math.max(-k.lock,Math.min(k.lock,Math.atan(2*k.base*side/d2)))
      const want=on>.05?Math.min(14,on*1.6+.2):0
      roll(b,k,h,steer,want*dir)
    }
    return b
  }}
}
