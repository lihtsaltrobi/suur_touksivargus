// B2034: how the two of the tournament hold and move sword and shield, written over the joints of a figure after whoever walks
// it (vargamae-people.js for the knights, sync.js for players). The blade lies along -z of the sword's own group in the right
// palm and turns in the wrist; the shield hangs on the left forearm. The angles of the arm, the forearm and the wrist add up
// (all about x), so where the blade points is their sum: 0 straight ahead, a quarter turn straight up.
import {hinge,hipHeight} from './hinge.js'
import {M} from './turniir-rules.js'

const mix=(a,b,f)=>a+(b-a)*f,ease=f=>f<=0?0:f>=1?1:f*f*(3-2*f)
// [arm x, arm y, arm z, forearm, wrist, the trunk's turn, its lean, how far the stroke is out]
const rest=[.42,0,.2,1.22,-.62,-.28,-.05]
const high=[2.55,0,.18,1.15,-.25,-.42,.1],chop=[1,0,-.34,.1,-.76,-.12,-.12],low=[.85,0,-.16,.2,-1.5,.34,-.2]
const wide=[1.25,0,1.15,1.05,-1.1,-.75,.03],sweep=[.92,0,-.38,.1,-.76,-.09,-.12],past=[1.2,0,-.6,.25,-1.35,.6,-.14]
const flung=[.35,0,1.15,.5,-.4,-.5,.24],hurt=[.3,0,.55,.95,-.3,-.05,.26],up=[2.85,0,.12,.14,-1.44,0,.03],planted=[.72,0,-.1,.75,-2.95,.05,-.2]
// The shield's arm: [arm x, arm y, arm z, forearm, the shield's own tilt].
const carried=[.5,0,-.05,1.66,.72],raised=[1.32,-.3,.24,1.5,.16],opened=[.1,0,-1.05,.7,.3],sunk=[.35,0,-.12,1.1,1.1],lifted=[2.5,0,-.35,.25,.2]
const now=new Array(8),left=new Array(5)
const set=(out,a)=>{for(let i=0;i<a.length;i++)out[i]=a[i];return out}
const to=(out,b,f)=>{for(let i=0;i<b.length;i++)out[i]=mix(out[i],b[i],f);return out}
// The time in a stroke at which it lands, s.
export const lands=quick=>(quick?M.quick:M.windup)/1000
// q: {act:'cut'|'reel'|'hurt'|'shield'|'kneel'|'win'|'', age, side, quick, stopped (how far the stroke gets, strokeOf in turniir-rules.js; 0: through the air), guard 0..1, bow, left (s until it ends)}; gear: {sword, shield}
export function fence(joints,gear,q,time,{still=true,own=false}={}){
  const {body,arms,forearms,legs,shins}=joints,{act='',age=0}=q
  set(now,rest);set(left,carried);to(left,raised,ease(q.guard||0))
  let lunge=0,knee=0
  if(act==='cut'){
    const hit=lands(q.quick),end=M.show/1000,back=q.side?wide:high,on=q.side?sweep:chop,out=q.side?past:low
    if(age<hit*.62)to(now,back,ease(age/(hit*.62)))
    else if(age<hit){set(now,back);to(now,on,(age/hit-.62)/.38*(q.stopped||1))}
    // On a shield or a body it stops and springs back a little.
    else if(q.stopped){set(now,back);to(now,on,q.stopped-.25*ease((age-hit)/.12));to(now,rest,ease((age-hit-.12)/Math.max(.12,end-hit-.12)))}
    else if(age<hit+.09){set(now,on);to(now,out,(age-hit)/.09)}
    else{set(now,out);to(now,rest,ease((age-hit-.09)/Math.max(.12,end-hit-.09)))}
    lunge=age<hit?ease(age/hit):1-ease((age-hit)/Math.max(.1,end-hit))
  }else if(act==='reel'){const f=ease(age/.09)*(1-ease((age-.55)/.5));to(now,flung,f);to(left,opened,f);lunge=-.8*f}
  else if(act==='hurt'){const f=ease(age/.06)*(1-ease((age-.2)/.35));to(now,hurt,f);to(left,sunk,f*.6);lunge=-.5*f}
  else if(act==='shield'){const f=ease(age/.05)*(1-ease((age-.08)/.25));now[6]+=.1*f;left[0]-=.16*f;lunge=-.3*f}
  else if(act==='win'){const f=ease(age/.5)*(q.left==null?1:ease(q.left/.5));to(now,up,f);to(left,lifted,f*.5);now[0]+=.07*Math.sin(age*5)*f}
  else if(act==='kneel'){const f=ease(age/.7)*(q.left==null?1:ease(q.left/.9));to(now,planted,f);to(left,sunk,f);knee=f}
  if(still&&!act)now[4]+=.05*Math.sin(time*1.7)
  arms[1].rotation.set(now[0],now[1],now[2]);forearms[1].rotation.set(now[3],0,0)
  arms[0].rotation.set(left[0],left[1],left[2]);forearms[0].rotation.set(left[3],0,0)
  if(gear.sword)gear.sword.rotation.x=now[4]
  if(gear.shield)gear.shield.rotation.x=left[4]
  // The trunk turns the shield's side to the other; a bow leans it. - leans forward.
  body.rotation.set(now[6]-.5*(q.bow||0),now[5],0)
  let hip=null
  if(knee){
    // The right knee on the stones, the left foot before it: the hips sink to a thigh's length over the ground.
    legs[0].rotation.set(mix(legs[0].rotation.x,1.5,knee),0,-.1);shins[0].rotation.set(mix(shins[0].rotation.x,-1.46,knee),0,0)
    legs[1].rotation.set(mix(legs[1].rotation.x,.12,knee),0,.08);shins[1].rotation.set(mix(shins[1].rotation.x,-1.62,knee),0,0)
    hip=mix(hipHeight,.5,knee)
  }else if(still){
    // Feet apart, the left ahead, the knees soft; a stroke steps into it.
    const a=.3+.24*lunge,b=-.26-.16*lunge
    legs[0].rotation.set(a,0,-.1);shins[0].rotation.set(-.2-.12*Math.max(0,lunge),0,0)
    legs[1].rotation.set(b,0,.12);shins[1].rotation.set(-.16,0,0)
    hip=.415*Math.cos(a)+.495*Math.cos(a+shins[0].rotation.x)+.012
  }
  if(hip!==null){
    // A player's legs are put back by person-art.js the next frame (the sunk mark), a knight's by poseNpc().
    for(const l of legs){if(own){l.userData.hip??=l.position.y;l.userData.sunk=true}l.position.y=hip}
    body.position.y=hip-hipHeight
  }
  hinge(body)
}
