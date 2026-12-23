// B1765: how one stands on a kick scooter and rides it: both soles on the deck, one foot behind the other, the hips and
// the chest turned a little to the side and the palms on the grips; a foot on the ground when it stands, a kick or two
// as it starts, the weight forward when it speeds up and back when it brakes, into the bend, the legs drawn up in the
// air and the knees giving on landing and over kerbs. Pure: scooter-pose.js feeds it what a figure did on this screen
// (nothing is sent) and turns the joints; tests: scooter-pose.test.mjs.
//
// Two frames: the scooter's (metres, x to the right, y up from the ground, -z ahead; it pitches with the road and rolls
// with the lean) for the places of the feet, and the figure's own (person-art.js units, before its scale) for the bones.
import {spot,onBar} from './hand-place-rules.js'

// The top of the deck, how far ahead a toe and how far behind the middle the back ankle go (vehicles-art.js, cycles.py).
export const decks={Bolt:{top:.246,toe:.335,back:.2},Kick:{top:.15,toe:.295,back:.185}}
export const rides=type=>Object.hasOwn(decks,type)
// The bones: hip to knee, knee to ankle, ankle to sole, ankle to the tip of the sole and to the end of the heel, and
// where the hips and the shoulders are.
export const thigh=.415,shank=.4,sole=.09,tip=.238,heel=.122,hip=.91,shoulder=1.455
const long=thigh+shank-.004,arm=.655,roomy=.46 // a leg and an arm nearly straight, an elbow well bent
const clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
const toward=(v,to,time,dt)=>to+(v-to)*Math.exp(-dt/time)

