// B1572: the military camps of the made-up Tõuksivägi in Paldiski, Tapa and at Ämari (camps-rules.js; the fence and the
// booth in camps-art.js, the tank in tank.js, the jet in plane.js). Near a camp its guards are built: two at the gate
// and the rest on beats along the fence, each with an assault rifle, a faint cone on the ground where it looks and a
// ? or ! over its head as its meter fills. A full meter sounds the alarm: a siren, red lights, the gate slides shut
// (a tank breaks it), and the guards who see the player shoot until they have lost them for a while. Ways in: the hole
// in the fence, the dark, cover, the supply truck (hide in its back while its driver smokes, or take it: the camp's
// own olive truck is waved through), and once inside, the tank or the jet. Shooting or running a guard down sounds the
// alarm too; a fallen guard gets up after a while. All of it is local to each browser, like the street people.
import {headingTo} from './facing.js'
import {T,group,box,cyl,sign,figure,vehicle,dispose} from './art.js'
import './camps-art.js'
import {holdGun,raiseArms} from './guns.js'
import {poseNpc} from './npc-motion.js'
import {shotLine} from './shot-line.js'
import {damage} from './wounds.js'
import {shielded} from './takecover-rules.js' // B1170
import {lineOfSight} from './police.js'
import {offend} from './police-play.js'
import {crimes} from './chase.js'
import {locals} from './local-npcs.js'
import {folk} from './folk.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {toward,linearRate} from './frame-rules.js'
import {camps,nearest,inside,middle,roster,beat,look,gateOf,booth,onFence,sees,reach,daylight,eye,watch,mark,interest,atGate,
  alarm as rule,raise,sounding,shut,hitChance,shotDamage,known,knownNear,truckAt,bed,olive,tankId,lines,say,gateWide,fenceHigh} from './camps-rules.js'
import {fall as goDown,awayFrom} from './falls.js' // B1810
import {G,onFrame,onPrompt,testApi,ask,p,w,net,outside,distance,floor,down,seldom} from './game.js'

// A soldier: olive jacket and trousers, black boots and a beret; skins and hair vary.
const soldier=i=>({model:0,skin:i%4,hair:0,hairColor:i%3,gear:5,bag:3,jewel:0,fit:[6,8,1,8,2,2]})
const coneGeo=new T.CircleGeometry(1,18,Math.PI/2-eye.half,eye.half*2);coneGeo.rotateX(-Math.PI/2)
const coneMat=[0xfff2a8,0xffb03a,0xff3b30].map(c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}))
const red=new T.MeshBasicMaterial({color:0xff2a1a}),dim=new T.MeshBasicMaterial({color:0x4a1410})
let camp=null,guards=[],gate=null,truck=null,state={on:false,since:0,until:0},broken=false,said=0,wasRide='',wasHeli=0
let hidden=null,taken=new Set(),siren=null,shots=0,hits=0,clock=0
const now=()=>net.now()

// ---- Building and tearing down near the player.
function build(c){
  camp=c;broken=false;state={on:false,since:0,until:0}
  guards=roster(c).map(r=>{
    const o=figure(outside,3,soldier(r.i));o.name='Sõdur'
    const gun=holdGun(o,1),cone=new T.Mesh(coneGeo,coneMat[0]);cone.renderOrder=2;outside.add(cone)
    const ask=sign(o,'?',0,2.35,0,.36,.44,'#f2c14e','#1b1b1b',true),bang=sign(o,'!',0,2.35,0,.36,.44,'#e53935','#ffffff',true)
    const q={...r,o,gun,cone,ask,bang,m:0,seen:0,cap:0,look:0,next:0,fell:0,at:{x:0,z:0,a:0},home:null,local:null}
    q.local={actor:o,name:'Sõdur',down:false,hit:(kind,from)=>fall(q,kind,from)}
    locals.add(q.local)
    return q
  })
  // The gate: a striped barrier arm and a sliding gate leaf, red lights on the pillars, a sign on the booth.
  const g=gateOf(c),y=floor(g.x,g.z),root=group(outside,g.x,y,g.z,Math.atan2(g.ux,g.uz)-Math.PI/2)
  const arm=group(root,-gateWide/2+.4,1.05,-1.2);for(let i=0;i<7;i++)box(arm,i%2?0xffffff:0xd32f2f,.5+i*.95,0,0,.95,.12,.12)
  const leaf=group(root,0,0,.5);for(let i=0;i<9;i++)cyl(leaf,0x8d949a,-gateWide/2+.5+i*.88,1.2,0,.07,2.3,.07);box(leaf,0x8d949a,0,2.3,0,gateWide,.08,.08);box(leaf,0x8d949a,0,.15,0,gateWide,.08,.08)
  const lamps=[-1,1].map(s=>{const m=new T.Mesh(new T.SphereGeometry(.16,8,6),dim);m.position.set(s*(gateWide/2+.25),3.25,0);root.add(m);return m})
  const hut=booth(c),plate=sign(outside,c.unit.toUpperCase()+' · VÕÕRASTEL SISSEPÄÄS KEELATUD',0,0,0,3.4,.42,'#2f3a22','#f2efe2')
  plate.position.set(hut.x+g.nx*-1.25,floor(hut.x,hut.z)+2.05,hut.z+g.nz*-1.25);plate.rotation.y=g.out+Math.PI
  gate={g,root,arm,leaf,lamps,plate,open:1}
}
function teardown(){
  for(const q of guards){locals.delete(q.local);dispose(q.o);dispose(q.cone)}
  guards=[];if(gate){dispose(gate.root);dispose(gate.plate)}gate=null
  if(truck){dispose(truck.g);truck=null}
  hush();camp=null;hidden=null
}

