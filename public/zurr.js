// B1781 (Andres): plays „Udune foto“, the comic story in seven parts in Rapla county: a talk at a bus stop, a ring in the grain,
// a dark silo, a passenger nobody may look at, two gentlemen with a form, three borrowed things and a departure. The rules are in
// zurr-rules.js, the words in zurr-lines.js, the places in zurr-place.js, the looks in zurr-art.js, the silo in zurr-silo.js, the drives in
// zurr-ride.js. Everybody in it is the player's own: nobody else sees them or is held up. Nothing is built until one is near.
import {follow} from './mission-starts.js'
import {T,group} from './art.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {puff} from './puffs.js'
import {releaseMouse} from './input.js'
import * as named from './name-store.js'
import {clearBubbles} from './chats-bubble.js'
import {track} from './job-registry.js'
import {offer} from './laid-out.js'
import {isDown} from './folk.js'
import {headingOf} from './facing.js'
import {stepNpc,poseNpc} from './npc-motion.js'
import {daylightAt,cityEpoch,dayMs} from './clock.js'
import {now as season} from './season.js'
import {say,fit,live as alive} from './vargamae-people.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,net,ui,town,outside,canvas,distance,floor,down} from './game.js'
import * as P from './zurr-place.js'
import * as R from './zurr-rules.js'
import * as A from './zurr-art.js'
import * as Silo from './zurr-silo.js'
import * as tale from './tales.js' // B2249
import {seatFor,seated,pursuit} from './zurr-ride.js'
import {people,said,talks,asks} from './zurr-lines.js'

let state=R.fresh(),owner,run,here=null,there=null,words='',looked=0,flying=null
const pin={x:P.stop.x,z:P.stop.z,color:0x9b3f78,icon:'📷',label:'Ülo · '+R.title}
const newRun=()=>({phase:'start',watch:0,jars:false,told:-1,at:'',load:null,steam:0,next:0,fail:'',line:0,lap:R.lap(),was:undefined,chase:null,siege:null,dressed:false,wear:p?.wear||0,car:(run?.car||0)+1,stop:null,near:null})
run=newRun()
function load(){const name=p.name||'';if(owner===name&&!named.stale(R.store))return;owner=name;state=named.load(R.store,name,R.revive,R.fresh);run=newRun()}
const save=()=>named.save(R.store,owner,state)
const part=()=>R.current(state),free=()=>p.room==='city'&&!w.game&&!p.seat&&!p.carry&&!down()&&!G.passenger
const near=(q,d)=>distance(q)<d,gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const local=(q,x,z)=>({x:q.x+x*Math.cos(q.a)+z*Math.sin(q.a),z:q.z-x*Math.sin(q.a)+z*Math.cos(q.a)})
const next=(list,i=run.line++)=>list[i%list.length]

// ---- Who is out, by the part and what has happened in it: {x,z,a, to (walks there), speed, pose, see}.
const roof=local(P.house,1.7,.1),beside=local(P.house,1.3,-4.7),men=['kask','noor']
const spots={
  ulo(){
    const k=part(),f=run.phase
    if(k==='photo')return f==='start'?P.ulo:{follow:2.6}
    if(k==='ring')return f==='walked'?{x:P.ring.x-2.6,z:P.ring.z+.8}:{x:P.hilve.x+2,z:P.hilve.z+2.2,a:P.hilve.a}
    if(k==='silo')return {x:P.door.x+1.4,z:P.door.z-1.8,a:1.8}
    if(k==='hide'||k==='grey')return {x:P.yard.x-4.4,z:P.yard.z+6.5}
    if(k==='bits')return {...beside,a:P.house.a}
    if(k==='leave')return f==='steam'?{x:P.ship.x+1.7,z:P.ship.z-2.7}:{x:P.wood.x+1.5,z:P.wood.z+.9,a:.6}
    return R.uloHome(state)?P.ulo:null
  },
  hilve(){
    const k=part(),f=run.phase
    if(k==='ring')return f==='walked'?{x:P.ring.x-4.4,z:P.ring.z-1.6}:{...P.hilve,pose:'look'}
    if(k==='silo')return {x:P.door.x+4,z:P.door.z+2.6,a:1.6}
    if(k==='hide')return f==='drive'?{x:P.cellar.x+1.7,z:P.cellar.z-2.6,town:true}:{x:P.yard.x-2.4,z:P.yard.z+4.6}
    if(k==='grey')return f==='start'?{x:P.cellar.x+1.7,z:P.cellar.z-2.6,town:true}:null
    if(k==='leave')return f==='steam'?{x:P.ship.x-2.4,z:P.ship.z-2.6}:{x:P.ship.x-5,z:P.ship.z-1,a:1}
    if(k==='bits'||k)return {x:P.stove.x-.2,z:P.stove.z-2,a:P.sauna.a}
    return R.uloHome(state)?{x:P.stove.x-.2,z:P.stove.z-2,a:P.sauna.a}:P.ulo
  },
  kalju(){
    const k=part(),f=run.phase
    if(k==='ring'&&f==='walked')return {x:P.ring.x+1.8,z:P.ring.z-.9}
    if(k==='grey'&&f==='safe')return {x:P.yard.x+3.4,z:P.yard.z-3.2}
    if(k==='bits')return {x:P.cooler.x+1.7,z:P.cooler.z-.6,a:-1.3}
    return {x:P.tractor.x+2.6,z:P.tractor.z-1.6,a:-1.2,pose:'hips'}
  },
  aino:()=>({...local(P.table,0,1.05),a:P.table.a,town:true}),
  kask(){
    const k=part(),f=run.phase
    if(k==='grey'&&f==='start')return run.come?{x:P.cellar.x-3.7,z:P.cellar.z-2.7,town:true}:{x:P.post.x-1.15,z:P.post.z-.3,see:P.post,town:true}
    if(run.stop)return {...run.stop.kask,anywhere:true}
    if(k==='bits')return {...P.gate,pose:'lean'}
    return null
  },
  noor(){
    const k=part(),f=run.phase
    if(k==='grey'&&f==='start')return run.come?{x:P.cellar.x-4.9,z:P.cellar.z-2.2,town:true}:{x:P.post.x-.5,z:P.post.z-1.7,see:P.post,town:true}
    if(run.stop)return {...run.stop.noor,anywhere:true}
    if(k==='bits')return {x:P.gate.x+1.1,z:P.gate.z+.5,a:P.gate.a,pose:'lean'}
    return null
  }
}
// What E begins with somebody now: the first node of a talk, or nothing (then a remark).
const starts={
  ulo(k,f){return k==='photo'?f==='start'?'ulo1':f==='found'?'ulo5':'':k==='silo'?daylightAt(G.minutes??720)>.35?'uloDay':'uloNight':k==='bits'&&f==='parts'&&!has('dish')&&!run.load&&!run.trying?'ulo11':k?'':'uloE'},
  hilve(k,f){return k==='ring'&&f==='start'?'hilve1':k==='hide'?f==='start'?run.dressed?'hilve5':'hilve4':f==='drive'&&zurrNear()?run.jars?'hilve7':'hilveJ':'':k==='bits'&&f==='parts'&&!has('stove')&&!run.load&&!run.steaming?'hilve10':!k&&!R.uloHome(state)?'hilveE':''},
  kalju(k,f){return k==='ring'&&f==='walked'?'kalju1':k==='grey'&&f==='safe'?'kalju7':k==='bits'&&f==='parts'&&!has('cooler')&&!run.load?'kalju9':''},
  aino:(k,f)=>k==='hide'&&f==='drive'&&!run.jars&&zurrNear()?'aino1':'',
  kask:(k,f)=>k==='grey'&&f==='start'?'kask1':'',noor:()=>'',
  zurr(k,f){return k==='grey'&&f==='start'?'zurr4':k==='bits'&&f==='start'?'zurr5':k==='leave'?f==='start'?'zurr8':f==='steam'?'zurr9':'':''}
}
const has=k=>state.have.includes(k)||R.current(state)!=='bits'&&(state.part>5)
const cast=new Map()
let zurr=null
const zurrNear=()=>!!zurr&&(run.seat||distance(zurr.g.position)<14)
const figureOf=id=>id==='zurr'?Silo.live.on?run.silo:zurr?.g:cast.get(id)?.g

