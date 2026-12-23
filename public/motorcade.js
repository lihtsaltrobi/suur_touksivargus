// B1476: a foreign visit's motorcade now and then drives a main street of Tallinn's centre (motorcade-rules.js):
// police car, two black SUVs flying the guest's flags, police car, along one road at 11 m/s and gone at its end.
// On foot within 7 m of an SUV it stops and two guards in black step out; E offers the fight, and only a won
// fight opens the SUV for you (a stolen car like any other). Local to each browser; peaceful mode is left alone.
import {faceToward} from './facing.js'
import {T,group,box,vehicle,figure,sign,dispose} from './art.js'
import {patrolCar} from './patrol.js'
import {inCentre,first,retry,due,speed,gap,stopAt,reach,order,black,flagOf,fight,places,heard,giveUp} from './motorcade-rules.js'
import {visit,pinned,guests} from './flags-rules.js'
import {flagMaterial} from './flags-art.js'
import {nearest,along} from './canvass-rules.js'
import {crimes} from './chase.js'
import {offend} from './police-play.js'
import {damage} from './wounds.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {folk,isDown,knockDown} from './folk.js' // B1920
import {holdGun,raiseArms} from './guns.js'
import {shotLine} from './shot-line.js'
import {lineOfSight} from './police.js'
import {fireEvery,hitChance,shotDamage} from './varbola-court-rules.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,ui,net,town,outside,floor,down} from './game.js'
import {releaseMouse} from './input.js'

