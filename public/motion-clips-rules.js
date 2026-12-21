// B1090 (M005): the motions a figure on foot is matched to (motion-match-rules.js). The figures have no captured
// motion, so the clips are made here once, when the first figure needs them, and shared by all: standing, going
// eight ways at several speeds, setting off, stopping, changing direction, and turning by a quarter and by half.
// A gait is a cycle. Everything else is the body carried along by the game's own momentum (foot-momentum-rules.js,
// turn-about-rules.js) and stepped by one law: a foot comes down where the body will be over it, further out against
// the way the body is being pushed. That alone puts the foot ahead in a stop, behind in a start and outside in a turn,
// and a foot on the ground does not move. Pure.
import {glide} from './foot-momentum-rules.js'
import {turn,pivot} from './turn-about-rules.js'
import {stride} from './sound.js'
import {thigh,shin,hip} from './foot-plant-rules.js'

// One pose: each sole ahead of and to the right of the middle of the figure and above the ground (m), how far the
// hips sink (m), the hips' yaw (+ left), the torso's pitch (+ forward), roll (+ left) and twist, the arms and elbows.
export const at={left:0,right:3,sink:6,yaw:7,pitch:8,roll:9,twist:10,arms:11,elbows:13},channels=15
// What a moment is compared by: the soles (ahead, right, up), their speeds, the hips' speed, where the body is after
// each of the horizons (s), how far it has turned after the last two, and where it was `past` seconds ago and how it
// faced then: another player's change of mind is often seen only once it has begun, so a clip may be joined midway.
export const horizons=[.1,.2,.35],past=.15,features=23
// How much a metre, a metre a second and a radian of each count.
export const weights=Float32Array.of(2.2,2.2,1.6,2.2,2.2,1.6, .07,.07,.07,.07, .5,.5, 2.2,2.2,1.7,1.7,1.2,1.2, .8,.9, 1.5,1.5,.5)
export const rateOf=60 // samples a second of a clip that plays by time
const TAU=Math.PI*2,phases=32
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,smooth=t=>t*t*(3-2*t)
const most=.895 // the longest a leg gets, short of locking the knee
// The soles of the standing pose of person-art.js.
export const home=[-1,1].map(side=>({f:thigh*Math.sin(side*.055)+shin*Math.sin(side*.055-.055),r:side*(hip+(thigh+shin)*Math.sin(.067))}))

export const gaits={stroll:1.4,walk:2.6,jog:4.7,run:6.3,sprint:8,dash:10.5}
const ways=['ahead','ahead-right','right','back-right','back','back-left','left','ahead-left']
// The hips turn part of the way to where the figure goes, so a sidestep does not cross the legs; backwards they turn
// the other way about. dir: + to the right.
export const hips=dir=>{const d=Math.abs(dir)>TAU/4+.01?dir-Math.sign(dir)*Math.PI:dir;return -clamp(d*.55,-.85,.85)}
// The ground covered in a cycle of two steps.
const cycle=(v,dir)=>2*Math.min(stride(v),.42+.23*v)*mix(1,.76,Math.min(1,Math.abs(dir)/(TAU/4)))
// How far (m) a leg must sink the hips for its sole at f ahead, r right, h up.
const need=(side,f,r,h,yaw=0)=>hip8-h-Math.sqrt(Math.max(.05,most*most-(f-side*hip*Math.sin(yaw))**2-(r-side*hip*Math.cos(yaw))**2))
const hip8=thigh+shin
const roll=back=>.15*Math.max(0,back-.08) // the heel comes up as the foot is left behind
const lifts=v=>v<2?.11:v<3.5?.13:v<6?.2:.29
const swingArms=v=>v<2?.32:v<3.5?.42:v<6?.55:.85
const bent=v=>v<2?.05:v<3.5?.2:v<6?.6:1.15
// The way of a foot over the ground from one stand to the next, 0..1.
const over=w=>mix(w,smooth(w),.85)
// And over its height: up early, and down onto the ground, not along it.
const rise=w=>Math.sin(Math.PI*w**.6)**.7