// ---- Talking.
function converse(id){
  const n=talks[id];if(!n)return
  releaseMouse();words=n.text;run.at=id
  if(id==='zurr9')p.a=headingOf(P.ship.x-p.x,P.ship.z-p.z) // the last talk is had looking at the ship and all of them
  if(id==='zurr4')run.come=true // the two leave their post and come over
  // Whoever answers faster than the two walk finds them there already, as officials are.
  if(id==='kask1'&&run.come)for(const k of ['kask','noor']){const g=cast.get(k)?.g,q=spots[k]();if(g&&q&&distance(g.position)>6)g.position.set(q.x,g.position.y,q.z)}
  const who=figureOf(n.who)
  const answers=n.answers.map(([label,to,what])=>[label,()=>{if(what)act(what);if(to)converse(R.follow(to,state,run.told));else run.at=''}])
  // Afterwards one may put the hat on or off, or hear it all again.
  if(id==='uloE'||id==='hilveE')answers.push([state.hat?'Võtan mütsi peast':'Panen mütsi pähe',()=>{state.hat=!state.hat;save()}],['Räägi algusest',()=>{if(R.again(state)){save();run=newRun();clear();converse('ulo1')}}])
  return ui.choose(people[n.who].name,n.text,answers,who?{who,sudden:/^stop/.test(id)}:{here:true})
}
// Something said on the way: over the speaker's head, and from afar also in the corner for one who cannot hear or see it.
function call(id,text,long=4.2){
  words=text;const o=id==='zurr'?zurr:cast.get(id)
  if(o)say(o,text,long)
  if(!o||distance(o.g.position)>13||p.ride&&id==='zurr')toast(people[id].name.split(' ').at(-1)+': „'+text+'“')
}
function lead(q,name,reach=6){if(near(q,60))return;if(w.trip?.choose)w.trip.choose({kind:'job',name,x:q.x,z:q.z,reach});else w.destination={x:q.x,z:q.z}}
function done(id){
  if(!R.finish(state,id))return
  save();run=newRun();sound.ping();const q=R.parts[state.part]
  if(q){toast('Osa '+(state.part)+' / '+R.parts.length+' tehtud · järgmine: '+q.name);const t=target();if(t)lead(t,q.name)}
}
// What an answer does.
function act(what){
  const [kind,id]=what.split(':'),k=/^(belief|alias|said)(\d)$/.exec(what)
  if(k){if(k[1]==='said'){run.told=+k[2];if(run.told!==state.alias)run.watch=Math.min(99,run.watch+R.eyes.lie)}else{state[k[1]]=+k[2];save()}return}
  if(kind==='photo')run.show=true
  if(kind==='search'){tale.begin('udunefoto');run.phase='search';run.next=G.elapsed+3;sound.ping()}
  if(kind==='done'){if(Silo.live.on){Silo.close()}done(part())}
  if(kind==='field'){run.phase='field';run.next=G.elapsed+2}
  if(kind==='enter'){if(p.ride)return toast('Silosse ei saa sõita');Silo.visit(g=>{run.silo=g;converse('zurr1')})}
  if(kind==='dress'){run.dressed=true;if(zurr)A.wear(zurr,true);sound.rustle(.5)}
  if(kind==='drive'){run.phase='drive';run.next=G.elapsed+12;car();toast('Istu autosse · Zurr tuleb kaasa');lead(P.table,'Aino kurgid',12)}
  if(kind==='jars'){run.jars=true;sound.clang(2);lead(P.cellar,'Hilve kelder',10)}
  if(kind==='flee'){run.phase='flee';run.chase=pursuit(P.grey);run.next=G.elapsed+6;car();toast('Istu autosse · tagasi Kalju silo juurde');lead(P.yard,'Kalju silo',12)}
  if(kind==='hold'&&run.chase)run.chase.c.hold=R.grey.hold
  if(kind==='brief'&&run.chase)run.chase.c.hold=R.grey.brief
  if(kind==='parts')run.phase='parts'
  if(kind==='take')pickUp(id)
  if(kind==='dish')run.trying=true
  if(kind==='steam'){run.steaming=true;run.steam=0}
  if(kind==='defend'){run.phase='defend';run.siege=R.siege();run.next=G.elapsed+1;sound.clang(3)}
  if(kind==='choice')R.choose(state,id)
  if(kind==='leave')leave()
}
// Something went wrong: its words first, then the part begins again where Zurr waits.
function fail(why){if(run.fail)return;run.fail=why;run.failAt=G.elapsed;sound.beep(false);converse(why)}
function restart(){
  const k=part(),q=R.retryAt(k,p),was=run;run=newRun()
  run.dressed=was.dressed
  if(k==='hide'&&was.phase==='drive'){run.phase='drive';run.wait=q;run.next=G.elapsed+15}
  if(k==='grey'&&was.phase!=='start'){run.phase='flee';run.wait=q;run.paused=true}
  if(k==='leave')toast('Räägi Zurriga ja proovi uuesti')
  if(run.wait){if(zurr){zurr.g.position.set(q.x,floor(q.x,q.z),q.z)}lead(q,'Zurr',8);toast('Zurr ootab '+(q===P.bush?'põõsas enne linna':q===P.kerb?'keldri juures':'silo juures')+' · mine talle järele')}
}

