import {hinge,hipHeight} from './art.js'

// B1198: the right arm that holds an umbrella: the upper arm a little forward, the forearm up and forward; the
// umbrella (weather-npc.js) sits in the hand and undoes their sum so its stick stands upright.
export const holdArm=.2,holdFore=1.6
const unit=x=>Math.min(1,Math.max(0,x))

// B1358: only limb poses may skip frames. Traffic still samples every route,
// heading, height and collision at the current clock. Stagger the distant
// samples by actor so a crowd does not all animate on the same frame.
export function poseDue(time,last,seed,x,z,px,pz,players){
  if(last==null||time<last||px===undefined)return true
  const phase=(seed*0.61803398875)%1
  if(Math.floor(time*5+phase)!==Math.floor(last*5+phase))return true
  let d=(px-x)**2+(pz-z)**2
  if(d<=72**2)return true
  if(players)for(const p of players){
    const gap=(p.x-x)**2+(p.z-z)**2
    if(gap<=72**2)return true
    if(gap<d)d=gap
  }
  return d<=160**2&&Math.floor((time*5+phase)*3)!==Math.floor((last*5+phase)*3)
}

// B1049: sample after placement. A corner, a blocked path and catching up
// after a conversation all affect the stride without changing the route.
export function stepNpc(actor,time,offset=0){
  const {x,z}=actor.position
  const gait=actor.userData.gait??={x,z,time,phase:offset%6.28,speed:0}
  const dt=time-gait.time,metres=Math.hypot(x-gait.x,z-gait.z)
  gait.x=x;gait.z=z;gait.time=time
  // A new tile, a respawn or a large position correction is not a sprint.
  if(dt<0||dt>.6||metres>Math.max(.5,dt*10))gait.speed=0
  else if(dt>0){
    const speed=Math.min(6,metres/dt)
    gait.speed+=(speed-gait.speed)*(1-Math.exp(-13*dt))
    // B1519: a longer stride takes fewer steps for the same metres.
    const cycle=(1.04+.34*speed)*(actor.userData.stride?.stride??1)
    gait.phase=(gait.phase+2*Math.PI*speed*dt/cycle)%(2*Math.PI)
  }
  // B1385: nobody sees the limbs of a walker behind the camera or in the fog (unseen.js); its step goes on.
  // B1475: nor of one drawn far off as a plain figure (throng-art.js). True when the limbs were posed.
  if(actor.userData.unseen||actor.userData.far)return false
  poseNpc(actor.userData.joints,gait.phase,gait.speed,time,actor.userData.stride);return true
}

// style (B1519, valka-rules.js stride): {stride, arms, bounce}, a walker's own way of walking; none is the plain walk.
export function poseNpc({body,legs,shins,arms,forearms},phase,speed,time,style){
  const move=unit(speed/1.1),mix=unit((speed-1.8)/1.3),run=mix*mix*(3-2*mix)
  const swing=Math.sin(phase),lift=Math.cos(phase)
  const reach=move*(.27+.09*Math.min(speed,1.8)+.22*run)*(style?.stride??1),wave=style?.arms??1
  let floor=0
  for(let i=0;i<2;i++){
    const side=i?1:-1,step=-side*swing,recover=Math.max(0,-side*lift)
    // A knee folds as the foot travels forward, then opens before landing.
    const thigh=reach*step+move*(.07+.19*run+.14*recover)+side*.055*(1-move)
    const knee=-.055-move*(.09+(.46+.79*run)*recover*recover)
    legs[i].rotation.set(thigh,0,side*.067)
    shins[i].rotation.set(knee,0,0)
    arms[i].rotation.set(.03-reach*step*wave-.29*run,0,side*(.129+.045*run))
    forearms[i].rotation.set(move*(.18+.96*run+.09*step),0,0)
    // Lowest heel or toe of the two shoes, in the same rig as person().
    const foot=thigh+knee
    floor=Math.max(floor,.415*Math.cos(thigh)+.49*Math.cos(foot)+Math.sin(foot)*(foot<0?-.24:.13))
  }
  // A jaunty walker rises a little as the feet pass each other (lift² is 1 there), twice a stride.
  const bounce=run*.062*swing*swing+(style?.bounce??0)*move*(1-run)*lift*lift
  const hip=hipHeight+move*(floor-hipHeight)+bounce
  legs[0].position.set(-.116,hip,0);legs[1].position.set(.116,hip,0)
  // B1198 (weather-npc-rules.js react): hands in the pockets in the cold, the right hand holding up an umbrella.
  const pockets=style?.pockets??0
  if(pockets)for(let i=0;i<2;i++){
    const side=i?1:-1
    arms[i].rotation.set(arms[i].rotation.x*(1-pockets)-.06*pockets,0,side*(.129+.06*pockets))
    forearms[i].rotation.set(forearms[i].rotation.x*(1-pockets)+.42*pockets,0,0)
  }
  if(style?.umbrella){arms[1].rotation.set(holdArm,0,.05);forearms[1].rotation.set(holdFore,0,0)}
  // A lean into the wind (style.lean, radians), on top of the walk's own.
  body.rotation.set(-.036*move-.216*run-(style?.lean??0),.22*reach*swing,.032*move*lift)
  body.position.set(0,hip-hipHeight+.004*(1-move)*Math.sin(time*3),0)
  hinge(body)
}
