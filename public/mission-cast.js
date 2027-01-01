// B2012: the characters of a mission on this page: the companions, and the feeds the opponents (mission-art.js) are drawn
// from. The server says four times a second where each is and what it does (mind-rules.js row); here they run evenly from one
// place to the next, BEHIND ms late by the server's clock, so that every player sees them in the same place. The figures,
// their walk, their falls and the words over the head are the game's own.
import {tagAt} from './name-tag.js'
import {crownOf,headOf} from './hat-fit.js'
import {group,cyl,sign,figure,dispose} from './art.js'
import {BEHIND,FIRST,states} from './mind-rules.js'
import {personOf} from './mission-people.js'
import {bandOf} from './mission-rules.js'
import {track} from './interp.js'
import {stepNpc} from './npc-motion.js'
import {fightPose} from './fists.js'
import {raiseArms,holdGun} from './guns.js'
import {sit} from './seats.js'
import {cabin,clamp,toWorld} from './buswalk-rules.js'
import {towards,step as turnHead,setHead} from './head-turn-rules.js'
import {bubble} from './chats-bubble.js'
import {toast} from './hud.js'
import {inside} from './city.js'
import {nearby} from './shoulder.js'
import {G,p,w,net,town,scene,outside,distance,floor,roof,camera} from './game.js'

const FAR=220,feeds=new Map()
let key='',crew=[],speaks=()=>null
const fresh=f=>Object.assign(f,{k:track({behind:BEHIND,lead:180}),told:[],from:null})
// What the server said: {k, t, c: rows, all}.
export function hear(o){
  if(o.k!==key){for(const id of [...feeds.keys()])if(id<FIRST||o.k.split('/')[0]!==key.split('/')[0])feeds.delete(id);key=o.k}
  if(o.all)for(const id of [...feeds.keys()])if(!o.c.some(l=>l[0]===id))feeds.delete(id)
  for(const [id,st,x,z,a,px,pz,more] of o.c){
    let f=feeds.get(id);if(!f)feeds.set(id,f=fresh({more:null}))
    // Another room, or brought here unseen: not a way to be run.
    if(more&&typeof more==='object'&&f.more&&(more.r!==f.more.r||more.h!==f.more.h))fresh(f)
    const last=f.k.list.at(-1),t=o.t
    if(last&&t-last.t>400)f.k.push({t:t-250,x:last.x,y:last.y,z:last.z,a:last.a}) // it stood until now
    if(px!==x||pz!==z)f.k.push({t:t-125,x:px,y:last?.y??0,z:pz,a})
    f.k.push({t,x,y:more?.y??0,z,a})
    f.told.push({t:t-250,st:states[st],more:more??null});if(f.told.length>12)f.told.shift()
    f.more=more??null
  }
}
export function forget(){feeds.clear();key='';for(const c of crew)c.clear();crew=[]}
// Where and what character id is now: {x,z,a,y: null when only the ground tells,st,more,at: since when}, or null.
const out={}
export function sample(id,now,dt){
  const f=feeds.get(id),q=f?.k.step(now-BEHIND,dt)
  if(!q)return null
  while(f.told.length>1&&f.told[1].t<=now-BEHIND)f.told.shift()
  const s=f.told[0];if(f.from?.st!==s.st)f.from={st:s.st,at:s.t}
  return Object.assign(out,{x:q.x,z:q.z,a:q.a,y:s.more?.y!=null?q.y:null,st:s.st,more:s.more,at:f.from.at})
}
export const ids=()=>[...feeds.keys()]

// ---- What a body does on top of its walk.
const knees=(j,deep)=>{
  j.legs[0].rotation.x=1.35*deep;j.shins[0].rotation.x=-1.5*deep;j.legs[1].rotation.x=-.1*deep;j.shins[1].rotation.x=-1.7*deep
  j.body.rotation.x=-.35*deep;for(const l of j.legs)l.position.y-=.43*deep;j.body.position.y-=.43*deep
  j.arms[0].rotation.x=1*deep;j.arms[1].rotation.x=1.1*deep
}
const guarding={k:'block'},punch={k:'punch'},kick={k:'kick'}
export function posed(actor,q,time,now,i,fighter){
  const j=actor.userData.joints
  if(q.st==='swing')fightPose(j,i%3===2?kick:punch,(now-BEHIND-q.at)/1000*.6)
  else if(q.st==='aim')raiseArms(actor,false)
  else if(q.st==='lift'||q.st==='work')knees(j,1)
  else if(q.st==='carry')for(let k=0;k<2;k++){j.arms[k].rotation.set(1.2,0,k?-.1:.1);j.forearms[k].rotation.x=.25}
  else if(q.st==='back'||fighter&&q.st==='stand')fightPose(j,guarding,0)
  if(j.head)setHead(j.head,q.st==='look'||q.st==='search'?Math.sin(time*1.7+i)*.7:0,0)
}
// The height for a figure at q whose own was `was`: the server's word where they went in somebody's steps, else the ground.
export function height(q,was){
  const near=q.y==null?was:q.y-.09
  if(p.room!=='city')return near??0
  const y=floor(q.x,q.z,near==null?undefined:near+.1)
  return q.y==null?y:q.st==='air'?Math.max(y,near):Math.abs(y-near)<.55?y:near // on a roof or a step the page's floor does not know
}

