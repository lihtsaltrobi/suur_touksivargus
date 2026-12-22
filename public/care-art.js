import {headingOf} from './facing.js'
import {pedestrian,group,orb,box,cyl,batch} from './art.js'
import {stepNpc} from './npc-motion.js'

// B1033: key the wardrobe to the role, independent of the order of encounters.
// The fixed profiles also bound the number of baked pedestrian meshes.
const wardrobe={
  cross:{model:1,skin:0,hair:3,hairColor:6,gear:4,bag:1,jewel:1,fit:[7,9,4,3,1,10]},
  home:{model:0,skin:1,hair:0,hairColor:6,gear:0,bag:3,jewel:0,fit:[5,10,1,7,1,2]},
  bags:{model:1,skin:2,hair:2,hairColor:2,gear:0,bag:2,jewel:0,fit:[6,8,0,1,0,4]},
  cat:{model:1,skin:3,hair:5,hairColor:1,gear:0,bag:3,jewel:1,fit:[8,0,1,3,1,2]},
}
export function resident(root,{kind,who}){
  const actor=pedestrian(root,kind==='cat'?3:1,wardrobe[kind])
  actor.name=who
  const {body}=actor.userData.joints
  if(kind==='cross'){
    actor.scale.multiplyScalar(.9)
    // Helmi's scarf and flower pin.
    const scarf=group(body,0,1.54,0)
    cyl(scarf,0x823658,0,0,0,.42,.108,.39)
    box(scarf,0x823658,.1,-.15,-.202,.101,.31,.043).rotation.z=.22
    for(let i=0;i<5;i++)orb(scarf,0xffeee0,.08+.04*Math.cos(i*1.257),-.05+.04*Math.sin(i*1.257),-.221,.054,.054,.03)
    orb(scarf,0xf6b730,.08,-.05,-.244,.045,.045,.026)
    batch(scarf)
  }else if(kind==='home'){
    for(const d of [-1,1])orb(body,0xd3cbd1,d*.04,1.672,-.171,.105,.044,.035).rotation.z=-d*.24
  }else if(kind==='cat'){
    // A little cat pendant for Miisu's owner.
    for(const d of [-1,1]){
      box(body,0xecbc53,d*.056,1.466,-.19,.012,.22,.015).rotation.z=-d*.54
      box(body,0xecbc53,d*.035,1.379,-.212,.033,.036,.017).rotation.z=.78
    }
    orb(body,0xecbc53,0,1.349,-.212,.115,.095,.044)
  }
  return actor
}

// The outer group's position is in world metres. The face points along local -Z.
export function poseResident(fig,time,dx,dz){
  if(Math.hypot(dx,dz)>1e-4)fig.rotation.y=headingOf(dx,dz)
  fig.userData.joints=fig.body.userData.joints
  stepNpc(fig,time)
  fig.body.userData.eyes.blink(time)
}