// ---- The siren: two tones, high and low, through a low-pass; louder the nearer the camp.
function wail(level){
  const live=sound.outside()
  if(!live||level<=0)return hush()
  try{
    if(!siren){
      const {ctx,master}=live,osc=ctx.createOscillator(),low=ctx.createBiquadFilter(),gain=ctx.createGain()
      osc.type='square';low.type='lowpass';low.frequency.value=1200;gain.gain.value=0
      osc.connect(low);low.connect(gain);gain.connect(master);osc.start()
      siren={ctx,osc,gain}
    }
    const t=siren.ctx.currentTime
    siren.osc.frequency.setTargetAtTime(Math.floor(t*1.6)%2?660:880,t,.02)
    siren.gain.gain.setTargetAtTime(.05*level,t,.1)
  }catch{siren=null}
}
function hush(){
  if(!siren)return
  try{const t=siren.ctx.currentTime;siren.gain.gain.setTargetAtTime(0,t,.1);siren.osc.stop(t+.5)}catch{}
  siren=null
}

// ---- The alarm.
function speak(list,soon=4){if(clock-said<soon)return;said=clock;toast('Sõdur: „'+say(list,Math.random())+'“');sound.blip()}
function raiseAlarm(list){
  const was=sounding(state,now())
  state=raise(state,now())
  if(!was){
    speak(list,0)
    // The army calls the police when its tank is gone.
    if(p.ride==='Tank'||p.heli?.k===3)offend(crimes.theft,true) // B1653: the jetpack too
  }
}
function fall(q,kind,from){
  if(q.local.down)return
  q.local.down=true;q.fell=clock;q.m=0
  q.o.rotation.y=q.at.a;goDown(q.o,q.o,{how:kind,way:awayFrom(from,q.o.position)})
  if(camp)raiseAlarm(lines.alarm)
}

