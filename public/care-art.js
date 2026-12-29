import {headingOf} from './facing.js'
import {walkerSteps,group,orb,box,cyl,batch} from './art.js'
import {finish} from './build-steps.js'
import {stepNpc} from './npc-motion.js'

// B1033: those who always look the same. Whoever asks for help wears their own (B2258); a shape is thrown away with its
// last wearer, and no two who ask are in sight at once.
const wardrobe={
  tiik:{model:0,skin:0,hair:0,hairColor:6,gear:4,bag:3,jewel:0,fit:[3,3,1,3,2,2]}, // B1943: the old anglers
  meri:{model:0,skin:1,hair:0,hairColor:6,gear:1,bag:3,jewel:0,fit:[10,9,1,1,2,10]},
  jogi:{model:0,skin:0,hair:0,hairColor:3,gear:3,bag:3,jewel:0,fit:[6,3,1,2,1,2]},
  seller:{model:1,skin:0,hair:1,hairColor:4,gear:0,bag:3,jewel:1,fit:[1,6,0,1,0,4]},
  cutter:{model:0,skin:2,hair:0,hairColor:1,gear:2,bag:3,jewel:0,fit:[0,6,0,2,0,4]},
  line0:{model:1,skin:1,hair:4,hairColor:2,gear:0,bag:1,jewel:1,fit:[6,3,0,1,0,4]},
  line1:{model:0,skin:0,hair:0,hairColor:3,gear:1,bag:3,jewel:0,fit:[0,8,0,1,0,4]},
  line2:{model:1,skin:3,hair:2,hairColor:1,gear:0,bag:2,jewel:0,fit:[1,11,3,2,0,4]},
}
// B2258: what somebody wears at work, whoever it is: the post's cap and bag, overalls, helmets, a visitor's sun hat.
const work={
  door:{gear:3,bag:2,fit:[6,3,1,3,0,2]},coffee:{gear:0,hair:0,bag:3,fit:[6,11,1,2,2,10]},builder:{gear:0,hair:0,bag:3,fit:[10,11,1,2,2,10]},
  scooter:{gear:3,fit:[1,8,2,7,0,4]},ladder:{gear:3,bag:3,fit:[10,1,1,1,2,2]},photo:{bag:0,gear:6},hat:{gear:0},home:{gear:0},cross:{},
}
// made: one made before (residentSteps in a group of nobody's), else all at once here.
export function resident(root,{kind,who,look},made){
  const actor=made||finish(residentSteps(root,kind,look));if(made)root.add(made)
  actor.name=who;return actor
}
// B1982: in steps (build-steps.js): a new look took 5 ms of one picture on a console, a queue of them four times that.
// profile: how they look (helper-folk.js lookOf), dressed for what they do.
export function* residentSteps(root,kind,profile){
  const look=profile?{...profile,...work[kind],fit:work[kind]?.fit||profile.fit}:wardrobe[kind],woman=look.model===1,old=look.hairColor===6
  const actor=yield* walkerSteps(root,1,look)
  const {body}=actor.userData.joints
  // B1795: helmets for the two from the building site.
  if(kind==='coffee'||kind==='builder'){
    const hat=group(body,0,1.9,0),c=kind==='coffee'?0xf4f4f0:0xf5c518;orb(hat,c,0,.02,0,.45,.36,.48);cyl(hat,c,0,-.04,-.04,.47,.03,.55);box(hat,c,0,.18,0,.07,.05,.4);batch(hat)
  }
  if(kind==='cross')actor.scale.multiplyScalar(.9)
  if(kind==='cross'&&woman){
    // A scarf and a flower pin.
    const scarf=group(body,0,1.54,0)
    cyl(scarf,0x823658,0,0,0,.42,.108,.39)
    box(scarf,0x823658,.1,-.15,-.202,.101,.31,.043).rotation.z=.22
    for(let i=0;i<5;i++)orb(scarf,0xffeee0,.08+.04*Math.cos(i*1.257),-.05+.04*Math.sin(i*1.257),-.221,.054,.054,.03)
    orb(scarf,0xf6b730,.08,-.05,-.244,.045,.045,.026)
    batch(scarf)
  }else if(kind==='home'&&!woman&&old){
    for(const d of [-1,1])orb(body,0xd3cbd1,d*.04,1.672,-.171,.105,.044,.035).rotation.z=-d*.24
  }else if(kind==='cat'){
    // A little cat pendant for the cat's owner.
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
