// B1800: "Hobusevaras", a silly job in the fields south of Tallinn (horse-thief-rules.js): Pajuvarre Vello pays for the neighbour's horse.
// One walks up to the paddock past the dog and the creaking gate, rides Kuldar away with the neighbour after one on his tractor, and explains to a
// patrol why a horse has no inspection. Each player has a Kuldar of their own (riding.js singles), so it works alone and beside others.
import {follow} from './mission-starts.js'
import {group,box,sign,figure,vehicle,dispose} from './art.js'
import {animal} from './animals.js'
import {patrolCar,flash,dress} from './patrol.js'
import {folk,isDown} from './folk.js'
import {faceToward,headingTo} from './facing.js'
import {toward} from './frame-rules.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {creak,neigh,snort} from './horse-sound.js'
import {releaseMouse} from './input.js'
import * as named from './name-store.js'
import * as tale from './tales.js'
import {taleOf} from './tale-rules.js'
import {track} from './job-registry.js'
import {addHerd,herds} from './herds.js'
import {gateOf} from './herd-rules.js'
import {off,riding,singles,onMount,sendHome} from './riding.js'
import {daylightAt} from './clock.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,net,stats,ui,outside,distance,floor,down,seldom,afar} from './game.js'
import * as R from './horse-thief-rules.js'