// ---- The guards: where they stand and look, what they see, the meter, the shots.
const walls=()=>G.walls.filter(b=>!b.fence) // the netting does not hide anybody
let seeWalls=[],wallsAt=-1
const blocked=(g,t)=>!lineOfSight({x:g.x,y:floor(g.x,g.z)+1.6,z:g.z},{x:t.x,y:t.y+1.2,z:t.z},seeWalls)
function target(){
  if(hidden||p.dead>0||p.room!=='city')return null
  if(known(p.ride,p.color))return {...p,disguise:true}
  return p
}
function place(q,dt,alarmed){
  const t=clock,c=camp
  let want
  if(q.kind==='gate')want={x:q.x,z:q.z,a:look(q.a,t,q.i)}
  else want=beat(q.line,t,q.phase)
  const at=q.at
  if(!q.home){Object.assign(at,want);q.home=true}
  // Alerted, a guard on a beat goes towards the player while they are inside the fence; the rest turn to them.
  const tgt=alarmed&&q.seen>0?p:null
  if(tgt&&q.kind==='beat'&&inside(c,p.x,p.z)&&distance(p,at)>9){
    const d=distance(p,at),x=at.x+(p.x-at.x)/d*2.6*dt,z=at.z+(p.z-at.z)/d*2.6*dt
    if(inside(c,x,z)){at.x=x;at.z=z}
  }else if(!tgt){
    const d=Math.hypot(want.x-at.x,want.z-at.z)
    if(d>.05){const s=Math.min(d,(d>2?2.4:1.6)*dt);at.x+=(want.x-at.x)/d*s;at.z+=(want.z-at.z)/d*s}
  }
  at.a=tgt?headingTo(at,p):Math.hypot(want.x-at.x,want.z-at.z)>.3?headingTo(at,want):want.a
}
function step(q,dt,alarmed){
  const o=q.o
  if(q.local.down){
    q.cone.visible=q.ask.visible=q.bang.visible=false
    if(clock-q.fell>40){q.local.down=false;o.rotation.set(0,q.at.a,0);poseNpc(o.userData.joints,0,0,0)}
    return
  }
  place(q,dt,alarmed)
  const {x,z,a}=q.at
  o.position.set(x,floor(x,z)+.1,z);o.rotation.y=a
  // What it sees: ten times a second, through the houses but not through the netting.
  const t=target()
  if(clock>=q.look){
    q.look=clock+.1
    const inCamp=t&&inside(camp,t.x,t.z),cap=t?interest(inCamp,distance(t,gate.g)<atGate):0
    const o2={light:daylight(G.minutes),still:!p.moving,ride:p.heli?'Car':p.ride||'',lit:t&&distance(t,gate.g)<eye.lit,alert:alarmed,blocked}
    let s=cap||alarmed?sees(q.at,t,o2):0
    if(t?.disguise&&distance(t,q.at)>knownNear)s=0
    if(p.heli&&t&&t.y-floor(t.x,t.z)>4)s=0
    q.seen=s;q.cap=alarmed?1:cap
  }
  q.m=q.seen>0?Math.min(Math.max(q.m,0)+q.seen*1.4*dt,Math.max(q.cap,q.m)):watch(q.m,0,dt)
  if(q.seen>0&&q.m>=.25&&q.m<1&&!alarmed)speak(lines.ask)
  if(q.m>=1&&q.seen>0)raiseAlarm(lines.alarm)
  // The look: arms up and the meter's mark when alert; the cone grows red as the meter fills.
  if(alarmed||q.m>=.25)raiseArms(o,true)
  else if(o.userData.joints){const {arms,forearms,body}=o.userData.joints;arms[1].rotation.set(.9,0,-.1);arms[0].rotation.set(.8,0,.4);forearms[1].rotation.set(0,0,0);body.rotation.y=0} // raiseArms turns those too
  const shown=mark(alarmed?1:q.m)
  q.ask.visible=shown==='?';q.bang.visible=shown==='!'
  const r=reach({light:daylight(G.minutes),lit:distance(q.at,gate.g)<eye.lit})*(alarmed?1.3:1)
  q.cone.visible=distance(q.at)<80;q.cone.material=coneMat[alarmed?2:q.m>=.25?1:0]
  q.cone.position.set(x,floor(x,z)+.07,z);q.cone.rotation.y=a;q.cone.scale.set(r,1,r)
  if(alarmed&&q.seen>0)fire(q)
}
function fire(q){
  if(clock<q.next)return
  q.next=clock+rule.fire[0]+Math.random()*(rule.fire[1]-rule.fire[0])
  const from={x:q.at.x,y:floor(q.at.x,q.at.z)+1.4,z:q.at.z},d=distance(from)
  shots++
  const hit=Math.random()<hitChance(d,!!p.ride)&&!shielded(p.hide,p,from),miss=hit?0:1+Math.random()*2.2,b=Math.random()*6.28
  shotLine(outside,from,{x:p.x+Math.cos(b)*miss,y:p.y+1.1,z:p.z+Math.sin(b)*miss},90)
  sound.shot(d)
  if(!hit)return
  hits++
  if(p.ride==='Tank')return sound.clang(d) // the armour takes it
  damage(shotDamage,null,'Sõdur')
}