// ---- The car by the road, for one who came on foot. It is an ordinary parked car of the tile until somebody takes it.
let mine=null
function car(q=part()==='grey'?P.kerb:P.yard){
  mine={id:'zurr-'+net.id+'-'+run.car+'-'+state.part,type:'Laada',color:0xd8c9a0,x:q.x,z:q.z,a:q.a||0,key:P.TILE}
}
function parking(){
  const k=part(),want=k==='hide'||k==='grey'
  for(const t of town.tiles.values()){
    if(!t.rides)continue
    const i=t.rides.findIndex(v=>v.id.startsWith?.('zurr-'+net.id+'-'))
    if(i>=0&&(!want||t.rides[i].id!==mine?.id))t.rides.splice(i,1)
    if(want&&mine&&P.owns(t,mine.x,mine.z)&&!t.rides.some(v=>v.id===mine.id))t.rides.push(mine)
  }
}

// ---- The set: the village's things and people while one is near; the town's likewise.
function build(){
  here={grain:null,tractor:A.kaljuTractor(),roof:group(outside),logs:group(outside,P.wood.x,0,P.wood.z,.5),ship:null,cooler:null,stove:null,bench:null,load:null}
  here.dish=A.dish(here.roof);here.pan=A.dish(here.roof,true);A.logs(here.logs);place()
}
function place(){
  const set=(g,q,up=0)=>{g.position.set(q.x,floor(q.x,q.z)+up,q.z);if(q.a!==undefined)g.rotation.y=q.a}
  set(here.tractor,P.tractor,.05);set(here.logs,P.wood);set(here.roof,roof,4.05);here.roof.rotation.y=P.house.a
  if(here.ship&&!flying)set(here.ship.g,P.ship);if(here.cooler)set(here.cooler,P.cooler);if(here.stove)set(here.stove,P.stove);if(here.photo)place.photo?.()
}
function clear(all=false){
  for(const [id,o] of cast)if(all||!spots[id]()){if(o.bubble)A.dispose(o.bubble);A.dispose(o.g);cast.delete(id)}
  if(all&&zurr){if(zurr.bubble)A.dispose(zurr.bubble);A.dispose(zurr.g);zurr=null}
}
function drop(){
  if(!here)return
  for(const o of [here.tractor,here.roof,here.logs,here.ship?.g,here.cooler,here.stove,here.bench,here.load,here.photo])if(o)A.dispose(o)
  if(here.grain)A.dispose(here.grain);here=null;flying=null;blurred(0)
}
const made=(on,key,make)=>{if(on&&!here[key]){here[key]=make();place()}else if(!on&&here[key]){A.dispose(here[key].g||here[key]);here[key]=null}}
const thing=draw=>{const g=group(outside);draw(g);return g}
function village(){
  const k=part()
  made(state.part<7||!!flying,'ship',()=>A.ship())
  made(k==='bits'&&!has('cooler')&&run.load?.id!=='cooler'||state.part<5,'cooler',()=>thing(A.cooler))
  made(k==='bits'&&!has('stove')&&run.load?.id!=='stove'||state.part<5,'stove',()=>thing(A.stove))
  const dish=state.part<5||k==='bits'&&!has('dish')&&run.load?.id!=='dish';here.dish.visible=dish;here.pan.visible=!dish
  // The grain lies on its own tile's ground, which may come later than the player's.
  if(!here.grain&&town.current(P.grain.x,P.grain.z)?.built)here.grain=A.grain(season.season)
  if(here.ship){
    const s=here.ship,open=state.part>=5;s.legs.visible=s.hatch.visible=s.window.visible=open;s.body.position.y=open?.12:0
    for(const id of R.things)s.parts[id].visible=open&&has(id)
    for(const [i,f] of s.forms.entries())f.visible=i<(run.siege?.stuck||0)
  }
}

