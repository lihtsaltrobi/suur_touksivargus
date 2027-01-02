// B1476: a foreign visit's motorcade now and then drives a main street of Tallinn's centre (motorcade-rules.js):
// police car, two black SUVs flying the guest's flags, police car, along one road at 11 m/s and gone at its end.
// On foot within 7 m of an SUV it stops and two guards in black step out; E offers the fight, and only a won
// fight opens the SUV for you (a stolen car like any other); peaceful mode is left alone.
// B1922: the same motorcade for every player near by: it drives the longest wide street of the 300 m tile where somebody
// was due one, once a visit in each tile, at the same metre on every page by the shared clock. Its note (shared-people.js)
// has when it set off, stopped and went on, who made the guards angry, who lies, and who took the car.
import {faceToward} from './facing.js'
import {group,box,vehicle,figure,dispose} from './art.js'
import {patrolCar} from './patrol.js'
import {inCentre,first,retry,due,speed,stopAt,reach,order,black,flagOf,fight,places,heard,giveUp} from './motorcade-rules.js'
import {visit,pinned,guests} from './flags-rules.js'
import {parse,middle,rolled,happened,hows} from './shared-people-rules.js'
import {noteOf,mine,busy,known,keysHere,tellTaken,whereIs,take as askFor,letGo,report,hitBy,tileAt} from './shared-people.js'
import {flag} from './cloth-flags.js' // B2386
import {nearest,along} from './canvass-rules.js'
import {wayOf} from './vehicle-trip.js'
import {driven} from './driven-line.js'
import {specOf} from './drive-rules.js'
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
import {G,onFrame,onPrompt,onSetup,testApi,ask,p,w,ui,net,town,outside,floor,down,seldom,inTime} from './game.js'
import {releaseMouse} from './input.js'
import {sayOver} from './chats-bubble.js'

