// B1568: Kapajev and his chop shop in Hiinalinn, Tartu (kapajev-rules.js, the box in kapajev-art.js). Drive any stolen
// car into his box and get out: E by the car takes the next part off with him (four wheels, the doors, two seats, the
// engine), a few seconds each while you stay by it; each part goes on his shelf and is paid at once. The shared ride
// shows it (flat wheels, more wear) and is gone for everybody once the engine is out. Now and then a patrol car comes
// along the road past the door: whoever keeps working while it looks in has the police on them (offend: car theft).
// B1922: Kapajev, the parts on his shelf and the patrol are the same for every player there (shared-people.js). He works
// with one player at a time; whoever goes on with a car another left there goes on where that one stopped, so no part is
// paid twice.
import {about} from './goal-rules.js'
import {headingTo} from './facing.js'
import './kapajev-art.js'
import {group,box,cyl,sign,figure,dispose,hinge} from './art.js'
import {folk,isDown} from './folk.js'
import {patrolCar} from './patrol.js'
import {frame,world,box as B,shelf,spot,door,middle,kapajev,reach,look,takes,inside,parts,price,total,plan,fresh,current,done,
  begin,stop,progress,finish,shape,same,hot,patrolAt,starts,suspicious,pathMs} from './kapajev-rules.js'
import {crimes} from './chase.js'
import {offend} from './police-play.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {G,onPrompt,onFrame,testApi,ask,p,w,net,ui,stats,outside,distance,floor,down,deed,everybody,seldom,afar} from './game.js'
import {releaseMouse} from './input.js'
import {happened} from './shared-people-rules.js'
import {noteOf,mine,busy as other,tellTaken,whereIs,take,letGo,update,report,hitBy,lay} from './shared-people.js'
import {earn} from './earn.js'
import {keepPart} from './goods.js' // B2255
import {sharedList} from './shared-list.js' // B1732

let man=null,body=null,rack=null,job=null,car=null,next=0,synced=0,pass=null,lastPass=-1e9,flagged=false,sold=0
const name='Kapajev',K='k:0,0:0'
function build(){
  man=group(outside);man.name=name
  body=figure(man,3,look)
  // B1920: no parts come off without him; the ones already off are paid and stay off.
  folk(man,{name,model:body,role:true,hit:hitBy(K,man),onDown:()=>quit('Kapajev on pikali · töö jäi pooleli')})
  sign(man,name,0,2.05,0,1.3,.3,'#2a2118','#ffe9b8',true)
  rack=group(outside)
}
// The car in the box: a shared ride nobody drives, of a kind he takes, standing inside.
const sharedRides=sharedList('ride:')
function bayCar(){
  for(const v of sharedRides(net.state)){
    if(G.rideId===v.id||v.owner&&net.players.some(q=>q.id===v.owner))continue
    if(takes(v)&&inside(v))return v
  }
  return null
}
const near=()=>car&&distance(car)<3.6
const busy=()=>!!job?.since
// ---- The parts on the shelf and on the floor by it: wheels stacked, doors leaning on the wall, seats and the engine
// on the boards.
const paint=v=>v?.color??0x8d939a
function put(step,color){
  // du from the back wall, dv across from the middle of the box; heights from its floor, as the art builds it.
  const {u0,v}=B,base=floor(middle.x,middle.z),at=(du,y,dv)=>{const q=world(u0+du,v+dv);return [q.x,base+y,q.z]}
  const g=group(rack),i=step.i,turn=o=>{o.rotation.y=frame.a;return o},s=shelf.u+.22-u0
  if(step.part==='wheel'){const [x,y,z]=at(2.2,.12+i*.21,-1.85);cyl(g,0x1c1c1e,x,y,z,.62,.2,.62);cyl(g,0xa7adb3,x,y+.005,z,.34,.205,.34)}
  if(step.part==='door'){const [x,y,z]=at(2.3+i*1.15,.58,2.24);turn(box(g,color,x,y,z,1.05,1.05,.06)).rotation.x=-.1}
  if(step.part==='seat'){const [x,y,z]=at(s,shelf.levels[1+i]+.24,shelf.v-v);turn(box(g,0x34363b,x,y,z,.42,.45,.5))}
  if(step.part==='engine'){const [x,y,z]=at(1,.25,-.6);turn(box(g,0x4b4f55,x,y,z,.44,.5,.62));turn(box(g,0x2b2d31,x,y+.31,z,.3,.12,.4))}
}
function clearRack(){if(rack)for(const c of [...rack.children])dispose(c)}