// ---- Carrying a thing with Zurr at the other end.
const heavy={cooler:A.cooler,dish:g=>A.dish(g),stove:A.stove},called={cooler:'Piimajahuti',dish:'Taldrikantenn',stove:'Saunaahi'}
function pickUp(id){
  if(!here)return;run.load={id,held:true};run.trying=run.steaming=false;sound.thud(1.5)
  here.load=thing(heavy[id]);here.load.position.set(p.x,floor(p.x,p.z)+.3,p.z);toast(called[id]+' · kõnni, ära jookse')
}
function putDown(){run.load.held=false;sound.thud(3)}
function hauling(dt,v){
  const l=run.load,g=here?.load;if(!l||!g)return
  if(l.held){
    if(p.ride||p.seat||down())return putDown()
    const a=p.a||0,x=p.x-Math.sin(a)*1.15,z=p.z-Math.cos(a)*1.15,k=Math.min(1,dt*10)
    g.position.x+=(x-g.position.x)*k;g.position.z+=(z-g.position.z)*k;g.position.y=floor(g.position.x,g.position.z)+.42+.03*Math.sin(G.elapsed*7)*Math.min(1,v);g.rotation.y=a
    if(R.carried(l,dt,G.sprint&&v>1)){putDown();call('zurr',next(said.drop.list))}
  }else g.position.y=floor(g.position.x,g.position.z)
}
function fitted(){
  const id=run.load.id;if(!R.fit(state,id))return
  A.dispose(here.load);here.load=null;run.load=null;save();village();sound.clang(1);call('zurr',said.fitted[id],5)
  if(state.have.length===R.things.length)setTimeout(()=>{if(part()==='bits')done('bits')},1600)
}
// What may do the dish's work, laid out on the bench before Ülo's door.
function bench(){
  if(!here.bench){
    here.bench=group(outside);here.tries=A.tries.map(q=>{const at=local(P.bench,q.x,0),g=group(here.bench,at.x,floor(at.x,at.z)+.49,at.z);g.rotation.y=P.house.a;A.tried(q.id,g);return {...q,g}})
  }
  return here.tries.map(q=>({id:q.id,name:q.name,line:run['tried'+q.id]?'proovitud':'katusele',at:q.g,high:.3,run(){
    sound.clang(2);run['tried'+q.id]=true
    if(q.id==='wok'){run.trying=false;converse('ulo12')}else call('ulo',said.wok[q.id])
  }}))
}

// ---- The blur of part 1: the picture on the screen loses its edge as one comes near the place.
// A pane over the picture and under the words; the canvas's own filter is grading.js's.
let soft=0,pane=null
function blurred(k){
  const v=Math.round(k*k*14)/2;if(v===soft)return;soft=v
  if(!pane){pane=document.createElement('div');pane.id='udu';pane.style.cssText='position:fixed;inset:0;pointer-events:none';canvas.after(pane)}
  pane.hidden=!v;pane.style.backdropFilter=pane.style.webkitBackdropFilter=v?'blur('+v+'px)':''
}

// ---- Zurr outdoors.
function zurrAt(){
  const k=part(),f=run.phase
  if(k==='hide')return f==='drive'?run.wait?{...run.wait,wait:true}:'follow':run.dressed||f==='start'?{x:P.yard.x-3.6,z:P.yard.z+2.6}:null
  if(k==='grey')return f==='start'?{x:P.cellar.x-1.3,z:P.cellar.z-2.8}:run.wait?{...run.wait,wait:true}:'follow'
  if(k==='bits')return run.load?.held?'carry':run.load?{x:here?.load?.position.x+.9,z:here?.load?.position.z}:f==='parts'?'follow':{x:P.ship.x+1.5,z:P.ship.z-1.9}
  if(k==='leave'||flying)return flying?null:{x:P.ship.x+.6,z:P.ship.z-1.9}
  return null
}
function alien(dt){
  const q=zurrAt(),inTalk=ui.modal
  if(!q){if(zurr){if(zurr.bubble)A.dispose(zurr.bubble);A.dispose(zurr.g);zurr=null}return}
  if(!zurr){
    if(q.x!==undefined&&distance(q)>150)return
    zurr=A.zurr();A.wear(zurr,run.dressed||state.part>3&&part()!=='bits'||part()==='bits');const s=q.x!==undefined?q:{x:p.x+1.4,z:p.z+1.4};zurr.g.position.set(s.x,floor(s.x,s.z),s.z)
  }
  if(zurr.bubble&&G.elapsed>zurr.until)say(zurr,'')
  if(zurr.bubble)fit(zurr)
  const g=zurr.g,at=g.position
  if(q.wait&&distance(q)<9&&Math.abs(p.speed||0)<6){run.wait=null;if(part()==='grey'&&run.paused){run.paused=false;const c=pursuit({x:p.x-Math.sin(p.a+Math.PI)*70,z:p.z-Math.cos(p.a+Math.PI)*70,a:p.a});run.chase=c}toast('Zurr on jälle kaasas');lead(target(),R.parts[state.part].name,12)}
  // On a seat, once he has got to the car.
  if(q==='follow'){
    const seat=seatFor()
    if(seat&&(run.seat||distance(at)<11)&&seated(zurr,seat)){
      if(!run.seat){run.seat=seat;sound.thud(1)}
      g.visible=true;A.animate(zurr,dt,0,{seated:true,chew:run.jars&&G.elapsed%19<3});return
    }
    if(run.seat){run.seat=0;at.set(p.x+Math.cos(p.a||0)*1.8,floor(p.x,p.z),p.z-Math.sin(p.a||0)*1.8)}
  }else run.seat=0
  g.scale.setScalar(1);g.rotation.set(0,g.rotation.y,0)
  let to=q,pace=2.4,keep=.12
  if(q==='follow'){const d=distance(at);to=side(1.75);keep=.35;pace=Math.min(7.5,Math.max(1.6,d*1.1));if(d>45&&!p.ride)at.set(p.x+2,floor(p.x+2,p.z+2),p.z+2)}
  if(q==='carry'){const l=here.load.position;to={x:l.x-Math.sin(p.a||0)*.95,z:l.z-Math.cos(p.a||0)*.95};pace=9;keep=.05}
  // Going somewhere of his own he keeps up with a walker, and is there before one who got there first.
  if(q.x!==undefined){pace=3.6;if(gap(at,q)>12&&distance(q)<distance(at)){at.x=q.x;at.z=q.z}}
  const dx=to.x-at.x,dz=to.z-at.z,d=Math.hypot(dx,dz);let v=0
  if(d>keep&&d<400){const s=Math.min(d-keep,pace*dt);at.x+=dx/d*s;at.z+=dz/d*s;v=s/Math.max(dt,.001)}
  else if(d>=400&&q.x!==undefined){at.x=q.x;at.z=q.z}
  at.y=floor(at.x,at.z)
  const look=q==='carry'?headingOf(p.x-at.x,p.z-at.z):v>.3?headingOf(dx,dz):headingOf(p.x-at.x,p.z-at.z);g.rotation.y+=Math.atan2(Math.sin(look-g.rotation.y),Math.cos(look-g.rotation.y))*Math.min(1,dt*7)
  A.animate(zurr,dt,Math.min(3,v),{talk:inTalk&&talks[run.at]?.who==='zurr'})
}

