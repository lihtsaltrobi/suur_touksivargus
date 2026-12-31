// B2206: how a cow holds herself, as pure numbers (tests/cow-tip.test.mjs): asleep on her feet, awake, walking, going over, lying on her
// side and getting up, hind legs first as cows do. cow-model.js puts it on the figure, cow-tip-rules.js has the times. Metres, seconds;
// she looks along -z, her right is +x; a limb swings forward with a positive angle, a neck with one goes up and to the left.
import {parts,ease,upAt,onFeet} from './cow-tip-rules.js'

// The legs, forward positive: where they hang, the joint, the hoof (wildlife.glb's cow).
export const fore={f:.20,y:.88,joint:[.235,.46],hoof:[.24,0],x:.17,bends:1},hind={f:-.89,y:.92,joint:[-.94,.43],hoof:[-.905,0],x:.175,bends:-1}
export const mid={f:-.35,y:.97} // the trunk turns about this
const angle=(f,y)=>Math.atan2(f,-y)
for(const l of [fore,hind]){
  const u=[l.joint[0]-l.f,l.joint[1]-l.y],w=[l.hoof[0]-l.joint[0],l.hoof[1]-l.joint[1]]
  l.a=Math.hypot(...u);l.b=Math.hypot(...w);l.a0=angle(...u);l.b0=angle(...w)
}
// Left fore, right fore, left hind, right hind.
export const legs=[fore,fore,hind,hind],sideOfLeg=i=>i%2?1:-1
export const blank=()=>({x:0,y:0,roll:0,pitch:0,breath:0,neck:[0,0,0],head:[0,0,0],ears:[0,0],lid:0,wide:0,tail:[0,0],legs:legs.map(()=>({shift:0,upper:0,lower:0,out:0}))})
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,u)=>a+(b-a)*u
// Leg i so that its hoof is at f,y over the ground, the trunk lifted by `lift` and pitched.
export function reachFor(out,i,lift,f,y,shift=0){
  const l=legs[i],o=out.legs[i],p=out.pitch,c=Math.cos(p),s=Math.sin(p),df0=l.f+shift-mid.f,dy0=l.y-mid.y
  const hf=mid.f+df0*c-dy0*s,hy=mid.y+lift+dy0*c+df0*s
  let df=f-hf,dy=y-hy;const most=l.a+l.b-.002,least=Math.abs(l.a-l.b)+.03
  if(df*df+dy*dy>most*most){df=clamp(df,-most*.9,most*.9);dy=-Math.sqrt(most*most-df*df)}
  const d=Math.max(least,Math.hypot(df,dy)),way=angle(df,dy),bend=Math.acos(clamp((l.a*l.a+d*d-l.b*l.b)/(2*l.a*d),-1,1)),U=way+l.bends*bend
  const W=angle(df-l.a*Math.sin(U),dy+l.a*Math.cos(U))
  o.shift=shift;o.upper=U-l.a0-p;o.lower=W-l.b0-(U-l.a0);o.out=0
}
const stand=out=>{for(let i=0;i<4;i++)reachFor(out,i,out.y,legs[i].hoof[0],0)}
// Walked: way metres so far, at v m/s.
const stride=v=>v>1.6?2.1:1.25,down=[.25,.75,0,.5],trot=[.5,0,0,.5]
function walk(out,way,v){
  const long=stride(v),u=way/long,duty=v>1.6?.45:.62,go=long*duty,lift=v>1.6?.2:.12
  out.y=-.02-(v>1.6?.03*Math.cos(4*Math.PI*u):.008*Math.cos(4*Math.PI*u))
  for(let i=0;i<4;i++){
    const at=((u-(v>1.6?trot:down)[i])%1+1)%1,on=at<duty,w=(at-duty)/(1-duty)
    reachFor(out,i,out.y,legs[i].hoof[0]+(on?go*(.5-at/duty):go*(-.5+ease(w))),on?0:lift*Math.sin(Math.PI*w))
  }
}
// ---- On her feet. how: {depth 0..1 of her sleep, stir 0..1 of what it takes to wake her, look: the way to somebody she looks at (radians,
// to the left positive) or null, wide 0..1, t seconds, way, v}.
export function feet(out,{depth=0,stir=0,look=null,wide=0,t=0,way=0,v=0}={}){
  const deep=depth>0?.35+.65*depth:0,nod=deep*(1-.55*stir),calm=1-Math.min(1,deep*1.6),chew=v>.1||deep||look!==null?0:1
  out.x=out.y=out.roll=out.pitch=0
  out.breath=.012*Math.sin(t*(deep?1.15:1.9))
  const turn=look===null?0:clamp(look,-2,2)
  out.neck[0]=-.98*nod+.06*(1-deep)+(deep?.025*Math.sin(t*1.15):.03*Math.sin(t*.7));out.neck[1]=.42*turn;out.neck[2]=0
  out.head[0]=.12*nod-.06*calm+chew*.035*Math.sin(t*5.2);out.head[1]=.5*turn;out.head[2]=chew*.03*Math.sin(t*2.6)
  // A stir in her sleep: one ear goes up first.
  const flick=k=>{const u=(t*.31+k*.47)%1;return u<.05?Math.sin(u/.05*Math.PI):0}
  for(let k=0;k<2;k++)out.ears[k]=clamp(deep*1.15-stir*(k?1.7:1.1),-.25,1)-(look!==null||wide?.35:0)+(deep?0:.5*flick(k))
  out.lid=deep?clamp(.62+depth*1.2-(stir>.6?.5:0),0,1):Math.sin(t*.9)>.995?1:0
  out.wide=wide
  out.tail[0]=0;out.tail[1]=deep?0:.42*Math.sin(t*1.7)*Math.max(0,Math.sin(t*.43))
  if(v>.05)walk(out,way,v)
  else stand(out)
  return out
}
// How she held her head, for passing softly from one part of the joke to the next: kept(pose) takes it down, from(pose,kept,u) goes on from it.
export const kept=q=>({neck:[...q.neck],head:[...q.head],ears:[...q.ears],lid:q.lid,roll:q.roll})
export function from(q,k,u){
  for(const n of ['neck','head','ears'])for(let i=0;i<q[n].length;i++)q[n][i]=mix(k[n][i],q[n][i],u)
  q.lid=mix(k.lid,q.lid,u);q.roll=mix(k.roll,q.roll,u);return q
}
// ---- The nudge of one who is awake: she looks, puts her head down and swings it at who stands there; hit(t) 0..1 is the swing.
export const swing=t=>ease(t,.95,1.2)*(1-ease(t,1.35,1.9))
export function nudge(out,t,look,grass=0){
  const s=Math.sign(look)||1,on=ease(t,0,.4)*(1-ease(t,2.1,parts.nudge)),h=swing(t),back=ease(t,.55,.95)*(1-ease(t,.95,1.15))
  feet(out,{look:look*on,wide:.55*on,t})
  out.neck[0]-=.42*ease(t,.5,.95)*(1-ease(t,1.5,2.2));out.neck[1]+=s*(.5*h-.35*back);out.head[1]+=s*(.35*h-.2*back);out.roll=-.05*s*h
  if(grass){const g=1-ease(t,0,.7);out.neck[0]-=1.3*g;out.head[0]-=.15*g} // she was grazing
  out.head[0]+=.25*h;return out
}
export function wake(out,t,look,from){
  const u=ease(t,.1,.75),a=from||{depth:.6}
  feet(out,{depth:a.depth*(1-u),stir:Math.min(1,u*2+.4),look:look*ease(t,.5,1),wide:.8*ease(t,.2,.5)*(1-ease(t,1.5,2.2)),t})
  return out
}
// The rocking under a push of n: she gives way and comes back, a little more each time.
export function rock(out,t,s,depth){
  feet(out,{depth,stir:.25+.4*ease(t,.3,1.4),t});out.roll=s*(.05+.05*t)*(.5-.5*Math.cos(t*5.2))*ease(t,0,.2);tilt(out);return out
}
// ---- Rolled by `roll` over the outer hooves of the side she goes to: where her feet's middle is then.
const outer=.25,side=.37,sink=.55 // half her width; how far her chest is down when she lies on it
function tilt(out,more=0){
  const s=Math.sign(out.roll)||1,r=Math.abs(out.roll),c=Math.cos(r),n=Math.sin(r)
  out.x=s*(outer-outer*c);out.y+=outer*n+Math.max(0,(side-outer)*n-.6*c)+more
}
// Lying on her chest, the legs folded under her.
function folded(out,lift){for(let i=0;i<4;i++)i<2?reachFor(out,i,lift,.12,.06,.05):reachFor(out,i,lift,-.62,.06,.26);for(let i=0;i<4;i++)out.legs[i].out=(i<2?.12:.42)*sideOfLeg(i)}
const were=legs.map(()=>({shift:0,upper:0,lower:0,out:0}))
// Between what the legs do now and what they are to do.
const store=out=>out.legs.forEach((o,i)=>Object.assign(were[i],o)),blend=(out,u)=>out.legs.forEach((o,i)=>{for(const k in o)o[k]=mix(were[i][k],o[k],u)})
// Stiff legs of one who goes over, then those of one who lies: the upper ones paddle.
function stiff(out,s,t,much,kick){
  for(let i=0;i<4;i++){
    const o=out.legs[i],top=sideOfLeg(i)!==s,w=kick*Math.max(0,Math.sin(t*7+i*1.9))
    o.shift=0;o.upper=much*(i<2?.22:-.16)+(top?.30:.12)*w*(i<2?1:-1);o.lower=-much*(i<2?.12:-.10)-(top?.5:.2)*w*(i<2?1:-.6);o.out=-s*(top?.14*much+.05*w:-.02)
  }
}
// ---- The act: o as plan() of cow-tip-rules.js made it, t seconds in, look: the way to who did it, for when she stands. Until she sets off.
export function over(out,o,t,look=0){
  const s=o.s,down=upAt(o),up=onFeet(o);feet(out,{t})
  const wide=ease(t,.2,.4)*(1-ease(t,down-1,down))
  if(t<down){
    // Over: slowly at first, hanging on the edge, then all at once; a small bounce.
    const lean=.34*ease(t,.1,1.25)+.035*Math.sin(t*9)*ease(t,.4,.8)*(1-ease(t,1.4,1.6)),drop=Math.min(1,Math.max(0,(t-1.42)/(parts.thud-1.42)))**2.1,b=Math.max(0,t-parts.thud),bounce=b>0&&b<.8?.085*Math.exp(-5*b)*Math.abs(Math.sin(b*9)):0
    const lying=ease(t,parts.thud-.1,parts.thud+.25),r=mix(lean,Math.PI/2,drop)-bounce
    // Lying, she lifts her head to see who that was, moos, and lets it down again.
    const rise=ease(t,parts.fall+.15,parts.fall+.8)*(1-.75*ease(t,down-1.4,down-.7)),moo=ease(t,parts.fall+.55,parts.fall+.8)*(1-ease(t,parts.fall+1.7,parts.fall+2.1))
    out.neck[0]=.1*(1-lying)-.12*drop+.25*rise+.12*moo;out.neck[1]=s*(.2*ease(t,.4,1)*(1-drop)-.42*lying+1.15*rise);out.head[0]=.1*lying+.35*moo;out.head[1]=s*(.35*ease(t,.4,1)*(1-drop)+.35*rise);out.head[2]=0
    for(let k=0;k<2;k++)out.ears[k]=mix(-.35,(k?1:-1)===s?-.75:.35+.3*Math.sin(t*2),lying) // the under one lies against her head
    out.lid=t<.3?1-ease(t,.12,.3):lying&&Math.sin(t*1.7)>.96?1:0;out.wide=wide*(1-.45*lying)
    out.tail[0]=-.2*lying;out.tail[1]=-s*(.5*lying*Math.max(0,Math.sin(t*2.6)))+.3*Math.sin(t*8)*ease(t,.4,.9)*(1-lying)
    store(out);stiff(out,s,t,Math.max(drop,.4*ease(t,.5,1.2)),t<parts.thud?.8*ease(t,.6,1.1):.55*(1-ease(t,parts.thud+1.6,parts.thud+2.4)));blend(out,ease(t,.3,1.3))
    out.roll=s*r;out.y=0;tilt(out)
    return out
  }
  if(t<up){
    const u=t-down,on=ease(u,.35,1.3),rear=ease(u,1.55,2.35),front=ease(u,2.45,3.35),lift=-sink*(1-rear)-.23*rear*(1-front)
    // First over on her chest: the middle of her body goes along the ground while she turns.
    const r=Math.PI/2*(1-on),cx=mix(outer+mid.y,.72,on),turning=on<1
    out.pitch=-.40*rear*(1-front)
    if(turning){stiff(out,s,t,1,0);store(out)}
    if(rear<=0)folded(out,-sink)
    else for(let i=0;i<4;i++){
      // The hind legs push her up while she kneels in front, then one foreleg after the other.
      if(i<2){const f=ease(u,2.4+.3*i,3+.3*i);reachFor(out,i,lift,mix(mix(.12,-.16,rear),fore.hoof[0],f),.06*(1-f)+.14*Math.sin(Math.PI*f),.05*(1-rear));out.legs[i].out=.12*(1-rear)*sideOfLeg(i)}
      else{reachFor(out,i,lift,mix(-.62,hind.hoof[0]-.05*(1-front),rear),.06*(1-rear),.26*(1-rear));out.legs[i].out=.42*(1-rear)*sideOfLeg(i)}
    }
    if(turning){for(const o of out.legs)o.out*=on;blend(out,ease(u,.02,.62))} // folded first, or they would go through the ground
    out.roll=s*r;out.x=s*(cx-mid.y*Math.sin(r));out.y=turning?.38+(mid.y-.38-sink)*on-mid.y*Math.cos(r):lift
    const heave=ease(u,1.3,1.8)*(1-ease(u,2.2,2.9))
    out.neck[0]=.1*on+.35*heave+.28*rear*(1-front);out.neck[1]=s*(-.42+.31)*(1-on);out.neck[2]=0;out.head[0]=.1*(1-on)-.25*heave;out.head[1]=0
    for(let k=0;k<2;k++)out.ears[k]=(k?1:-1)===s?mix(-.75,.25,on):.25;
    out.lid=0;out.wide=.2;out.tail[0]=-.3*(1-rear);out.tail[1]=0
    return out
  }
  // On her feet: she looks round at who it was.
  const u=t-up;feet(out,{look:look*ease(u,.05,.5),wide:.5*ease(u,.1,.4),t});out.head[2]=.12*Math.sin(u*9)*ease(u,.5,.7)*(1-ease(u,.9,1.1));out.x=s*.72
  return out
}
