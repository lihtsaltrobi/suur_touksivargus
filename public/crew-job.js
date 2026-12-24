// B1740: the gang's job "Kast tagasi" on the page (rules: crew-job-rules.js, judged by server/crew-job.mjs): the way to the
// crate, the guards who pace round it, their shots, the crate on somebody's back and the line about it over the small map.
// Only the gang sees any of this. Like the masked gang (mob.js) each guard takes blows, shots, cars and blasts as a passer-by
// does (local-npcs.js) and the page only asks the server.
import {group,box,orb,sign,figure,dispose} from './art.js'
import {holdGun} from './guns.js'
import {shotLine} from './shot-line.js'
import {stepNpc} from './npc-motion.js'
import {locals} from './local-npcs.js'
import {crate} from './vehicles-art.js'
import {toast,mapMarks} from './hud.js'
import {damage} from './wounds.js'
import {shielded} from './takecover-rules.js'
import {fall as goDown} from './falls.js'
import {J,spots,at,standing,phase,names,rivals,words} from './crew-job-rules.js'
import {hideoutBy} from './crew-rules.js'
import {view,heard,send} from './crew.js'
import * as sound from './sound.js'
import {G,p,w,net,outside,cover,distance,floor,down,ask,onPrompt,onFrame,onSetup,onUi,testApi} from './game.js'

let cast=[],box_=null,id=0,bar=null,last='',calm=0
const said=[],say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}
const run=()=>view?.job||null,running=()=>run()&&!run().result
const pin={x:0,z:0,color:0xc97f3f,icon:'▣',label:'Jõugu kast'}
const goal=(x,z,label)=>{if(!w.game)w.destination={x,z,label}}

