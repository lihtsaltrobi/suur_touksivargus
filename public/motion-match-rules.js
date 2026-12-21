// B1090 (M005): motion matching for a figure on foot. About ten times a second, and at once when what is asked of the
// body changes sharply, the moment it is in (its feet and their speeds, the hips' speed, where it will be and how it
// will have turned in the next third of a second) is compared with every moment of the clips (motion-clips-rules.js)
// and the figure goes on from the nearest one, if that is clearly nearer than just carrying on. The difference
// between the two poses fades out underneath (inertialization), so nothing jumps. Gaits play by the ground covered,
// the rest by time, and a foot on the ground is held to its spot until it lifts. Pure, next to no garbage in a frame; for
// motion-match.js and the tests.
import {library,at,channels,features,weights,horizons,past,rateOf} from './motion-clips-rules.js'
import {thigh,shin,hip} from './foot-plant-rules.js'
import {easing} from './foot-momentum-rules.js'
import {arc,isSharp,lag,turned} from './turn-about-rules.js'

// every: seconds between searches, soon: the shortest while between two; sharp: the change of the speed asked for
// (m/s) and of the heading ahead (rad) that searches at once; keep: how much nearer (a share, and flat) another
// moment must be to go over to it; fade: how fast the old pose goes (1/s), up: and
// a foot's from the ground; slip: how far (m) a held foot may be from
// where its clip has it, on the move and standing; free: seconds to let a foot go.
export const tune={every:.1,soon:.045,sharp:1.3,veer:.45,keep:.65,margin:.09,fade:17,up:45,slip:.3,once:.25,rest:.08,free:.09,warp:.7}
const TAU=Math.PI*2,longest=(thigh+shin)*.9999,shortest=.2
// Math.hypot makes garbage.
export const len=(x,y)=>Math.sqrt(x*x+y*y)
const clamp=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>a-TAU*Math.round(a/TAU)

const kept=32
export function fresh(){
  return {on:false,clip:0,t:0,wait:0,since:9,phase:Math.PI/2,out:new Float32Array(channels),pose:new Float32Array(channels),off:new Float32Array(channels),
    vel:new Float32Array(channels),feet:new Float64Array(6),plant:new Float64Array(4),w:new Float64Array(2),held:new Uint8Array(2),lost:new Uint8Array(2),
    quiet:new Float64Array(2),joints:new Float64Array(6),asked:new Float64Array(3),sink:0,bend:0,landed:false,stride:1,lift:0,limp:0,trail:new Float64Array(kept*4),tip:0,clockNow:0,searches:0,switches:0}
}
// What a frame gives the matcher; one is enough for everybody. vf, vr: the hips' speed ahead and to the right in the
// drawn figure's frame; path: where it will be after each horizon, ahead and right; veer: how far it will have turned
// (+ left) after the last two; past: where it was and how it faced `past` seconds ago, from here; scale: the figure's size; hold: whether its feet are on ground that stays put.
export const input=()=>({dt:0,x:0,z:0,a:0,scale:1,vf:0,vr:0,path:new Float64Array(6),veer:new Float64Array(2),past:new Float64Array(3),hold:true})

