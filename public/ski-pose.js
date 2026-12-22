// B1887: a skier's or a snowboarder's figure: the skis lie along the slope, lean into a turn, point across it when
// braking and turn over in the air, and the body folds over them for a loaded jump, a landing or a grab. slopes.js
// calls it for the player and everyone else, with the angles of ski-tricks-rules.js unpack(). Forward is -z (facing.js).
import {hinge} from './person-art.js'
import {cyl,group,ink} from './prims-art.js'

const middle=.95 // metres from the skis to the middle of the body, which a flip turns about
const mix=(a,b,f)=>a+(b-a)*f
// The poles, one in each hand: grip and basket share the shaft's axis.
export function poles(o){
  return o.body.userData.joints.forearms.map(f=>{
    const g=group(f,0,-.36,-.02)
    cyl(g,0xb6c9e0,0,-.47,0,.024,1.14,.024);cyl(g,ink,0,.03,0,.056,.19,.056);cyl(g,0xe3312d,0,-.98,0,.11,.02,.11)
    return g
  })
}
export function skier(o,ride,{pitch,yaw,lean,crouch,grab},t=0){
  const g=o.bike,j=o.body.userData.joints
  // On the snow the figure tips about the skis; turned over, about its own middle.
  const f=Math.max(0,Math.min(1,(Math.abs(pitch)-.5)/.9)),m=middle*f*f*(3-2*f)
  g.rotation.set(pitch,yaw,lean,'XZY')
  g.position.set(m*Math.sin(lean),m*(1-Math.cos(pitch)*Math.cos(lean)),-m*Math.sin(pitch)*Math.cos(lean))
  const board=ride==='Board',low=Math.max(crouch,grab?1:0),thigh=mix(.45,1.35,low),knee=mix(-.85,-2.35,low)
  for(let i=0;i<2;i++){
    const side=i?1:-1,arm=j.arms[i]
    j.legs[i].rotation.x=thigh;j.shins[i].rotation.x=knee
    if(board){j.legs[i].rotation.z=side*.2;arm.rotation.x=.25;arm.rotation.z=side*mix(.75,.95,low)}
    else{arm.rotation.x=mix(.35,1.05,low);arm.rotation.z=side*mix(.28,.12,low);j.forearms[i].rotation.x=mix(.75,1.05,low)}
  }
  // The hips come down as the knees bend, so the feet stay on the skis.
  const s=o.body.scale.y,drop=.415*(1-Math.cos(thigh))+.45*(1-Math.cos(thigh+knee))
  o.body.position.y=.07-drop*s
  o.body.position.z=0
  o.body.rotation.y=board?-1.2:0
  const torso=j.body
  torso.rotation.x=-mix(.12,.75,low);torso.rotation.y=0;torso.rotation.z=0
  if(grab){
    // One hand down to the tip or the tail, the other out for balance.
    const nose=grab===1,hand=nose?1:0
    torso.rotation.y=nose?.25:.55;torso.rotation.x=nose?-.95:-.45
    j.arms[hand].rotation.x=nose?1.15:-.75;j.arms[hand].rotation.z=nose?.05:-.12;j.forearms[hand].rotation.x=nose?.1:0
    j.arms[1-hand].rotation.x=.3;j.arms[1-hand].rotation.z=(hand?-1:1)*1.35;j.forearms[1-hand].rotation.x=.2
  }
  torso.position.set(0,0,0);hinge(torso)
  // The poles hang back from the hands, flatter in a crouch and in the air.
  if(!board)for(const [i,g] of (o.poles??=poles(o)).entries())g.rotation.x=-torso.rotation.x-j.arms[i].rotation.x-j.forearms[i].rotation.x-mix(.45,1.3,low)
}
