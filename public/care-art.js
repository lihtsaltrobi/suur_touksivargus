import {headingOf} from './facing.js'
import {walkerSteps,group,orb,box,cyl,batch} from './art.js'
import {finish} from './build-steps.js'
import {stepNpc} from './npc-motion.js'

// B1033: key the wardrobe to the role, independent of the order of encounters.
// The fixed profiles also bound the number of baked pedestrian meshes.
const wardrobe={
  cross:{model:1,skin:0,hair:3,hairColor:6,gear:4,bag:1,jewel:1,fit:[7,9,4,3,1,10]},
  home:{model:0,skin:1,hair:0,hairColor:6,gear:0,bag:3,jewel:0,fit:[5,10,1,7,1,2]},
  bags:{model:1,skin:2,hair:2,hairColor:2,gear:0,bag:2,jewel:0,fit:[6,8,0,1,0,4]},
  cat:{model:1,skin:3,hair:5,hairColor:1,gear:0,bag:3,jewel:1,fit:[8,0,1,3,1,2]},
  // B1795: those who ask for a favour (favours-rules.js), and who else belongs to it.
  phone:{model:1,skin:2,hair:2,hairColor:5,gear:0,bag:2,jewel:0,fit:[7,9,0,1,0,4]},
  push:{model:0,skin:0,hair:0,hairColor:6,gear:3,bag:3,jewel:0,fit:[6,10,1,7,1,10]},
  door:{model:1,skin:0,hair:1,hairColor:3,gear:3,bag:2,jewel:0,fit:[6,3,1,3,0,2]},
  coffee:{model:0,skin:1,hair:0,hairColor:0,gear:0,bag:3,jewel:0,fit:[6,11,1,2,2,10]},
  builder:{model:0,skin:0,hair:0,hairColor:2,gear:0,bag:3,jewel:0,fit:[10,11,1,2,2,10]},
  scooter:{model:0,skin:2,hair:5,hairColor:0,gear:2,bag:3,jewel:0,fit:[1,8,2,7,0,4]},
  photo:{model:1,skin:0,hair:6,hairColor:4,gear:6,bag:0,jewel:1,fit:[4,4,2,7,4,10]},
  gulls:{model:1,skin:0,hair:7,hairColor:3,gear:0,bag:3,jewel:0,fit:[4,4,3,9,1,2]},
  ladder:{model:0,skin:1,hair:0,hairColor:1,gear:3,bag:3,jewel:0,fit:[10,1,1,1,2,2]},
  hat:{model:0,skin:0,hair:0,hairColor:6,gear:4,bag:3,jewel:0,fit:[9,5,1,2,1,2]},
  gossip:{model:1,skin:0,hair:3,hairColor:6,gear:5,bag:3,jewel:3,fit:[9,8,3,10,1,2]},
  queue:{model:0,skin:0,hair:0,hairColor:2,gear:4,bag:3,jewel:0,fit:[5,7,1,10,1,10]},
  parked:{model:1,skin:2,hair:3,hairColor:0,gear:0,bag:3,jewel:0,fit:[7,8,1,5,2,2]},
  tiik:{model:0,skin:0,hair:0,hairColor:6,gear:4,bag:3,jewel:0,fit:[3,3,1,3,2,2]}, // B1943: the old anglers
  meri:{model:0,skin:1,hair:0,hairColor:6,gear:1,bag:3,jewel:0,fit:[10,9,1,1,2,10]},
  jogi:{model:0,skin:0,hair:0,hairColor:3,gear:3,bag:3,jewel:0,fit:[6,3,1,2,1,2]},
  seller:{model:1,skin:0,hair:1,hairColor:4,gear:0,bag:3,jewel:1,fit:[1,6,0,1,0,4]},
  cutter:{model:0,skin:2,hair:0,hairColor:1,gear:2,bag:3,jewel:0,fit:[0,6,0,2,0,4]},
  line0:{model:1,skin:1,hair:4,hairColor:2,gear:0,bag:1,jewel:1,fit:[6,3,0,1,0,4]},
  line1:{model:0,skin:0,hair:0,hairColor:3,gear:1,bag:3,jewel:0,fit:[0,8,0,1,0,4]},
  line2:{model:1,skin:3,hair:2,hairColor:1,gear:0,bag:2,jewel:0,fit:[1,11,3,2,0,4]},
  man0:{model:0,skin:0,hair:5,hairColor:0,gear:0,bag:3,jewel:0,fit:[5,2,1,2,1,2]},
  man1:{model:0,skin:1,hair:0,hairColor:6,gear:3,bag:3,jewel:0,fit:[6,8,1,8,2,10]},
  man2:{model:1,skin:2,hair:2,hairColor:4,gear:0,bag:3,jewel:0,fit:[7,6,0,1,0,4]},
  man3:{model:0,skin:2,hair:0,hairColor:3,gear:3,bag:3,jewel:0,fit:[10,4,1,4,0,4]},
  man4:{model:1,skin:0,hair:3,hairColor:3,gear:6,bag:3,jewel:0,fit:[4,9,1,8,2,8]},
}
// made: one made before (residentSteps in a group of nobody's), else all at once here.
export function resident(root,{kind,who},made){
  const actor=made||finish(residentSteps(root,kind));if(made)root.add(made)
  actor.name=who;return actor
}
// B1982: in steps (build-steps.js): a new look took 5 ms of one picture on a console, a queue of them four times that.
export function* residentSteps(root,kind){
  const actor=yield* walkerSteps(root,kind==='cat'?3:1,wardrobe[kind])
  const {body}=actor.userData.joints
  // B1795: helmets for the two from the building site.
  if(kind==='coffee'||kind==='builder'){
    const hat=group(body,0,1.9,0),c=kind==='coffee'?0xf4f4f0:0xf5c518;orb(hat,c,0,.02,0,.45,.36,.48);cyl(hat,c,0,-.04,-.04,.47,.03,.55);box(hat,c,0,.18,0,.07,.05,.4);batch(hat)
  }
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
