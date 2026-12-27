// B1908 (Andres #22816): the morning ring in front of the office in play. Who stands where and who says what comes from
// the shared clock and the server's list of the players' own standups (standup-rules.js); here the eight are built, one a
// frame, when the player is near and the time has come, posed, given their words (chats-bubble.js, voiced where there is a
// clip) and taken away again. The cups are one draw, the umbrellas of a wet morning another. E in the ring opens the
// player's own standup. Away from the hour and the place it costs two comparisons a frame.
import {T,group,pedestrian,dispose,cyl,bakedGeometry,painted,hinge} from './art.js'
import {stand as bystander} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {poseNpc,stepNpc,holdArm,holdFore} from './npc-motion.js'
import {animal} from './animals.js'
import {umbrellaGeo} from './weather-npc.js'
import {live as sky} from './weather-npc-rules.js'
import {say as mouth,express} from './face-art.js'
import {bubble,clearBubbles} from './chats-bubble.js'
import {headingTo} from './facing.js'
import {releaseMouse} from './input.js'
import {toast} from './hud.js'
import {earned} from './earn.js'
import * as sound from './sound.js'
import {upstairs} from './office-rules.js'
import {done} from './standup-own.js'
import {people,mute} from './standup-lines.js'
import {moment,plan,crew,stand,lineAt,told,skyOf,idle,talkingFor,dogAt,choices,questions,centre,reach,guestSpots,setting,over,oneLeg,length} from './standup-rules.js'
import {G,onSetup,onFrame,onPrompt,testApi,ask,p,w,net,ui,outside,floor,down,afar,seldom} from './game.js'

const near=60,gone=75,heard=22
// Their clothes (appearance.js): fit = top, its colour, bottom, its colour, shoes, their colour.
const wears=(model,skin,hair,hairColor,gear,fit,more)=>({model,skin,hair,hairColor,gear,fit,bag:3,jewel:0,...more})
const looks={
  T:wears(1,0,3,2,4,[5,6,3,2,1,2],{jewel:3}),P:wears(0,1,0,3,0,[4,4,1,7,1,10],{tall:7}),L:wears(0,0,5,0,4,[0,8,0,1,0,4],{mass:10}),
  V:wears(0,2,0,6,0,[7,3,1,5,1,2]),K:wears(1,1,2,5,0,[1,11,0,1,0,6],{jewel:1}),A:wears(0,0,4,1,1,[0,2,2,8,4,10],{tall:8,mass:12}),
  J:wears(0,0,0,4,3,[1,3,0,1,0,11],{tall:3,mass:4}),H:wears(1,0,4,3,0,[7,9,0,1,0,4])}
const lines={T:['Ära sega, ma täidan tabelit.'],P:['Kohe. Peaaegu.'],L:['Kas sa Vollit nägid?'],V:['…'],K:['Mis nupp see sul on?'],A:['Server töötab.'],J:['Ma olen siin alles uus.'],H:['Ma ei jää hiljaks. Teie tulete vara.']}
const wet=['T','K','A','H'],tints={T:0xb3262e,K:0xe2b227,A:0x1d1f26,H:0x23355e}
let shift=0,guests=[],guestDay=-1,made=null,script=null,scriptKey='',said='',held=null,moving=null,asked=-Infinity,nodding=-Infinity
const stats={ms:0,frames:0}
const time=()=>held??moment(net.now()+shift,net.epoch)

