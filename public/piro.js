// B1580: students on Pirogovi plats in Tartu (piro-rules.js). The bust of Pirogov on its pedestal over three steps,
// the fountain and a few bushes; on the steps, round the fountain and in rings on the square the students with their
// bottles, as many as the city clock's weekday and hour call for. One talks every few seconds and at night they sing;
// now and then one falls over or is sick in a bush, and a passing patrol scatters them for a while (all from the
// server clock, so every browser sees the same). E: a word with the nearest and a beer bummed off them (a bottle in
// the hand, F sips it for a short sprint boost). Shots, blows, cars and blasts knock them down (local-npcs.js).
// The bubbles are voiced when the clip exists, silent otherwise. Local to each browser.
import {group,box,cyl,orb,sign,figure,dispose,hinge} from './art.js'
import {clearings} from './clearings.js'
import {locals} from './local-npcs.js'
import {folk} from './folk.js'
import {give as hand} from './snack.js'
import {bust,front,steps,pedestal,head,fountain,bushes,spots,students,bottles,lookOf,clock,crowd,night,lines,lineFor,
  speaker,song,patrol,where,reach,beer,back,built} from './piro-rules.js'
import * as sound from './sound.js'
import {fall as goDown,awayFrom} from './falls.js' // B1810
import {onPrompt,onFrame,testApi,ask,p,w,ui,net,outside,distance,floor,down,afar} from './game.js'
import {stepNpc,poseNpc} from './npc-motion.js'
import {releaseMouse} from './input.js'

clearings.push([bust.x,bust.z,8],[fountain.x,fountain.z,5]) // no street trees or scooters on the steps and the fountain

