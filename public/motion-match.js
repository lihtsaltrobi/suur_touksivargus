// B1090 (M005): what a figure on foot is asked to do, for the matcher (motion-match-rules.js), and its answer on the
// joints. The player's own body goes by their momentum and what the keys ask for (movement.js); another player's by
// the snapshots already here, which are 100-300 ms ahead of where they are drawn (interp.js), so nothing more is sent
// and both are matched alike. sync.js calls it for each figure that walks and has nothing else to do with its legs.
import {G,p,testApi} from './game.js'
import {fresh,input,step,ahead,foresee,recall,len} from './motion-match-rules.js'
import {library,at} from './motion-clips-rules.js'
import {arc,isSharp} from './turn-about-rules.js'
import {rate} from './footfall-rules.js'

const i=input(),stale=.2,TAU=Math.PI*2
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))

// clock: the figure's walk clock ({clock}, footfall.js); track: another player's snapshots, or null for the player.
export function match(o,q,clock,track,dt){
  const m=o.match??=Object.assign(fresh(),{at:-1,x:0,z:0,a:0,vx:0,vz:0,rate:0,idle:0,stuck:0,view:0})
  const {x,z}=o.position,a=o.rotation.y,ship=o.ship||0,view=track?0:p.a-ship
  if(!(dt>0)&&m.on){lay(o,q,m);return m}
  const gap=len(x-m.x,z-m.z)
  if(!m.on||G.elapsed-m.at>stale||gap>2.5){m.on=false;m.vx=m.vz=m.rate=0;m.x=x;m.z=z;m.a=a;m.view=view;m.held.fill(0);m.w.fill(0);m.off.fill(0);m.vel.fill(0);m.push?.fill(0)}
  const k=dt>0?1-Math.exp(-dt/.03):1,own=!track
  if(dt>0){
    m.vx+=((x-m.x)/dt-m.vx)*k;m.vz+=((z-m.z)/dt-m.vz)*k
    const turned=own?arc(m.view,view):arc(m.a,a)
    m.rate+=((isSharp(0,turned)||m.turning?0:turned/dt)-m.rate)*(1-Math.exp(-dt/.04))
  }
  m.turning=!own&&!!o.turn?.dur
  m.x=x;m.z=z;m.a=a;m.view=view;m.at=G.elapsed
  const c=Math.cos(a),s=Math.sin(a),pace=len(m.vx,m.vz)
  m.idle=q.moving?0:m.idle+dt
  i.dt=dt;i.x=x;i.z=z;i.a=a;i.scale=o.body.scale.z||1
  i.vf=-m.vx*s-m.vz*c;i.vr=m.vx*c-m.vz*s
  i.path.fill(0);i.veer.fill(0)
  // Standing on something that moves (a bus roof, a ferry) is not walking, and its feet are not held to the ground.
  const carried=!q.moving&&pace>.3&&m.idle>.4
  i.hold=!carried&&(own?G.grounded!==false:!q.jump)
  if(carried)i.vf=i.vr=0
  else if(own){
    const v=G.footVel&&G.elapsed-G.footVel.at<stale?G.footVel.v:null,want=G.footWant,off=arc(a,p.a-ship),asked=v&&want&&G.elapsed-want.at<stale
    // Pushing against a wall is standing.
    m.stuck=asked&&len(want.f,want.l)>.5&&pace<.35?m.stuck+dt:0
    const on=m.stuck<.12
    let f=0,r=0
    if(v&&on){
      f=v[0];r=v[1]
      const cc=Math.cos(off),ss=Math.sin(off)
      i.vf=f*cc+r*ss;i.vr=r*cc-f*ss
      if(Math.abs(len(f,r)-pace)>3&&pace>.3)i.hold=false // on a moving vehicle's roof
    }else if(!on)i.vf=i.vr=0
    if(on&&v)ahead(i,f,r,asked?want.f:f,asked?want.l:r,off,m.rate,o.turn?.dur?o.turn:null)
    else i.veer[0]=i.veer[1]=0
  }else foresee(i,track,q.moving,o.turn?.dur?o.turn:null,pace)
  recall(m,i,!m.on)
  if(carried)i.past.fill(0)
  const was=m.switches
  step(m,i)
  if(m.log&&m.switches!==was)m.log.push([+G.elapsed.toFixed(3),library().clips[m.clip].name])
  // The walk clock goes on to the phase of the clip, for the steps heard, the limp and the blinks.
  // Between gaits it runs with time.
  if(library().clips[m.clip].kind==='gait'){const add=((m.phase-clock.clock*rate)%TAU+TAU)%TAU;clock.clock+=add>TAU*.75?0:add/rate}
  else clock.clock+=Math.max(0,dt)
  lay(o,q,m)
  return m
}
// The pose over the standing one of person-art.js, whose breathing gives way as the figure goes.
function lay(o,q,m){
  const {legs,shins,arms,forearms,body}=o.body.userData.joints,out=m.out,go=clamp(len(m.vx,m.vz)/1.5,0,1)
  const yaw=q.food?0:out[at.yaw],c=Math.cos(yaw),s=Math.sin(yaw) // a plate is carried square ahead
  if(yaw!==out[at.yaw])out[at.yaw]=0
  for(let n=0;n<2;n++){
    const l=legs[n],u=l.userData
    l.rotation.set(m.joints[n*3],l.rotation.y,m.joints[n*3+1]);shins[n].rotation.x=m.joints[n*3+2]
    // The mark of person-art.js: it puts the hips back when it poses the figure itself.
    u.hip??=l.position.y;l.position.y=u.hip-m.sink;u.sunk=true
    if(!q.carry){
      arms[n].rotation.x+=out[at.arms+n]
      // A weapon in the hand keeps the arms straight, as it points along them.
      if(!(q.weapon>0))forearms[n].rotation.x=out[at.elbows+n]
    }
  }
  o.body.rotation.y=yaw
  const lean=out[at.pitch],tilt=out[at.roll]
  body.rotation.set(body.rotation.x*(1-go)-(lean*c+tilt*s),out[at.twist]-yaw,tilt*c-lean*s)
  body.position.y=body.position.y*(1-go)-m.sink
}
// Something else has the legs: they are matched anew from wherever the figure is next.
export function unmatch(o){
  if(!o.match?.on)return
  o.match.on=false;o.match.landed=false;o.body.rotation.y=0
}
testApi({motion:{
  of:id=>{const m=G.actors.get(id)?.match;return m&&{on:m.on,clip:library().clips[m.clip].name,t:m.t,bend:m.bend,sink:m.sink,feet:[...m.feet],held:[...m.held],w:[...m.w],searches:m.searches,switches:m.switches}},
  log(id){const m=G.actors.get(id)?.match;if(!m)return null;const l=m.log||[];m.log=[];return l},
}})