// ---- Talk and the steps.
function talk(){
  releaseMouse()
  ui.choose(name,'Kapajev pühib käed kaltsu sisse.\n„Too mulle auto, ükskõik milline. Annelinna vana plekk sobib ka, ma ei küsi, kust see tuli. '+
    'Sõida siia boksi sisse, võtame koos lahti: rattad, uksed, istmed, mootor. Iga jupi eest maksan kohe. '+
    'Hinnakirjaga onud maksavad rohkem, aga need valivad. Mina võtan kõik.“',[['Selge',()=>{}]])
}
const shown={id:'',step:0,type:'',color:0} // what lies on the shelf
const where=()=>({...middle,...job&&{m:job.step<<1|(busy()?1:0),c:job.id}})
const worn=v=>Math.round((v.wear||0)*100)*16+(v.tyres||0)
function work(){
  if(!car||!near())return
  if(hot(w.wanted))return toast('Kapajev: „Politsei sabas? Kao minema, enne kui nad siia jõuavad!“')
  if(other(K))return tellTaken(K,name)
  if(!mine(K)){
    const v=car,r=noteOf(K),on=r?.c===v.id&&r.m>>1 // left half done by somebody
    return take(K,middle,{where,c:v.id,m:on?r.m&~1:0,...!on&&{g:[worn(v)]},no(){if(other(K))tellTaken(K,name)},ok(r){
      const base=r.g?.[0]??worn(v),steps=r.m>>1
      if(job?.id!==v.id)job=null
      if(!job){
        job=fresh({...v,wear:(base>>4)/100,tyres:base&15},Date.now());flagged=false
        if(!steps)toast('Kapajev: „Hea masin. €'+total(job.type,job.wear)+' kokku, kui kõik tuleb. Alustame ratastest.“')
      }
      if(job.step<steps)job={...job,step:steps}
      if(current(job))start()
    }})
  }
  if(!job||job.id!==car.id)return letGo(K,middle)
  if(busy()){quit('Panid tööriista käest');return}
  start()
}
function start(){job=begin(job,Date.now());sound.blip();update(K)}
function quit(text){if(busy()){job=stop(job);toast(text)}if(mine(K))letGo(K,middle,job&&{m:job.step<<1,c:job.id})}
function step(now){
  if(!busy())return
  if(p.ride||down()||!near()||p.room!=='city')return quit('Töö jäi pooleli')
  const r=finish(job,now)
  if(!r.pay)return
  const kept=keepPart(r.pay),got=kept?'osa sulle':'+€'+r.pay // B2255
  job=r.job;if(!kept)earn(stats,r.pay,'kapajev');sound.ping();update(K)
  const what=parts[r.step.part].name
  if(done(job)){deed('job');sold++;w.events.dispatchEvent(new CustomEvent('story',{detail:{did:'kapajev'}})) /* B1585 */;toast('Mootor väljas · '+got+' · kokku €'+job.paid+' · Kapajev: „Ilus töö. Auto pole enam olemas.“')}
  else toast(what[0].toUpperCase()+what.slice(1)+' maas · '+got+' · järgmine: '+parts[current(job).part].name)
}
// The shared ride follows the steps done: sent once a second until the server has it.
function sync(){
  if(!job||!car||car.id!==job.id||other(K)||(noteOf(K)?.m??0)>>1>job.step)return // B1922: only from whoever has got furthest
  const want=shape(car,job)
  if(same(car,want))return
  net.change({['ride:'+car.id]:want},null,()=>{})
}

// ---- The patrol along the road past the door.
let cruiser=null
function patrolling(now){
  const e=happened(noteOf(K),'p'),at=e&&patrolAt(now-e[1])
  if(!at){
    if(cruiser){dispose(cruiser);cruiser=null}
    pass=null
    if(starts(busy(),now,lastPass,Math.random())){lastPass=now;report(K,middle,['p'])}
    return
  }
  if(pass?.t0!==e[1]){
    pass={t0:e[1]};lastPass=e[1];flagged=false;cruiser??=patrolCar(outside)
    if(distance(middle)<30)toast('Kapajev: „Kuss! Patrull tuleb mööda, pane tööriistad käest!“')
  }
  cruiser.position.set(at.x,floor(at.x,at.z)+.09,at.z);cruiser.rotation.y=at.a
  if(!flagged&&suspicious(at,busy())&&!w.game){
    flagged=true;offend(crimes.theft,true)
    toast('Patrull nägi sisse · politsei on kahtlustama hakanud')
  }
}
// The parts taken off the car in the box so far, by whoever: they stay on the shelf until the next car.
function shelve(){
  const r=noteOf(K),steps=r?.c?r.m>>1:0
  if(!r?.c||r.c===shown.id&&steps<=shown.step)return
  if(r.c!==shown.id){
    if(!car||car.id!==r.c)return
    clearRack();Object.assign(shown,{id:r.c,step:0,type:car.type,color:paint(car)})
  }
  for(const q of plan(shown.type).slice(shown.step,steps))put(q,shown.color)
  shown.step=steps
}