// Beside the player, out of the camera's way.
const side=k=>({x:p.x+Math.cos(p.a||0)*k,z:p.z-Math.sin(p.a||0)*k})
// ---- The people, each frame.
function ring(id,at){const o=cast.get(id);if(o){o.g.position.x=at.x;o.g.position.z=at.z}}
function crowd(dt,atVillage,atTown){
  for(const id of Object.keys(spots)){
    let q=spots[id](),o=cast.get(id)
    const siege=part()==='leave'&&run.phase==='defend'&&men.indexOf(id)
    if(Number.isInteger(siege)&&siege>=0){const m=run.siege.men[siege];q={x:m.x,z:m.z,walked:true,hide:m.does==='wait'}}
    const on=q&&!q.hide&&(q.anywhere||(q.town?atTown:atVillage)||q.follow)
    if(!on){if(o){if(o.bubble)A.dispose(o.bubble);A.dispose(o.g);cast.delete(id)}continue}
    if(!o){
      if(distance(q.follow?p:q)>190)continue
      o=A.person(id,q.follow?{x:p.x+2,z:p.z+2}:q);cast.set(id,o)
      if(id==='ulo'&&part()==='photo'){const h=group(o.g,.62,1.62,-.42);h.rotation.set(0,Math.PI-.25,-.06);o.photo=h;A.photo(h,.8)}
      if(id==='hilve'){o.bino=group(o.j.head||o.j.body,0,1.66,-.2)}
    }
    if(o.photo)o.photo.visible=part()==='photo'&&(run.phase==='start'?!!run.show:run.phase==='found')
    const at=o.g.position,far=gap(at,q.follow?p:q)
    if(q.walked){march(o,q,dt);continue}
    let to=null,speed=1.5,see=q.see||(distance(at)<14?p:null)
    if(q.follow){if(gap(at,side(-1.9))>.9){to=side(-1.9);speed=Math.min(6.4,1.2+far*.7)}if(far>40){at.x=p.x+3;at.z=p.z+3}}
    else if(far>26){at.x=q.x;at.z=q.z;o.a=q.a||0}
    else if(far>.3){to=q;speed=2.2}
    const speaking=ui.modal&&talks[run.at]?.who===id
    alive(o,dt,{to,speed,see:speaking?p:see||(q.a!==undefined?{x:at.x-Math.sin(q.a)*5,z:at.z-Math.cos(q.a)*5}:null),pose:o.photo?.visible?'point':q.pose==='look'?'fold':q.pose||'',talk:speaking})
  }
}
// One of the two whose steps the rules count: only the legs and the way he looks are ours.
function march(o,q,dt){
  const at=o.g.position,dx=q.x-at.x,dz=q.z-at.z,d=Math.hypot(dx,dz),now=G.elapsed
  if(o.bubble&&now>o.until)say(o,'')
  if(isDown(o.g))return
  at.x=q.x;at.z=q.z;at.y=floor(q.x,q.z);if(d>.002&&d<3){const a=headingOf(dx,dz);o.a+=Math.atan2(Math.sin(a-o.a),Math.cos(a-o.a))*Math.min(1,dt*7)}o.g.rotation.y=o.a
  if(d>.002){o.gait??={position:at,userData:o.body.userData};stepNpc(o.gait,now,o.id.length)}else poseNpc(o.j,0,0,now)
}