// ---- The gate: open, or shut while the alarm sounds; a tank going through breaks it.
// B1636: it swings at the rate of the old min(1,dt*2.2) at 60 Hz, alike at any frame rate.
const swing=linearRate(2.2)
function stepGate(dt){
  const closed=shut(state,now(),broken),g=gate.g
  gate.open+=((closed?0:1)-gate.open)*toward(swing,dt)
  gate.arm.rotation.z=broken?-.5:gate.open*1.35
  gate.leaf.position.x=broken?0:gate.open*(gateWide+.6);gate.leaf.rotation.x=broken?-1.2:0
  const flash=sounding(state,now())&&Math.floor(clock*3)%2
  gate.lamps.forEach((m,i)=>{m.material=flash===(i?1:0)?dim:sounding(state,now())?red:dim})
  if(closed&&p.ride==='Tank'&&distance(g)<6&&Math.abs(p.speed||0)>1.2){
    broken=true;sound.clang(0);sound.thud(8);G.shake=Math.max(G.shake,.7);toast('Kilpkonn murdis värava läbi!')
  }
}
// The shut gate stands in G.walls from the frame objects() has built them (rides.js, order 200).
onFrame(201,()=>{
  if(!gate)return seldom // built with the camp, far outside its fence
  if(p.room!=='city'||w.game||gate.open>.5)return
  const g=gate.g,y=floor(g.x,g.z)
  G.walls.push({x:g.x,z:g.z,w:.4,d:gateWide,h:y+fenceHigh,a:Math.atan2(g.ux,g.uz),c:Math.cos(Math.atan2(g.ux,g.uz)),s:Math.sin(Math.atan2(g.ux,g.uz)),fence:camp.id})
})

// ---- The supply truck and the one hiding in its back.
function stepTruck(){
  const c=camp,at=truckAt(c,now())
  const show=at.phase&&!taken.has(c.id+at.cycle)
  if(!show){if(truck){dispose(truck.g);truck=null}if(hidden)jumpOut();return null}
  if(!truck){
    const g=group(outside);vehicle(g,'Truck',olive)
    const man=figure(outside,3,soldier(7));holdGun(man,0);g.add(man);man.position.set(1.9,0,-2.2);man.rotation.y=-1.2
    folk(man,{name:'Sõdur',talk:false,onDown:()=>{if(camp)raiseAlarm(lines.alarm)}}) // B1920
    truck={g,man}
  }
  truck.g.position.set(at.x,floor(at.x,at.z)+.09,at.z);truck.g.rotation.y=at.a
  truck.man.visible=at.phase==='wait'
  truck.at=at
  if(hidden&&at.phase==='park'){jumpOut();toast('Oled linnakus · hiili edasi, valvurid ei tohi sind näha')}
  else if(hidden&&at.phase==='out')jumpOut()
  return at
}
function bedSpot(at){return {x:at.x+Math.sin(at.a)*bed.back,z:at.z+Math.cos(at.a)*bed.back}}
function hide(){
  if(!truck||truck.at.phase!=='wait'||p.ride||p.seat)return
  hidden={camp:camp.id};toast('Peidad end veoki kasti · E hüppab välja')
}
function jumpOut(){
  if(!hidden)return
  hidden=null
  const at=truck?.at
  if(at){const x=at.x+Math.cos(at.a)*2.3,z=at.z-Math.sin(at.a)*2.3;p.x=x;p.z=z;p.y=floor(x,z)+.1}
  G.vy=0;net.update()
}
function takeTruck(){
  const at=truck?.at
  if(!at||at.phase!=='wait'||p.ride||p.seat)return
  const id='veok:'+camp.id+':'+at.cycle,ride={type:'Truck',id,x:at.x,z:at.z,a:at.a,wear:0,tyres:0,color:olive,owner:net.id}
  taken.add(camp.id+at.cycle)
  net.change({['ride:'+id]:ride},()=>{
    p.ride='Truck';G.rideId=id;Object.assign(p,{x:at.x,z:at.z,a:at.a,wear:0,tyres:0,speed:0,turbo:false,color:olive,cab:false,patrol:false,mupo:undefined})
    toast('Varustusveok on sinu · linnaku oma veokit lastakse väravast läbi')
  },()=>{taken.delete(camp.id+at.cycle);toast('Veokit ei saanud võtta')})
}
// Riding hidden: on the load bed, after the walking (movement.js, 220) has moved the player.
onFrame(221,()=>{
  if(!hidden||!truck?.at)return
  const q=bedSpot(truck.at);p.x=q.x;p.z=q.z;p.y=floor(q.x,q.z)+bed.up;G.vy=0;G.grounded=true;p.moving=false
})

