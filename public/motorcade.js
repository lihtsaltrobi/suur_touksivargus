// B1476: a foreign visit's motorcade now and then drives a main street of Tallinn's centre (motorcade-rules.js):
// police car, two black SUVs flying the guest's flags, police car, along one road at 11 m/s and gone at its end.
// On foot within 7 m of an SUV it stops and two guards in black step out; E offers the fight, and only a won
// fight opens the SUV for you (a stolen car like any other). Local to each browser; peaceful mode is left alone.
import {T,group,box,vehicle,figure,sign,dispose} from './art.js'
import {patrolCar} from './patrol.js'
import {inCentre,every,speed,gap,stopAt,reach,order,black,flagOf,fight,places} from './motorcade-rules.js'
import {nearest,along} from './canvass-rules.js'
import {crimes} from './chase.js'
import {offend} from './police-play.js'
import {damage} from './wounds.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,ui,net,town,outside,floor,down} from './game.js'
import {releaseMouse} from './input.js'

let line=null,nextAt=0,last=''
const textures=new Map()
function flagTexture([name,kind,c]){
  if(textures.has(name))return textures.get(name)
  const cv=document.createElement('canvas');cv.width=96;cv.height=64
  const x=cv.getContext('2d')
  if(kind==='h')c.forEach((col,i)=>{x.fillStyle=col;x.fillRect(0,i*64/c.length,96,64/c.length+1)})
  else if(kind==='v')c.forEach((col,i)=>{x.fillStyle=col;x.fillRect(i*96/c.length,0,96/c.length+1,64)})
  else{
    x.fillStyle=c[0];x.fillRect(0,0,96,64)
    x.fillStyle=c[1];x.fillRect(26,0,16,64);x.fillRect(0,24,96,16)
    if(c[2]){x.fillStyle=c[2];x.fillRect(30,0,8,64);x.fillRect(0,28,96,8)}
  }
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace
  const m=new T.MeshBasicMaterial({map:t,side:T.DoubleSide})
  textures.set(name,m);return m
}
const pennant=new T.PlaneGeometry(.42,.28)
// A black SUV with a small pole and the flag on each front wing.
function suv(g,flag){
  const o=vehicle(g,'SUV',black)
  for(const side of [-1,1]){
    box(o,0xd9d9d9,side*.85,1.25,-1.85,.03,.6,.03)
    const f=new T.Mesh(pennant,flagTexture(flag));f.position.set(side*.85+side*.21,1.42,-1.85);f.rotation.y=Math.PI/2;o.add(f)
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
function build(seed){
  const r=road()
  if(!r)return null
  const flag=flagOf(seed>>>3)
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
    const o=group(c.g,x,floor(x,z),z)
    figure(o,1,{model:0,hair:1,hairColor:0,skin:side>0?0:2,gear:0,fit:[5,2,1,2,1,2],bag:0,jewel:0})
    box(o,0x050505,0,1.62,-.17,.3,.06,.04) // dark glasses
    o.rotation.y=Math.atan2(p.x-x,p.z-z);out.push(o)
  }
  sign(out[0],'Tagasi! Turvatsoon.',0,2.5,0,2.6,.34,'#ffffff','#172537',true)
  return out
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
  if(r.won){line.beaten=true;for(const o of line.guards||[])o.rotation.x=-Math.PI/2,o.position.y+=.2;sound.thud(4)}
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
    if(!nextAt)nextAt=now+every*400
    if(now<nextAt)return
    line=build(Math.floor(now/1000)*2654435761>>>0)
    nextAt=now+every*1000*(line?1:.1)
    if(!line)return
    toast('🚓 Välisvisiit · '+line.flag[0]+' külaline sõidab läbi linna')
  }
  const c=line;c.g.visible=true
  // On foot near an SUV the line stops and the guards come out, until you back off or the fight is over.
  const near=!p.ride&&!down()&&c.cars.some(k=>k.kind==='suv'&&!k.taken&&Math.hypot(k.o.position.x-p.x,k.o.position.z-p.z)<stopAt)
  if(near&&!c.stopped&&!(c.go>now)&&!p.chill){c.stopped=true;c.guards=guards(c);toast('Korteež peatub · turvamehed astuvad välja')}
  if(c.stopped&&(c.go&&now>c.go||!near&&!c.beaten&&Math.hypot(c.cars[1].o.position.x-p.x,c.cars[1].o.position.z-p.z)>15)){
    c.stopped=false;c.talked=false;if(c.guards)for(const o of c.guards)dispose(o);c.guards=null;c.go=c.beaten?c.go:now+4000
  }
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
  if(!line.talked)return ask('E','Korteež · murra autosse',brawl)
  return false
})
testApi({motorcade:{get line(){return line&&{flag:line.flag[0],stopped:line.stopped,beaten:line.beaten,head:line.head,cars:line.cars.map(k=>({kind:k.kind,x:k.o.position.x,z:k.o.position.z,visible:k.o.visible}))}},
  road:()=>{const r=road();return r&&{name:r.way.name,d:r.n.d,length:r.n.length}},
  spawn(seed=3){drop();line=build(seed);return !!line},settle,take,brawl,drop,said:()=>last}})