// ---- The parts, each frame. v: how fast the player goes.
const last={x:0,z:0};let pace=0,warned=false
const play={
  photo(dt){
    if(run.phase!=='search'){blurred(0);return}
    const d=distance(P.photo);blurred(R.blur(d))
    if(d<R.found&&!p.ride){run.phase='found';sound.ping();converse('ulo5');return}
    if(G.elapsed>run.next&&d<260){run.next=G.elapsed+5.5;call('ulo',said.blur[R.blurWord(d,run.was)]);run.was=d}
  },
  ring(dt){
    if(run.phase!=='field')return
    const was=run.round||0,way=R.way(p);run.round=p.ride?0:R.stepLap(run.lap,p)
    if(was<.5&&run.round>=.5)call('hilve',said.way.half)
    if(run.round>=1){run.phase='walked';sound.ping();ring('kalju',{x:P.ring.x+10,z:P.ring.z-6});return}
    if(G.elapsed>run.next&&!run.round){const k=way;run.next=G.elapsed+(k==='in'?14:6.5);call('hilve',said.way[k])}
  },
  hide(dt){
    if(run.phase!=='drive'||!run.seat)return
    const wear=p.wear||0,bang=wear>run.wear+.04;run.wear=wear
    const v=Math.abs(p.speed||0),inTown=P.inTown(p),calm=near(P.table,22)||near(P.cellar,26)
    const was=run.watch;run.watch=ui.modal?run.watch:R.noticed(run.watch,dt,{v,town:inTown,near:calm?0:1,bang})
    if(bang)call('zurr',next(said.bang.list))
    else if(was<60&&run.watch>=60)call('zurr',next(said.watched.list))
    else if(inTown&&v>R.eyes.limit+1&&G.elapsed>(run.fast||0)){run.fast=G.elapsed+11;call('zurr',next(said.fast.list))}
    else if(!run.jars&&!run.seen&&near(P.table,140)){run.seen=true;run.next=G.elapsed+14;call('zurr',said.table.list[0])}
    else if(G.elapsed>run.next&&!ui.modal){run.next=G.elapsed+21;call('zurr',next(said.drive.list))}
    if(run.watch>=100)fail('crowd')
  },
  grey(dt){
    if(run.phase==='start'){
      if(!run.come&&near(P.post,16)&&!ui.modal&&G.elapsed>run.next){run.next=G.elapsed+5;call('kask',next(said.post.list))}
      return
    }
    if(run.phase!=='flee'||run.paused||!run.chase)return
    if(near(P.yard,P.safe)){run.phase='safe';run.chase=null;run.stop=null;sound.ping();toast('Hall auto jäi Kalju värava taha');return}
    const c=run.chase,r=c.step(ui.modal?0:dt,p,p.ride?p.speed||0:pace)
    if(run.stop&&(c.c.hold<=0||gap(run.stop.kask,p)>45))run.stop=null
    if(run.stop&&!ui.modal&&G.elapsed>run.next){run.next=G.elapsed+4.5;call('noor',next(said.street.list))}
    else if(!run.stop&&run.seat&&!ui.modal&&G.elapsed>run.next){run.next=G.elapsed+19;call('zurr',next(said.flee.list))}
    if(!r)return
    const a=p.a||0,side=p.ride?2.3:1.7,at=k=>({x:p.x-Math.cos(a)*side+Math.sin(a)*k,z:p.z+Math.sin(a)*side+Math.cos(a)*k,see:p})
    run.stop={kask:at(-.2),noor:at(1.4)};c.c.hold=R.grey.brief;run.next=G.elapsed+7
    crowd(0,false,false);sound.beep(false)
    if(r==='over')fail('stopC');else converse(c.c.talks===1?'stopA':'stopB')
  },
  bits(dt){
    hauling(dt,pace)
    if(near(P.gate,12)&&!ui.modal&&G.elapsed>(run.page||0)){run.page=G.elapsed+20;call('kask',said.page.list[0])}
  },
  leave(dt){
    if(run.phase!=='defend')return
    const d=run.siege,r=R.defend(d,ui.modal?0:dt,i=>{const o=cast.get(men[i]);return !!o&&isDown(o.g)})
    if(d.fuel>0&&Math.random()<dt*(1+d.heat/16))smoke(d.heat/100)
    if(r==='form'){sound.rustle(.4);call('kask',said.glued.list[Math.min(1,d.stuck-1)])}
    if(r==='over')fail('noor2')
    if(r==='steam'){run.phase='steam';sound.whistle(4);converse('zurr9')}
  }
}
const smoke=k=>puff('smoke',P.ship.x+.3,floor(P.ship.x,P.ship.z)+2.6,P.ship.z+.35,(Math.random()-.5)*.4,-.3,.5+k)

// ---- The departure: the state is saved first, what follows is only to be seen.
function leave(){
  if(!R.finish(state,'leave'))return
  save();const paid=tale.end('udunefoto',0);flying={t:0,paid,goes:state.choice==='goes'};run=newRun();sound.whistle(6)
}
function rise(dt){
  const f=flying,s=here?.ship;if(!s){flying=null;return}
  f.t+=dt;const t=f.t,u=Math.max(0,t-3.4),y=u<2?.35*u*u:1.4+(u-2)*1.4+(u-2)**2*.9
  if(t>1.4&&!f.shut){f.shut=true;sound.thud(2);if(zurr){A.dispose(zurr.g);zurr=null}}
  s.g.position.set(P.ship.x+Math.sin(u*.7)*.5*Math.min(1,u),floor(P.ship.x,P.ship.z)+y,P.ship.z-Math.max(0,u-5)**2*1.1);s.g.rotation.set(Math.min(.2,u*.02),P.ship.a+u*u*.05,.05*Math.sin(u*3))
  s.legs.visible=u<2.4
  if(Math.random()<dt*22&&y<130)puff('smoke',s.g.position.x+(Math.random()-.5),s.g.position.y-.1,s.g.position.z+(Math.random()-.5),(Math.random()-.5)*2,(Math.random()-.5)*2,1.5)
  if(t>15){flying=null;village();toast('Osa 7 / 7 tehtud · Zurri müts on sinu · '+(R.uloHome(state)?'Ülo':'Hilve')+' on bussipeatuses'+(f.paid?'':' · algusest mängides '+tale.offered('udunefoto')));sound.ping()}
}

// ---- Some nights it passes over. One small ship high up, wherever the player is.
let over=null
function sky(){
  const t=net.now(),day=Math.floor((t-(net.epoch??cityEpoch))/dayMs),k=p.room==='city'&&!w.game?R.flown(state,day,(G.minutes??0)+(G.seconds||0)/60):-1
  if(k<0){if(over){A.dispose(over.g);over=null}return}
  if(!over){over=A.ship();over.g.scale.setScalar(2.2);for(const q of Object.values(over.parts))q.visible=true;over.legs.visible=false;over.window.material=lamp();for(const [x,z] of [[0,.86],[-.75,0],[.75,0]]){const o=over.window.clone();o.position.set(x,1.02,z);over.g.add(o)}over.puff=0}
  const a=day*2.1,u=(k-.5)*420;over.g.position.set(p.x+Math.cos(a)*u-Math.sin(a)*85,(p.y||0)+62+9*Math.sin(k*9),p.z+Math.sin(a)*u+Math.cos(a)*85);over.g.rotation.set(.12*Math.sin(G.elapsed),headingOf(Math.cos(a),Math.sin(a)),.1*Math.sin(G.elapsed*1.3))
  if(G.elapsed>over.puff){over.puff=G.elapsed+.35;const q=over.g.position;puff('smoke',q.x,q.y+3,q.z,0,0,1.6)}
}
let glow=null
const lamp=()=>glow??=new T.MeshBasicMaterial({color:0xffe2a0})