function build(){
  const clips=[],poses=[],feats=[]
  const add=(clip,ps,fs)=>{clips.push({...clip,id:clips.length,start:poses.length,n:ps.length});poses.push(...ps);feats.push(...fs)}
  const rest=[home[0].f,home[0].r,0,home[1].f,home[1].r,0,...Array(9).fill(0)]
  add({name:'idle',kind:'idle',loop:true,length:Infinity,v:0,dir:0,feet:[3]},[rest],[[...rest.slice(0,6),...Array(17).fill(0)]])

  function gait(name,v,dir){
    const L=cycle(v,dir),turned=Math.abs(dir)/Math.PI,travel=Math.min(.6*L,mix(.8,.52,Math.min(1,turned*2))),duty=travel/L
    const cf=Math.cos(dir),cr=Math.sin(dir),lat=mix(v>6?.075:.1,.16,Math.min(1,Math.abs(cr))),lift=lifts(v)*mix(1,.6,Math.min(1,turned*2))
    const lean=-.05*Math.min(1,v/4.7)*Math.max(0,cf)
    // Each foot keeps to its own side of the turned hips, so in a sidestep one passes before the other, not through it.
    const yaw=hips(dir),across=Math.sin(yaw),along=Math.cos(yaw)
    // One foot at u of its cycle, from where it comes down.
    const foot=(side,u)=>{
      u-=Math.floor(u)
      if(u<duty){const d=travel/2-u*L+lean;return [d*cf+side*lat*across,d*cr+side*lat*along,roll(-d*cf),true]}
      const w=(u-duty)/(1-duty),d=-travel/2+L*over(w)-L*(1-duty)*w+lean
      // The heel comes up early, behind, and the knee passes straight under the hip.
      const c=side*mix(lat,hip,Math.sin(Math.PI*w))
      return [d*cf+c*across,d*cr+c*along,mix(roll((travel/2-lean)*cf),0,w)+lift*rise(w),false]
    }
    const rows=[],arm=swingArms(v)*mix(1,.45,Math.min(1,turned*2)),b=bent(v)*mix(1,.6,Math.min(1,turned*2))
    let sink=.015
    for(let k=0;k<96;k++)for(const i of [0,1]){const p=foot(i?1:-1,k/96+i/2);if(p[3])sink=Math.max(sink,need(i?1:-1,p[0],p[1],p[2],yaw))}
    for(let k=0;k<phases;k++){
      const u=k/phases,s=TAU*u+Math.PI/2,l=foot(-1,u),r=foot(1,u+.5)
      const low=duty>.45?0:duty/2,bob=.5*(1+Math.cos(2*TAU*(u-low)))*(v<3.5?.02:.035)
      const swing=arm*Math.sin(s)
      rows.push({p:[l[0],l[1],l[2],r[0],r[1],r[2],sink+bob,yaw,v>6&&cf>.5?.05:0,0,.1*Math.sin(s)*mix(1,.5,turned),-swing-b*.12,swing-b*.12,b,b],on:(l[3]?1:0)|(r[3]?2:0)})
    }
    const vel=(k,c)=>(rows[(k+1)%phases].p[c]-rows[(k+phases-1)%phases].p[c])/(2/phases)*v/L
    add({name:name+' '+ways[Math.round(dir/(TAU/8)+8)%8],kind:'gait',loop:true,length:L,v,dir,feet:rows.map(q=>q.on),lane:[lat*across,lat*along]},rows.map(q=>q.p),
      rows.map((q,k)=>[...q.p.slice(0,6),vel(k,0),vel(k,1),vel(k,3),vel(k,4),v*cf,v*cr,...horizons.flatMap(h=>[v*h*cf,v*h*cr]),0,0,-v*past*cf,-v*past*cr,0]))
  }
  for(const [name,v] of Object.entries(gaits))for(let i=0;i<8;i++){
    if(v===gaits.dash&&i)continue
    gait(name,v,(i>4?i-8:i)*TAU/8)
  }

  // A body from velocity `from` (its own frame) asked for `to` at 0, its heading going by view(t). Samples by 1/120 s.
  const dt=1/120,before=60
  function carried(from,to,view,time){
    const n=before+Math.ceil((time+.5)/dt),F=new Float64Array(n),R=new Float64Array(n),A=new Float64Array(n),VF=new Float64Array(n),VR=new Float64Array(n)
    let v=from,heading=0;const t={}
    turn(t,0,dt,0,true)
    for(let i=0;i<n;i++){
      const s=(i-before)*dt,a=s<0?0:view(s)
      if(s>=0){v=pivot(v,heading,a);v=glide(v,to,dt)}
      heading=a
      A[i]=turn(t,a,dt,Math.hypot(from[0],from[1]),true)
      VF[i]=v[0]*Math.cos(a)+v[1]*Math.sin(a);VR[i]=v[1]*Math.cos(a)-v[0]*Math.sin(a)
      if(i){F[i]=F[i-1]+VF[i]*dt;R[i]=R[i-1]+VR[i]*dt}
    }
    return {n,F,R,A,VF,VR}
  }
  // steps: for the left and the right foot, each stand [from, to] in seconds; one without an end is the standing pose.
  function acted(clip,time,from,to,view,steps,deep,early=0){
    const b=carried(from,to,view,time),ix=t=>clamp(Math.round(t/dt)+before,0,b.n-1),last=b.n-1
    const v1=Math.hypot(to[0],to[1]),v0=Math.hypot(from[0],from[1]),fast=Math.max(v0,v1),reach=fast>6?.42:.34
    const lift=Math.max(.09,lifts(fast)*.7)
    const push=(i,k)=>{const p=Math.max(0,i-k),q=Math.min(last,i+k);return [(b.VF[q]-b.VF[p])/((q-p)*dt),(b.VR[q]-b.VR[p])/((q-p)*dt)]}
    const turned=dirOf(to)??dirOf(from),was=dirOf(from)??dirOf(to)
    const turnOf=t=>mix(hips(was),hips(turned),smooth(clamp(t/.25,0,1)))*mix(v0?1:0,v1?1:0,smooth(clamp(t/time,0,1)))
    const stands=steps.map((list,i)=>list.map(([t0,t1])=>{
      const side=i?1:-1
      if(t0<=-.5&&!v0||t1===undefined){
        const e=t1===undefined?last:0,a=b.A[e];return {t0,t1:t1??9,F:b.F[e]+home[i].f*Math.cos(a)+home[i].r*Math.sin(a),R:b.R[e]-home[i].f*Math.sin(a)+home[i].r*Math.cos(a)}
      }
      const p=ix(t0),q=ix(t1),mid=ix((t0+t1)/2)
      let F=0,R=0;for(let j=p;j<=q;j++){F+=b.F[j];R+=b.R[j]}
      F/=q-p+1;R/=q-p+1
      const u=Math.max(0,p-3),w=Math.min(last,q+3),k=-.045/((w-u)*dt);let pf=(b.VF[w]-b.VF[u])*k,pr=(b.VR[w]-b.VR[u])*k
      const m=Math.hypot(pf,pr);if(m>reach){pf*=reach/m;pr*=reach/m}
      F+=pf;R+=pr
      // No further out than the leg reaches as the foot comes down and as it leaves.
      for(const j of [q,p]){const d=Math.hypot(F-b.F[j],R-b.R[j]);if(d>.56){F=b.F[j]+(F-b.F[j])*.56/d;R=b.R[j]+(R-b.R[j])*.56/d}}
      const a=b.A[mid]+turnOf((t0+t1)/2),lat=side*.12 // beside the other along the hips
      return {t0,t1,F:F+lat*Math.sin(a),R:R+lat*Math.cos(a)}
    }))
    const n=Math.round((time+early)*rateOf)+1,rows=[]
    const foot=(i,t)=>{
      const list=stands[i],j=ix(t),a=b.A[j]
      let F,R,h=0,on=false
      const s=list.find(s=>t>=s.t0&&t<=s.t1)
      if(s){F=s.F;R=s.R;on=true}
      else{
        const next=list.find(s=>s.t0>t),was=list.findLast(s=>s.t1<t)
        if(!was||!next){const o=was||next;F=o.F;R=o.R;h=.05}
        else{const w=(t-was.t1)/(next.t0-was.t1),k=over(w);F=mix(was.F,next.F,k);R=mix(was.R,next.R,k);h=.05*(1-w)+lift*rise(w)*Math.min(1,.5+Math.hypot(next.F-was.F,next.R-was.R))}
      }
      F-=b.F[j];R-=b.R[j]
      const f=F*Math.cos(a)-R*Math.sin(a),r=F*Math.sin(a)+R*Math.cos(a)
      if(on)h=roll(-f)
      return [f,r,h,on]
    }
    for(let k=0;k<n;k++){
      const t=k/rateOf-early,j=ix(t),a=b.A[j],l=foot(0,t),r=foot(1,t),acc=push(j,8),g=.012
      const af=acc[0]*Math.cos(a)-acc[1]*Math.sin(a),ar=acc[0]*Math.sin(a)+acc[1]*Math.cos(a)
      let sink=Math.max(0,l[3]?need(-1,l[0],l[1],l[2],turnOf(t)):0,r[3]?need(1,r[0],r[1],r[2],turnOf(t)):0)
      const e=smooth(clamp(t/time,0,1)),busy=mix(v0?1:0,v1?1:0,e),bend=mix(bent(v0),bent(v1),e)*busy
      const arm=clamp(.8*(l[0]-r[0]),-.75,.75)
      rows.push({p:[l[0],l[1],l[2],r[0],r[1],r[2],sink+deep*Math.sin(Math.PI*clamp(t/(time*.8),0,1)),turnOf(t),
        clamp(af*g,-.26,.16)-(clip.brace||0)*Math.sin(Math.PI*clamp((t-.04)/(time*.8),0,1)),clamp(-ar*g,-.14,.14),.12*clamp((l[0]-r[0])*2,-1,1),-arm-bend*.12,arm-bend*.12,bend,bend],on:(l[3]?1:0)|(r[3]?2:0)})
    }
    // The hips follow what the legs need without a jerk.
    const sinks=rows.map((_,k)=>Math.max(...rows.slice(Math.max(0,k-2),k+3).map(q=>q.p[at.sink])))
    rows.forEach((q,k)=>{q.p[at.sink]=(sinks[Math.max(0,k-2)]+sinks[k]*2+sinks[Math.min(n-1,k+2)])/4})
    const feat=k=>{
      const t=k/rateOf-early,j=ix(t),a=b.A[j],c=Math.cos(a),s=Math.sin(a),own=(F,R)=>[F*c-R*s,F*s+R*c]
      const u=[0,1].flatMap(i=>{const p=foot(i,t-.017),q=foot(i,t+.017);return [(q[0]-p[0])/.034,(q[1]-p[1])/.034]})
      return [...rows[k].p.slice(0,6),...u,...own(b.VF[j],b.VR[j]),...horizons.flatMap(h=>own(b.F[ix(t+h)]-b.F[j],b.R[ix(t+h)]-b.R[j])),b.A[ix(t+horizons[1])]-a,b.A[ix(t+horizons[2])]-a,...own(b.F[ix(t-past)]-b.F[j],b.R[ix(t-past)]-b.R[j]),b.A[ix(t-past)]-a]
    }
    add({...clip,loop:false,length:0,v:v1,dir:turned,feet:rows.map(q=>q.on)},rows.map(q=>q.p),rows.map((_,k)=>feat(k)))
  }
  const dirOf=v=>v[0]||v[1]?Math.atan2(v[1],v[0]):null
  const still=()=>0,four={ahead:[1,0],right:[0,1],back:[-1,0],left:[0,-1]}
  const times=(v,s)=>s.map(c=>c*v)
  // Each with either foot leading; a's stands are the leading foot's.
  const both=(clip,time,from,to,view,a,b,deep,early)=>{for(const lead of clip.leads||[0,1])acted({...clip,lead},time,from,to,view,lead?[b,a]:[a,b],deep,early)}
  for(const [way,s] of Object.entries(four)){
    const {jog,sprint,walk,stroll}=gaits
    for(const v of way==='ahead'?[stroll,walk,jog,sprint]:[jog]){
      const g=Object.keys(gaits).find(k=>gaits[k]===v),slow=v<4,D=v<4?cycle(v,0)/2/v*.6:.17,P=v>6?.22:slow?cycle(v,0)/2/v:.26,S=v>6?.11:slow?Math.min(.8/v,1.2*P):.16,fast=v>6
      // To the side the foot on that side goes first, or the legs would cross.
      both({name:'start '+g+' '+way,kind:'start',leads:way==='right'?[0]:way==='left'?[1]:null},slow?1.1*P+.13:.44,[0,0],times(v,s),still,[[-1,slow?.7*P:.12],[D+P,D+P+S]],[[-1,0],[D,D+S],[D+2*P,D+2*P+S]],.05)
      // A runner throws a foot out ahead and leans back over it (as B1097's brace did), a walker just closes the step.
      if(fast)both({name:'stop '+g+' '+way,kind:'stop',brace:.2},.74,times(v,s),[0,0],still,[[-.2-S,-.2],[.09,.42],[.6]],[[-.05,.07],[.38]],.1)
      else both({name:'stop '+g+' '+way,kind:'stop'},.52,times(v,s),[0,0],still,[[0,.26],[.42]],[[-.06-S,-.06],[.2]],.05)
    }
    for(const [other,s1] of Object.entries(four))if(other!==way)for(const v of way==='ahead'||other==='ahead'?[jog,sprint]:[jog]){
      const g=v>6?'sprint':'jog',P=v>6?.22:.26,S=v>6?.11:.16
      both({name:'change '+g+' '+way+' to '+other,kind:'change'},.44,times(v,s),times(v,s1),still,[[0,.16],[.2+P,.2+P+S]],[[-.08-S,-.06],[.2,.2+S],[.2+2*P,.9]],v>6?.08:.05)
    }
  }
  for(const v of [gaits.jog,gaits.sprint])for(const side of [1,-1])for(const angle of [90,180]){
    const g=v>6?'sprint':'jog',P=v>6?.22:.26,S=v>6?.11:.16,total=side*(angle>90?174:90)*Math.PI/180
    both({name:'turn '+g+' '+angle+(side>0?' left':' right'),kind:'turn',angle:side*angle},angle>90?.5:.44,[v,0],[v,0],angle>90?()=>total:t=>total*smooth(clamp(t/.25,0,1)),
      [[-.14-P-S,-.14-P],[0,.17],[.21+P,.21+P+S]],[[-.08-S,-.05],[.21,.21+S],[.21+2*P,.95]],v>6?.09:.06,angle>90?.1:0) // a turn about is seen coming for another player
  }

  const count=poses.length,pose=new Float32Array(count*channels),feature=new Float32Array(count*features),clipOf=new Uint16Array(count),contact=new Uint8Array(count)
  poses.forEach((p,i)=>pose.set(p,i*channels));feats.forEach((f,i)=>f.forEach((x,j)=>{feature[i*features+j]=x*weights[j]}))
  for(const c of clips)for(let k=0;k<c.n;k++){clipOf[c.start+k]=c.id;contact[c.start+k]=c.feet[k]}
  // How far the body's part of each clip reaches, to pass over whole clips at once.
  const low=new Float32Array(clips.length*features).fill(Infinity),high=new Float32Array(clips.length*features).fill(-Infinity)
  for(let k=0;k<count;k++)for(let j=0,c=clipOf[k]*features;j<features;j++){const x=feature[k*features+j];low[c+j]=Math.min(low[c+j],x);high[c+j]=Math.max(high[c+j],x)}
  return {clips,count,pose,feature,clipOf,contact,low,high}
}
let made=null
export const library=()=>made??=build()