let line=null,nextAt=0,seen=null,last=''
const pennant=new T.PlaneGeometry(.42,.28)
// A black SUV with a small pole and the flag on each front wing.
function suv(g,flag){
  const o=vehicle(g,'SUV',black)
  for(const side of [-1,1]){
    box(o,0xd9d9d9,side*.85,1.25,-1.85,.03,.6,.03)
    const f=new T.Mesh(pennant,flagMaterial(flag));f.position.set(side*.85+side*.21,1.42,-1.85);f.rotation.y=Math.PI/2;o.add(f)
  }
  return o
}
// The longest street of the tile at least 7 m wide that passes within 400 m and runs 150 m or more, driven from its start.
function road(){
  let best=null
  for(const way of town.current(p.x,p.z)?.ways||[]){
    if(way.width<7||way.line.length<2)continue
    const n=nearest(way.line,p.x,p.z)
    if(n.d<400&&n.length>150&&(!best||n.length>best.n.length))best={way,n}
  }
  return best
}
// B1535: the guest is the state visit's (flags-rules.js), whose flags the buses and trams fly meanwhile.
function build(flag){
  const r=road()
  if(!r)return null
  const g=group(outside);g.name='Korteež · '+flag[0]
  const cars=order.map(kind=>{const o=group(g);if(kind==='police')patrolCar(o);else suv(o,flag);return {kind,o}})
  return {g,cars,line:r.way.line,length:r.n.length,head:3*gap+1,flag,stopped:false,guards:null,beaten:false,talked:false}
}
function drop(){if(line){dispose(line.g);line=null}}
// The guards: two figures in black with dark glasses beside the first SUV.
function guards(c){
  const q=c.cars[1].o.position,a=c.cars[1].o.rotation.y,out=[]
  for(const side of [-1,1]){
    const x=q.x+Math.cos(a)*side*1.7,z=q.z-Math.sin(a)*side*1.7
    // B1920: not userData.figure: dispose() takes that for the mark of a skinned mesh.
    const o=group(c.g,x,floor(x,z),z),body=o.userData.model=figure(o,1,{model:0,hair:1,hairColor:0,skin:side>0?0:2,gear:0,fit:[5,2,1,2,1,2],bag:0,jewel:0})
    box(body.userData.joints.body,0x050505,0,1.62,-.17,.3,.06,.04) // dark glasses, on the head
    // B1920: shot, struck or run over they go down and stay there; the other one shoots back.
    folk(o,{name:'Turvamees',model:body,back:Infinity,lines:['Tagasi! Turvatsoon.','Astuge eemale, palun.'],onDown:()=>struck(c)})
    faceToward(o,p.x,p.z);out.push(o)
  }
  out[0].userData.words=sign(out[0],'Tagasi! Turvatsoon.',0,2.5,0,2.6,.34,'#ffffff','#172537',true)
  return out
}
// B1920: a guard is on the ground. Both down, by whatever means, is a won fight.
const words=(o,on)=>{if(o.userData.words)o.userData.words.visible=on}
function struck(c){
  c.angry=true
  for(const o of c.guards||[])if(isDown(o))words(o,false)
  if(c.beaten||!c.guards?.every(isDown))return
  c.beaten=true;last='Turvamehed lamavad asfaldil. Uks on lahti, rool on sinu.';toast(last)
}
// Those on their feet draw and shoot back, by the rules of the lads at Varbola (varbola-court-rules.js).
function defend(c){
  const on=c.angry&&!p.chill&&!down()&&!(p.dead>0)
  for(const o of c.guards){
    if(isDown(o))continue
    const u=o.userData
    if(!on){if(u.gun){dispose(u.gun);u.gun=null}continue}
    if(!u.gun){u.gun=holdGun(u.model,0);u.next=G.elapsed+.8}
    faceToward(o,p.x,p.z);raiseArms(u.model,false)
    if(G.elapsed<u.next)continue
    u.next=G.elapsed+fireEvery[0]+Math.random()*(fireEvery[1]-fireEvery[0])
    const from={x:o.position.x,y:o.position.y,z:o.position.z},d=Math.hypot(from.x-p.x,from.z-p.z)
    if(d>giveUp||!lineOfSight(from,{...p},G.walls))continue
    const hit=Math.random()<hitChance(d,!!p.ride),miss=hit?0:1.2+Math.random()*2,a=Math.random()*6.28
    shotLine(outside,from,{x:p.x+Math.cos(a)*miss,y:p.y,z:p.z+Math.sin(a)*miss},90);sound.shot(d)
    if(hit)damage(shotDamage,null,'Turvamees')
  }
}
function brawl(){
  if(!line||line.talked)return
  line.talked=true
  releaseMouse()
  ui.choose('Korteež · '+line.flag[0],'Kaks musta ülikonnaga turvameest astuvad su ette. Autosse saab ainult neist mööda.',[
    ['Kakle turvameestega',()=>settle()],['Tagane',()=>{last='Taganed. Turvamehed istuvad tagasi ja korteež sõidab edasi.';toast(last);line.go=net.now()+2500}],
  ])
}
function settle(){
  if(!line)return
  const r=fight(Math.random(),p.weapon>0)
  last=r.text;toast(r.text);damage(r.health,null,'Fists')
  offend(crimes.assault)
  if(r.won){line.beaten=true;for(const [i,o] of (line.guards||[]).entries()){if(o.userData.words)o.userData.words.visible=false;knockDown(o,{how:'blow',since:net.now()-i,from:p})}sound.thud(4)}
  else line.go=net.now()+2500
}
// The won SUV becomes a shared ride the player sits in, like a car taken from the traffic (rides.js steal).
function take(){
  const o=line.cars[1].o,{x,z}=o.position,a=o.rotation.y,id='motorcade:'+Math.round(net.now())
  const ride={type:'SUV',id,x,z,a,wear:0,tyres:0,color:black,owner:net.id}
  net.change({['ride:'+id]:ride},()=>{
    line.cars[1].taken=true;line.cars[1].o.visible=false
    p.ride='SUV';G.rideId=id;Object.assign(p,{x,z,a,wear:0,tyres:0,speed:0,turbo:false,color:black,cab:false,patrol:false,mupo:undefined})
    offend(crimes.theft);last='Korteeži auto on sinu · '+line.flag[0]+' lipud lehvivad';toast(last)
    line.go=net.now()
  },()=>toast('Autot ei saanud võtta'))
}
let tick=0
// Driven by the wall clock (at most a quarter second a frame), so a slow computer's motorcade keeps its pace.
onFrame(325,()=>{
  const t=performance.now(),dt=tick?Math.min(.25,(t-tick)/1000):0;tick=t
  if(p.room!=='city'||w.game){if(line)line.g.visible=false;return}
  const now=net.now()
  if(!line){
    if(!inCentre(p.x,p.z))return
    if(!nextAt)nextAt=now+first*1000
    if(now<nextAt)return
    const v=visit(now,net.epoch) // B1535: motorcades drive only while a guest is in town
    nextAt=now+retry*1000
    if(!due(v,seen))return
    line=build(v.guest)
    if(!line)return
    seen=v.day
    toast('🚓 Välisvisiit · '+line.flag[0]+' külaline sõidab läbi linna')
  }
  const c=line;c.g.visible=true
  const far=Math.hypot(c.cars[1].o.position.x-p.x,c.cars[1].o.position.z-p.z)
  // B1920: shots close by stop it too, and the guards know who fired.
  const shot=!p.chill&&!down()&&G.lastShot>=0&&G.elapsed-G.lastShot<.6&&far<heard
  if(shot&&!c.beaten&&!c.angry&&(c.stopped||places(c.head)[1].s>0)){toast('Tulistamine! Turvamehed vastavad tulega');c.angry=true;c.go=0}
  // On foot near an SUV the line stops and the guards come out, until you back off or the fight is over.
  const near=!p.ride&&!down()&&c.cars.some(k=>k.kind==='suv'&&!k.taken&&Math.hypot(k.o.position.x-p.x,k.o.position.z-p.z)<stopAt)
  if((near&&!(c.go>now)||shot&&c.angry)&&!c.stopped&&!c.beaten&&!p.chill){c.stopped=true;c.go=0;c.guards=guards(c);toast('Korteež peatub · turvamehed astuvad välja')}
  if(c.stopped&&(c.go&&now>c.go||!near&&!c.beaten&&far>(c.angry?giveUp:15))){
    c.stopped=c.talked=c.angry=false;if(c.guards)for(const o of c.guards)dispose(o);c.guards=null;c.go=c.beaten?c.go:now+4000
  }
  if(c.beaten&&c.stopped&&far>150)return drop() // left behind
  if(c.guards)defend(c)
  if(!c.stopped)c.head+=speed*dt
  if(places(c.head).at(-1).s>c.length)return drop()
  for(const [i,k] of c.cars.entries()){
    const s=places(c.head)[i].s
    if(s<0||k.taken){k.o.visible=false;continue}
    const q=along(c.line,s),x=q.x+Math.cos(q.a)*2.2,z=q.z-Math.sin(q.a)*2.2 // keep to one side of the street
    k.o.position.set(x,floor(x,z),z);k.o.rotation.y=q.a+Math.PI
    k.o.visible=!k.taken
  }
})
onPrompt(226.8,()=>{
  if(!line?.stopped||p.ride||p.chill||ui.modal)return false
  const o=line.cars[1].o
  if(Math.hypot(o.position.x-p.x,o.position.z-p.z)>reach+1.5)return false
  if(line.beaten)return ask('E','Istu korteeži autosse',take)
  if(!line.talked&&!line.angry)return ask('E','Korteež · murra autosse',brawl)
  return false
})
testApi({motorcade:{get line(){return line&&{flag:line.flag[0],stopped:line.stopped,beaten:line.beaten,angry:!!line.angry,guards:(line.guards||[]).map(o=>({x:o.position.x,z:o.position.z,down:isDown(o),gun:!!o.userData.gun})),head:line.head,cars:line.cars.map(k=>({kind:k.kind,x:k.o.position.x,z:k.o.position.z,visible:k.o.visible}))}},
  road:()=>{const r=road();return r&&{name:r.way.name,d:r.n.d,length:r.n.length}},
  spawn(seed=3){drop();line=build(visit(net.now(),net.epoch)?.guest||flagOf(seed));return !!line},
  // B1535: the state visit now, and pinning it for tests and pictures: a guest's name or code, false for none, null to follow the clock.
  visit:()=>visit(net.now(),net.epoch)?.guest[0]??null,
  host(who){pinned.guest=who===false?false:who==null?undefined:guests.find(f=>f[0]===who||f[3]===who)??false;return this.visit()},settle,take,brawl,drop,said:()=>last}})
// B1918: the motorcade's cars on the street now, {o, type, speed}, so one on foot or at the wheel meets them as any
// traffic (rides.js vehicleSolids and around); a taken SUV is a stolen car of its own by then.
export const motorcadeCars=()=>line?.g.visible?line.cars.filter(k=>k.o.visible&&!k.taken).map(k=>({o:k.o,type:k.kind==='suv'?'SUV':'Car',speed:line.stopped?0:speed})):[]