// Whether something of the page's own stands there: the server knows the houses, only the pages know the fences and the stalls.
export function shut(x,z,y,l=nearby(G.walls,x,z,.5)){
  for(let i=0;i<l.length;i++){const b=l[i];if(b.h>y+.32&&inside(b,x,z,.32)&&roof(b,x,z)>y+.32)return true}
  const o=G.props;for(let i=0;i<o.length;i++){const b=o[i];if(b.h>y+.32&&inside(b,x,z,.32))return true} // parked cars, bins, posts
  return false
}
// ... and the ground there is no step up or down from here: not off the stairs, over the edge of a bridge.
const open=(x,z,y,l)=>!shut(x,z,y,l)&&Math.abs(floor(x,z,y+.1)-y)<.45

// ---- The companions.
function companion(who,id){
  const man=personOf(who),g=group(scene);g.name='Kaaslane '+man.name
  const actor=g.body=figure(g,man.look,man.profile),head={yaw:0,pitch:0},base=actor.scale.clone()
  g.tag=sign(g,man.name,0,2.45,0,.5+man.name.length*.13,.27,'#122c43','#ffd34d',true)
  const pose={position:g.position,userData:actor.userData}
  // Beside the track they walk in, as the server says (more.w), but never through anything: looked at a few times a second.
  const off={x:0,z:0,k:0,n:id}
  const c={id,who,g,st:'',draw(now,time,dt){
    const q=sample(id,now,dt),inCar=q?.more?.s,bus=q?.more?.b
    g.visible=!!q&&(q.more?.r||'city')===p.room&&!w.game?.practice?.()&&(Math.hypot(q.x-p.x,q.z-p.z)<FAR)
    if(G.filming)g.visible=false // B2013: a scene has its own figures
    if(!g.visible)return
    if(!inCar&&c.sat){actor.scale.copy(base);actor.position.set(0,0,0);g.rotation.set(0,q.a,0);c.sat=false}
    tagAt(g.tag,inCar?0:Math.hypot(q.x+off.x-camera.position.x,q.z+off.z-camera.position.z))
    if(inCar){
      const car=G.actors.get(inCar[0]===net.id?'me':inCar[0])
      g.visible=!!car;c.st='seat';c.sat=true
      if(car)sit(g,car,inCar[2],inCar[1],time)
      return
    }
    c.st=q.st
    if(bus){
      const v=town.transit.ride(bus),room=v&&cabin(v.body)
      g.visible=!!v
      if(room){const i=id-FIRST,o=v.r.special?clamp(room,i%2?-.8:.8,22.4+i%2*.4):clamp(room,i%2?.15:-.15,(i%2?-1:1)*(1.3+i*.6)),s=toWorld(room,v.boxes,o.x,o.z);g.position.set(s.x,s.y,s.z);g.rotation.y=s.a+(i%2?.5:-.6)}
      else if(v){g.position.set(v.x,v.y+(v.k.floor??.35),v.z);g.rotation.y=v.a}
      actor.userData.gait=undefined;stepNpc(pose,time,id);return
    }
    const side=q.more?.w,y=c.y??q.y??0
    if(off.n++%5===0){off.k=0;if(side){const l=nearby(G.walls,q.x,q.z,3.5);for(let k=1;k<=4&&open(q.x+side[0]*k/4,q.z+side[1]*k/4,y,l);k++)off.k=k/4}}
    const f=1-Math.exp(-(off.k===1?4:14)*dt);off.x+=((side?side[0]*off.k:0)-off.x)*f;off.z+=((side?side[1]*off.k:0)-off.z)*f
    q.x+=off.x;q.z+=off.z
    g.position.set(q.x,height(q,c.y),q.z);c.y=g.position.y;g.rotation.y=q.a
    stepNpc(pose,time,id);posed(actor,q,time,now,id,false)
    // Looks at the player while standing about.
    const h=actor.userData.joints.head
    if(h){
      const dx=p.x-q.x,dz=p.z-q.z,cs=Math.cos(q.a),sn=Math.sin(q.a)
      const to=q.st==='stand'?towards(dx*cs-dz*sn,p.y-g.position.y,-dx*sn-dz*cs,c.on):null
      c.on=!!to;turnHead(head,to,dt);setHead(h,head.yaw,head.pitch)
    }
  },clear(){dispose(g)}}
  return c
}
const known=id=>{for(const c of crew)if(c.id===id)return true;return false}
let last=0
// def: the mission that is on and I am in, or null.
export function drawCompanions(def,now,time){
  const dt=Math.min(.2,Math.max(0,time-last));last=time
  if(!def){if(crew.length||feeds.size)forget();return}
  const cast=bandOf(def)
  for(let i=crew.length-1;i>=0;i--){const c=crew[i];if(!feeds.has(c.id)||cast[c.id-FIRST]!==c.who){c.clear();crew.splice(i,1)}}
  // One new figure a picture: a new look takes some milliseconds.
  for(let i=0,made=false;i<cast.length&&!made;i++)if(feeds.has(FIRST+i)&&!known(FIRST+i)){crew.push(companion(cast[i],FIRST+i));made=true}
  for(let i=0;i<crew.length;i++)crew[i].draw(now,time,dt)
}
export const bodyOf=id=>crew.find(c=>(c.id===id||c.who===id)&&c.g.visible)?.g
export const nameOf=(def,id)=>personOf(bandOf(def)[id-FIRST])?.name||'Kaaslane'
// Who says the words of an opponent: mission-art.js tells.
export const speakers=fn=>{speaks=fn}
// B2014: and whose figure among them is this character of the mission.
let called=()=>null
export const named=fn=>{called=fn},figureOf=who=>called(who)
// A line over the head; inside a car, where no bubble is drawn, at the edge of the screen.
// busy (B2352): somebody of the story is speaking: a companion's own word stands over their head and is not heard over it.
export function say(def,[id,text],busy=false){
  const c=crew.find(c=>c.id===id),o=c?.g||speaks(id)
  if(!o||!o.visible){if(c&&!busy)toast(personOf(c.who).name+': '+text);return}
  if(p.ride||p.seat||p.bus){if(c&&!busy)toast(personOf(c.who).name+': '+text);return}
  if(Math.hypot(o.position.x-p.x,o.position.z-p.z)<45)bubble(o,text,Math.min(5,1.6+text.length*.06),o,!busy)
}
export const companions=()=>crew.map(c=>({id:c.id,who:c.who,st:c.st,x:c.g.position.x,y:c.g.position.y,z:c.g.position.z,seen:c.g.visible}))