function guard(j,i){
  const o=at(j,i,net.now()),g=group(outside,o.x,0,o.z);g.name=names[i%names.length]
  const actor=figure(g,i%4,{model:i%2,hair:0,hairColor:1,skin:i%4,gear:0,fit:[2,5,1,2,2,2],bag:3,jewel:0}),head=actor.userData.joints.body
  // A cabbage leaf hat: the Kapsaste kamp takes its name seriously.
  orb(head,0x7fb24a,0,2.02,0,.62,.4,.62);orb(head,0x9ccc62,0,2.14,0,.42,.3,.42)
  for(let k=0;k<5;k++){const a=k*Math.PI*.4,l=box(head,0x6a9c3b,Math.sin(a)*.3,1.93,Math.cos(a)*.3,.26,.05,.2);l.rotation.y=a}
  holdGun(actor,0)
  const c={i,g,actor,tag:sign(g,g.name,0,2.55,0,1.1,.26,'#2f4a1e','#eef6dc',true),down:false,seen:false}
  c.local={actor:g,name:g.name,lawful:true,hit:kind=>{
    if(!running())return
    if(p.chill){if(performance.now()-calm>4000){calm=performance.now();say(words.calm)}return}
    send({hit:{i:c.i,k:kind}})
  }}
  locals.add(c.local);return c
}
function clear(){
  for(const c of cast){locals.delete(c.local);dispose(c.g)}
  cast=[];if(box_){dispose(box_);box_=null}
  const i=mapMarks.indexOf(pin);if(i>=0)mapMarks.splice(i,1)
}
function got(m){
  if(m.jobError)say(typeof words[m.jobError]==='function'?words.wait(view?.jobWait||0):words[m.jobError]||words.home)
  if(m.shot)return shoot(m.shot)
  const j=run()
  if(!j){if(cast.length||box_)clear();id=0;last='';return}
  if(j.id!==id){
    clear();id=j.id;last=''
    if(!j.result){say(words.start(j.hp.length));goal(spots[j.spot].x,spots[j.spot].z,'Jõugu kast · '+spots[j.spot].name)}
  }
  const now=phase(j),key=now+j.by
  if(key===last)return
  const before=last;last=key
  if(now==='crate'){if(before.startsWith('carry'))say(words.drop);else if(before)say(words.crate);goal(j.crate.x,j.crate.z,'Jõugu kast')}
  if(now==='carry'){
    const h=hideoutBy(view.hideout);say(j.by===net.id?words.mine:words.other(w.name(j.by)));sound.blip()
    if(h)goal(h.x,h.z,'Peidik · '+h.name)
  }
  if(now==='over'){
    if(before){
      say(j.result==='won'?words.won+(j.paid?' Igaühele €'+j.paid+(j.till?', kassasse €'+j.till:''):''):words[j.result])
      if(j.result==='won')sound.ping()
    }
    if(w.destination&&/^(Jõugu kast|Peidik)/.test(w.destination.label||''))w.destination=null
    clear()
  }
}
function shoot(o){
  const c=cast[o.i],j=run()
  if(!j||p.room!=='city')return
  const from=c?.g.position||{...at(j,o.i,net.now()),y:p.y},q=o.to===net.id?p:w.others.find(q=>q.id===o.to)
  if(!q||distance(from)>300)return
  shotLine(outside,{x:from.x,y:from.y+1.4,z:from.z},{x:q.x,y:(q.y||0)+1.1,z:q.z},90);sound.shot(distance(from))
  if(q===p&&!p.chill&&!cover.on&&!w.game&&!shielded(p.hide,p,from))damage(o.dmg,null,rivals)
}
function draw(){
  const j=run()
  if(!j||j.result||p.room!=='city'||w.game){if(cast.length||box_)clear();return}
  const now=net.now(),time=performance.now()/1000,s=spots[j.spot],near=distance(s)<220
  if(near&&!cast.length)cast=j.hp.map((_,i)=>guard(j,i))
  for(const c of cast){
    c.g.visible=near
    if(!near)continue
    const up=j.hp[c.i]>0
    if(up||!c.seen){const o=at(j,c.i,now);c.g.position.set(o.x,floor(o.x,o.z),o.z);c.g.rotation.y=o.a}
    if(up){c.seen=true;stepNpc({position:c.g.position,userData:c.actor.userData},time,c.i)}
    else if(!c.down){c.down=c.local.down=true;c.tag.visible=false;goDown(c.g,c.actor,{how:'shot',since:c.seen?net.now():0,seed:j.start+c.i*7919});c.seen=true}
  }
  if(!box_){box_=group(outside);crate(box_).scale.setScalar(.45)}
  const a=j.by?G.actors.get(j.by===net.id?'me':j.by):null
  if(a){
    // On the back, on the roof of a car or behind the rider.
    const q=j.by===net.id?p:w.others.find(q=>q.id===j.by),up=q?.ride?1.45:.72,back=q?.ride?0:.5
    box_.position.set(a.position.x+Math.sin(a.rotation.y)*back,a.position.y+up,a.position.z+Math.cos(a.rotation.y)*back);box_.rotation.y=a.rotation.y;box_.visible=true
  }else{
    box_.visible=distance(j.crate)<220
    if(box_.visible)box_.position.set(j.crate.x,floor(j.crate.x,j.crate.z),j.crate.z)
  }
  Object.assign(pin,{x:j.crate.x,z:j.crate.z});if(!mapMarks.includes(pin))mapMarks.push(pin)
}
function hud(){
  if(!bar)return
  const j=run(),on=running()&&!w.game;bar.hidden=!on
  if(!on)return
  const left=Math.max(0,Math.ceil((j.end-net.now())/1000)),n=standing(j),k=phase(j)
  const text=(k==='guards'?words.guards+' · püsti '+n+'/'+j.hp.length:k==='crate'?words.crate:j.by===net.id?words.carry:words.other(w.name(j.by)))+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
  if(bar.textContent!==text)bar.textContent=text
}
onSetup(()=>{
  bar=document.createElement('div');bar.id='crewJobBar';bar.hidden=true;bar.lang='et'
  document.getElementById('tasks').append(bar);heard.push(got)
})
onFrame(485.2,()=>draw())
onUi(461.5,()=>hud())
// Before the bags of dead players (75.7): the crate is what the player came for.
onPrompt(75.6,()=>{
  const j=run()
  if(!j||j.result||phase(j)!=='crate'||w.game||p.room!=='city'||p.ride||p.seat||p.bus||p.carry||p.swimming||G.heli||G.boat||down()||distance(j.crate)>J.lift)return false
  return ask('E',words.lift,()=>{net.send({pos:p,crew:{job:'lift'}})})
})
testApi({crewJob:{get state(){return run()},said:()=>[...said],bar:()=>bar.hidden?'':bar.textContent,cast:()=>cast.map(c=>({i:c.i,x:c.g.position.x,z:c.g.position.z,down:c.down})),hit:(i,k)=>send({hit:{i,k}}),crate:()=>box_&&{x:box_.position.x,y:box_.position.y,z:box_.position.z,visible:box_.visible}}})