let place=null,crew=[],cops=[],forced=null,count=0,said='',turnSaid=-1,songSaid=-1,presses=0,last=null
const given=new Map()
// The square's stone: the steps, the pedestal and the bust; the fountain and the bushes.
function build(){
  place=group(outside);place.name='Pirogovi plats'
  const monument=group(place,0,0,0,front)
  for(const [half,h] of steps)box(monument,0x8d8a84,0,(h-.6)/2,0,half*2,h+.6,half*2)
  box(monument,0x6f6b66,0,(steps[2][1]+pedestal.top)/2,0,pedestal.half*2,pedestal.top-steps[2][1],pedestal.half*2)
  box(monument,0x5a5650,0,pedestal.top+.06,0,pedestal.half*2+.2,.12,pedestal.half*2+.2)
  box(monument,0x3d4a3a,0,2.2,-pedestal.half-.01,.8,.35,.02) // the plaque, to the square
  orb(monument,0x4d5a44,0,pedestal.top+.32,0,.9,.55,.6) // bronze shoulders
  orb(monument,0x56634c,0,head,0,.42,.52,.46)
  const f=group(place,fountain.x-bust.x,0,fountain.z-bust.z)
  cyl(f,0x9a968f,0,fountain.rim/2-.2,0,fountain.r*2,fountain.rim+.4,fountain.r*2)
  cyl(f,0x5d8fb0,0,fountain.rim-.06,0,fountain.r*2-.36,.04,fountain.r*2-.36)
  cyl(f,0x8d8a84,0,.8,0,.3,1.6,.3)
  cyl(f,0x9fcbe6,0,1.75,0,.12,.5,.12)
  f.userData.jet=orb(f,0xcfe8f6,0,2.05,0,.5,.3,.5)
  place.userData.fountain=f
  place.userData.bushes=bushes.map(b=>{const o=group(place,b.x-bust.x,0,b.z-bust.z);orb(o,0x2f5a2c,0,.6,0,2.2,1.4,1.9);orb(o,0x3b6b34,.4,1,.3,1.2,.9,1.1);return o})
  crew=students.map((s,i)=>{
    const g=group(outside);g.name=s.name
    const body=figure(g,s.seed%4,lookOf(s))
    const b=bottles[s.bottle],bottle=group(body.userData.joints.forearms[0],0,-.4,-.07)
    cyl(bottle,b.glass,0,.02,0,.075,.2,.075);cyl(bottle,b.glass,0,.16,0,.035,.1,.035);cyl(bottle,b.label,0,.0,0,.08,.08,.08)
    const c={i,s,g,body,bottle,bubble:null,until:0,local:null,fell:0}
    c.local={actor:g,name:s.name,hit:(kind,from)=>knock(c,kind,from)}
    locals.add(c.local)
    return c
  })
  cops=[0,1].map(k=>{const g=group(outside);g.name='Politseinik';const body=figure(g,3);folk(g,{name:'Politseinik',model:body,lines:['Õhtust. Käitume viisakalt.']});return {g,body}}) // B1920: folk
}
function talkOver(c,text,y){
  if(c.bubble)dispose(c.bubble)
  const flat=c.pose==='down'||c.local.down
  // The size of the street people's bubbles (valka.js, chats.js): at most 3.4 m wide, .38 high.
  c.bubble=sign(c.g,text,0,flat?1:y,0,Math.min(3.4,.17*text.length+.6),.38,c.s.woman?'#fff4f8':'#f4f8ff','#1d2233',true)
  c.until=net.now()+4200
  if(text.length>8)said=text
}
function hush(c){if(c.bubble){dispose(c.bubble);c.bubble=null}}
// Poses on top of the figure's idle.
function pose(c,st,t){
  const u=c.body.userData,{body:b,arms,forearms,legs,shins}=u.joints
  c.body.position.y=0;b.rotation.set(0,0,0)
  if(st.pose==='walk'||st.pose==='run'){stepNpc({position:c.g.position,userData:u},t);return}
  u.animate(t,false)
  const sip=Math.max(0,Math.sin(t*.7+c.i*1.7))**8 // the bottle to the mouth now and then
  if(st.pose==='sit'){
    c.body.position.y=-.4
    b.rotation.x=.08+.04*Math.sin(t*.5+c.i);b.rotation.y=.18*Math.sin(t*.23+c.i)
    legs.forEach((l,k)=>{l.rotation.x=1.45;l.rotation.z=(k?1:-1)*.15;shins[k].rotation.x=-1.4+.1*Math.sin(t+c.i+k)})
    arms[1].rotation.set(.75,0,.12);forearms[1].rotation.x=.9
  }else if(st.pose==='stand'){
    b.rotation.z=.05*Math.sin(t*.6+c.i) // a sway
  }else if(st.pose==='stagger'){
    b.rotation.z=.35*Math.sin(t*5);b.rotation.x=.2
    arms.forEach((a,k)=>{a.rotation.z=(k?1:-1)*1.1;forearms[k].rotation.x=.3})
    return
  }else if(st.pose==='sick'){
    b.rotation.x=-1.05;hinge(b);c.body.position.y=-.05 // B1830: bent forward, knees too
    legs.forEach(l=>{l.rotation.x=.25});shins.forEach(s=>{s.rotation.x=-.35})
    arms.forEach((a,k)=>{a.rotation.set(.9,0,(k?1:-1)*.2);forearms[k].rotation.x=.4})
    return
  }
  arms[0].rotation.set(.5+1.9*sip,0,-.15-.2*sip);forearms[0].rotation.x=.9+.9*sip
}
// Down, away from the hit (falls.js, B1810); whoever is nearest cries out.
function knock(c,kind,from){
  if(c.local.down)return
  c.local.down=true;c.fell=net.now()
  if(c.pose!=='down'){ // not one who lies there already
    // Whoever sits goes forward off the steps or the rim, all the way down to the ground.
    const q=c.g.position,a=c.g.rotation.y,sx=-Math.sin(a),sz=-Math.cos(a)
    const d=c.pose!=='sit'?0:distance(q,bust)<6?Math.max(.75,steps[0][0]+.9-(q.x-bust.x)*sx-(q.z-bust.z)*sz):.75,x=q.x+sx*d,z=q.z+sz*d
    q.y+=c.body.position.y;c.body.position.y=0
    goDown(c.g,c.body,{how:kind,...d?{way:a,to:{x,y:floor(x,z),z}}:{way:awayFrom(from,q)}})
  }
  hush(c);sound.thud(2)
  const near=crew.filter(o=>o!==c&&o.g.visible&&!o.local.down).sort((a,b)=>distance(a.g.position,c.g.position)-distance(b.g.position,c.g.position))[0]
  if(near)talkOver(near,lineFor(lines.hurt,c.i,near.s.voice),2.15)
}
const lift=st=>st.pose==='sit'?1.9:2.35
onFrame(211,()=>{
  const d=distance(bust)
  if(p.room!=='city'||w.game||d>built){
    if(place){place.visible=false;for(const c of [...crew,...cops]){c.g.visible=false;if(c.bubble)hush(c)}}
    return afar(d,built)
  }
  if(!place)build()
  place.visible=true
  const now=net.now(),t=now/1000,{day,minutes}=forced??clock(now,net.epoch)
  count=crowd(day,minutes)
  place.position.set(bust.x,floor(bust.x,bust.z),bust.z)
  place.userData.fountain.position.y=floor(fountain.x,fountain.z)-place.position.y
  place.userData.fountain.userData.jet.scale.y=1+.15*Math.sin(t*6)
  for(const [k,o] of place.userData.bushes.entries())o.position.y=floor(bushes[k].x,bushes[k].z)-place.position.y
  // The patrol, while it crosses.
  const cop=forced?.calm?null:patrol(t,count)
  cops.forEach((o,k)=>{
    o.g.visible=!!cop?.here
    if(!cop?.here)return
    const x=cop.x+(k?1.1:-.4),z=cop.z+(k?.6:-.3)
    o.g.position.set(x,floor(x,z),z);o.g.rotation.y=front+Math.PI // they walk up the square towards the bust
    stepNpc({position:o.g.position,userData:o.body.userData},t)
  })
  for(const c of crew){
    const on=c.i<count
    if(!on&&!c.local.down){c.g.visible=false;hush(c);continue}
    if(c.local.down){
      if(back((now-c.fell)/1000,distance(c.g.position))){c.local.down=false;c.pose='';c.g.rotation.set(0,0,0);poseNpc(c.body.userData.joints,0,0,0)}
      else{c.g.visible=true;continue}
    }
    const st=forced?.calm?{...spots[c.i],pose:spots[c.i].pose}:where(c.i,t,count,minutes)
    c.g.visible=st.pose!=='gone'
    if(!c.g.visible){hush(c);continue}
    // On the steps from the monument's ground, on the rim from the fountain's, elsewhere from the ground there.
    const ground=st.pose!=='sit'?floor(st.x,st.z):st.h===fountain.rim?floor(fountain.x,fountain.z):place.position.y
    // B1810: the one who had too much sinks down by everybody's clock, lies there, and is on their feet again after it.
    if(st.pose==='down'){
      if(c.pose!=='down'){c.g.position.set(st.x,ground,st.z);c.g.rotation.set(0,st.a,0);goDown(c.g,c.body,{since:Math.floor(now-st.since*1000)})}
      c.pose='down';if(c.bubble&&now>c.until)hush(c)
      continue
    }
    if(c.pose==='down')poseNpc(c.body.userData.joints,0,0,0)
    c.g.position.set(st.x,ground+(st.h||0),st.z)
    c.g.rotation.set(0,st.a,0)
    pose(c,st,t)
    c.bottle.visible=st.pose!=='sick'
    c.pose=st.pose
    if(c.bubble&&now>c.until)hush(c)
  }
  if(ui.modal||down()||d>60)return
  // Who speaks: a song's lead and notes over the others; otherwise one line every few seconds, a cry when the patrol
  // comes, relief when they are back, and the faller's or the sick one's own words.
  const up=crew.filter(c=>c.i<count&&c.g.visible&&!c.local.down)
  const sing=song(t,count,minutes)
  if(sing&&sing.n!==songSaid){
    songSaid=sing.n
    const lead=crew[sing.lead]
    if(up.includes(lead))talkOver(lead,sing.line[1],lift(lead))
    for(const c of up.filter(c=>c!==lead).slice(0,sing.singers-1)){hush(c);c.bubble=sign(c.g,'♪ ♫ ♪',0,lift(c),0,1.1,.38,'#fffbe8','#5a4a10',true);c.until=now+4200}
    return
  }
  const turn=speaker(t,count)
  if(!turn||turn.n===turnSaid)return
  turnSaid=turn.n
  const c=crew[turn.who]
  if(!up.includes(c))return
  const lineOf=list=>lineFor(list,turn.n,c.s.voice)
  const text=cop&&cop.phase==='flee'?lineOf(lines.cops):cop&&cop.phase==='return'?lineOf(lines.after):
    c.pose==='down'||c.pose==='stagger'?lineOf(lines.fall):c.pose==='sick'?lineOf(lines.sick):
    night(minutes)||count>2?lineOf(lines.chatter):lineOf(lines.daytime)
  talkOver(c,text,lift(c))
})
function nearest(){
  let best=null,bd=reach
  for(const c of crew){
    if(!c.g.visible||c.local.down||!(c.pose==='sit'||c.pose==='stand'))continue
    const d=distance(c.g.position);if(d<bd){bd=d;best=c}
  }
  return best
}
function chat(c){
  releaseMouse();sound.blip()
  const s=c.s,text=lineFor(lines.talk,presses++,s.voice)
  last={who:s.name,said:text}
  ui.choose(s.name,s.name+': „'+text+'“',[['Saaks ühe õlle?',()=>bum(c)],['Terviseks!',()=>{}]],{who:c.g})
}
function bum(c){
  const s=c.s,now=net.now(),ok=beer(given.get(s.name),now)
  const text=lineFor(ok?lines.give:lines.refuse,presses++,s.voice)
  last={who:s.name,said:text,beer:ok}
  if(ok){given.set(s.name,now);hand('piro:'+s.bottle)}
  ui.choose(s.name,s.name+': „'+text+'“',[[ok?'Aitäh! (F – lonks)':'Olgu, olgu',()=>{}]],{who:c.g})
}
onPrompt(173.7,()=>{
  if(!place||!place.visible||p.room!=='city'||w.game||p.ride||p.carry)return false
  const c=nearest()
  return c?ask('E','Räägi: '+c.s.name+' ('+bottles[c.s.bottle].name+')',()=>chat(c)):false
})
testApi({piro:{bust,fountain,spots,
  // force(day, minutes, calm): a weekday (1 Monday … 7 Sunday) and city minutes for the students alone; calm keeps
  // them in their places (no patrol, falls or walks), for pictures. force(null) goes back to the clock.
  force(day,minutes,calm=false){forced=day==null?null:{day,minutes,calm};return forced},
  chat:i=>chat(crew[i]),bum:i=>bum(crew[i]),hit:(i,kind='shot')=>crew[i]?.local.hit(kind,p),
  get count(){return count},get said(){return said},get last(){return last},get built(){return !!place&&place.visible},
  get students(){return crew.filter(c=>c.g.visible).map(c=>({name:c.s.name,pose:c.pose,down:!!c.local.down,x:c.g.position.x,y:c.g.position.y,z:c.g.position.z}))},
  get cops(){return cops.filter(o=>o.g.visible).length}}})