// ---- What stands there.
const v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),one=new T.Vector3(1,1,1),M=new T.Matrix4(),none=new T.Matrix4().makeScale(0,0,0),tint=new T.Color()
let cupGeo=null
const cup=()=>{if(!cupGeo){const g=new T.Group();cyl(g,0xffffff,0,0,0,.1,.15,.1);cyl(g,0x8a5a34,0,-.005,0,.106,.065,.106);cyl(g,0xf4efe6,0,.08,0,.112,.02,.112);cupGeo=bakedGeometry([g])}return cupGeo}
function many(g,geo,n){
  const m=new T.InstancedMesh(geo,painted,n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
  for(let i=0;i<n;i++){m.setMatrixAt(i,none);m.setColorAt(i,tint.set(0xffffff))}
  g.add(m);return m
}
function open(){
  const g=group(outside);g.name='Püstijala-koosolek'
  made={g,crew:[],cups:many(g,cup(),crew.length),umbrellas:null,dog:null}
}
function person(c){
  const actor=bystander(pedestrian(made.g,0,looks[c.who],true));actor.visible=false
  folk(actor,{name:people[c.who].name,lines:lines[c.who]})
  made.crew.push({c,actor})
}
function close(){
  if(!made)return
  clearBubbles(ring);made.cups.dispose();made.umbrellas?.dispose() // the shapes are shared and stay
  made.cups.removeFromParent();made.umbrellas?.removeFromParent()
  dispose(made.g);made=null;said=''
}
const ring={} // the one bubble of the ring belongs to this

// ---- How they stand. Right hand: the cup. Left: the talk, the watch or the umbrella.
const mix=(a,b,u)=>a+(b-a)*u
function pose(k,at,t,l,bored,kind,umbrella){
  const {c,actor}=k,j=actor.userData.joints
  if(at.walks)stepNpc(actor,t);else poseNpc(j,0,0,t)
  const o=idle(c.i,t,bored),speaks=l?.who===c.who,up=speaks||at.walks?0:o.sip,[left,right]=j.arms
  if(at.runs){k.cup=false;return}
  k.cup=true
  right.rotation.set(mix(.5,1.02,up),.3*up,-mix(.12,.34,up));j.forearms[1].rotation.set(mix(1.05,1.6,up),0,0);k.tip=.9*up
  if(umbrella){left.rotation.set(holdArm,0,-.05);j.forearms[0].rotation.set(holdFore,0,0)}
  if(at.walks)return
  if(speaks){
    const wave=Math.sin((t+c.i)*3.1)
    // Valdur, whose sound is off, talks with his whole arm.
    if(!umbrella){const much=l.text===mute?1.7:1;left.rotation.x=(-.34-.12*wave)*much;j.forearms[0].rotation.x=1.05+.25*wave*much}
    j.body.rotation.y+=.06*wave;return
  }
  j.body.rotation.z+=.035*o.sway;j.body.rotation.y+=.05*o.sway
  for(const i of [0,1]){const lift=Math.max(0,(i?1:-1)*o.sway);j.legs[i].rotation.x+=.16*lift;j.shins[i].rotation.x-=.3*lift}
  if(o.watch>0&&!umbrella){left.rotation.set(.75*o.watch,0,mix(-.13,.5,o.watch));j.forearms[0].rotation.set(1.5*o.watch,0,0);j.body.rotation.x-=.1*o.watch}
  if(script.n===oneLeg&&kind==='leg'){j.legs[1].rotation.x=.95;j.shins[1].rotation.x=-1.5;j.body.rotation.z+=.05*Math.sin(t*2.3+c.i*2)}
}
// Turned to the middle, and a little to whoever speaks.
function facing(k,at,who){
  if(at.walks||!who)return at.a
  const from=k.actor.position,to=headingTo(from,who),d=Math.atan2(Math.sin(to-at.a),Math.cos(to-at.a))
  return at.a+Math.max(-.6,Math.min(.6,d*.6))
}
const playerOf=id=>G.actors.get(id===net.id?'me':id)
const actorOf=who=>who[0]==='g'?playerOf(guests[+who[1]]?.id):made.crew.find(k=>k.c.who===who)?.actor
function hands(mesh,i,k,side,upright,tip,color){
  const f=k.actor.userData.joints.forearms[side];f.updateWorldMatrix(true,false)
  v.set(0,-.38,-.06).applyMatrix4(f.matrixWorld).sub(made.g.position)
  mesh.setMatrixAt(i,M.compose(v,q.setFromEuler(e.set(tip,k.actor.rotation.y,0)),one));if(color!==undefined)mesh.setColorAt(i,tint.set(color))
}

// ---- One frame.
function draw(day,t,d){
  const key=day+':'+guests.length;if(key!==scriptKey){script=plan(day,guests);scriptKey=key}
  if(t>over(script))return close()
  if(!made)open()
  if(made.crew.length<crew.length)person(crew[made.crew.length])
  const now=net.now()/1000,sees=skyOf(sky.mood),raw=lineAt(script,t),l=raw&&told(raw,day,sees),talked=talkingFor(script,t),tail=script.lines.at(-1)
  const speaker=l&&actorOf(l.who),leg=t<tail.at&&script.lines[0].at<t&&!script.lines.some(q=>q.who==='T'&&!q.last&&q.at<t&&q.unit===script.units-1)?'leg':''
  const wetNow=sees&&wet
  if(wetNow&&!made.umbrellas)made.umbrellas=many(made.g,umbrellaGeo(0xffffff,false),wet.length)
  for(const k of made.crew){
    const at=stand(k.c,t,script),i=k.c.i,m=wetNow?wetNow.indexOf(k.c.who):-1
    k.actor.visible=!!at
    if(!at||isDown(k.actor)){made.cups.setMatrixAt(i,none);if(made.umbrellas&&wet.includes(k.c.who))made.umbrellas.setMatrixAt(wet.indexOf(k.c.who),none);continue}
    k.actor.position.set(at.x,floor(at.x,at.z),at.z)
    k.actor.rotation.y=facing(k,at,speaker&&speaker!==k.actor?speaker.position:null)
    pose(k,at,now,l,talked,leg,m>=0&&!at.runs)
    if(k.cup)hands(made.cups,i,k,1,true,k.tip);else made.cups.setMatrixAt(i,none)
    if(made.umbrellas&&wet.includes(k.c.who)){const n=wet.indexOf(k.c.who);m>=0&&!at.runs?hands(made.umbrellas,n,k,0,true,0,tints[k.c.who]):made.umbrellas.setMatrixAt(n,none)}
  }
  made.cups.instanceMatrix.needsUpdate=true
  if(made.umbrellas){made.umbrellas.visible=!!wetNow;made.umbrellas.instanceMatrix.needsUpdate=true;if(made.umbrellas.instanceColor)made.umbrellas.instanceColor.needsUpdate=true}
  dog(sees?null:dogAt(script,t))
  if(l&&d<heard)speakUp(l,day,t,speaker)
}
function dog(at){
  if(!at){if(made.dog)made.dog.visible=false;return}
  made.dog??=animal(made.g,'dog',5);const o=made.dog
  if(!o.visible){o.visible=true;o.userData.woof=false}
  o.position.set(at.x,0,at.z);o.rotation.y=at.a;const u=o.userData;u.ground=floor(at.x,at.z)
  if(at.sits){u.sit?.();if(!u.woof){u.woof=true;sound.bark(false,Math.hypot(at.x-p.x,at.z-p.z),at)}}else u.animate(at.m*6)
}
function speakUp(l,day,t,actor){
  const id=day+':'+l.at.toFixed(2)
  if(said===id)return
  if(!actor?.visible||isDown(actor)){if(l.at+l.long-t<.4)said=id;return} // it may still be on its way
  said=id
  if(l.long-(t-l.at)<.8)return
  bubble(actor,l.text,l.long-(t-l.at)+.05,ring,l.text!==mute&&!l.who.startsWith('g'))
  mouth(actor,l.long-(t-l.at)-.3)
  if(l.pair===0&&l.kind==='bus')sound.horn(Math.hypot(actor.position.x-p.x,actor.position.z-p.z)+6)
  if(l.to!==undefined)for(const k of made.crew)express(k.actor,'happy')
}

// ---- The player in the ring.
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.carry&&!p.swimming&&!p.seat&&!down()&&!upstairs(p.y)&&!G.boat&&!G.heli
const mine=day=>guestDay===day&&guests.some(g=>g.id===net.id)
// B1972: Tabeli-Tiiu asks and the answers stand low, so that the ring is seen all the while.
function step(day){
  const parts=choices(done(),day),said=[]
  const part=i=>{releaseMouse();ui.choose(people.T.name+' · '+(i+1)+'/3',questions[i],parts[i].map(o=>[o.text,()=>{said.push(o.id);if(i<2)part(i+1);else send(said)}]),{who:actorOf('T')||centre})}
  part(0)
}
function nod(){sound.tick();nodding=performance.now();bowing()}
function send(say){
  if(!net.online)return toast('Levi pole')
  asked=performance.now();net.send({standup:{say}})
}
function receive(m){
  if(m.guests){guests=m.guests;guestDay=m.day;shift=m.shift||0;scriptKey=''}
  if(m.error)return toast(m.error)
  if(!m.did)return
  const i=guests.find(g=>g.id===net.id)?.seat
  if(i!==undefined&&free()&&Math.hypot(p.x-centre.x,p.z-centre.z)<reach+1)moving={i,until:performance.now()+1500}
  if(m.paid){earned(m.paid,'standup');toast('Ülemus nägi, et käisid koosolekul · +€'+m.paid)}
}
// A few steps to the free place, unless the player walks off.
function settle(dt){
  const to=guestSpots[moving.i],dx=to.x-p.x,dz=to.z-p.z,m=Math.hypot(dx,dz)
  if(m<.05||performance.now()>moving.until||!free()||p.moving){moving=null;return}
  const f=Math.min(1,2.4*dt/m);p.x+=dx*f;p.z+=dz*f;if(f===1)p.a=headingTo(p,centre)
}
onSetup(()=>{
  net.onStandup=receive;if(net.standup)receive(net.standup)
})
onFrame(342.3,dt=>{
  if(moving)settle(dt)
  const d=p.room==='city'&&!w.game?Math.hypot(p.x-centre.x,p.z-centre.z):Infinity
  if(d>(made?gone:near)){if(made)close();return moving?undefined:afar(d,gone)}
  const {day,t}=time()
  if(t<-setting-2||t>length+80)return made&&close()
  if(guestDay!==day&&guests.length){guests=[];scriptKey=''}
  const from=performance.now();draw(day,t,d);stats.ms+=performance.now()-from;stats.frames++
})
// The nod, on top of what sync.js (470) has the player's figure do.
const bowing=onFrame(477.2,()=>{
  const n=(performance.now()-nodding)/1000,me=n<1.2&&G.actors.get('me')?.body?.userData.joints
  if(me){me.body.rotation.x-=.17*Math.max(0,Math.sin(n*10.5));hinge(me.body)}
  else if(!(n<1.2))return seldom
})
// Before another player in the ring (rob.js, 196) and the seats and rides round about.
onPrompt(128,()=>{
  if(!made||!script||!free()||Math.hypot(p.x-centre.x,p.z-centre.z)>reach)return false
  const {day,t}=time()
  if(performance.now()-asked<1500)return true // the answer is on its way: E is nothing else meanwhile
  // Who has spoken nods along: a second E in the ring must not rob the one beside (rob.js).
  if(mine(day)&&t<script.end)return ask('E','Noogutad kaasa',nod)
  if(t<-6||t>=length||mine(day))return false
  return ask('E','Räägi koosolekul ka ise',()=>step(day))
})
testApi({standup:{stats,time,get script(){return script},get guests(){return guests},get said(){return said},
  get crew(){return made?made.crew.map(k=>({who:k.c.who,x:k.actor.position.x,z:k.actor.position.z,seen:k.actor.visible})):[]},
  get dog(){return made?.dog?.visible?{x:made.dog.position.x,z:made.dog.position.z}:null},
  // The ring at second t of morning n, held there; hold(null) lets the clock go. shift(day offset is kept): the server's.
  hold(t,day=time().day){held=t==null?null:{day,t}},shift:ms=>net.send({standup:{test:{shift:ms}}}),centre}})