// The nearest moment to q, into near.at and near.cost, or near.at -1 when none is clearly nearer than carrying on at
// sample `now` (of clip `own`). over: that clip has ended, so any other. While the body goes on as it does, a gait,
// which can too, wins over a clip as near; while it does not, the clip wins.
const near={at:-1,cost:0},body=10
export function nearest(lib,q,own=-1,now=-1,over=false){
  const {feature,clips,low,high}=lib,count=clips.length
  const vf=q[10]/weights[10],vr=q[11]/weights[11],long=horizons[2]
  const steady=len(q[16]/weights[16]-vf*long,q[17]/weights[17]-vr*long)<.3&&Math.abs(q[19])<.35&&len(q[20]/weights[20]+vf*past,q[21]/weights[21]+vr*past)<.2
  const once=tune.once*Math.min(1,len(vf,vr)/4.7) // less at a stroll, where all are nearer
  let best=Infinity,where=-1
  if(now>=0&&!over){
    let s=0
    for(let j=0,o=now*features;j<features;j++){const d=feature[o+j]-q[j];s+=d*d}
    best=s*tune.keep-tune.margin
  }
  for(let c=0;c<count;c++){
    const clip=clips[c],still=clip.kind==='idle'
    if(c===own&&(clip.loop||over))continue // a gait's own phase is where its feet are
    const more=still?0:steady!==clip.loop?once:0
    let s=more
    for(let j=features-1,o=c*features;j>=body&&s<best;j--){const x=q[j],a=low[o+j]-x,b=x-high[o+j];if(a>0)s+=a*a;else if(b>0)s+=b*b}
    if(s>=best)continue
    // The tail of a clip that ends is only for leaving it. Every other moment is near enough.
    for(let k=clip.start,end=clip.start+(clip.loop?clip.n:clip.n-8);k<end;k+=2){
      if(c===own&&Math.abs(k-now)<12)continue
      const o=k*features
      s=more
      for(let j=features-1;j>=body;j--){const d=feature[o+j]-q[j];s+=d*d}
      if(s>=best)continue
      for(let j=0;j<body;j++){const d=feature[o+j]-q[j];s+=d*d}
      if(s<best){best=s;where=k}
    }
  }
  near.at=where;near.cost=best
  return near
}
// The clip's pose at sample t (a share between two), into out.
function sample(lib,clip,t,out){
  const k=Math.floor(t),u=t-k,a=(clip.start+(clip.loop?k%clip.n:Math.min(k,clip.n-1)))*channels
  const b=(clip.start+(clip.loop?(k+1)%clip.n:Math.min(k+1,clip.n-1)))*channels
  for(let j=0;j<channels;j++)out[j]=lib.pose[a+j]+(lib.pose[b+j]-lib.pose[a+j])*u
}
const indexOf=(clip,t)=>clip.start+(clip.loop?Math.floor(t)%clip.n:Math.min(Math.floor(t),clip.n-1))
// Bends a gait's steps the rest of the way to where the figure really goes, and to the length they are to have.
function warp(m,clip,out,size){
  if(clip.kind!=='gait')return
  const c=Math.cos(m.bend),s=Math.sin(m.bend)
  for(let i=0;i<2;i++){
    const o=i*3,n=i?1:-1,a=-n*clip.lane[0],b=n*clip.lane[1],f=(out[o]-a)*size,e=(out[o+1]-b)*size
    out[o]=a+f*c-e*s;out[o+1]=b+f*s+e*c;out[o+2]*=1+m.lift
  }
  // Hurt, the right foot does not come as far forward or as high (injury-rules.js).
  if(m.limp){out[at.right]-=.12*m.limp;out[at.right+2]*=1-.5*m.limp}
}
const sizeOf=(m,clip,speed)=>clip.kind==='gait'?m.stride*(1-.2*m.limp)*clamp(Math.sqrt(speed/clip.v),.6,1.2):1

