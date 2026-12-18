// B1588: the old gentleman on the wind-bent pine at Laulasmaa beach (laulasmaa-rules.js). Come near and he talks in
// hard words from the pine, a bubble over his head (voiced if the clip exists, silent otherwise); E: a question with
// one to three answers or a remark. Shots, blows, cars and blasts knock him off onto the sand (local-npcs.js), where
// he keeps mumbling; a minute later, with no one close, he is back up. Local to each browser.
import {T,group,cyl,orb,sign,figure,dispose} from './art.js'
import {clearings} from './clearings.js'
import {locals} from './local-npcs.js'
import {root,world,trunk,crown,perch,seat,face,talkSpot,fallSpot,reach,built,name,look,mumbles,fallen,turn,reply,right,thanks,
  every,greet,back,sea,lying} from './laulasmaa-rules.js'
import * as sound from './sound.js'
import {G,onPrompt,onFrame,testApi,ask,p,w,ui,net,outside,distance,floor,down} from './game.js'
import {releaseMouse} from './input.js'

clearings.push([root.x,root.z,7]) // no street trees or scooters in the pine

let pine=null,man=null,body=null,bubble=null,local=null
let near=false,next=0,said='',n=0,presses=0,fell=0,falls=0,last=null
const up=new T.Vector3(0,1,0),dir=new T.Vector3()
// A limb from a to b (u, y, v), a cylinder turned along it.
function limb(g,color,[u0,y0,v0,r0],[u1,y1,v1,r1]){
  const a=world(u0,v0),b=world(u1,v1),x0=a.x-root.x,z0=a.z-root.z,x1=b.x-root.x,z1=b.z-root.z
  dir.set(x1-x0,y1-y0,z1-z0);const len=dir.length()
  const o=cyl(g,color,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,r0+r1,len+r1,r0+r1)
  o.quaternion.setFromUnitVectors(up,dir.normalize())
  return o
}
function build(){
  pine=group(outside);pine.name='Kõver mänd'
  for(let i=0;i+1<trunk.length;i++)limb(pine,i<3?0x6e4a34:0xa8643a,trunk[i],trunk[i+1]) // grey-brown low, orange bark up
  for(const [u,y,v,a,h,b] of crown){const c=world(u,v);orb(pine,0x2f5a3c,c.x-root.x,y,c.z-root.z,a,h,b)}
  man=group(outside);man.name=name
  body=figure(man,look.look,look.profile)
  local={actor:man,name,hit:(kind,from)=>knock(from)}
  locals.add(local)
}
function sit(t){
  const {body:b,arms,forearms,legs,shins}=body.userData.joints
  body.userData.animate(t,false)
  body.position.y=-.42
  // Upright like a teacher at the piano, a finger beating time now and then.
  b.rotation.x=-.04+.03*Math.sin(t*.4);b.rotation.y=.12*Math.sin(t*.17)
  legs.forEach((l,i)=>{l.rotation.x=1.5;l.rotation.z=(i?1:-1)*.12;shins[i].rotation.x=-1.25+.12*Math.sin(t*1.1+i)})
  arms.forEach((a,i)=>{a.rotation.x=i?.9+.25*Math.max(0,Math.sin(t*2.2)):.55;a.rotation.z=(i?1:-1)*.12;forearms[i].rotation.x=i?1.1:.9})
}
function lie(){
  const {body:b,arms,forearms,legs,shins}=body.userData.joints
  body.position.y=0;b.rotation.set(0,0,0)
  legs.forEach((l,i)=>{l.rotation.set(.15,0,(i?1:-1)*.15);shins[i].rotation.x=-.2})
  arms.forEach((a,i)=>{a.rotation.set(.4,0,(i?1:-1)*1.1);forearms[i].rotation.x=.5})
}
function say(text){
  if(!man)return
  if(bubble)dispose(bubble)
  // On the pine the bubble is over his head; down on the sand (on his back: his -z is up), just above him.
  const [y,z]=local.down?[0,-1]:[2.15,0]
  bubble=sign(man,text,0,y,z,Math.min(5.4,.13*text.length+.6),.34,'#fff8e8','#2a2118',true)
  said=text
}
function knock(from){
  if(!man||local.down)return
  local.down=true;fell=net.now();falls++
  if(bubble){dispose(bubble);bubble=null}
  sound.thud(3)
  // Off the limb and flat on his back on the sand, along the beach (rotateX(+π/2) puts the head on +z).
  const y=floor(fallSpot.x,fallSpot.z)
  man.position.set(fallSpot.x,y+.12,fallSpot.z)
  man.rotation.set(0,lying,0);man.rotateX(Math.PI/2)
  lie();next=net.now()+2500
}
function rise(){
  local.down=false
  if(bubble){dispose(bubble);bubble=null}
}
function chat(){
  releaseMouse();sound.blip()
  const t=turn(presses++)
  next=net.now()+12000 // no bubble over the dialog
  if(t.kind==='remark')return ui.choose(name,name+': „'+t.text+'“',[[thanks,()=>{}]])
  const q=t.quiz
  ui.choose(name,name+': „'+q.ask+'“',q.options.map(([label],i)=>[label,()=>answer(q,i)]))
}
function answer(q,i){
  last={ask:q.ask,i,right:right(q,i)}
  ui.choose(name,name+': „'+reply(q,i)+'“',[[thanks,()=>{next=net.now()+4000}]])
}
onFrame(209,()=>{
  const d=distance(seat)
  if(p.room!=='city'||w.game||d>built){if(man){man.visible=pine.visible=false;if(bubble){dispose(bubble);bubble=null}}near=false;return}
  if(!man)build()
  man.visible=pine.visible=true
  const g=floor(root.x,root.z),now=net.now()
  pine.position.set(root.x,g,root.z)
  if(local.down){if(back((now-fell)/1000,d))rise();else lie()}
  if(!local.down){
    man.position.set(seat.x,g+perch.h,seat.z);man.rotation.set(0,face,0)
    sit(G.elapsed)
  }
  const s=greet(near,d);near=s.near
  if(ui.modal||down())return
  if(s.say||near&&now>=next){
    say(local.down?fallen[n%fallen.length]:mumbles[n%mumbles.length]);n++
    next=now+every*1000
  }else if(!near&&bubble&&now>=next){dispose(bubble);bubble=null}
})
onPrompt(173.6,()=>{
  if(!man||!man.visible||local.down||p.room!=='city'||w.game||p.ride||p.carry||distance(talkSpot)>reach)return false
  return ask('E','Räägi '+name.toLowerCase()+'ga',chat)
})
n=Math.floor(Math.random()*mumbles.length)
testApi({laulasmaa:{seat,talkSpot,fallSpot,root,sea,chat,answer,hit:(kind='shot')=>local?.hit(kind,p),
  get said(){return said},get near(){return near},get last(){return last},get falls(){return falls},
  get man(){return man&&{visible:man.visible,down:!!local.down,x:man.position.x,y:man.position.y,z:man.position.z}}}})