// ---- The hat, on everybody who has earned it and wears it (p.zurrHat goes with the player's snapshot).
const hats=new WeakMap();let hatAt=0
function hats_(){
  p.zurrHat=state.hat&&p.room==='city'||undefined
  if(G.elapsed<hatAt)return;hatAt=G.elapsed+.4
  for(const [id,o] of G.actors){
    const q=id==='me'?p:net.players.find(k=>k.id===id),j=o.body?.userData.joints,head=j?.head||j?.body;if(!head)continue
    const own=hats.get(o.body),want=!!q?.zurrHat&&q.room===p.room
    if(want&&!own){const h=A.hat(head);h.position.set(0,1.83,.02);h.scale.setScalar(.78);hats.set(o.body,h)}
    if(own)own.visible=want
  }
}

// ---- Where to, and what the corner of the screen says.
function target(){
  const k=part(),f=run.phase
  if(run.wait)return run.wait
  if(k==='photo')return f==='start'?P.stop:null
  if(k==='ring')return f==='field'?P.ring:f==='walked'?P.ring:P.hilve
  if(k==='silo')return P.door
  if(k==='hide')return f==='start'?P.yard:run.jars?P.cellar:P.table
  if(k==='grey')return f==='start'?P.cellar:P.yard
  return k==='bits'||k==='leave'?P.ship:null
}
function line(){
  const k=part(),f=run.phase,t=target(),m=t?' · '+R.far(distance(t)):''
  if(!k||flying)return ''
  if(run.wait)return 'Mine Zurri juurde, ta ootab'+m
  if(k==='photo')return f==='start'?'':(f==='search'?'Otsi udusem koht · udu '+Math.round(R.blur(distance(P.photo))*100)+'%':'Räägi Üloga')
  if(k==='ring')return (f==='start'?'Räägi Hilvega'+m:f==='walked'?'Räägi Kaljuga':run.round?'Kõnni ring läbi · '+Math.round(run.round*100)+'%':'Otsi viljast ring'+m)
  if(k==='silo')return 'Mine silo ukse juurde, Ülo ootab'+m
  if(k==='hide')return (f==='start'?'Räägi Hilvega silo juures'+m:run.jars&&near(P.cellar,30)?'Räägi Hilvega keldri juures'+m:!run.seat?'Võta Zurr sõidukisse':(run.jars?'Vii Zurr Hilve keldrisse':'Vii Zurr Aino juurde kurkide järele')+m+' · vaatajaid '+Math.round(run.watch)+'%')
  if(k==='grey')return (f==='start'?'Räägi Zurriga keldri juures'+m:f==='safe'?'Räägi Kaljuga':(run.seat?'Vii Zurr Kalju silo juurde':'Võta Zurr sõidukisse')+m+(run.chase?' · hall auto '+(run.chase.c.hold>0?'seisab':R.far(run.chase.left||0)):''))
  if(k==='bits'){
    if(f==='start')return 'Räägi Zurriga laeva juures'+m
    if(run.load)return run.load.held?'Vii laeva juurde: '+called[run.load.id]+m+' · ära jookse':'Võta uuesti üles: '+called[run.load.id]
    if(run.trying)return 'Leia pingilt antenni asemele midagi'
    if(run.steaming)return 'Viska leili · '+run.steam+'/3'
    const left=[!has('cooler')&&'jahuti (Kalju)',!has('dish')&&'antenn (Ülo)',!has('stove')&&'ahi (Hilve)'].filter(Boolean);return left.length?'Too laeva osad: '+left.join(', '):'Pane laev kokku'
  }
  if(f==='defend'){const d=run.siege;return (d.fuel>0?'Kaitse laeva':'Pane ahju puid')+' · aur '+Math.round(d.heat)+'%'+(d.fuel>0?' · puid veel '+Math.ceil(d.fuel)+' s':'')+' · vorme '+d.stuck+'/'+R.stand.forms}
  return 'Räägi Zurriga laeva juures'+m
}

onFrame(493.1,dt=>{
  if(!mapMarks.includes(pin))mapMarks.push(pin)
  hats_()
  if(w.game||p.room!=='city'){if(!Silo.live.on&&here){drop();clear(true)}blurred(0);if(over){A.dispose(over.g);over=null}return}
  load();dt=Math.min(dt,.1)
  if(dt>0){const d=Math.hypot(p.x-last.x,p.z-last.z);pace+=(Math.min(30,d/dt)-pace)*Math.min(1,dt*6);last.x=p.x;last.z=p.z}
  sky()
  if(ui.modal&&run.at)clearBubbles() // the passers-by at the stop wait with their words
  const q=target()||(state.part?R.over(state)?P.stop:p:P.stop);pin.x=q.x;pin.z=q.z
  const v=distance(P.village),atVillage=v<P.village.r+(here?60:0),atTown=distance(P.town)<P.town.r
  // B2249: a story begun before the server kept count is not paid; it is said once, where it goes on.
  if(!warned&&atVillage&&state.part>0&&!R.over(state)&&tale.known()&&!tale.running('udunefoto')){warned=true;toast('See lugu algas enne uut tasu ja raha ei too. Mängi lõpuni, siis algusest: '+tale.offered('udunefoto'))}
  if(atVillage&&!here&&town.current(p.x,p.z)?.built)build();else if(!atVillage&&here)drop()
  if(run.fail){if(!ui.modal&&G.elapsed-run.failAt>.3)restart()}
  else if(part())play[part()]?.(dt)
  if(run.phase!=='search')blurred(0)
  if(G.elapsed>looked){
    looked=G.elapsed+1
    if(here)place()
    if((part()==='hide'||part()==='grey')){if(!mine||mine.part!==state.part+'-'+run.car){car();mine.part=state.part+'-'+run.car}wreck()}
    parking()
  }
  if(here){village();if(flying)rise(dt)}
  crowd(dt,!!here,atTown);alien(dt)
  // The grey car: following, or waiting by the post.
  const wait=part()==='grey'&&run.phase==='start'&&atTown,on=wait||run.chase&&!run.paused&&gap(run.chase,p)<320
  if(on&&!grey)grey=A.greyCar();else if(!on&&grey){A.dispose(grey);grey=null}
  if(grey){if(run.chase)run.chase.show(grey);else{grey.position.set(P.grey.x,floor(P.grey.x,P.grey.z)+.09,P.grey.z);grey.rotation.y=P.grey.a}}
  // Over the map's own „Sihtkoht“, which says less: the way to the same place.
  if((!G.objective||G.goalId==='trip'&&run.phase!=='start')&&part()&&(run.phase!=='start'||atVillage||atTown))G.goal('udunefoto',line())
})
let grey=null
// A wreck will not go on: another car stands behind it, and the part goes on from here.
function wreck(){
  if((p.wear||0)<3||!p.ride||run.phase==='start'||run.wait||run.fail||ui.modal||G.rideId===run.wrecked)return
  run.wrecked=G.rideId;run.car++;car({x:p.x+Math.sin(p.a||0)*7.5,z:p.z+Math.cos(p.a||0)*7.5,a:p.a||0});mine.part=state.part+'-'+run.car
  if(run.chase)run.chase.c.hold=R.grey.hold
  run.watch=0;toast('Ülo jättis siia oma teise Higuli · vaheta autot');converse('wreck')
}