const query=new Float32Array(features),next=new Float32Array(channels)
function ask(m,lib,i,now){
  for(let j=0;j<6;j++)query[j]=(m.on?m.out[j]:lib.pose[j])*weights[j]
  for(let j=6;j<10;j++)query[j]=m.on?lib.feature[now*features+j]:0
  query[10]=i.vf*weights[10];query[11]=i.vr*weights[11]
  for(let j=0;j<6;j++)query[12+j]=i.path[j]*weights[12+j]
  query[18]=i.veer[0]*weights[18];query[19]=i.veer[1]*weights[19]
  for(let j=0;j<3;j++)query[20+j]=i.past[j]*weights[20+j]
}
// One frame of one figure: m.out is its pose, m.joints the hips' and knees' angles, m.landed whether a foot came down.
export function step(m,i,lib=library()){
  const dt=i.dt,speed=len(i.vf,i.vr)
  m.landed=false
  if(!(dt>0)&&m.on)return m
  let clip=lib.clips[m.clip]
  // On along the clip: a gait by the ground covered, anything else by time.
  if(m.on){
    if(clip.kind==='gait')m.t=(m.t+speed*dt/i.scale/(clip.length*sizeOf(m,clip,speed))*clip.n)%clip.n
    else if(!clip.loop)m.t+=dt*rateOf
  }
  const over=m.on&&!clip.loop&&m.t>=clip.n-1
  m.wait-=dt;m.since+=dt
  const pf=i.path[2]/horizons[1],pr=i.path[3]/horizons[1]
  const sharp=len(pf-m.asked[0],pr-m.asked[1])>tune.sharp||Math.abs(i.veer[0]-m.asked[2])>tune.veer
  let changed=false
  if(!m.on||over||m.wait<=0||sharp&&m.since>=tune.soon){
    const now=m.on?indexOf(clip,m.t):-1
    ask(m,lib,i,now)
    const r=nearest(lib,query,m.on?m.clip:-1,now,over)
    m.searches++;m.wait=tune.every;m.since=0;m.asked[0]=pf;m.asked[1]=pr;m.asked[2]=i.veer[0]
    if(r.at>=0){
      const to=lib.clipOf[r.at]
      m.clip=to;clip=lib.clips[to];m.t=r.at-clip.start;m.switches++;changed=true
      if(clip.kind==='gait')m.bend=0
    }
  }
  // How far the way it goes is off the clip's own.
  const want=clip.kind==='gait'&&speed>.4?clamp(wrap(Math.atan2(i.vr,i.vf)-clip.dir),-tune.warp,tune.warp):0
  m.bend+=(want-m.bend)*(changed?1:1-Math.exp(-dt*14))
  const size=sizeOf(m,clip,speed)
  sample(lib,clip,m.t,m.pose);warp(m,clip,m.pose,size)
  if(changed&&m.on){
    // The old pose, and how it was moving, against the new one.
    const later=clip.kind==='gait'?speed*.02/i.scale/(clip.length*size)*clip.n:clip.loop?0:.02*rateOf
    sample(lib,clip,m.t+later,next);warp(m,clip,next,size)
    for(let j=0;j<channels;j++){
      const x=m.out[j]-m.pose[j],v=m.vel[j]-(next[j]-m.pose[j])/.02
      m.off[j]=x;next[j]=x*v>0?0:clamp(v,-Math.abs(x)*tune.fade,Math.abs(x)*tune.fade)
    }
    m.push??=new Float32Array(channels);m.push.set(next)
  }else if(m.on&&m.push){
    const k=Math.exp(-tune.fade*dt)
    for(let j=0;j<channels;j++){
      const x=m.off[j],b=m.push[j]+tune.fade*x
      m.off[j]=(x+b*dt)*k;m.push[j]=(m.push[j]-tune.fade*b*dt)*k
    }
  }
  const contact=lib.contact[indexOf(clip,m.t)]
  // A foot that is to be in the air leaves the ground at once, or it would drag along it as the old pose fades.
  if(m.push)for(let i=0;i<2;i++){const j=i*3+2;if(m.off[j]<0&&!(contact&1<<i)){const k=Math.exp(-tune.up*dt);m.off[j]*=k;m.push[j]*=k}}
  for(let j=0;j<channels;j++){
    const v=m.pose[j]+m.off[j]
    m.vel[j]=m.on?(v-m.out[j])/dt:0;m.out[j]=v
  }
  ground(m,i,contact,clip,speed)
  bones(m)
  // The walk clock's phase (footfall-rules.js): the left heel comes down at a quarter turn.
  if(clip.kind==='gait')m.phase=Math.PI/2+m.t/clip.n*TAU
  m.on=true
  return m
}
// Holds each foot that bears the figure to the spot it came down on.
function ground(m,i,contact,clip,speed){
  const c=Math.cos(i.a),s=Math.sin(i.a),k=i.scale
  for(let j=0;j<2;j++){
    const o=j*3,f=m.out[o],r=m.out[o+1],on=!!(contact&1<<j)&&i.hold
    let ff=f,rr=r,h=Math.max(0,m.out[o+2])
    m.quiet[j]+=i.dt
    if(on&&!m.held[j]){
      m.held[j]=1;m.lost[j]=0;m.w[j]=1
      m.plant[j*2]=i.x+(r*c-f*s)*k;m.plant[j*2+1]=i.z+(-r*s-f*c)*k
      if(speed>.6&&m.quiet[j]>.13&&m.on)m.landed=true
      m.quiet[j]=0
    }
    if(m.held[j]){
      const dx=(m.plant[j*2]-i.x)/k,dz=(m.plant[j*2+1]-i.z)/k,pf=-dx*s-dz*c,pr=dx*c-dz*s
      const far=len(pf-f,pr-r)
      if(!on||far>(clip.kind==='idle'?tune.rest:tune.slip))m.lost[j]=1
      if(far>1)m.w[j]=0
      else if(m.lost[j])m.w[j]=Math.max(0,m.w[j]-i.dt/tune.free)
      const w=m.w[j]
      ff+=(pf-f)*w;rr+=(pr-r)*w
      if(m.lost[j]&&on)h+=.16*w*(1-w)*Math.min(1,far*6) // it steps there instead of sliding
      if(w<=0)m.held[j]=0
    }
    m.feet[o]=ff;m.feet[o+1]=rr;m.feet[o+2]=h
  }
}
// The hip and the knee of each leg for its sole, in the frame of the hips (turned by the pose's yaw).
function bones(m){
  const yaw=m.out[at.yaw],c=Math.cos(yaw),s=Math.sin(yaw)
  let sink=Math.max(0,m.out[at.sink])
  for(let j=0;j<2;j++){
    // Turned into the hips' frame: they face yaw to the left.
    const o=j*3,f=m.feet[o],r=m.feet[o+1],a=f*c-r*s,b=f*s+r*c-(j?hip:-hip)
    m.joints[j*3]=a;m.joints[j*3+1]=b
    // Down far enough for a foot on the ground to be reached.
    if(m.held[j]&&!m.lost[j])sink=Math.max(sink,Math.min(.24,thigh+shin-m.feet[o+2]-Math.sqrt(Math.max(.3,longest*longest-a*a-b*b))))
  }
  m.sink=sink
  for(let j=0;j<2;j++){
    m.joints[j*3+2]=thigh+shin-sink-m.feet[j*3+2]
    limb(m.joints,j*3)
  }
}
// out[o..o+2] holds where the sole is to be: how far ahead of the hip, to the right of it and below it (no garbage that
// way). In their place come the hip's swing (rotation.x, + forward), its spread (rotation.z) and the knee's bend (<= 0).
// three.js turns a leg by z first, then x.
export function limb(out,o){
  let f=out[o],r=out[o+1],d=out[o+2]
  const l=Math.sqrt(f*f+r*r+d*d),n=clamp(l,shortest,longest),k=l>1e-6?n/l:1
  f*=k;r*=k;d*=k
  const bend=Math.acos(clamp((n*n-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1))
  const down=thigh+shin*Math.cos(bend),spread=Math.asin(clamp(r/down,-.95,.95))
  out[o]=Math.atan2(f,d)+Math.atan2(shin*Math.sin(bend),down*Math.cos(spread));out[o+1]=spread;out[o+2]=-bend
}
// Where the player's own body will be: their speed (f, r, in the frame they face) eased towards what the keys ask for
// (wf, wr) as foot-momentum-rules.js does. turnNow: how far that frame is
// turned (+ left) from the drawn one, turnRate: how fast it turns (rad/s), turn: a turn about under way, or null.
export function ahead(i,f,r,wf,wr,turnNow,turnRate,turn){
  const dt=.025
  let x=0,y=0,h=0,k=0
  for(let n=0;n<14;n++){
    const u=1-Math.exp(-easing(len(f,r),len(wf,wr))*dt)
    f+=(wf-f)*u;r+=(wr-r)*u;h+=dt
    const a=turnNow+turnRate*Math.min(h,.15),c=Math.cos(a),s=Math.sin(a)
    x+=(f*c+r*s)*dt;y+=(r*c-f*s)*dt
    while(k<3&&h>=horizons[k]-1e-6){i.path[k*2]=x;i.path[k*2+1]=y;if(k)i.veer[k-1]=turnRate*Math.min(h,.15)+(turn?lag(turn,h)-lag(turn,0):0);k++}
  }
}
// Keeps where the figure was, and puts into i.past where that was `past` seconds ago, seen from where it is now.
// again: it has only just come, and is taken to have been moving as it does.
export function recall(m,i,again){
  const {trail}=m,now=again?0:m.clockNow+i.dt
  m.clockNow=now
  if(again)trail.fill(-1)
  m.tip=(m.tip+1)%kept
  let o=m.tip*4
  trail[o]=now;trail[o+1]=i.x;trail[o+2]=i.z;trail[o+3]=i.a
  const then=now-past
  let at=m.tip,back=0
  while(back<kept-1&&trail[at*4]>then){const was=(at+kept-1)%kept;if(trail[was*4]<0||trail[was*4]>trail[at*4])break;at=was;back++}
  o=at*4
  const u=(at+1)%kept*4,t=trail[o],e=back&&t<then?(then-t)/(trail[u]-t):0,c=Math.cos(i.a),s=Math.sin(i.a)
  const dx=trail[o+1]+(back?trail[u+1]-trail[o+1]:0)*e-i.x,dz=trail[o+2]+(back?trail[u+2]-trail[o+2]:0)*e-i.z,left=Math.max(0,t-then)
  i.past[0]=-dx*s-dz*c-i.vf*left;i.past[1]=dx*c-dz*s-i.vr*left
  i.past[2]=wrap(trail[o+3]+(back?wrap(trail[u+3]-trail[o+3]):0)*e-i.a)
}
const here={x:.1,z:.1,a:.1},then={x:.1,z:.1,a:.1},last={h:.1,t:0,x:0,z:0,a:0,vx:0,vz:0,spin:0},settle=.1
// Where a track has another player last.h seconds from its time, into then. Past the newest snapshot they go on as they
// went, their way turning with them for as long as a turn of the view tends to last; one who has stopped stays.
function sight(track,moving){
  const t=track.time,h=last.h
  const over=(t+h*1000-last.t)/1000
  if(over<=0)return track.peek(t+h*1000,then)
  then.x=last.x;then.z=last.z;then.a=last.a
  if(!moving)return
  const turning=Math.min(over,settle)*last.spin,mean=over>0?turning*(1-.5*Math.min(over,settle)/over):0,c=Math.cos(mean),s=Math.sin(mean)
  then.x+=(last.vx*c+last.vz*s)*over;then.z+=(last.vz*c-last.vx*s)*over;then.a+=turning
}
// Where another player's body will be, by the snapshots already here (interp.js track), which run a little ahead of
// where it is drawn. moving: as the newest one says; turn: its turn about under way, or null (turn-about-rules.js).
export function foresee(i,track,moving,turn,pace){
  const t=track.time
  if(!(t>-Infinity)||!track.peek(t,here)){
    for(let n=0;n<3;n++){i.path[n*2]=i.vf*horizons[n];i.path[n*2+1]=i.vr*horizons[n]}
    i.veer[0]=i.veer[1]=0;return
  }
  track.tail(last)
  const c=Math.cos(i.a),s=Math.sin(i.a)
  // A turn about in the snapshots ahead is drawn over a while from when it is reached.
  let flick=9
  for(let h=0;h<.36&&flick>1&&t+h*1000<last.t+50;h+=.05){last.h=h;sight(track,moving);if(isSharp(here.a,then.a))flick=h}
  for(let n=0;n<3;n++){
    last.h=horizons[n];sight(track,moving)
    const dx=then.x-here.x,dz=then.z-here.z
    i.path[n*2]=-dx*s-dz*c;i.path[n*2+1]=dx*c-dz*s
    if(n){
      const d=arc(here.a,then.a)
      i.veer[n-1]=(isSharp(0,d)&&flick<1?turned(d,horizons[n]-flick,pace):d)+(turn?lag(turn,horizons[n])-lag(turn,0):0)
    }
  }
}