// ---- What the rider does, from how the scooter moved.
// side: metres to the right a foot stands on the ground; touch: how far ahead of the middle its tip comes down to wait
// and to push; lift: how far behind the middle it leaves the ground; kicks: at most so many, below `until` m/s.
export const push={side:.3,wait:.2,touch:.34,lift:-.16,kicks:2,until:3.6,slow:.75}
export const spring={rate:13,damp:.75,most:.3} // the knees: how quickly they come back, how deep they give
// away: seen from afar until now, and most likely under way.
export function fresh(away=false){
  return {x:NaN,y:0,z:0,a:0,v:0,acc:0,vy:0,time:0,run:0,u:0,w:0,ahead:0,down:0,pitch:.1,roll:0,side:0,yaw:0,tuck:0,stand:away?0:1,kick:0,kicks:0,prop:away?0:standing,away:false,
    foot:{phase:away?'deck':'down',t:0,dur:.3,to:'deck',x:push.side,y:0,z:-push.wait,yaw:-.2,heel:0,flat:away?0:1,from:{x:0,y:0,z:0,yaw:0,heel:0},at:null}}
}
export const standing=-.1 // the scooter's roll towards the foot on the ground
// The scooter's frame at m {x,y,z,a,pitch,roll} (three.js order YXZ), from and to the world.
export function toLocal(m,X,Y,Z,out){
  const c=Math.cos(m.a),s=Math.sin(m.a),dx=X-m.x,dz=Z-m.z,x=dx*c-dz*s,z=dx*s+dz*c
  const C=Math.cos(m.pitch),S=Math.sin(m.pitch),dy=Y-m.y,y=dy*C+z*S;out.z=z*C-dy*S
  const k=Math.cos(m.roll),q=Math.sin(m.roll);out.x=x*k+y*q;out.y=y*k-x*q;return out
}
export function toWorld(m,x,y,z,out){
  const k=Math.cos(m.roll),q=Math.sin(m.roll),X=x*k-y*q,Y=x*q+y*k,C=Math.cos(m.pitch),S=Math.sin(m.pitch),v=Y*C-z*S,w=Y*S+z*C
  const c=Math.cos(m.a),s=Math.sin(m.a);out.x=m.x+X*c+w*s;out.y=m.y+v;out.z=m.z-X*s+w*c;return out
}
const spare={x:0,y:0,z:0}
// Where the tip of the right foot belongs on the deck, and the way it points. two: somebody stands behind.
function place(type,size,two,out){
  const d=decks[type],yaw=two?-.85:-.55,back=two?-.1:d.back*-1
  out.x=(two?.035:.012)-Math.sin(yaw)*tip*size;out.y=d.top;out.z=-back-Math.cos(yaw)*tip*size;out.yaw=yaw;out.heel=0;out.flat=0;return out
}
function swing(s,to,dur){
  const f=s.foot,q=f.from;q.x=f.x;q.y=f.y;q.z=f.z;q.yaw=f.yaw;q.heel=f.heel;f.phase='swing';f.to=to;f.t=0;f.dur=dur;f.at=null
}
const goal={x:0,y:0,z:0,yaw:0,heel:0,flat:0}
// One step. m: the scooter as drawn {type,x,y,z,a,pitch,lean}, air: off the ground, two: a pillion, size: the figure's
// depth scale, ground(x,z,y): the height of the ground there. m.roll is set to the lean and the prop together.
export function step(s,m,dt,{air=false,two=false,size=.9,ground=null}={}){
  if(!(dt>0)){m.roll=(m.lean||0)+s.prop;return s}
  dt=Math.min(dt,.1)
  const dx=m.x-s.x,dy=m.y-s.y,dz=m.z-s.z,far=Math.hypot(dx,dz)
  if(!(far<4&&Math.abs(dy)<3)){Object.assign(s,fresh(s.away),{x:m.x,y:m.y,z:m.z,a:m.a,time:s.time||0});m.roll=(m.lean||0)+s.prop;if(s.foot.phase==='down')grounded(s,m,ground);else Object.assign(s.foot,place(m.type,size,two,goal));return s}
  s.x=m.x;s.y=m.y;s.z=m.z;s.a=m.a;s.time+=dt
  const v=-(dx*Math.sin(m.a)+dz*Math.cos(m.a))/dt,was=s.v
  s.v=toward(s.v,v,.05,dt);s.acc=toward(s.acc,clamp((s.v-was)/dt,-14,7),.09,dt);s.run+=Math.abs(v)*dt
  // The knees. The hips keep on as they went while the deck goes up, down or stops under them, and the legs bring them
  // back; in the air both fall alike. A step of a kerb comes in one frame: no speed, only the height.
  const jolt=!air&&Math.abs(dy-s.vy*dt)>.05&&Math.abs(dy)>far*.6,vy=jolt?0:dy/dt
  if(!air){s.w-=clamp(vy-s.vy,-7,7);if(jolt)s.u-=dy}
  s.vy=vy
  for(let n=Math.ceil(dt*120),h=dt/n;n--;){s.w-=(s.u*spring.rate*spring.rate+2*spring.damp*spring.rate*s.w)*h;s.u+=s.w*h}
  if(s.u>.05){s.u=.05;s.w=Math.min(0,s.w)}else if(s.u<-spring.most){s.u=-spring.most;s.w=Math.max(0,s.w)}
  // Where the weight goes.
  const more=clamp(s.acc/3,0,1),less=clamp((-s.acc-1.4)/6,0,1),lean=m.lean||0,quick=clamp(Math.abs(s.v)/4,0,1),up=clamp(m.pitch||0,-.35,.35)
  s.ahead=toward(s.ahead,.025*more-.17*less+.34*up-(air?.04:0),.13,dt)
  s.down=toward(s.down,.015*quick+.02*more+.13*less+.12*Math.abs(lean),.13,dt)
  s.pitch=toward(s.pitch,.07+.05*quick+.12*more+.3*less+.55*up+(air?.16:0),.13,dt)
  s.side=toward(s.side,clamp(-lean*.1,-.035,.035),.12,dt)
  s.roll=toward(s.roll,clamp(lean*.1,-.035,.035),.12,dt)
  s.yaw=toward(s.yaw,clamp(lean*.4,0,.15),.16,dt)
  s.tuck=toward(s.tuck,air?.17:0,air?.09:.24,dt)
  const f=s.foot,rest=f.phase==='down'&&Math.abs(s.v)<.6
  s.stand=toward(s.stand,rest?1:0,.13,dt)
  s.kick=toward(s.kick,!rest&&(f.phase==='down'||f.phase==='swing'&&f.to==='push')?1:0,.1,dt)
  s.prop=standing*smooth(s.stand)*(two?.6:1);m.roll=lean+s.prop
  // The right foot.
  if(f.phase==='swing'){
    f.t+=dt/f.dur
    if(f.to!=='deck'&&(air||s.v>5||s.v<-1.2))swing(s,'deck',.3)
    if(f.t>=1){if(f.to==='deck')f.phase='deck';else{f.phase='down';f.at=null}}
    else return between(s,m,size,two,ground)
  }
  if(f.phase==='down'){
    grounded(s,m,ground)
    // As the scooter goes on the foot stays, and comes up behind it.
    const back=f.z>-push.lift*Math.min(1,size/.9),ahead=f.z<-.62,off=back||ahead||Math.abs(f.x-push.side)>.2
    if(air||s.v<-1.2)swing(s,'deck',.3)
    else if(back&&s.v>.5){
      const again=s.acc>.9&&s.kicks<push.kicks-1&&s.v<push.until
      if(again)s.kicks++
      swing(s,again?'push':'deck',again?.24:.34)
    }else if(off)swing(s,'wait',.3)
    else if(Math.abs(s.v)<.15)s.kicks=0
    if(f.phase==='swing')return between(s,m,size,two,ground)
  }
  if(f.phase==='deck'){
    Object.assign(f,place(m.type,size,two,goal))
    if(!air&&Math.abs(s.v)<push.slow&&s.acc<.5){s.kicks=0;swing(s,'wait',.3)}
  }
  return s
}
const levelAt=(m,x,z,ground)=>{ // the ground under x,z of the scooter's frame, in that frame
  toWorld(m,x,0,z,spare);const h=ground?.(spare.x,spare.z,spare.y),y=Number.isFinite(h)&&Math.abs(h-spare.y)<.22?h:spare.y
  return toLocal(m,spare.x,y,spare.z,spare).y
}
// The foot on the ground: kept where it came down in the world; the heel comes up as it is left behind.
function grounded(s,m,ground){
  const f=s.foot;f.flat=1
  if(!f.at){
    const y=levelAt(m,f.x,f.z,ground);f.at=toWorld(m,f.x,y,f.z,{x:0,y:0,z:0});f.at.a=m.a+f.yaw
  }
  toLocal(m,f.at.x,f.at.y,f.at.z,f)
  f.yaw=Math.atan2(Math.sin(f.at.a-m.a),Math.cos(f.at.a-m.a));f.heel=.75*smooth((f.z+.2)/.42);return s
}
// The foot in the air, from where it was to the deck or to the ground: up first and then over, or over and then down.
function between(s,m,size,two,ground){
  const f=s.foot,q=f.from,down=f.to!=='deck'
  if(down){goal.x=push.side;goal.z=-(f.to==='push'?push.touch*Math.min(1,size/.9):push.wait);goal.y=levelAt(m,goal.x,goal.z,ground);goal.yaw=-.2;goal.heel=0}else place(m.type,size,two,goal)
  const t=f.t;f.flat=down?smooth(t):Math.min(f.flat,1-smooth(t))
  const over=down?smooth(t/.8):smooth((t-.12)/.88),rise=down?f.from.y<.05?smooth(t):smooth((t-.25)/.75):smooth(t/.7)
  f.x=q.x+(goal.x-q.x)*over;f.z=q.z+(goal.z-q.z)*over;f.y=q.y+(goal.y-q.y)*rise+.07*Math.sin(Math.PI*clamp(t,0,1));f.yaw=q.yaw+(goal.yaw-q.yaw)*over;f.heel=q.heel*(1-smooth(t*1.6));return s
}

