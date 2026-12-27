// B898: Ida-Virumaa's industrial sites. Kohtla-Järve gets the oil plant's tall chimneys and the miners'
// monument at their mapped spots; a works bus from the Jõhvi platform reaches them, the Estonia mine's
// lift house (plugins/kaevandus) and the Sillamäe colour works (plugins/varvitehas).
import {box,cyl,orb,group,sign,batch,white} from './art.js'
import {chimneys,plant,monument,busStops,alight} from './idavirumaa-rules.js'
import {seat,setBenches} from './bench-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,ui,net,town,outside,distance,floor,down,seldom} from './game.js'
import {releaseMouse} from './input.js'

const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&!down()&&!G.rescue
let stacks=null,statue=null,poles=new Map(),smoke=[],bases=[]

// Plain concrete chimneys with red and white bands at the top and a slow plume.
function buildStacks(){
  const g=group(outside),puffs=[]
  g.name=plant.name
  for(const [i,c] of chimneys.entries()){
    const y=floor(c.x,c.z),k=group(g,c.x,y,c.z)
    cyl(k,0x9a9690,0,c.h/2,0,c.r*2,c.h,c.r*2);cyl(k,0x8a8680,0,1,0,c.r*2.6,2,c.r*2.6)
    for(let b=0;b<4;b++)cyl(k,b%2?white:0xd8463b,0,c.h-1.5-b*3,0,c.r*2+.06,3,c.r*2+.06)
    cyl(k,0x3b3a38,0,c.h+.1,0,c.r*1.8,.3,c.r*1.8)
    batch(k)
    bases.push([k,c])
    for(let n=0;n<6;n++){const o=orb(g,0xd9dcdf,c.x,y+c.h,c.z,3,3,3);o.userData={c,k,n:n/6+i*.13};puffs.push(o)}
  }
  const mark=group(g,plant.x,floor(plant.x,plant.z),plant.z);cyl(mark,0xff9a3c,0,.1,0,2.1,.08,2.1)
  sign(mark,plant.name.toUpperCase(),0,3.4,0,4.4,.62,'#3b4048','#ffffff',true)
  bases.push([mark,plant])
  smoke=puffs
  return g
}
// A simple, respectful statue: a miner with his lamp raised, on a granite pedestal with a plaque.
function buildStatue(){
  const {x,z}=monument,g=group(outside,x,floor(x,z),z,Math.PI)
  g.name=monument.name
  const bronze=0x6f5a3c,stone=0x7b7d80
  box(g,stone,0,.2,0,3.2,.4,3.2);box(g,stone,0,1.3,0,1.8,1.8,1.8)
  const f=group(g,0,2.2,0)
  for(const s of [-1,1]){box(f,bronze,s*.18,.5,0,.26,1,.3);box(f,bronze,s*.18,.06,.06,.3,.12,.44)}
  box(f,bronze,0,1.35,0,.75,.8,.42);box(f,bronze,0,1.02,0,.8,.12,.46)
  box(f,bronze,-.48,1.35,0,.2,.75,.22)
  const arm=box(f,bronze,.5,1.75,0,.2,.8,.22);arm.rotation.z=-.5
  orb(f,bronze,0,2,0,.36,.42,.36);orb(f,bronze,0,2.18,0,.46,.26,.48);box(f,bronze,0,2.12,-.24,.12,.08,.06)
  box(f,bronze,.78,2.18,0,.16,.26,.16)
  batch(g)
  sign(g,'KAEVURITELE · AU TÖÖLE',0,1.4,-.92,1.6,.32,'#2f2a24','#e7d3b0').rotation.y=Math.PI
  sign(g,monument.name.toUpperCase(),0,5.4,0,4.4,.62,'#3b4048','#ffffff',true)
  return g
}
// A bus stop: a pole with the works-bus sign and a bench.
function buildPole(s){
  const g=group(outside,s.x,floor(s.x,s.z),s.z)
  g.name='Tööstusbuss · '+s.name
  cyl(g,0x8d949b,0,1.4,0,.1,2.8,.1);box(g,0x2b2b31,.9,.45,.4,1.6,.08,.4);for(const d of [.2,1.6])box(g,0x2b2b31,d,.22,.4,.08,.44,.3)
  batch(g)
  sign(g,'TÖÖSTUSBUSS',0,2.75,.06,1.1,.4,'#f3c428','#1f2a38').rotation.y=0
  sign(g,s.name,0,2.32,.06,1.4,.28,'#1f2a38','#ffffff')
  return g
}
// The bus ride: a short fade of a trip, then the rider steps off at the chosen stop.
export function travel(to){
  if(!free())return false
  const q=alight(to)
  w.warp(q.x,q.z,q.a)
  town.update(p.x,p.z,net.now()/1000)
  p.y=floor(p.x,p.z)+.13
  G.grounded=true;G.wall=null;G.air=0;G.push=null;G.action=null
  net.update();sound.ping();toast('🚌 Tööstusbuss · '+to.name)
  return true
}
function timetable(from){
  releaseMouse()
  ui.choose('Tööstusbuss · '+from.name,'Kollane buss sõidab Ida-Virumaa tööstuspaikade vahel. Sõit on tasuta.',[
    ...busStops.filter(s=>s!==from).map(s=>[s.name,()=>travel(s)]),['Jään siia',()=>{}]],{here:true})
}