// ---- Every frame near a camp.
onFrame(209,dt=>{
  clock=G.elapsed
  const c=p.room==='city'&&!w.game?nearest(p.x,p.z):null
  if(c!==camp){if(camp)teardown();if(c)build(c)}
  if(!camp)return seldom
  if(clock!==wallsAt){wallsAt=clock;seeWalls=walls()}
  const t=now(),alarmed=sounding(state,t)
  stepTruck()
  for(const q of guards)step(q,dt,alarmed)
  // The tank or the jet taken under the guards' eyes.
  const ride=G.rideId||''
  if(ride!==wasRide&&ride===tankId(camp)&&(alarmed||guards.some(q=>q.seen>0)))raiseAlarm(lines.tank)
  wasRide=ride
  const heli=p.heli?.k||0
  if(heli===2&&wasHeli!==2&&camp.plane&&(alarmed||guards.some(q=>q.seen>0)))raiseAlarm(lines.plane)
  if(heli===3&&wasHeli!==3&&camp.plane&&(alarmed||guards.some(q=>q.seen>0)))raiseAlarm(lines.jetpack) // B1653
  wasHeli=heli
  // The alarm dies down once nobody has seen the player for its hold time, or they are far away.
  if(alarmed&&guards.some(q=>q.seen>0)&&distance(middle(camp))<rule.far+150)state=raise(state,t)
  if(state.on&&!sounding(state,t)){state={on:false,since:0,until:0};broken=false;speak(lines.over,0);for(const q of guards)q.m=0}
  stepGate(dt)
  wail(sounding(state,t)?Math.max(0,1-distance(gate.g)/400):0)
})

// ---- The pins, the line and the prompts.
for(const c of camps){const m=middle(c);mapMarks.push({x:m.x,z:m.z,color:olive,icon:c.tank?'T':'B',label:c.unit+' · '+c.name})}
const far=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km'
onFrame(304.7,()=>{
  if(!camp)return seldom
  if(w.game||p.room!=='city')return
  const t=now(),c=camp,in_=inside(c,p.x,p.z),hole=onFence(c,c.hole)
  let line=''
  if(sounding(state,t))line='HÄIRE · '+c.name+' · värav on kinni · '+(p.ride==='Tank'?'sõida tankiga väravast läbi':'põgene aia augu kaudu ('+far(distance(hole))+')')
  else if(hidden)line='Peidus veoki kastis · '+(truck?.at.phase==='wait'?'veok sõidab varsti sisse':'sõidad linnakusse')
  else if(in_)line=c.unit+' · '+(c.tank?'tank seisab platsil · E istub sisse':'lennuk seisab angaari ees · E istub sisse')+' · valvurid näevad koonuses'
  else if(distance(middle(c))<400)line=c.unit+' · aias on auk ('+far(distance(hole))+') · varustusveok tuleb iga 3 min · pimedas näevad valvurid vähem'
  if(line)G.objective=G.objective?line+' · '+G.objective:line
})
onPrompt(8,()=>{
  if(!hidden)return false
  return ask('E','Hüppa veoki kastist välja',jumpOut)
})
onPrompt(38,()=>{
  if(!camp||!truck||truck.at.phase!=='wait'||p.ride||p.seat||p.carry||down()||w.game)return false
  const d=distance(truck.at)
  if(d>5.5)return false
  // Beside the cab it can be driven away; at the back one climbs in under the tarpaulin.
  const back=distance(bedSpot(truck.at))<distance({x:truck.at.x-Math.sin(truck.at.a)*3,z:truck.at.z-Math.cos(truck.at.a)*3})
  return back?ask('E','Roni varustusveoki kasti',hide):ask('E','Võta varustusveok · juht on suitsupausil',takeTruck)
})
testApi({camps:{list:camps,get camp(){return camp?.id||''},get alarm(){return {...state,sounding:sounding(state,now()),broken}},
  get shots(){return {shots,hits}},get hidden(){return !!hidden},get truck(){return truck?.at||null},
  guards:()=>guards.map(q=>({kind:q.kind,x:q.at.x,z:q.at.z,a:q.at.a,m:q.m,seen:q.seen,down:q.local.down,mark:q.bang.visible?'!':q.ask.visible?'?':''})),
  sound(){if(camp)raiseAlarm(lines.alarm);return sounding(state,now())},calm(){state={on:false,since:0,until:0};broken=false;for(const q of guards)q.m=0},
  hide,jumpOut,takeTruck,
  // Where a camp's supply truck is now: the timetable runs on the shared clock, so a test asks rather than sets it.
  truckAt:id=>truckAt(camps.find(c=>c.id===id),now())}})
