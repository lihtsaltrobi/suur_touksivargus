// B1070 (rob): the people at Tervisepunkt Kajakas in Kopli (the container is drawn with the tile, service-art.js): a
// worker in a teal vest by the door while it is open and a few visitors on the bench and at the door, more in the
// evening and late (health-point-rules.js visitors). They change only out of sight. E at the door tells about the place
// and gives first aid. Everyone sees the same people at the same time; the first aid is the player's own.
import {T,group,box,pedestrian,bake,dispose} from './art.js'
import {wardrobe} from './crowd.js'
import {poseNpc} from './npc-motion.js'
import {stand} from './bystanders.js'
import {folk} from './folk.js'
import {toWorld} from './props-rules.js'
import {healthPoint as site} from './service-places.js'
import {name,isOpen,visitors,spots,worker,info,hoursText,aid} from './health-point-rules.js'
import {minutes,today} from './daypart.js'
import {toast} from './hud.js'
import {releaseMouse} from './input.js'
import * as sound from './sound.js'
import {G,p,w,ui,stats,town,outside,camera,onFrame,onPrompt,ask,testApi,distance,afar} from './game.js'

const near={build:120,drop:150,pose:60,swap:60},reach=2.3,look=new T.Vector3()
let crowd=null,next=0,ready=0
const at=(u,v)=>toWorld(site.cx,site.cz,site.angle,u,v)
// One person at a spot of the lot: standing, or sitting on the bench.
function person(g,i,seed,s,vest){
  const q=at(s.u,s.v),y=town.height(q.x,q.z),actor=pedestrian(g,seed%4,wardrobe(seed%9973),true)
  actor.position.set(q.x,y+(s.sit?-.42:0),q.z);actor.rotation.y=site.angle+Math.PI+s.face
  if(vest){const v=group(actor);box(v,0x1f8a80,0,1.27,0,.6,.56,.38);box(v,0xe8f0ff,0,1.12,0,.61,.05,.39);bake(v,'b1070-vest')}
  const j=actor.userData.joints
  if(s.sit){
    j.legs.forEach((l,k)=>{l.rotation.set(1.5,0,(k?1:-1)*.08);j.shins[k].rotation.set(-1.5,0,0)})
    j.arms.forEach((a,k)=>{a.rotation.set(.3,0,(k?1:-1)*.12);j.forearms[k].rotation.set(.7,0,0)})
  }else{poseNpc(j,0,0,0);stand(actor,true)}
  folk(actor,{name:vest?'Tervisepunkti töötaja':'Külastaja',lines:['Siin aetakse kõigiga juttu.','Sain just plaastri peale.']}) // B1920
  return {actor,sit:!!s.sit,seed:i}
}
function build(count,open,day){
  const g=group(outside),todo=[] // B1982: a person in a picture: together they held one for 10 ms on a console
  // The worker by the door, then the visitors in the order of the spots.
  if(open)todo.push(()=>person(g,0,1070+day,worker,true))
  for(let i=0;i<count;i++)todo.push(()=>person(g,i+1,(day*97+i*53+311)%9973,spots[i],false))
  return {g,people:[],todo,count,open,day}
}
function drop(){if(crowd){dispose(crowd.g);crowd=null}}
// Out of sight: far off or behind the camera.
function hidden(){
  camera.getWorldDirection(look)
  const dx=site.cx-camera.position.x,dz=site.cz-camera.position.z
  return Math.hypot(dx,dz)>near.swap||dx*look.x+dz*look.z<0
}
onFrame(347,()=>{
  // From the player or the camera, whichever is nearer (a free camera flies on its own).
  const d=Math.min(Math.hypot(site.cx-p.x,site.cz-p.z),Math.hypot(site.cx-camera.position.x,site.cz-camera.position.z))
  if(p.room!=='city'||w.game||d>near.drop){drop();return afar(d,near.drop)}
  const now=performance.now()
  // Built with the tile under it, so everyone stands on its ground.
  if(now>=next&&d<near.build&&town.current(site.cx,site.cz)?.built){
    next=now+500
    const m=minutes(),day=today(),open=isOpen(m),count=visitors(m,day)
    if(!crowd)crowd=build(count,open,day)
    else if((crowd.count!==count||crowd.open!==open||crowd.day!==day)&&hidden()){drop();crowd=build(count,open,day)}
  }
  if(crowd?.todo.length)crowd.people.push(crowd.todo.shift()())
  // A breath for those who stand, close by.
  if(crowd&&d<near.pose)for(const o of crowd.people)if(!o.sit)poseNpc(o.actor.userData.joints,0,0,G.elapsed+o.seed)
})
function talk(){
  releaseMouse();sound.blip?.()
  ui.choose(name,info,[
    ['Küsi esmaabi',()=>{
      const r=aid(stats.health,G.elapsed,ready)
      stats.health=r.health;ready=r.ready
      if(r.gained)sound.ping?.()
      toast(r.line)
    }],
    ['Aitäh',()=>{}],
  ],{here:true})
}
onPrompt(158.65,()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&distance(site)<reach&&
  (isOpen(minutes())?ask('E','Räägi · '+name,talk):ask('E',name+' · suletud',()=>toast(name+' on praegu suletud · avatud '+hoursText))))
testApi({healthPoint:{site,talk,
  get crowd(){return crowd&&{count:crowd.count,open:crowd.open,people:crowd.people.length}},
  get ready(){return ready},
}})