// ---- The joints.
// Quaternions as [x,y,z,w].
const mul=(a,b,o)=>{const [x,y,z,w]=a,[X,Y,Z,W]=b;o[0]=w*X+x*W+y*Z-z*Y;o[1]=w*Y-x*Z+y*W+z*X;o[2]=w*Z+x*Y-y*X+z*W;o[3]=w*W-x*X-y*Y-z*Z;return o}
const about=(i,a,o)=>{o[0]=o[1]=o[2]=0;o[i]=Math.sin(a/2);o[3]=Math.cos(a/2);return o}
export const turn=(q,x,y,z,o)=>{
  const [X,Y,Z,W]=q,a=2*(Y*z-Z*y),b=2*(Z*x-X*z),c=2*(X*y-Y*x)
  o.x=x+W*a+Y*c-Z*b;o.y=y+W*b+Z*a-X*c;o.z=z+W*c+X*b-Y*a;return o
}
// From the columns x, y and z of a turn.
function basis(a,b,c,d,e,f,g,h,i,o){
  const t=a+e+i;let s
  if(t>0){s=.5/Math.sqrt(t+1);o[3]=.25/s;o[0]=(f-h)*s;o[1]=(g-c)*s;o[2]=(b-d)*s}
  else if(a>e&&a>i){s=2*Math.sqrt(1+a-e-i);o[3]=(f-h)/s;o[0]=.25*s;o[1]=(d+b)/s;o[2]=(g+c)/s}
  else if(e>i){s=2*Math.sqrt(1+e-a-i);o[3]=(g-c)/s;o[0]=(d+b)/s;o[1]=.25*s;o[2]=(h+f)/s}
  else{s=2*Math.sqrt(1+i-a-e);o[3]=(b-d)/s;o[0]=(g+c)/s;o[1]=(h+f)/s;o[2]=.25*s}
  return o
}
const quat=()=>[0,0,0,1],point=()=>({x:0,y:0,z:0})
// The joints of a figure: torso {position, quaternion}, and for each leg its hip, turn, the bend of the knee and the
// turn of the foot. arms: what lay() of hand-place-rules.js needs, the grips from the shoulders in the torso's frame.
export const joints=()=>({at:point(),torso:quat(),hips:[point(),point()],legs:[quat(),quat()],knees:[0,0],feet:[quat(),quat()],arms:[point(),point()],reach:[0,0],ankles:[point(),point()]})
const A=quat(),B=quat(),C=quat(),tips=[{x:0,y:0,z:0,yaw:0,heel:0},{x:0,y:0,z:0,yaw:0,heel:0}],grip=point(),need=[0,0]
// rig: the figure {sx,sy,sz its scale, x,y,z where it stands in the scooter's frame, wide how far out a hip is, broad
// how far out a shoulder is}. how: {two, pillion, steer how far the bar is turned, bars false when the hands are not on
// it, still a figure far off, sway: more turn of the torso {x,y,z}}.
export function solve(s,type,rig,roll,out,{two=false,pillion=false,steer=0,bars=true,far=false,sway=null}={}){
  const {sx,sy,sz}=rig,d=decks[type],f=s.foot,t=s.time,quick=clamp(Math.abs(s.v)/5,0,1)
  // The soles.
  const [l,r]=tips
  if(pillion){
    for(const i of [0,1]){const q=tips[i],side=i?1:-1;q.yaw=-side*.7;q.x=side*.05-Math.sin(q.yaw)*tip*sz;q.y=d.top;q.z=d.toe*.8-Math.cos(q.yaw)*tip*sz;q.heel=0}
  }else{
    l.yaw=two?0:-.1;l.x=(two?-.05:-.012)-Math.sin(l.yaw)*tip*sz;l.y=d.top;l.z=-d.toe;l.heel=0
    if(far)place(type,sz,two,r);else{r.x=f.x;r.y=f.y;r.z=f.z;r.yaw=f.yaw;r.heel=f.heel}
  }
  for(const i of [0,1])ankleOver(tips[i],rig,out.ankles[i])
  // The hips: over the deck, a little shaken by the road, towards the foot on the ground when it stands.
  const on=far||pillion?0:smooth(s.stand),kick=far||pillion?0:s.kick,ease=pillion?.7:1
  const jog=quick*(.004*Math.sin(s.run*5.1)+.003*Math.sin(s.run*11.7)),idle=Math.sin(t*1.7)*.006
  const x=(far?0:s.side*ease+idle*(1-on*.5)+.1*on+.03*kick),ahead=(pillion?-.335:two?.05:type==='Kick'?-.075:-.045)+(far?0:s.ahead*ease+.01*kick+.01*Math.sin(t*1.1+1))
  const low=.024+(far?0:(s.down+s.tuck)*ease+.03*kick-jog-s.u*ease)
  const X=(x-rig.x)/sx,twist=pillion?0:two?-.3:-.5+.25*on
  let Z=(-ahead-rig.z)/sz
  let Y=hipsOver(out,rig,X,Z,twist,on,(d.top-rig.y)/sy+sole+thigh+shank-low/sy)
  // The torso over them, and further over the bar until both arms reach it.
  let pitch=pillion?.02+s.pitch*.35:far?.12:s.pitch+.1*kick,lean=far?0:s.roll*ease-.05*on
  const yaw=(pillion?0:-.2+.08*on)+(far?0:s.yaw)+(steer||0)*.1,wide=rig.broad,over=shoulder-hip
  for(let n=0;n<7;n++){
    mul(about(2,lean-(pillion?0:.35*roll*on),A),about(0,-pitch,B),C);mul(C,about(1,yaw,A),out.torso)
    turn(out.torso,0,hip,0,out.at);out.at.x=X-out.at.x;out.at.y=Y-out.at.y;out.at.z=Z-out.at.z
    if(!bars||pillion)break
    let miss=0,close=9
    for(const i of [0,1]){
      const g=onBar(type,spot(type,i?1:-1),steer);turn(out.torso,(i?1:-1)*wide,over,0,grip)
      grip.x=(g[0]-rig.x)/sx-X-grip.x;grip.y=(g[1]-rig.y)/sy-Y-grip.y;grip.z=(g[2]-rig.z)/sz-Z-grip.z
      out.reach[i]=Math.hypot(grip.x,grip.y,grip.z);miss=Math.max(miss,out.reach[i]-arm);close=Math.min(close,out.reach[i])
      A[0]=-out.torso[0];A[1]=-out.torso[1];A[2]=-out.torso[2];A[3]=out.torso[3];turn(A,grip.x,grip.y,grip.z,out.arms[i])
    }
    if(n<3&&close<roomy&&pitch>-.06)pitch=Math.max(-.06,pitch-(roomy-close)*1.8) // not with the chest on the bar
    else if(miss<=0)break
    else{pitch=Math.min(.75,pitch+miss+.01);Z-=miss*.7;Y=hipsOver(out,rig,X,Z,twist,on,(d.top-rig.y)/sy+sole+thigh+shank-low/sy)}
  }
  if(sway){mul(out.torso,about(0,sway.x,A),B);mul(B,about(2,sway.z,A),out.torso);turn(out.torso,0,hip,0,out.at);out.at.x=X-out.at.x;out.at.y=Y-out.at.y;out.at.z=Z-out.at.z}
  for(const i of [0,1])leg(out,i,tips[i],i&&!far&&!pillion?roll*f.flat:0)
  return out
}
// The hips about X,Z, at most Y high and no higher than both legs reach.
function hipsOver(out,rig,X,Z,twist,on,Y){
  for(const i of [0,1]){
    const h=out.hips[i],side=(i?1:-1)*rig.wide,q=tips[i],a=out.ankles[i]
    h.x=X+side*Math.cos(twist);h.z=Z-side*Math.sin(twist);h.y=i?-.035*on:0
    let most=highest(h,a)
    // A short rider reaches the ground on the toes rather than with the other knee at the chin.
    while(i&&q.y<.1&&most<out.ankles[0].y+folded&&q.heel<.8){q.heel+=.02;ankleOver(q,rig,a);most=highest(h,a)}
    Y=Math.min(Y,most)
  }
  for(const h of out.hips)h.y+=Y
  return Y
}
// The ankle over the tip of the sole, in the figure's own frame.
function ankleOver(q,rig,a){
  const c=Math.cos(q.heel),e=Math.sin(q.heel),z=tip*c-sole*e
  a.x=(q.x-rig.x)/rig.sx+z*Math.sin(q.yaw);a.y=(q.y-rig.y)/rig.sy+sole*c+tip*e;a.z=(q.z-rig.z)/rig.sz+z*Math.cos(q.yaw)
}
// How high the hips may be for that leg.
const folded=.5,highest=(h,a)=>a.y-h.y+Math.sqrt(Math.max(.04,long*long-(a.x-h.x)**2-(a.z-h.z)**2))
// Hip, knee and ankle: the knee bends the way the foot points; the sole lies on the deck or on the ground.
function leg(out,i,q,roll){
  const h=out.hips[i],a=out.ankles[i],dx=a.x-h.x,dy=a.y-h.y,dz=a.z-h.z,D=Math.hypot(dx,dy,dz)||1e-6,d=clamp(D,.12,long)
  const ux=dx/D,uy=dy/D,uz=dz/D,fx=-Math.sin(q.yaw*.8),fz=-Math.cos(q.yaw*.8),k=fx*ux+fz*uz
  let nx=fx-k*ux,ny=-k*uy,nz=fz-k*uz;const N=Math.hypot(nx,ny,nz)||1e-6;nx/=N;ny/=N;nz/=N
  const c=clamp((thigh*thigh+d*d-shank*shank)/(2*thigh*d),-1,1),s=Math.sqrt(1-c*c)
  const tx=ux*c+nx*s,ty=uy*c+ny*s,tz=uz*c+nz*s,wx=nx*c-ux*s,wy=ny*c-uy*s,wz=nz*c-uz*s
  const L=basis(ty*wz-tz*wy,tz*wx-tx*wz,tx*wy-ty*wx,-tx,-ty,-tz,-wx,-wy,-wz,out.legs[i])
  const bend=out.knees[i]=Math.acos(clamp((thigh*thigh+shank*shank-d*d)/(2*thigh*shank),-1,1))-Math.PI
  // The foot against the shin; on the ground it is level though the scooter leans.
  mul(L,about(0,bend,A),B);B[0]=-B[0];B[1]=-B[1];B[2]=-B[2]
  mul(about(2,-roll,A),about(1,q.yaw,C),out.feet[i]);mul(out.feet[i],about(0,-q.heel,A),C);mul(B,C,out.feet[i])
  need[i]=D-d
}
export const missed=need
