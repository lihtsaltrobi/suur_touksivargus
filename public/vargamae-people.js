// B1801: how the people and animals of Vargamäe look and move: Andres (broad, bearded, a black felt hat, a spade), Pearu (thin, his hat askew, a
// pipe), Krõõt with her yoke and pails, the farm hand, Pearu's pig, a hen. The clothes are ordinary ones of the game with a few pieces of our own hung on
// the joints; nobody of a film or a stage is copied. vargamae.js says where each is and what they do.
import {T,group,box,cyl,orb,spire,sign,figure,bake,dispose,hinge} from './art.js'
import {folk,isDown} from './folk.js'
import {stand} from './bystanders.js'
import {stepNpc,poseNpc} from './npc-motion.js'
import {headingOf} from './facing.js'
import {model as farmAnimal} from './farm-animals.js'
import {G,outside,floor,camera} from './game.js'

const straw=0xb89b62,felt=0x24211f,wood=0x8f7752
export function brim(head,color,tilt=0,crown=.13,wide=.68){
  const h=group(head,0,1.905,.01);h.rotation.set(tilt?-.1:-.04,0,tilt)
  cyl(h,color,0,0,0,wide,.028,wide*1.04);cyl(h,color,0,crown/2,0,.33,crown,.35);cyl(h,0x5a4632,0,.03,0,.342,.045,.362);return h
}
const spade=s=>{cyl(s,wood,0,.05,0,.035,1.25,.035);box(s,0x55524e,0,-.68,0,.2,.27,.03);box(s,wood,0,.68,0,.17,.035,.035)}
export const looks={
  andres:{look:2,at:{model:0,hair:0,hairColor:0,skin:0,gear:0,bag:3,tall:7,mass:13,fit:[4,7,1,10,2,2]},name:'Andres',
    dress({head,body,forearms},g){
      brim(head,felt)
      // A full beard and a waistcoat over the linen shirt.
      orb(head,0x4b3a2c,0,1.6,-.13,.29,.2,.17);orb(head,0x4b3a2c,0,1.5,-.15,.22,.26,.14);box(body,0x4a3a2c,0,1.02,-.2,.36,.06,.05)
      const s=group(forearms[1],0,-.35,-.07);s.rotation.x=-.15;spade(s)
      // Standing he has it beside him, its blade in the ground.
      const t=group(g,.52,.62,-.22);t.rotation.z=-.06;spade(t);return {spade:s,stuck:t}}},
  pearu:{look:1,at:{model:0,hair:0,hairColor:3,skin:0,gear:0,bag:3,tall:5,mass:3,fit:[6,5,1,2,2,10]},name:'Pearu',
    dress({head,body}){
      brim(head,0x6a5a44,.36,.17,.54)
      box(head,0x8a6a45,0,1.655,-.19,.14,.025,.03);spire(head,0x8a6a45,0,1.57,-.165,.06,.1,.05).rotation.x=Math.PI // a moustache and a goat's beard
      const pipe=group(head,.05,1.63,-.2);pipe.rotation.set(-.35,-.4,0);const stem=cyl(pipe,0x3a2a1e,0,0,-.07,.014,.15,.014);stem.rotation.x=Math.PI/2;cyl(pipe,0x5b2f1c,0,.02,-.15,.05,.075,.05)
      box(body,0xa23b2e,0,1.43,-.16,.16,.06,.06);return {}}},
  kroot:{look:0,at:{model:1,hair:3,hairColor:4,skin:0,gear:0,bag:3,jewel:0,fit:[4,4,4,5,2,10]},name:'Krõõt',
    dress({head,body}){
      orb(head,0xf1ece0,0,1.815,.045,.4,.37,.4);box(body,0xe8e0cd,0,.86,-.2,.3,.5,.02)
      const y=group(body,0,1.47,.06);cyl(y,wood,0,0,0,.05,1.3,.05).rotation.z=Math.PI/2
      for(const e of [-1,1]){cyl(y,0x6a5a44,e*.6,-.33,0,.012,.62,.012);cyl(y,wood,e*.6,-.76,0,.27,.28,.27);cyl(y,0x5b7f8f,e*.6,-.625,0,.23,.012,.23)}
      return {}}},
  // B2206: the farmer whose cow somebody pushed over (cow-tip.js).
  talunik:{look:2,at:{model:0,hair:0,hairColor:6,skin:0,gear:1,bag:3,tall:4,mass:11,fit:[7,6,1,5,4,10]},name:'Taluperemees',
    dress({head,forearms}){brim(head,0x5d6b3c,0,.1,.46);const s=group(forearms[1],0,-.35,-.05);s.rotation.x=1.2;cyl(s,wood,0,-.3,0,.03,1.3,.03);return {}}},
  sulane:{look:3,at:{model:0,hair:0,hairColor:4,skin:0,gear:0,bag:3,tall:6,mass:6,fit:[4,5,1,5,2,10]},name:'Sulane Juss',
    dress({head,forearms}){brim(head,straw,0,.11,.72);const s=group(forearms[1],0,-.35,-.05);s.rotation.x=1.25;cyl(s,wood,0,-.35,0,.033,1.5,.033);box(s,0x55524e,0,-1.08,-.09,.18,.03,.2);return {hoe:s}}}
}
// Our own pieces hang on a group of their own at each joint, each baked to one mesh.
function dressed(id,q,j,g){
  const at={head:group(j.head||j.body),body:group(j.body),forearms:j.forearms},own=q.dress(at,g)
  for(const [k,o] of Object.entries({head:at.head,body:at.body,...own}))if(o.children.length)bake(o,'vargamae-'+id+'-'+k)
  return own
}
// B2276: the same figure on any group, in a seat say.
export function dressedOn(g,id){const q=looks[id],body=figure(g,q.look,q.at);dressed(id,q,body.userData.joints,g);return body}
export function person(id,at,options={}){
  const q=looks[id],g=stand(group(outside,at.x,floor(at.x,at.z),at.z),true);g.name=q.name
  const body=figure(g,q.look,q.at),j=body.userData.joints,own=dressed(id,q,j,g)
  const o={id,g,body,j,own,look:0,bubble:null,until:0,gait:null,moving:false,a:0}
  folk(g,{name:q.name,model:body,role:id==='andres'||id==='pearu',...options});g.rotation.y=o.a=at.a||0;return o
}
export function drop(o){if(o.bubble)dispose(o.bubble);dispose(o.g)}
export function say(o,text,long=3.6,color='#172537'){
  if(o.text===text&&o.bubble){o.until=G.elapsed+long;return}
  if(o.bubble)dispose(o.bubble);o.text=text;o.until=G.elapsed+long
  o.bubble=text?sign(o.g,text,0,o.high||2.62,0,o.wide=Math.min(6,.125*text.length+.6),.38,'#ffffff',color,true):null
  if(text)fit(o)
}
// B1781: the words of somebody right before the camera fit on the screen: no wider than half the way to them, a quarter of the picture.
export function fit(o){const k=Math.min(1,.5*o.bubble.getWorldPosition(at).distanceTo(camera.position)/o.wide);o.bubble.scale.set(o.wide*k,.38*k,1)}
const at=new T.Vector3()
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
// One frame of a person: on the way to `to` {x,z} at `speed`, else looking at `see`, the arms in `pose`.
const angles={point:[[.05,0,-.12],[.1,0,0],[1.38,0,.12],[.1,0,0]],fist:[[.05,0,-.15],[.2,0,0],[1.75,0,.25],[1.35,0,0]],fold:[[.3,0,.42],[1.12,0,0],[.36,0,-.42],[1.12,0,0]],shrug:[[.35,0,-.5],[1.15,0,-.5],[.35,0,.5],[1.15,0,.5]],
  hips:[[-.12,0,-.55],[1,0,.7],[-.12,0,.55],[1,0,-.7]],lean:[[.55,0,.1],[.75,0,0],[.5,0,-.1],[.8,0,0]],hoe:[[.75,0,.3],[.55,0,0],[.8,0,-.1],[.45,0,0]],yoke:[[.25,0,-.75],[1.55,0,0],[.25,0,.75],[1.55,0,0]]}