onFrame(491,dt=>{
  const city=p.room==='city'
  const near=(q,r)=>city&&distance(q)<r
  if(near(plant,1400)){stacks??=buildStacks();stacks.visible=true}else if(stacks)stacks.visible=false
  if(near(monument,400)){statue??=buildStatue();statue.visible=true}else if(statue)statue.visible=false
  for(const s of busStops){
    const on=near(s,300)
    if(on&&!poles.has(s.id))poles.set(s.id,buildPole(s))
    const g=poles.get(s.id)
    if(!g)continue
    g.visible=on
    const y=floor(s.x,s.z)
    if(on&&g.userData.floor!==y){
      g.position.y=g.userData.floor=y
      setBenches('tööstusbuss '+s.id,[seat(s.x,s.z,0,.9,.4,y+.49,1.6,Math.PI,{r:.9})])
    }
  }
  // Grounds follow the terrain once its tile has loaded.
  if(statue?.visible)statue.position.y=floor(monument.x,monument.z)
  if(stacks?.visible){
    const t=G.elapsed
    for(const [k,c] of bases)k.position.y=floor(c.x,c.z)
    for(const o of smoke){
      const {c,k,n}=o.userData,f=(t*.06+n)%1
      o.position.set(c.x+f*14,k.position.y+c.h+2+f*22,c.z-f*6);o.scale.setScalar(3+f*7)
    }
  }
  if(!stacks?.visible&&!statue?.visible)return seldom // the poles at the stops stand still
})
onPrompt(228,()=>{
  if(!free())return false
  const s=busStops.find(s=>distance(s)<2.6)
  if(s)return ask('E','Tööstusbuss · sõiduplaan',()=>timetable(s))
  if(distance(monument)<4)return ask('E',monument.name,()=>toast('Kaevurite mälestusmärk · Au tööle. Kohtla-Järve mäletab kaevureid, kes töötasid maa all põlevkivi kaevandustes.'))
  if(distance(plant)<3||chimneys.some(c=>distance(c)<c.r+3))return ask('E',plant.name,()=>toast('Õlitehase korstnad · '+chimneys[0].h+' m. Siin tehti põlevkivist õli; mängus on tehas vaid vaatamiseks.'))
})
testApi({ida:{chimneys,plant,monument,busStops,travel,
  built:()=>({stacks:!!stacks?.visible&&stacks.children.length,statue:!!statue?.visible&&statue.children.length,poles:[...poles].filter(([,g])=>g.visible).map(([id])=>id)})}})