let line=null,nextAt=0,seen=null,last=''
const SIDE=2.2,at={}
// A black SUV with a small pole and the flag on each front wing.
function suv(g,look){
  const o=vehicle(g,'SUV',black)
  for(const side of [-1,1]){
    box(o,0xd9d9d9,side*.85,1.25,-1.85,.03,.6,.03)
    flag({on:o,at:[side*.85,1.54,-1.85],size:[.42,.28],mast:.016,look,moves:true,high:1.5})
  }
  return o
}
const see=500,OPEN=180e3 // metres one is drawn from; ms a won car waits with its door open
// The longest street of the tile at least 7 m wide that runs 150 m or more, driven from its start.
function road(tile){
  let best=null
  for(const way of tile?.ways||[]){
    if(way.width<7||way.line.length<2)continue
    const {length}=nearest(way.line,...way.line[0])
    if(length>150&&(!best||length>best.length))best={way,length}
  }
  return best
}
// B1535: the guest is the state visit's (flags-rules.js), whose flags the buses and trams fly meanwhile.
function build(k,r,flag){
  const g=group(outside);g.name='Korteež · '+flag[0]
  // B2388: each is driven along the right of the street by its wheels (driven-line.js), the same on every page.
  const way=wayOf(r.way.line),q={},side=(m,out)=>{way.on(m,q);out.x=q.x-q.dz*SIDE;out.z=q.z+q.dx*SIDE}
  const cars=order.map(kind=>{const o=group(g);if(kind==='police')patrolCar(o);else suv(o,flag);return {kind,o,way:driven(specOf(kind==='police'?'Car':'SUV'),side)}})
  return {k,g,cars,line:r.way.line,length:r.length,flag,head:0,stopped:false,guards:null,beaten:false,angry:0,go:0,calm:0,told:0,met:false}
}
function drop(){if(line){if(mine(line.k))letGo(line.k,suvAt(line));dispose(line.g);line=null}}
const suvAt=c=>c.cars[1].o.position
// The guards: two figures in black with dark glasses beside the first SUV.
function guards(c){
  const q=c.cars[1].o.position,a=c.cars[1].o.rotation.y,out=[]
  for(const side of [-1,1]){
    const x=q.x+Math.cos(a)*side*1.7,z=q.z-Math.sin(a)*side*1.7
    // B1920: not userData.figure: dispose() takes that for the mark of a skinned mesh.
    const o=group(c.g,x,floor(x,z),z),body=o.userData.model=figure(o,1,{model:0,hair:1,hairColor:0,skin:side>0?0:2,gear:0,fit:[5,2,1,2,1,2],bag:0,jewel:0})
    box(body.userData.joints.head||body.userData.joints.body,0x050505,0,1.62,-.17,.3,.06,.04) // dark glasses, on the head
    // B1920: shot, struck or run over they go down and stay there; the other one shoots back.
    folk(o,{name:'Turvamees',model:body,back:Infinity,lines:['Tagasi! Turvatsoon.','Astuge eemale, palun.'],hit:hitBy(c.k,o,o,[side<0?0:1])})
    faceToward(o,p.x,p.z);out.push(o)
  }
  out[0].userData.words=sayOver(out[0],'Tagasi! Turvatsoon.',0,2.5,0)
  return out
}
const words=(o,on)=>{if(o.userData.words)o.userData.words.visible=on}
// Those on their feet draw and shoot back at whoever fired, by the rules of the lads at Varbola (varbola-court-rules.js).
// Every page draws it; only the one they shoot at is hurt, on their own page.
function defend(c){
  const me=c.angry===net.id||c.angry&&!net.online,q=me?p:c.angry&&whereIs(c.angry),on=q&&!(q.dead>0)&&!q.chill&&!(me&&down())
  for(const o of c.guards){
    if(isDown(o)){words(o,false);continue}
    const u=o.userData
    if(!on){if(u.gun){dispose(u.gun);u.gun=null}continue}
    if(!u.gun){u.gun=holdGun(u.model,0);u.next=G.elapsed+.8}
    faceToward(o,q.x,q.z);raiseArms(u.model,false)
    if(G.elapsed<u.next)continue
    u.next=G.elapsed+fireEvery[0]+Math.random()*(fireEvery[1]-fireEvery[0])
    const from={x:o.position.x,y:o.position.y,z:o.position.z},d=Math.hypot(from.x-q.x,from.z-q.z)
    if(d>giveUp||!lineOfSight(from,{x:q.x,y:q.y,z:q.z},G.walls))continue
    const hit=me&&Math.random()<hitChance(d,!!p.ride),miss=hit?0:1.2+Math.random()*2,a=Math.random()*6.28
    shotLine(outside,from,{x:q.x+Math.cos(a)*miss,y:q.y,z:q.z+Math.sin(a)*miss},90);sound.shot(Math.hypot(from.x-p.x,from.z-p.z))
    if(hit)damage(shotDamage,null,'Turvamees')
  }
}
const theirs='Korteež'
function brawl(){
  const c=line
  if(!c)return
  if(busy(c.k))return tellTaken(c.k,theirs)
  askFor(c.k,suvAt(c),{where:()=>suvAt(c),no(){if(busy(c.k))tellTaken(c.k,theirs)},ok(){
    if(line!==c||!c.stopped)return letGo(c.k,suvAt(c))
    c.asked=true;releaseMouse()
    ui.choose('Korteež · '+c.flag[0],'Kaks musta ülikonnaga turvameest astuvad su ette. Autosse saab ainult neist mööda.',[
      ['Kakle turvameestega',()=>settle()],['Tagane',()=>{last='Taganed. Turvamehed istuvad tagasi ja korteež sõidab edasi.';toast(last);onward(c)}],
    ],{who:c.guards?.[0]||suvAt(c),tale:true})
  }})
}
// They get in again and drive on.
function onward(c){c.asked=false;c.go=net.now()+2500;letGo(c.k,suvAt(c))}
function settle(){
  const c=line
  if(!c||c.beaten)return
  c.asked=false
  const r=fight(Math.random(),p.weapon>0)
  last=r.text;toast(r.text);damage(r.health,null,'Fists')
  offend(crimes.assault)
  if(r.won){report(c.k,suvAt(c),['f']);letGo(c.k,suvAt(c));sound.thud(4)}else onward(c)
}
// The won SUV becomes a shared ride the player sits in, like a car taken from the traffic (rides.js steal). One player
// gets it: whoever the server lets go first.
function take(){
  const c=line
  if(!c)return
  askFor(c.k,suvAt(c),{where:()=>suvAt(c),no(){toast('Keegi teine jõudis ette')},ok(){
    if(happened(noteOf(c.k),'t'))return letGo(c.k,suvAt(c))
    const o=c.cars[1].o,{x,z}=o.position,a=o.rotation.y,id='motorcade:'+Math.round(net.now())
    const ride={type:'SUV',id,x,z,a,wear:0,tyres:0,color:black,owner:net.id}
    net.change({['ride:'+id]:ride},()=>{
      report(c.k,{x,z},['t']);report(c.k,{x,z},['g']);letGo(c.k,{x,z});o.visible=false
      p.ride='SUV';G.rideId=id;Object.assign(p,{x,z,a,wear:0,tyres:0,speed:0,turbo:false,color:black,cab:false,patrol:false,mupo:undefined})
      offend(crimes.theft);last='Korteeži auto on sinu · '+c.flag[0]+' lipud lehvivad';toast(last)
    },()=>{letGo(c.k,{x,z});toast('Autot ei saanud võtta')})
  }})
}
// One that is under way near here, by its note: twice a second.
let look=0
const over=(r,length=1e4)=>places(rolled(r.h,net.now())).at(-1).s>length||happened(r,'f')&&!r.h[2]&&net.now()-r.h[1]>OPEN+60e3
function gather(v){
  for(const r of known('m')){
    const {cx,cz,n}=parse(r.k)
    if(!r.h||n!==v?.day||over(r)||Math.hypot(r.x-p.x,r.z-p.z)>900)continue
    const q=middle('m',cx,cz),best=road(tileAt(q.x,q.z))
    if(!best||over(r,best.length))continue
    const s=places(rolled(r.h,net.now()))[0].s,at=along(best.way.line,Math.min(s,best.length))
    if(Math.hypot(at.x-p.x,at.z-p.z)<see){line=build(r.k,best,v.guest);return}
  }
}
onFrame(325,()=>{
  if(p.room!=='city'||w.game){if(line)line.g.visible=false;return seldom}
  const now=net.now()
  if(!line&&G.elapsed>=look&&(inCentre(p.x,p.z)||known('m').length)){
    look=G.elapsed+.5
    const v=visit(now,net.epoch);gather(v)
    if(!line&&inCentre(p.x,p.z)){
      if(!nextAt)nextAt=now+first*1000
      if(now>=nextAt){
        nextAt=now+retry*1000
        // B1535: motorcades drive only while a guest is in town. This player is due one: it sets off here for everybody.
        const k=keysHere('m',1)[0]
        if(due(v,seen)&&k&&!noteOf(k)){const {cx,cz}=parse(k),q=middle('m',cx,cz);if(road(tileAt(q.x,q.z)))report(k,q,['s'])}
      }
    }
  }
  const c=line,r=c&&noteOf(c.k)
  if(!c)return G.elapsed<look?inTime(look-G.elapsed):seldom
  if(!r?.h||over(r,c.length))return drop()
  c.g.visible=true;c.head=rolled(r.h,now)
  const lies=c.beaten
  c.stopped=!r.h[2];c.beaten=!!happened(r,'f');c.angry=happened(r,'a')?.[2]||0
  for(const k of c.cars)k.taken=false
  c.cars[1].taken=!!happened(r,'t')
  for(const [i,k] of c.cars.entries()){
    const s=places(c.head)[i].s
    k.o.visible=s>=0&&!k.taken
    if(s<0)continue
    k.way.pose(s,at);k.o.position.set(at.x,floor(at.x,at.z),at.z);k.o.rotation.y=at.a
  }
  const out=q=>Math.min(...c.cars.filter(k=>k.kind==='suv'&&!k.taken).map(k=>Math.hypot(k.o.position.x-q.x,k.o.position.z-q.z))),far=out(p)
  if(!c.met&&far<250){c.met=true;seen=parse(c.k).n;toast('🚓 Välisvisiit · '+c.flag[0]+' külaline sõidab läbi linna')}
  if(far>see+150&&!mine(c.k))return drop()
  // The guards: out while the line stands. Whoever a page has not seen fall is laid down as the note says.
  if(c.stopped&&!c.guards&&(!c.beaten||now-r.h[1]<OPEN)){c.guards=guards(c);if(far<60&&!c.beaten)toast('Korteež peatub · turvamehed astuvad välja')}
  if(!c.stopped&&c.guards){for(const o of c.guards)dispose(o);c.guards=null}
  if(c.guards){
    for(const e of r.ev||[])if(e[0]==='h'&&c.guards[e[3]])knockDown(c.guards[e[3]],{how:hows[e[4]],way:e[5]/100,since:e[1]})
    const won=happened(r,'f');if(won)for(const [i,o] of c.guards.entries())knockDown(o,{how:'blow',since:won[1]-i,way:o.rotation.y})
    defend(c)
  }
  if(c.beaten&&!lies&&far<60){last='Turvamehed lamavad asfaldil. Uks on lahti, rool on sinu.';toast(last)}
  if(c.asked&&!ui.modal){c.asked=false;if(mine(c.k))letGo(c.k,suvAt(c))} // the question was closed
  if(c.told>G.elapsed)return
  const say=(...what)=>{c.told=G.elapsed+1;for(const e of what)report(c.k,suvAt(c),[e])}
  // B1920: shots close by stop it too, and the guards know who fired.
  const shot=!p.chill&&!down()&&G.lastShot>=0&&G.elapsed-G.lastShot<.6&&far<heard&&places(c.head)[1].s>0
  if(shot&&!c.beaten&&!c.angry){toast('Tulistamine! Turvamehed vastavad tulega');return c.stopped?say('a'):say('x','a')}
  // On foot near an SUV the line stops and the guards come out, until everybody has backed off or the fight is over.
  if(!c.stopped&&!c.beaten&&!p.chill&&!p.ride&&!down()&&far<stopAt&&now>c.calm&&now-r.h[1]>4000)return say('x')
  if(!c.stopped)c.go=0
  if(!c.stopped||c.beaten)return
  if(c.go&&now>c.go){c.go=0;c.calm=now+4000;return say('g')}
  if([p,...w.others].every(q=>out(q)>(c.angry?giveUp:q.ride?stopAt:15)))say('g')
})
onPrompt(226.8,()=>{
  if(!line?.stopped||p.ride||p.chill||ui.modal)return false
  if(Math.hypot(suvAt(line).x-p.x,suvAt(line).z-p.z)>reach+1.5||line.cars[1].taken)return false
  if(line.beaten)return ask('E','Istu korteeži autosse',take)
  if(!line.go&&!line.angry)return ask('E','Korteež · murra autosse',brawl)
  return false
})
testApi({motorcade:{get line(){return line&&{k:line.k,flag:line.flag[0],stopped:line.stopped,beaten:line.beaten,angry:line.angry,by:noteOf(line.k)?.by||0,guards:(line.guards||[]).map(o=>({x:o.position.x,z:o.position.z,down:isDown(o),gun:!!o.userData.gun})),head:line.head,cars:line.cars.map(k=>({kind:k.kind,x:k.o.position.x,z:k.o.position.z,visible:k.o.visible}))}},
  road:()=>{const r=road(town.current(p.x,p.z));return r&&{name:r.way.name,length:r.length}},
  // Sets one off here now, for everybody near by (needs a guest in town: host()).
  spawn(){const k=keysHere('m',1)[0];if(!k||noteOf(k))return false;const {cx,cz}=parse(k);report(k,middle('m',cx,cz),['s']);look=0;return !!noteOf(k)},
  // B1535: the state visit now, and pinning it for tests and pictures: a guest's name or code, false for none, null to follow the clock.
  visit:()=>visit(net.now(),net.epoch)?.guest[0]??null,
  host(who){pinned.guest=who===false?false:who==null?undefined:guests.find(f=>f[0]===who||f[3]===who)??false;return this.visit()},settle,take,brawl,drop,said:()=>last}})
// B1918: the motorcade's cars on the street now, {o, type, speed}, so one on foot or at the wheel meets them as any
// traffic (rides.js vehicleSolids and around); a taken SUV is a stolen car of its own by then.
export const motorcadeCars=()=>line?.g.visible?line.cars.filter(k=>k.o.visible&&!k.taken).map(k=>({o:k.o,type:k.kind==='suv'?'SUV':'Car',speed:line.stopped?0:speed})):[]
// B2388: and the town's traffic keeps its room behind them.
const none=[]
onSetup(()=>town.movers.push(()=>line?.g.visible?motorcadeCars().map(k=>({x:k.o.position.x,y:k.o.position.y,z:k.o.position.z,a:k.o.rotation.y,v:k.speed,ride:true,flow:!line.stopped})):none))