export function live(o,dt,{to=null,speed=1.3,see=null,pose='',talk=false,bow=0}={}){
  const q=o.g.position,now=G.elapsed
  if(o.bubble&&now>o.until){dispose(o.bubble);o.bubble=null;o.text=''}
  if(o.bubble)fit(o)
  if(isDown(o.g))return false
  let want=o.a;o.moving=false
  if(to){const dx=to.x-q.x,dz=to.z-q.z,d=Math.hypot(dx,dz);if(d>.12){const k=Math.min(1,speed*dt/d);q.x+=dx*k;q.z+=dz*k;want=headingOf(dx,dz);o.moving=true}}
  if(!o.moving&&see)want=headingOf(see.x-q.x,see.z-q.z)
  o.a+=turn(o.a,want)*Math.min(1,dt*5);o.g.rotation.y=o.a;q.y=floor(q.x,q.z)
  if(o.moving||o.gait?.userData.gait?.speed>.05){o.gait??={position:q,userData:o.body.userData};stepNpc(o.gait,now,o.id.length)}
  else{poseNpc(o.j,0,0,now+o.id.length*2);if(o.gait?.userData.gait)Object.assign(o.gait.userData.gait,{x:q.x,z:q.z,time:now,speed:0})}
  const p=angles[o.moving&&pose!=='yoke'?'':pose]
  if(p){
    const w=talk?Math.sin(now*6.5+o.id.length)*.16:pose==='hoe'?Math.max(-.2,Math.sin(now*3.1))*.55:0
    for(let i=0;i<2;i++){o.j.arms[i].rotation.set(p[2*i][0]+(i||pose==='shrug'||pose==='hoe'?w:0),p[2*i][1],p[2*i][2]);o.j.forearms[i].rotation.set(p[2*i+1][0]+(pose==='fist'&&i?w*2:0),p[2*i+1][1],p[2*i+1][2])}
  }
  if(!o.moving){o.j.body.rotation.x=-(pose==='hoe'?.42+.12*Math.sin(now*3.1):pose==='lean'?.2:.02)-bow;hinge(o.j.body)}
  if(o.own.stuck){o.own.stuck.visible=!o.moving;o.own.spade.visible=o.moving}
  o.body.userData.eyes?.blink(now,pose==='lean'&&bow>.1)
  return true
}
// Pearu's pig: heading -z, baked into one mesh.
export function pig(){
  const g=group(outside),o=group(g),pink=0xe2a190,dark=0xc98775
  orb(o,pink,0,.5,.05,.56,.56,1.05);orb(o,pink,0,.53,-.42,.46,.46,.5);orb(o,pink,0,.5,.5,.5,.5,.4);cyl(o,dark,0,.48,-.7,.17,.15,.17).rotation.x=Math.PI/2
  for(const e of [-1,1]){spire(o,dark,e*.15,.77,-.45,.15,.2,.06).rotation.set(-.5,0,-e*.4);orb(o,0x221a18,e*.13,.6,-.62,.04,.05,.03);for(const z of [-.28,.4])cyl(o,dark,e*.16,.15,z,.11,.32,.11)}
  orb(o,dark,.03,.62,.72,.07,.07,.12);orb(o,0x6b4a35,-.2,.55,.1,.2,.3,.4);bake(o,'vargamae-pig');g.name='Pearu siga';return {g,x:0,z:0,a:0,v:0}
}
export const hen=(x,z,i)=>{const g=group(outside,x,floor(x,z),z),m=farmAnimal('kana',i);m.rotation.y=Math.PI;g.add(m);return {g,m,x,z,i}}