// ---- Kapajev: stands in the back corner, faces the car or the player, bends over the car while a part comes off.
const ahead=frame.a-Math.PI/2 // looking along +u, out of the door
// The nearest player within 8 m, the same for all of them.
function closest(){
  let best=null,d=8
  for(const q of everybody()){const e=Math.hypot(q.x-spot.x,q.z-spot.z);if(e<d){d=e;best=q}}
  return best===p||!best?best:whereIs(best.id)||best
}
function place(t){
  const q=world(kapajev.u,kapajev.v),r=noteOf(K),k=busy()||!!other(K)&&!!(r.m&1)
  man.position.set(q.x,floor(q.x,q.z)+.08,q.z)
  const target=k&&car?car:closest()
  man.rotation.y=target?headingTo(q,target):ahead
  body.userData.animate(t,false)
  const {body:b,arms,forearms}=body.userData.joints
  b.rotation.x=k?-.35-.08*Math.sin(t*6):0;if(k)hinge(b) // B1830: over the car, not back from it
  arms.forEach((a,i)=>{a.rotation.x=k?1+.3*Math.sin(t*8+i*2):.1;forearms[i].rotation.x=k?.6:.2})
}
onFrame(208.3,()=>{
  const here=p.room==='city'&&!w.game&&distance(middle)<180
  if(man){man.visible=here;rack.visible=here}
  if(!here){if(busy()||mine(K))quit('Töö jäi pooleli');return p.room==='city'&&!w.game?afar(distance(middle),180):seldom}
  if(!man)build()
  const now=Date.now()
  if(G.elapsed>=next){
    next=G.elapsed+.25
    car=bayCar()
    // The car went (taken apart, or driven off): the next car starts a new job; the parts stay on the shelf till then.
    if(job&&(!car||car.id!==job.id)){job=null;flagged=false}
  }
  if(job&&G.elapsed>=synced){synced=G.elapsed+1;sync()}
  if(busy()&&!mine(K)&&noteOf(K))job=stop(job) // the connection was away too long
  step(now)
  if(mine(K)&&!busy()&&(p.ride||!near()||done(job)))letGo(K,middle,job&&{m:job.step<<1,c:job.id})
  shelve();patrolling(net.now())
  lay(K,man)
  if(!isDown(man))place(G.elapsed)
})

// ---- The pin, the line and the prompt.
mapMarks.push({x:middle.x,z:middle.z,color:0x9a6a3a,icon:'K',label:'Kapajev · Hiinalinn'})
const far=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km'
const stolenCar=()=>!!p.ride&&takes({type:p.ride,police:p.patrol,mupo:p.mupo})
onFrame(304.6,()=>{
  if(w.game||p.room!=='city')return
  let line=''
  if(busy())line='Võta autolt maha: '+parts[current(job).part].name+' '+Math.round(progress(job,Date.now())*100)+'% · teenitud €'+job.paid
  else if(job&&!done(job)&&car)line='Võta autolt maha: '+parts[current(job).part].name+' · €'+price(current(job).part,job.type,job.wear)
  else if(car&&!p.ride&&distance(middle)<30)line='Mine auto juurde ja hakka seda lahti võtma'
  else if(stolenCar()&&distance(middle)<1500)line='Müü auto juppideks: sõida Kapajevi boksi, Hiinalinn · '+far(distance(door))
  if(!line)return seldom
  G.goal('kapajev',line)
})
onPrompt(174.3,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry||!man||isDown(man)||distance(middle)>12)return false
  if(car&&near()&&!(job&&done(job))){
    if(hot(w.wanted))return ask('E','Kapajev',work)
    if(busy())return ask('E','Peata töö',work)
    if(other(K))return ask('E','Kapajev',work)
    const s=job&&job.id===car.id?current(job):plan(car.type)[0]
    return ask('E','Võta maha · '+parts[s.part].name+' · €'+price(s.part,car.type,job&&job.id===car.id?job.wear:car.wear),work)
  }
  if(distance(spot)<reach)return ask('E',name,talk)
  return false
})
about('kapajev',{to:()=>door})
testApi({kapajev:{spot,door,middle,frame,world,get job(){return job},get car(){return car},get pass(){return pass},get sold(){return sold},
  work,talk,bayCar,
  // Runs the step under way to its end (the next frame pays it).
  hurry(){if(busy())job={...job,since:Date.now()-60e3};return !!job},
  // Starts a patrol pass now (the one at work only).
  patrol(){lastPass=net.now();report(K,middle,['p']);return pathMs},get shelf(){return {...shown}}}})