addHerd({...R.paddock,mission:true})
const gate=gateOf(R.paddock),near=320
const pin={x:R.client.x,z:R.client.z,color:0xffce36,icon:'🐴',label:'Vello · hobune'}
let state=R.fresh(),owner,run=R.newRun(),said=''
function load(){const name=p.name||'';if(owner===name&&!named.stale(R.store))return;owner=name;state=named.load(R.store,name,R.revive,R.fresh)}
const save=()=>named.save(R.store,owner,state)
const free=()=>p.room==='city'&&!w.game&&!p.seat&&!p.carry&&!down()&&!G.passenger
const day=()=>daylightAt(G.minutes??720)>.35
const id=()=>'kuldar-'+net.id
const mounted=()=>riding()?.id===id()
const show=(title,body,answers,how)=>{releaseMouse();said=body;return ui.choose(title,body,answers,how)}
// ---- Kuldar: in the paddock, or with Vello once the job is done.
const kuldar={id:'',coat:3,h:[0,0],x:0,z:0,a:0,does:'graze',label:R.horseName,offer:false}
singles.push(()=>{
  const at=state.own&&state.step==='idle'?R.yard:R.stall
  kuldar.id=id();kuldar.x=kuldar.h[0]=at.x;kuldar.z=kuldar.h[1]=at.z;kuldar.a=at.a;kuldar.does=(G.elapsed%23)<16?'graze':'stand'
  kuldar.offer=state.step==='go'?run.open:state.step==='ride'||state.own;return kuldar
})
// ---- The things of the place, built when one comes near.
let set=null
function bubble(o,text,y=2.35,color='#7a4b16'){if(o.bubble)dispose(o.bubble);o.bubble=text?sign(o,text,0,y,0,Math.min(4.4,.16*text.length+.5),.42,'#ffffff',color,true):null;o.until=G.elapsed+3.4}
function person(at,look,kit,name,lines){const o=figure(group(outside,at.x,floor(at.x,at.z),at.z,at.a),look,kit);const g=o.parent;g.man=folk(o,{name,role:true,lines});return g}
function build(){
  const place=(q,name)=>{const g=group(outside,q.x,floor(q.x,q.z),q.z,q.a);g.name=name;return g}
  const vello=person(R.client,2,{model:0,hair:1,hairColor:6,skin:0,gear:6,fit:[4,8,1,10,2,10],bag:3},'Vello');vello.name='Vello'
  // Vello's bench of hay by the road.
  const hay=place({x:R.client.x+2.2,z:R.client.z+1.6,a:.4},'Heinapall');box(hay,0xd9bd62,0,.4,0,1.6,.8,.9);for(const x of [-.4,.4])box(hay,0xb5974a,x,.4,0,.05,.82,.92)
  // The neighbour's cabin with a lamp in the window, and the dog's house.
  const cabin=place(R.cabin,'Heino suvila');box(cabin,0x9c4a35,0,1.2,0,4.2,2.4,3.2);for(const s of [-1,1])box(cabin,0x4a3b33,0,2.75,s*.85,4.7,.12,2.1).rotation.x=s*.52
  box(cabin,0xf0e6d2,-1.1,1,1.62,.9,1.9,.06);const lamp=box(cabin,0x2a3550,.9,1.35,1.62,1.1,.9,.06);for(const x of [.38,1.42])box(cabin,0xf0e6d2,x,1.35,1.64,.08,1,.06)
  const house=place(R.kennel,'Kuut');box(house,0xa9793f,0,.42,.9,.9,.8,1);for(const s of [-1,1])box(house,0x5b3f2a,s*.26,.98,.9,.7,.07,1.15).rotation.z=-s*.6
  const dog=place(R.kennel,R.dogName);dog.body=animal(dog,'dog',0)
  const leaf=place({x:gate.x,z:gate.z,a:0},'Värav'),bars=group(leaf);leaf.rotation.y=Math.atan2(-Math.sin(gate.a),Math.cos(gate.a))
  // The leaf hangs on its north post: a frame of two rails and a brace.
  leaf.position.set(gate.x,floor(gate.x,gate.z),gate.z);const L=2*R.paddock.r*Math.sin(Math.PI/18);bars.position.z=-L/2
  for(const y of [.45,.95])box(bars,0xb8864a,0,y,L/2,.06,.12,L);for(const z of [.05,L-.05])box(bars,0x8d7a62,0,.7,z,.08,.75,.08);box(bars,0xb8864a,0,.7,L/2,.05,.09,L*.98).rotation.x=-.24
  const tractor=place(R.shed,'Heino traktor');tractor.body=vehicle(tractor,'Tractor',0x2f6db3)
  const heino=figure(tractor,3,{model:0,hair:0,hairColor:6,skin:0,gear:1,fit:[7,6,1,5,4,10],bag:3});heino.position.set(0,.62,.55);heino.visible=false
  return {vello,hay,cabin,lamp,house,dog,leaf,bars,tractor,heino,car:null,cop:null,swing:0}
}
function drop(){if(!set)return;for(const o of [set.vello,set.hay,set.cabin,set.house,set.dog,set.leaf,set.tractor,set.car,set.cop,set.heino])if(o)dispose(o);set=null}
function police(on){
  if(on&&!set.car){
    set.car=patrolCar(outside);set.car.position.set(R.patrol.x,floor(R.patrol.x,R.patrol.z)+.08,R.patrol.z);set.car.rotation.y=R.patrol.a
    set.cop=person(R.officer,1,{model:0,hair:0,hairColor:0,skin:0,gear:0,fit:[5,3,1,3,1,2],bag:3},'Patrullpolitseinik');dress(set.cop.children[0],'POLITSEI')
  }else if(!on&&set.car){dispose(set.car);dispose(set.cop);set.car=set.cop=null}
}
const hold=(o,at)=>o.position.set(at.x,floor(at.x,at.z),at.z)
// Heino in the seat of his tractor, or on his own feet beside Vello at the end.
function seatHeino(){set.tractor.add(set.heino);set.heino.position.set(0,.62,.55);set.heino.rotation.y=0}
function back(){seatHeino();hold(set.tractor,R.shed);set.tractor.rotation.y=R.shed.a;set.heino.visible=false;set.v=0;set.close=0}
// ---- Vello.
function begin(){if(!R.next(state,'take'))return;run=R.newRun();save();tale.begin('hobusevaras');sound.ping();w.destination={x:R.paddock.x,z:R.paddock.z};if(set)back();toast('Kaardil: Heino koppel · mine vaikselt')}
function quit(){if(!R.next(state,'quit'))return;if(mounted())off();sendHome(id());run=R.newRun();save();tale.quit('hobusevaras');if(set)back();if(w.destination?.x===R.paddock.x)w.destination=null;toast('Hobune jäi Heinole · Vello ootab edasi')}
function talk(){
  load()
  if(state.step==='ride'&&mounted())return finish()
  if(state.step!=='idle')return show('Vello',R.words.way,[['Lähen',()=>{}],['Jätan pooleli',quit]])
  const answers=[['Teen ära · '+tale.offered('hobusevaras'),begin],['Miks?',()=>show('Vello',R.words.why,[['Hea küll, teen ära',begin],['Ei',()=>{}]])],['Hobuseid ma ei varasta',()=>{}]]
  show('Vello',(state.runs?R.words.again:R.words.offer)+(day()?'\n\n'+R.words.day:''),answers)
}
function finish(){
  const less=R.kept(run);R.next(state,'deliver');off();sendHome(id());save()
  const sum=tale.end('hobusevaras',taleOf('hobusevaras').least[1],'hobuvaras')
  if(w.destination?.x===R.client.x)w.destination=null
  // Heino comes too and gets down from his tractor.
  if(set){
    hold(set.tractor,{x:R.client.x-7,z:R.client.z+3.5});set.tractor.rotation.y=-.9;set.v=0;set.heino.visible=true
    outside.add(set.heino);hold(set.heino,{x:R.client.x-.4,z:R.client.z-1.7});faceToward(set.heino,p.x,p.z)
  }
  const [a,b,c]=R.words.end,from={voice:set?.vello}
  const paid=()=>{if(less)stats.money=Math.max(0,stats.money-less);neigh(0,true);toast('Hobusevargus lahendatud · Kuldar on nüüd sinu sõita');if(set)back()}
  show('Vello',a,[['Kuidas nii?',()=>show('Vello',b,[['…',()=>show('Vello ja Heino',c+(less?'\n\n'+R.words.feared:''),[['Head mängu'+(sum?' · €'+(sum-less):''),paid]],from)]],from)]],from)
}
// ---- The gate and the dog.
let opening=null
function openGate(way){if(run.open||opening)return;opening={way,at:G.elapsed,long:R.gateWays[way].time};creak(0);if(way==='fast')sound.clang(3)}
const solidOf=()=>{for(const h of herds())if(h.id===R.paddock.id)return h.shutter}
// ---- Every frame.
let looked=0
onFrame(491,dt=>{
  load()
  if(!mapMarks.includes(pin))mapMarks.push(pin)
  if(w.game||p.room!=='city'){if(set)drop();return seldom}
  const d=Math.min(distance(R.client),distance(R.paddock))
  if(d<near)set??=build();else if(d>near+60)drop()
  if(state.step==='ride'&&d>1500&&!mounted()){R.next(state,'lost');save();run=R.newRun()}
  if(!w.game&&state.step!=='idle'&&!G.objective)G.goal('hobusevaras',line())
  if(!set)return state.step==='idle'?afar(d,near):undefined
  dt=Math.min(dt,.1);const now=G.elapsed,man=set.vello
  if(now>looked){looked=now+1;for(const o of [man,set.cabin,set.house,set.dog,set.leaf,set.hay])o.position.y=floor(o.position.x,o.position.z)}
  if(distance(R.client)<9&&!isDown(man.children[0]))faceToward(man,p.x,p.z)
  for(const o of [set.dog,set.tractor,set.cop])if(o?.bubble&&now>o.until)bubble(o,'')
  // The gate swings into the paddock; shut, it holds a horse and a walker like the rest of the fence.
  if(opening){const u=Math.min(1,(now-opening.at)/opening.long);set.swing=u;if(u===1){run.open=true;run.noise=Math.min(1,run.noise+R.gateWays[opening.way].noise);opening=null}}
  else set.swing+=((run.open||state.own&&state.step==='idle'?1:0)-set.swing)*toward(3,dt)
  set.bars.rotation.y=set.swing*1.75
  const s=solidOf();if(s)s.h=set.swing>.6?-999:s.shut
  dogs(dt,now)
  if(set.scold&&!ui.modal){set.scold=false;back()}
  if(state.step==='ride')chase(dt,now);else{police(false)}
  const lit=run.awake||state.step==='ride';if(set.lit!==lit){set.lit=lit;set.lamp.material=set.lamp.material.clone();set.lamp.material.color.setHex(lit?0xffd98a:0x2a3550);set.lamp.material.emissive?.setHex(lit?0xc98a2a:0)}
})
function dogs(dt,now){
  const o=set.dog,d=distance(R.kennel);o.body.userData.animate?.(0)
  if(state.step!=='go')return
  const v=p.moving?(p.ride?Math.abs(p.speed||0)*1.4:G.sprint?6.5:3.2):0
  if(d<R.hears+10)faceToward(o,p.x,p.z)
  const woke=R.noise(run,dt,d,v,day())
  while(run.barks<R.barkAt.length&&run.noise>=R.barkAt[run.barks]){run.barks++;sound.bark(false,d,o.position);bubble(o,['Uh?','Auh?','AUH!'][run.barks-1],1.2)}
  if(run.barks&&run.noise<R.barkAt[run.barks-1]-.2)run.barks--
  if(woke&&!run.awake){run.awake=now;bubble(set.tractor,R.words.woke,3.4);toast('Heino ärkas · nüüd kiiresti')}
}
onMount.add(q=>{if(q===id()&&state.step==='go'){R.next(state,'mount');save();run.left=G.elapsed;run.stopped='';w.destination={x:R.client.x,z:R.client.z};if(set)back();set.shout=0;toast('Kuldar on su all · vii ta Vellole')}})
function chase(dt,now){
  const o=set.tractor,q=o.position,d=distance(q)
  police(true);flash(set.car,'Car',now);faceToward(set.cop,p.x,p.z)
  // Heino: some seconds to find his slippers, none when he was awake already.
  const due=run.left+(run.awake?1.5:R.rouse)
  if(!run.towed&&now>due){
    set.heino.visible=true
    if(!ui.modal){
      const turn=headingTo(q,p)-o.rotation.y,want=Math.min(R.tractorPace(d),d>2.5?99:0)*R.turnPace(d,turn);set.v=(set.v||0)+(want-(set.v||0))*toward(want<(set.v||0)?3:1.2,dt)
      const most=Math.min(1.1,Math.abs(set.v)/3.2)*dt;o.rotation.y+=Math.max(-most,Math.min(most,Math.atan2(Math.sin(turn),Math.cos(turn)))) // B2388: no turning on the spot
      q.x-=Math.sin(o.rotation.y)*set.v*dt;q.z-=Math.cos(o.rotation.y)*set.v*dt;q.y=floor(q.x,q.z)+.04
      if(now>(set.shout||0)){set.shout=now+7;bubble(o,'„'+R.words.shouts[Math.floor(now/7)%R.words.shouts.length]+'"',3.4);sound.horn(d,q)}
      set.close=d<R.catches.near?(set.close||0)+dt:0
      if(set.close>R.catches.time)return caught()
    }
  }
  if(!run.stopped&&mounted()){
    const to=distance(R.officer)
    if(to<R.halt&&!ui.modal){run.stopped='…';halted()}
    else if(R.passed(p.x,p.z)){run.stopped='läbi';sound.whistle(to);bubble(set.cop,R.words.halt,2.35,'#1851a9');toast('Politsei kirjutas üles: kuldne, neli jalga, numbrimärk puudub')}
  }
}
function caught(){
  R.next(state,'caught');if(mounted())off();sendHome(id());run=R.newRun();save();sound.bark(false,20)
  // B1983: he gets down and stands before the player as long as he speaks; hidden, he had only a card to say it with.
  const q=set.tractor.position,d=Math.hypot(q.x-p.x,q.z-p.z)||1,far=Math.max(4.5,d),x=d>.8?(q.x-p.x)/d:-Math.sin(p.a||0),z=d>.8?(q.z-p.z)/d:-Math.cos(p.a||0)
  set.v=set.close=0;set.scold=true;hold(set.tractor,{x:p.x+x*far,z:p.z+z*far})
  outside.add(set.heino);set.heino.visible=true;hold(set.heino,{x:p.x+x*1.9,z:p.z+z*1.9});faceToward(set.heino,p.x,p.z)
  show('Heino',R.words.caught,[['Proovin uuesti',()=>{w.destination={x:R.paddock.x,z:R.paddock.z}}],['Aitab hobustest',quit]],{who:()=>set?.heino,sudden:true})
}
function halted(){
  sound.whistle(distance(R.officer));const me=riding();if(me)me.s.speed=0;p.speed=0
  const pick=a=>()=>{
    run.stopped=a.id
    if(a.fine)stats.money=Math.max(0,stats.money-a.fine)
    if(a.breath&&riding())riding().s.stamina=Math.min(riding().s.stamina,a.breath)
    snort(0,true)
    // The tractor stays with the patrol, or comes on from some way behind.
    if(!a.tractor){run.towed=true;hold(set.tractor,{x:R.patrol.x+9,z:R.patrol.z-7});set.v=0;bubble(set.tractor,R.words.mine,3.4)}
    else if(distance(set.tractor.position)<45){const l=distance(R.paddock)||1;hold(set.tractor,{x:p.x+(R.paddock.x-p.x)/l*45,z:p.z+(R.paddock.z-p.z)/l*45})}
    show('Politsei',a.reply,[['Head valvet',()=>{}]],{who:()=>set?.cop})
  }
  show('Politsei',R.question,R.answers.map(a=>[a.say,pick(a)]),{who:()=>set?.cop,sudden:true})
}
const line=()=>{
  if(state.step==='go')return distance(R.paddock)>60?'Too Vellole hobune: mine Heino kopli juurde':run.open?'Istu hobuse selga':'Hiili Heino kopli väravani · '+R.mood(run.noise)
  return mounted()?'Vii hobune Vellole · '+Math.round(distance(R.client))+' m':'Istu tagasi hobuse selga'
}
// ---- E.
// On the horse before riding.js's own (78.3), which would only offer to get off.
onPrompt(78.2,()=>!!set&&state.step==='ride'&&mounted()&&distance(R.client)<7&&!isDown(set.vello.children[0])&&ask('E','Anna Kuldar Vellole',talk))
onPrompt(227.3,()=>{
  if(!set||!free())return false
  const d=distance(R.client)
  if(p.ride)return false
  if(d<2.8&&!isDown(set.vello.children[0]))return ask('E','Räägi Velloga',talk)
  if(state.step!=='go')return false
  if(!run.fed&&distance(R.kennel)<4.5)return ask('E','Anna Murile vorst',()=>{run.fed=true;run.noise=Math.max(0,run.noise-.3);bubble(set.dog,'Nämm',1.2);sound.blip()})
  if(!run.open&&!opening&&distance(gate)<3.2)return ask('E','Ava värav',()=>show('Kriuksuv värav','Hinged pole õli näinud sellest ajast, kui Heino viimati kaotas.',[['Ava tasa ja targu',()=>openGate('slow')],['Tõmba lahti',()=>openGate('fast')]],{here:true}))
  return false
})
track('hobusevaras',{
  step(){return state.step==='idle'?null:state.step==='go'?{i:1,at:{x:R.paddock.x,z:R.paddock.z}}:{i:2,at:{x:R.client.x,z:R.client.z}}},
  stop(){quit()}
})
follow('hobusevaras',{done(){load();return state.runs>0}}) // B2024: the start on the map
testApi({horseThief:{get state(){return state},get run(){return run},get set(){return set},get said(){return said},load,save,quit,talk,line,openGate,reset(){state=R.fresh();run=R.newRun();save()}}})