// ---- Opponents' dress, by name (a part's `dress`): on top of the plain figure.
export const dresses={
  suvi:{fit:[1,3,2,4,1,3],hat(j,at){cyl(j,0xe2c069,at.x,at.y-.08,at.z,.66,.05,.66);cyl(j,0xd2ae55,at.x,at.y+.02,at.z,.44,.18,.44)},tag:['#3b2f12','#ffeebb']},
  valvur:{fit:[6,3,1,2,2,2],gear:3,tag:['#12203b','#cfe0ff']},
  naaber:{fit:[2,4,1,2,2,2],fits:[[2,4,1,2,2,2],[7,1,1,3,2,2],[4,6,2,2,1,2],[1,8,1,5,2,2],[8,3,1,2,0,2],[5,9,2,1,2,2]],tag:['#2b3a22','#eaffd9']}, // B2014
  tuhin:{fit:[6,2,1,5,0,2],gear:3,tag:['#241414','#ffd0c0']}
}
// person: a character's own looks instead (B2014).
export function rival(name,i,{gun,dress='suvi',person=null}={}){
  const look=dresses[dress]||dresses.suvi,g=group(outside);g.name=name
  const actor=person?figure(g,person.look?.index??person.look??0,person.look?.profile??person.profile):figure(g,i%4,{model:i%2,hair:0,hairColor:1,skin:i%4,gear:look.gear||0,fit:look.fits?.[i%look.fits.length]||look.fit,bag:3,jewel:0})
  if(!person)look.hat?.(headOf(actor),crownOf(actor))
  if(gun)holdGun(actor,0)
  return {g,actor,pose:{position:g.position,userData:actor.userData},tag:sign(g,name,0,2.5,0,1.2,.26,...look.tag,true)}
}
export const near=(q,far=FAR)=>distance(q)<far