// ---- E.
const talkTo=id=>{const n=starts[id](part(),run.phase);if(n)return converse(n);const l=said[id+'Idle'];if(l)call(id,next(l.list))}
const askable=(reach,ids,idle=false)=>{
  let best=null,d=reach
  for(const id of ids){const g=figureOf(id);if(!g||id!=='zurr'&&isDown(g))continue;const k=distance(g.position);if(k<d&&(idle?said[id+'Idle']&&!(id==='zurr'&&run.load):starts[id](part(),run.phase))){d=k;best=id}}
  return best
}
const everybody=['ulo','hilve','kalju','aino','kask','noor','zurr']
// From the car: whoever stands by the road for just that.
onPrompt(73.8,()=>{
  if(!p.ride||w.game||p.room!=='city'||run.fail||!part()||Math.abs(p.speed||0)>1.6)return false
  const id=askable(18,['aino','hilve','kalju'])
  return id?ask('E','Räägi · '+people[id].name,()=>talkTo(id)):false
})
// Before what else may lie about there (a scooter by the stop); mere remarks come after everything.
onPrompt(226.96,()=>{
  if(!free()||p.ride||run.fail||flying||run.phase==='defend')return false
  const id=askable(2.6,everybody,true);return id?ask('E','Räägi · '+people[id].name,()=>talkTo(id)):false
})
onPrompt(78.4,()=>{
  if(!free()||p.ride||run.fail||flying)return false
  const k=part()
  if(k==='leave'&&run.phase==='defend'){
    const d=run.siege,i=d.men.findIndex(m=>m.does==='come'&&near(m,R.stand.reach))
    if(i>=0)return ask('E',next(asks,d.n+i),()=>{if(R.turn(d,i)){sound.blip();call(men[i],next((i?said.helped:said.turned).list,d.n))}})
    if(near(P.wood,2.4))return ask('E',d.fuel>R.stand.full-6?'Ahi on puid täis':'Pane ahju puid',()=>{if(R.feed(d)){sound.thud(1);if(!run.logs){run.logs=true;call('ulo',said.logs.list[0])}}})
    return false
  }
  if(k==='bits'&&here&&run.phase==='parts'){
    if(run.load){
      if(!run.load.held)return near(here.load.position,2.6)?ask('E','Võta uuesti üles',()=>{run.load.held=true;run.load.shake=0}):false
      return near(P.ship,3.6)?ask('E','Paigalda laevale · '+called[run.load.id],fitted):false
    }
    if(run.steaming&&near(P.stove,4))return G.elapsed>(run.hot||0)?ask('E','Viska leili · '+(run.steam+1)+' / 3',()=>{
      run.hot=G.elapsed+2.4;sound.rustle(1.2);for(let i=0;i<9;i++)puff('smoke',P.stove.x+(Math.random()-.5),floor(P.stove.x,P.stove.z)+1.1,P.stove.z+(Math.random()-.5),Math.random()-.5,Math.random()-.5,1.1)
      call('hilve',said.steam.list[run.steam]);if(++run.steam>=3)setTimeout(()=>{if(part()==='bits'&&!run.load&&run.steaming)pickUp('stove')},1500)
    }):false
    if(run.trying&&near(P.bench,3.2))return offer('zurr-bench',ask,bench,{title:'Antenni asemele',text:'Mis näitab ilmateadet?'})
  }
  const id=askable(2.9,everybody);return id?ask('E','Räägi · '+people[id].name,()=>talkTo(id)):false
})

track('udunefoto',{
  step(){return R.over(state)||!state.part&&run.phase==='start'?null:{i:state.part,at:target()||{x:P.photo.x,z:P.photo.z},text:line()||undefined}},
  start(){load();return true},stop(){run=newRun();if(w.trip?.goal?.kind==='job')w.trip.letGo(w.trip.goal)}
})
follow('udunefoto',{done(){load();return R.over(state)}}) // B2024: the start on the map
testApi({zurr:{get state(){return state},get run(){return run},get here(){return here},get zurr(){return zurr},get cast(){return cast},get words(){return words},get flying(){return flying},get grey(){return grey},get over(){return over},P,R,line,converse,act,target,
  get silo(){return Silo.live},set(o){Object.assign(state,R.revive({...state,...o}));save();run=newRun();if(w.trip?.goal?.kind==='job')w.trip.letGo(w.trip.goal);if(here){drop()}clear(true)}}})
