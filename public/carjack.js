// B2426: taking somebody's car out of their hands. carjack-rules.js has who does what when; here it is played. The page of whoever presses E
// writes jack:<the car's id> into the city's state (one wins), and from then on every page shows the same by the shared clock: the car is held
// where it stops, its doors open, the people in it (car-people-rules.js: the ones seen behind the glass) get out by them and then do what
// people do. The record goes when the car becomes the player's (rides.js steal) or when it is broken off, and then everybody gets back in.
import {T,group,box,dispose,figure,hinge} from './art.js'
import {doorFor,doorAt,soonOpen,seated} from './acts.js'
import {sitOf} from './car-pieces-rules.js'
import {cabPaint} from './bolt-rules.js'
import {peopleOf,personOf,glassOf,codeOf,seatsOf,temper} from './car-people-rules.js'
import * as R from './carjack-rules.js'
import {said} from './carjack-lines.js'
import {hulls} from './thing-rules.js'
import {seatPeople} from './car-shine.js'
import {wreckOf,hold,release} from './accident.js'
import {officer} from './police-ram.js'
import {robPatrol,stall} from './police-play.js'
import {steal} from './rides.js'
import {folk,isDown,knockDown} from './folk.js'
import {stand} from './bystanders.js'
import {stepNpc} from './npc-motion.js'
import {headingTo} from './facing.js'
import {startle} from './startle.js'
import {damage} from './wounds.js'
import {reach,guarded,evading,fightPose} from './fists.js'
import {stops} from './props-rules.js'
import {inside} from './city.js'
import {close} from './near-ones.js'
import {sharedList} from './shared-list.js'
import {toast} from './hud.js'
import {bubble,clearBubbles} from './chats-bubble.js'
import * as sound from './sound.js'
import {G,p,w,net,town,acts,onFrame,onEvent,onPrompt,onSetup,ask,testApi,down,everybody,playerOf,seldom,distance} from './game.js'

const scenes=new Map(),crowd=new Set(),listed=sharedList('jack:'),STEP=1/30
let own=null // what this page's player is doing: {id, scene, moved}
const now=()=>net.now(),city=()=>!w.game&&p.room==='city',key=id=>'jack:'+id,rideKey=id=>'ride:traffic:'+id
function find(id){for(const t of town.tiles.values())for(const car of t.cars)if(car.id===id&&!car.stolen&&car.actor.parent)return car}
const ground=(x,z,y)=>town.height(x,z,y)+.08
export const blocked=(x,z,y,r=.28)=>G.walls.some(b=>b.h>y+.32&&!(b.base>y+1.7)&&inside(b,x,z,r))||stops(G.props,inside,x,z,x,z,y)

// ---- The one who takes it.
export function begin(car){
  if(own||!car?.actor?.parent||car.stolen)return
  // B2387: on a ferry at sea its deck moves on under whoever stands there: one sits in and that is all.
  if(car.adrift)return steal(car,key(car.id),()=>{},()=>toast('Autot ei saanud võtta'))
  const {position:q,rotation:{y:a}}=car.actor,speed=car.crash?0:Math.abs(car.speed||0)
  if(speed>9)return toast('Auto sõidab liiga kiiresti')
  const there=net.state[key(car.id)],before=scenes.get(car.id)
  if(before?.fight?.q.fig)return toast('Juht ei lase autole ligi')
  if(there&&!there.fight&&!R.stale(there,now()))return toast('Keegi jõudis ette')
  const size=hulls[car.type].size,stop=R.halt(speed),rec=wreckOf(car),d=doorFor(looks(car))
  // It stops before whatever is in front of it.
  let way=stop.way
  for(let s=.5;s<=stop.way;s+=.5){
    const x=q.x-Math.sin(a)*(size[1]/2+s),z=q.z-Math.cos(a)*(size[1]/2+s)
    if(blocked(x,z,q.y,.5)||everybody().some(o=>Math.hypot(o.x-x,o.z-z)<1.1)||close().cars.some(c=>c!==car&&!c.stolen&&Math.hypot(c.actor.position.x-x,c.actor.position.z-z)<2.4)){way=s-.5;break}
  }
  const o={id:car.id,type:car.type,x:+(q.x-Math.sin(a)*way).toFixed(2),z:+(q.z-Math.cos(a)*way).toFixed(2),a:+a.toFixed(3),at:Math.round(now()),v:+speed.toFixed(1),by:net.id,side:-1,from:[+p.x.toFixed(2),+p.z.toFixed(2),+p.a.toFixed(3)],
    ...Number.isInteger(car.color)&&{color:car.color},...car.taxi&&{taxi:true},...car.police&&{police:true},...car.mupo&&{mupo:true},...p.chill&&{calm:true},...(rec?.driver||car.empty||there?.fight)&&{out:true}}
  // How far off the car there is room on either side; the door that has some, the nearer one first.
  const taken=(side,q)=>{const at=R.toWorld(o,{x:side*q.x,z:q.z});return blocked(at.x,at.z,p.y)||carAt(at.x,at.z,car)}
  const room=side=>{let r=0;for(const k of [R.TIGHT,1.35,1.55,R.FAR]){if([d,R.rearDoor(d)].some(d=>taken(side,R.places(d,k).out)))break;r=k}return r},rooms=[room(-1),room(1)]
  const to=R.toLocal(o,p),free=side=>!taken(side,R.places(d).stand)&&rooms[side>0?1:0]>0
  o.side=to.x>0&&free(1)||!free(-1)&&free(1)?1:-1;o.room=rooms.map(r=>r||R.TIGHT)
  if(!free(o.side)&&!o.out)return toast('Ust ei mahu avama')
  own={id:car.id,at:o.at,moved:p.moving,scene:scene(o,car),empty:there?.fight?there:null} // empty: whoever it belongs to stood up to them before and is out
  if(!own.scene){own=null;return}
  const claim=tries=>net.change({[key(car.id)]:o},()=>{if(own?.at===o.at)own.ours=true;else net.change({[key(car.id)]:null},null,()=>{})},()=>{
    const q=net.state[key(car.id)]
    if(own?.at!==o.at)return
    if(tries>1&&net.online&&(!q||q.fight))return setTimeout(()=>claim(tries-1),90)
    own.scene.lost=true;drop('Keegi jõudis ette')
  })
  claim(4)
}
const looks=car=>({ride:car.type,type:car.type,color:car.taxi?cabPaint(car.color):car.color,cab:!!car.taxi,patrol:!!car.police,mupo:car.mupo||undefined})
// Broken off: whoever was on the way out gets back in, and the car goes its way.
function drop(text){
  if(!own)return
  const {scene:s,id,empty}=own;own=null
  if(text)toast(text)
  if(s.taken||s.fight)return
  back(s)
  // It goes on standing there empty when it did before.
  const mine=net.state[key(id)],o=empty&&!s.lost?{...empty,by:net.id,out:true,fight:Math.round(now())}:null
  if(o){close_(s);late(o,s.car)}
  if(mine?.by===net.id)net.change({[key(id)]:o},null,()=>{})
}
function take(s){
  own.taking=true
  steal(s.car,key(s.o.id),()=>{taken(s);acts.wait(G.elapsed+Math.max(0,s.clear-age(s)));own=null},()=>{if(own)own.taking=false;if(++s.tries>4)drop('Autot ei saanud võtta')})
}

// ---- A car being taken, on every page.
const age=s=>(now()-s.o.at)/1000,back=s=>{if(s.back===undefined){s.since=age(s);s.back=Math.min(s.since,s.clear)}}
function scene(o,car=find(o.id)){
  if(!car||!hulls[o.type])return null
  let rec=wreckOf(car)
  if(rec?.phase==='drive'){release(car);rec=null}
  const old=scenes.get(o.id);if(old)close_(old)
  const view=looks(car),d=doorFor(view),mood=R.moodAt(o),size=hulls[o.type].size,far=R.wayTo(R.toLocal(o,{x:o.from[0],z:o.from[1]}),d,o.side,size)
  const halt=R.halt(o.v),T=R.times(mood?.mood,Math.max(.25,halt.time,Math.min(1.6,R.lengthOf(far)/R.PACE)),mood?.over)
  const s={o,car,d,view,low:sitOf(d),T,mood,size,way:far,halt,tries:0,glass:null,from:{x:car.actor.position.x,z:car.actor.position.z},doors:new Map(),people:R.exits(o,d,T).map(q=>({...q,state:'in'}))}
  s.clear=Math.max(T.take,...s.people.map(q=>q.at+q.lasts))+.3
  if(rec)hold(car,true,!!o.out)
  else if(car.pursuit)stall(car)
  else{s.held=car.crash={jack:true,hard:false,at:o.at};car.speed=0}
  soonOpen(car.actor,view);scenes.set(o.id,s);waking();return s
}
// The car as it stands now: in the traffic, then in the hands of who took it.
const where=s=>{const by=G.actors.get(s.o.by===net.id?'me':s.o.by);return s.taken&&by?.glassOf?by:s.car.actor}
const panel=(s,side,name,d)=>{
  const k=name+side,on=where(s);let g=s.doors.get(k)
  if(g&&g.on!==on){g.leaf.end();g=null;s.doors.delete(k)}
  if(!g)s.doors.set(k,g={on,leaf:doorAt(on,s.view,side,name==='front'?null:d)})
  return g
}
function person(s,q){
  const a=s.car.actor,car={...s.o,police:!!s.o.police,mupo:!!s.o.mupo},cop=q.role==='officer'||q.role==='mupo',look=personOf(q.n)
  const f=cop?officer(town.root,car):figure(town.root,look.look,look.profile)
  f.position.copy(a.position);return f
}
function say(q,kind,t,k=0){
  clearBubbles(q)
  if(!q.fig||distance(q.fig.position)>45)return
  const text=said(kind,q.n,k);bubble(q.fig,text,2.8,q,false,false,!!q.pulled)
}
// The pose of somebody on the way out: sitting, then up, arms at whoever pulls them or at the door frame.
function rising(q,s,at,t){
  const f=q.fig,j=f.userData.joints,base=where(s),w=R.toWorld({x:base.position.x,z:base.position.z,a:base.rotation.y},at),low=s.low*at.sit,u=1-at.sit
  f.position.set(w.x,base.position.y+at.y-low,w.z);f.rotation.y=base.rotation.y-q.side*Math.PI/2*u
  stepNpc(f,t)
  if(at.sit>.01){seated(f,at.sit,q.seat==='driver'?1.15:.75);for(let i=0;i<2;i++)j.arms[i].rotation.z=(i?1:-1)*.1}
  j.body.rotation.x=-.42*Math.sin(Math.PI*Math.min(1,u*1.1))-(q.pulled?.12:0);hinge(j.body)
}
function glass(s){
  if(s.taken||!s.car.actor.parent)return
  const n=glassOf(s.o,s.people.filter(q=>q.state==='in'&&!q.fig));if(n!==s.glass){s.glass=n;seatPeople(s.car.actor,n)}
}
function play(s){
  const {o,car,T}=s,t=age(s),clock=now()/1000,state=net.state,gone=!!state[rideKey(o.id)]
  if(gone&&!s.taken)taken(s)
  const rec=state[key(o.id)]
  if(!s.taken){
    if(car.stolen||!car.actor.parent)return close_(s)
    if(rec&&rec.at!==o.at&&rec.by!==net.id)return close_(s) // somebody else has begun anew
    if(rec&&rec.at===o.at){s.seen=true;if(rec.fight&&!s.fight)fight(s,rec.fight)}
    if(s.seen&&!rec&&!s.taken){s.lost??=clock;if(clock-s.lost>.7||s.fight)back(s)}
    if(rec&&R.stale(rec,now())&&o.by!==net.id&&clock>(s.tidy||0)){s.tidy=clock+3;net.change({[key(o.id)]:null},null,()=>{})}
    if(!s.fight&&t>(T.take?T.take+2.5:R.GRAB/1000))back(s) // whoever began it is gone
    if(car.pursuit)stall(car);else if(s.held&&car.crash!==s.held&&!car.crash)car.crash=s.held
    const u=s.halt.time?Math.min(1,t/s.halt.time):1,e=1-(1-u)**2,q=car.actor.position
    if(s.held&&!s.settled){q.x=s.from.x+(o.x-s.from.x)*e;q.z=s.from.z+(o.z-s.from.z)*e;q.y=ground(q.x,q.z,q.y);car.actor.rotation.y=o.a;car.speed=0;s.settled=u===1}
  }
  // Time runs back for whoever gets in again.
  const v=s.back===undefined?t:s.back-(t-s.since)*1.2
  if(s.back!==undefined&&v<Math.min(T.open,s.back)-.1&&s.people.every(q=>q.state==='in'))return finish(s)
  doors(s,v,t)
  for(const q of s.people){
    if(q.state==='free')continue
    const u=(v-q.at)/q.lasts
    if(u<=0){
      // B2449: through an open door one sees who still sits there.
      if(s.open&&!q.fig)q.fig=person(s,q)
      else if(!s.open&&q.fig){dispose(q.fig);q.fig=null}
      q.state='in';if(q.fig)rising(q,s,R.exitAt(0,q.d,q.side,q.over,q.room),clock)
      if(q.pulled&&T.tug&&t>T.walk&&!q.told){q.told=true;if(distance(car.actor.position)<45){sound.thud(1);const text=said('holds',q.n);s.word=bubble(car.actor,text,2.4,s,false,false,true)}}
      continue}
    if(s.back!==undefined&&!q.fig)continue
    if(q.state==='in'||!q.fig){q.fig??=person(s,q);q.state='way';if(q.pulled)say(q,q.role==='officer'||q.role==='mupo'?'officer':q.mood,clock)}
    // The ones who stand there wait till it is settled that the car is gone.
    if(u>=1&&s.back===undefined&&(s.taken||T.shove||q.role==='officer'||q.role==='mupo')){out(s,q,clock);continue}
    rising(q,s,R.exitAt(u,q.d,q.side,q.over,q.room),clock)
  }
  if(s.word&&(t>T.grip||s.back!==undefined)){clearBubbles(s);s.word=false}
  glass(s)
  if(s.fight)brawl(s,clock)
  if(s.taken&&t>s.clear+.3&&s.people.every(q=>q.state==='free'))close_(s)
}
function doors(s,v,t){
  const {T,o}=s,want=new Map(),put=(side,name,d,u)=>{const k=name+side;want.set(k,{side,name,d,u:Math.max(u,want.get(k)?.u||0)})}
  if(!s.taken)put(o.side,'front',s.d,R.doorNow(v,T)) // afterwards it is in the hands of who got in (acts.js)
  for(const q of s.people){
    if(q.side===o.side&&q.door==='front')continue
    const u=R.smooth(v,q.at-.22,q.at+.06)*(1-R.smooth(v,q.at+q.lasts+.02,q.at+q.lasts+.3))
    put(q.side,q.door,q.d,u)
  }
  for(const [k,g] of s.doors)if(!(want.get(k)?.u>.002)){g.leaf.end();s.doors.delete(k)}
  for(const q of want.values())if(q.u>.002)panel(s,q.side,q.name,q.d).leaf.swing(q.u)
  s.open=[...want.values()].some(q=>q.u>.002)
}
// The car is the player's: here, or told by the state.
function taken(s){
  if(s.taken)return
  s.taken=true;s.glass=null;s.back=undefined
  const f=release(s.car);acts.theft(s.o.by,G.elapsed);startle(s.o.x,s.o.z,'fight',s.o.by===net.id)
  // After a crash: who stood beside it already.
  if(f){
    const [who]=peopleOf(s.o),cop=who.role==='officer'||who.role==='mupo'
    if(cop){if(s.o.by===net.id)robPatrol(f.position.x,f.position.z,who.n,0);dispose(f)}
    else free(s,{...who,mood:angryOr(s.o),fig:f,side:s.o.side},now()/1000)
  }
  if(s.fight){const q=s.fight.q;s.fight=null;if(q.fig)free(s,{...q,mood:'angry'},now()/1000)}
}
const angryOr=o=>{const m=temper(o.id,peopleOf(o)[0]);return m==='holds'||m==='fights'?'angry':m}
function finish(s){
  const {car}=s
  if(!s.taken&&car.actor.parent&&!car.stolen){
    hold(car,false)
    if(car.crash===s.held){car.crash=null;if(!car.pursuit){const j=car.nearest?.()??-1;if(j>=0)car.joins=j;else car.entering=true}}
    if(!wreckOf(car)&&!car.empty)seatPeople(car.actor,glassOf(car))
  }
  close_(s)
}
function close_(s){
  for(const g of s.doors.values())g.leaf.end()
  s.doors.clear();clearBubbles(s)
  for(const q of s.people)if(q.fig&&q.state!=='free'){dispose(q.fig);q.fig=null}
  if(s.held&&s.car.crash===s.held&&!s.taken){s.car.crash=null;if(s.car.nearest){const j=s.car.nearest();if(j>=0)s.car.joins=j;else s.car.entering=true}}
  if(s.fight?.q.fig)dispose(s.fight.q.fig)
  if(scenes.get(s.o.id)===s)scenes.delete(s.o.id)
}

// ---- On their feet.
// Off the street on the side they got out at, and along it from there.
// dir: along it to its back (1) or its front.
export function spots(o,q,side,dir=1){
  const ux=Math.cos(o.a)*side,uz=-Math.sin(o.a)*side,fx=Math.sin(o.a)*dir,fz=Math.cos(o.a)*dir,y=town.height(q.x,q.z)
  const open=(x,z)=>!blocked(x,z,town.height(x,z,y),.35)
  let kerb={x:q.x+ux*1.2,z:q.z+uz*1.2}
  for(let r=1;r<=16;r+=.5){const x=q.x+ux*r,z=q.z+uz*r;if(!open(x,z))break;kerb={x,z};if(!town.onRoad(x,z)){const X=x+ux*.6,Z=z+uz*.6;if(open(X,Z))kerb={x:X,z:Z};break}}
  const go=far=>{let at=kerb;for(let r=1;r<=far;r++){const x=kerb.x+fx*r,z=kerb.z+fz*r;if(!open(x,z))break;at={x,z}}return at}
  return {kerb,away:go(17),off:go(60)}
}
const names={cabbie:'Taksojuht',trucker:'Veokijuht',driver:'Autojuht',fare:'Takso klient',rider:'Kaassõitja'}
// B2443: a figure on its own feet, who does `steps` (carjack-rules.js act()) round what stands at car {x,z,a} of that size: the people of a bus too
// (bus-take.js). ride: the key of what is driven away, when it is no car of the traffic; says(what they do, m): what they say then.
export function walkOff(f,{id,ride,car,size,q,steps,name,lines,says}){
  const clock=now()/1000,m={x:f.position.x,z:f.position.z,a:f.rotation.y,i:0,since:0,steps,clock,began:clock,id,ride,car,size,q,f,says,said:''}
  f.userData.taken=true;stand(f)
  if(!q.folk)folk(f,{name,lines,hit:(kind,from)=>struck(f,q,kind,from)})
  q.folk=true;crowd.add(m);waking();return m
}
function free(s,q,clock){
  const f=q.fig,at={x:f.position.x,z:f.position.z},{kerb,away,off}=spots(s.o,at,q.side)
  const car={x:s.o.x,z:s.o.z,a:s.o.a}
  const m=walkOff(f,{id:s.o.id,car,size:s.size,q,steps:R.story(q.mood,{at,car,size:s.size,kerb,away,off,first:q.seat==='driver'}),name:names[q.role]||'Autojuht',lines:[said(q.role==='fare'?'fare':'angry',q.n),said('gone',q.n)]})
  q.state='free'
  if(s.o.v>R.FALL&&q.pulled&&q.mood!=='holds')knockDown(f,{how:'blow',stay:.9,way:f.rotation.y})
  return m
}
function out(s,q,clock){
  const cop=q.role==='officer'||q.role==='mupo'
  if(cop){
    // On their feet they are an officer of the chase (police-play.js), on the page of whoever laid hands on them.
    const {x,z}=q.fig.position;dispose(q.fig);q.fig=null;q.state='free'
    if(s.o.by===net.id){robPatrol(x,z,q.n,0);s.car.empty=true;if(s.T.shove)stood(s)}
    return
  }
  if(s.T.shove&&q.pulled){
    q.state='free'
    folk(q.fig,{name:names[q.role]||'Autojuht',lines:[said('fights',q.n)],hit:(kind,from)=>struck(q.fig,q,kind,from)});q.folk=true;stand(q.fig)
    s.fighter=q;if(s.o.by===net.id)stood(s)
    return
  }
  free(s,q,clock)
  if(!q.pulled)say(q,q.role==='fare'?'fare':q.mood==='scared'?'scared':'rider',clock)
}
// They stood up to the player: the car is empty now and stays so for a while.
function stood(s){
  const o={...s.o,fight:Math.round(now())},send=n=>net.change({[key(o.id)]:o},null,()=>{if(n>0&&scenes.get(o.id)===s)setTimeout(()=>send(n-1),150)})
  send(4);if(own?.scene===s)own=null
  fight(s,o.fight)
}
function fight(s,at){
  const q=s.fighter;s.seen=true
  s.fight={at,q:q||{},hits:0,next:now()/1000+.5,blow:null,sent:0,clock:now()/1000,goal:null}
}
function struck(f,q,kind,from){
  const s=[...scenes.values()].find(s=>s.fight?.q===q)
  if(!s||kind==='car'||kind==='shot'||kind==='blast'){if(s)beaten(s,kind,from);else{knockDown(f,{how:kind,from,loud:true});scare(f)}return}
  sound.thud(3)
  if(s.o.by===net.id)hitBack(s,from);else net.emit({jackhit:{id:s.o.id,x:+from.x.toFixed(2),z:+from.z.toFixed(2)}})
}
// Whoever was knocked down has had enough, whatever they meant to do.
// B2443: a figure of walkOff() that its own module moves again.
export function callBack(f){for(const m of crowd)if(m.f===f){crowd.delete(m);clearBubbles(m.q)}}
function scare(f){for(const m of crowd)if(m.f===f){m.steps=R.story('scared',{at:m,car:m.car,size:m.size,...spots(m.car,m,m.q.side)}).slice(2);m.i=0;m.since=0}}
function hitBack(s,from){
  const b=s.fight;b.hits++;b.next=Math.max(b.next,now()/1000+.55);b.blow=null;b.reel=now()/1000
  say(b.q,'ouch',now()/1000,b.hits)
  if(b.hits>=R.fight.hits)beaten(s,'blow',from)
}
function beaten(s,how='blow',from=null,told=false){
  const {q}=s.fight||{};if(!q?.fig)return
  const clock=now()/1000
  if(!told)net.emit({jackend:{id:s.o.id,k:'down',how,...from&&{x:+from.x.toFixed(2),z:+from.z.toFixed(2)}}})
  s.fight.q={};s.fighter=null
  const rec=net.state[key(s.o.id)];if(s.o.by===net.id&&rec?.fight)net.change({[key(s.o.id)]:{...rec,out:true}},null,()=>{})
  const m=free(s,{...q,mood:'scared'},clock);m.steps=m.steps.slice(2)
  knockDown(q.fig,{how,from,stay:4.5,loud:true});m.q.after='ouch'
}
// The car stays where it is as long as the one it belongs to is about, or the officer out of it.
const about=s=>[...crowd].some(m=>m.id===s.o.id)||s.car.empty&&G.officers.some(o=>o.userData.who===peopleOf(s.o)[0].n)
function brawl(s,clock){
  const b=s.fight,{q}=b,dt=Math.min(.1,Math.max(0,clock-b.clock));b.clock=clock
  if(!q.fig){
    if(s.o.by!==net.id||b.more||clock-b.at/1000<R.LONG/1000-20)return
    b.more=true
    if(about(s)){const o={...s.o,fight:Math.round(now())};net.change({[key(o.id)]:o},()=>{b.at=o.fight;b.more=false},()=>{b.more=false})}
    else{s.car.empty=false;home(s)}
    return
  }
  const f=q.fig,P=f.position,j=f.userData.joints
  if(isDown(f))return
  if(s.o.by===net.id){
    const far=Math.hypot(p.x-P.x,p.z-P.z),tired=clock-b.at/1000>R.fight.tires||down()
    if(far>R.fight.far||tired||!city()||p.ride){b.home=true;if(!b.told){b.told=true;say(q,down()?'free':'tired',clock)}}
    const back=R.toWorld(s.o,{x:s.o.side*R.places(s.d).mouth.x,z:R.places(s.d).mouth.z})
    const goal=b.home?{go:back,pace:1.8}:{go:{x:p.x+(P.x-p.x)/(far||1)*R.fight.near,z:p.z+(P.z-p.z)/(far||1)*R.fight.near},pace:R.fight.pace}
    b.m??={x:P.x,z:P.z,a:f.rotation.y};const m=b.m;m.steps=[goal,{do:'look',for:9}];m.i=0;m.since=0
    const close=Math.hypot(goal.go.x-P.x,goal.go.z-P.z)<.12
    if(!b.blow&&!close)R.act(m,dt,env(s.o,s.size,false,f))
    if(!b.home){const want=headingTo(P,p);m.a+=Math.atan2(Math.sin(want-m.a),Math.cos(want-m.a))*Math.min(1,dt*9)}
    if(b.home&&close){net.emit({jackend:{id:s.o.id,k:'home'}});home(s);return}
    if(!b.home&&!b.blow&&clock>b.next&&far<1.55){b.blow={at:clock,hit:false};b.next=clock+R.fight.wind[0]+.4*((q.n*7+b.hits)%3)/2}
    if(b.blow&&!b.blow.hit&&clock-b.blow.at>R.fight.wind[1]){b.blow.hit=true;landed(s,f)}
    if(b.blow&&clock-b.blow.at>.95)b.blow=null
    P.set(m.x,ground(m.x,m.z,P.y),m.z);f.rotation.y=m.a
    if(clock-b.sent>.125){b.sent=clock;net.emit({jackf:{id:s.o.id,x:+m.x.toFixed(2),z:+m.z.toFixed(2),a:+m.a.toFixed(2),...b.blow&&{b:Math.round(b.blow.at*1000)}}})}
  }else if(b.goal){
    const k=1-Math.exp(-dt*9);P.x+=(b.goal.x-P.x)*k;P.z+=(b.goal.z-P.z)*k;P.y=ground(P.x,P.z,P.y);f.rotation.y+=Math.atan2(Math.sin(b.goal.a-f.rotation.y),Math.cos(b.goal.a-f.rotation.y))*k
    b.blow=b.goal.b?{at:b.goal.b/1000}:null
  }
  stepNpc(f,clock)
  const since=b.blow?clock-b.blow.at:-1,lead=R.fight.wind[1]-.11
  if(since>=0){if(since<lead){j.arms[1].rotation.set(-.5*R.smooth(since,0,lead),0,.3);j.forearms[1].rotation.x=1.9*R.smooth(since,0,lead);j.arms[0].rotation.set(1.1,0,-.1);j.forearms[0].rotation.x=1.4}else fightPose(j,{k:'punch'},since-lead)}
  else if(b.reel&&clock-b.reel<.5)fightPose(j,{k:'stagger'},clock-b.reel)
  else if(!b.home)fightPose(j,{k:'block'},0)
}
function landed(s,f){
  const from={x:f.position.x,y:f.position.y,z:f.position.z,a:f.rotation.y},t=now()
  if(!reach(from,{x:p.x,y:p.y,z:p.z},'punch')||down()||evading(p.act,t))return
  const kept=guarded(p,from);sound.thud(kept?1:2)
  if(own)drop('Juht ei andnud autot käest')
  G.push={angle:from.a,at:t,duration:.25,distance:kept?.1:.35,used:0}
  damage(kept?2:R.fight.damage,null,'Fists')
}
function home(s){
  const {q}=s.fight;if(q?.fig)dispose(q.fig);if(q)q.fig=null
  s.fight=null;s.fighter=null;for(const q of s.people)q.state='in'
  if(s.o.by===net.id)net.change({[key(s.o.id)]:null},null,()=>{})
  finish(s)
}
// Is there a vehicle at x,z: one of the traffic but `own`, a player's or a parked one. from: who is that close to it already may leave.
const near={cars:[],at:-1}
export function carAt(x,z,own=null,from=null){
  if(G.elapsed-near.at>.25||G.elapsed<near.at){near.at=G.elapsed;near.cars=close().cars.filter(c=>!c.stolen&&c.actor.visible)}
  const on=(q,a,type,x,z)=>{const l=R.toLocal({x:q.x,z:q.z,a},{x,z}),[W,L]=hulls[type]?.size||[1.8,4.4];return Math.abs(l.x)<W/2+.22&&Math.abs(l.z)<L/2+.22}
  const met=(q,a,type)=>on(q,a,type,x,z)&&!(from&&on(q,a,type,from.x,from.z))
  for(const c of near.cars)if(c!==own&&met(c.actor.position,c.actor.rotation.y,c.type))return true
  for(const o of everybody())if(hulls[o.ride]&&met(o,o.a,o.ride))return true
  for(const v of G.rides)if(v!==own&&Math.abs(v.x-x)<12&&Math.abs(v.z-z)<12&&hulls[v.type]&&met(v,v.a,v.type))return true
  return false
}
// What stands in the way of somebody of ours: a car near them, a player, each other, a wall.
function env(car,size,gone,f){
  return {car,size,gone,free(x,z){
    const y=f.position.y
    if(blocked(x,z,y))return false
    for(const o of everybody())if(!o.ride&&!o.seat&&Math.hypot(o.x-x,o.z-z)<.5&&Math.hypot(o.x-f.position.x,o.z-f.position.z)>Math.hypot(o.x-x,o.z-z))return false
    for(const m of crowd)if(m.f!==f&&!m.f.userData.laid&&Math.hypot(m.x-x,m.z-z)<.5&&Math.hypot(m.x-f.position.x,m.z-f.position.z)>Math.hypot(m.x-x,m.z-z))return false
    return !carAt(x,z,null,f.position)
  }}
}
function live(m,clock){
  const {f,q}=m
  if(!f.parent){crowd.delete(m);return}
  if(isDown(f)){m.clock=clock;return}
  // Where the car is now: where it stood, or under way with whoever took it.
  const v=net.state[m.ride||rideKey(m.id)],by=v&&(v.owner===net.id?p:w.others.find(o=>o.id===v.owner))
  const at=by?.ride?{x:by.x,z:by.z,a:by.a}:v||m.car;m.gone=m.gone||Math.hypot(at.x-m.car.x,at.z-m.car.z)>1.2
  // The way round it is round where it stands now: in the player's hands it settles a little.
  const car=!m.gone&&Number.isFinite(at.a)?{x:at.x,z:at.z,a:at.a}:m.car
  let did=null
  for(let n=0;m.clock+STEP<=clock&&n<8;n++,m.clock+=STEP)did=R.act(m,STEP,env(car,m.size,m.gone,f))
  if(clock-m.clock>1)m.clock=clock
  if(did)m.did=did
  f.position.set(m.x,ground(m.x,m.z,f.position.y),m.z)
  did=m.did
  if(did&&!did.speed&&['fist','plead','hands','despair','film','scold'].includes(did.do)){const want=headingTo(m,at);m.a+=Math.atan2(Math.sin(want-m.a),Math.cos(want-m.a))*.15}
  f.rotation.y=m.a;stepNpc(f,clock);pose(f.userData.joints,did,clock,m)
  if(did&&m.said!==m.i+did.do){
    m.said=m.i+did.do
    if(m.says){const kind=m.says(did,m);if(kind)say(q,kind,clock,m.i)}
    else if(did.do==='phone')say(q,'call',clock);else if(did.do==='fist')say(q,m.gone?'gone':q.role==='cabbie'||q.role==='trucker'?q.role:'angry',clock,m.i);else if(did.do==='plead')say(q,'pleading',clock);else if(did.do==='hands')say(q,'scared',clock,1)
  }
  if(did?.do==='thump'&&Math.floor(clock*3.2)!==m.beat){m.beat=Math.floor(clock*3.2);if(distance(f.position)<30)sound.thud(1)}
  const far=distance(f.position)
  if(far>140||did?.done&&(!town.seen(f.position)||clock-m.began>150)||clock-m.began>240){dispose(f);crowd.delete(m)}
}
// The phone somebody films with.
function held(arm){if(!arm.userData.phone){const g=arm.userData.phone=group(arm,0,-.3,0);box(g,0x1a1f28,0,0,-.04,.085,.17,.018)}arm.userData.phone.visible=true}
function pose(j,did,t,m){
  if(did?.do!=='film'){const q=j.forearms[1].userData.phone;if(q)q.visible=false}
  const {body,arms,forearms}=j,k=did?.do,both=(x,z,bend)=>{for(let i=0;i<2;i++){arms[i].rotation.set(x,0,(i?1:-1)*z);forearms[i].rotation.set(bend,0,0)}}
  if(!did)return
  if(k==='stumble'){const u=Math.min(1,(did.age||0)/.55);body.rotation.x=-.5*Math.sin(Math.PI*u);hinge(body);both(.5,.9,.5)}
  else if(k==='hands'||did.hands)both(2.5+.06*Math.sin(t*19),.3,.45)
  else if(k==='fist'){both(.15,.15,.2);arms[1].rotation.set(2.1+.35*Math.sin(t*13),0,.12);forearms[1].rotation.x=1.1;body.rotation.x=-.1;hinge(body)}
  else if(k==='plead'){both(1.15+.08*Math.sin(t*5),-.18,.75);body.rotation.x=-.16;hinge(body)}
  else if(k==='despair'){both(2.35,.5,2.2);body.rotation.x=-.12;hinge(body)}
  else if(k==='thump'){both(1.35+.4*Math.sin(t*20),.05,.3);body.rotation.x=-.25;hinge(body)}
  else if(k==='film'){arms[1].rotation.set(1.28,0,-.12);forearms[1].rotation.set(.55,0,0);held(forearms[1])}
  else if(k==='scold'){arms[0].rotation.set(.25,0,-.5);forearms[0].rotation.set(1.3,0,0);arms[1].rotation.set(1.25+.1*Math.sin(t*7),0,.1);forearms[1].rotation.set(.9+.45*Math.sin(t*7),0,0);body.rotation.x=-.14;hinge(body)}
  else if(k==='phone'){arms[1].rotation.set(.3,0,.2);forearms[1].rotation.set(2.35,0,0)}
}

// ---- The hooks. 109: after the accidents (105), which hold a crashed car, and before the players move.
const waking=onFrame(109,()=>{
  const list=listed(net.state)
  if(!city()){for(const s of [...scenes.values()])close_(s);return seldom}
  for(const o of list)if(o.by!==net.id&&!scenes.has(o.id)&&!R.stale(o,now())){
    if(o.fight){const car=find(o.id);if(car&&!car.crash&&Math.hypot(o.x-p.x,o.z-p.z)<200)late(o,car)}else if(now()-o.at<R.GRAB)scene(o)
  }else if(o.by!==net.id&&R.stale(o,now())&&!scenes.has(o.id)&&G.elapsed>tidied){tidied=G.elapsed+3;net.change({[key(o.id)]:null},null,()=>{})}
  for(const s of [...scenes.values()])play(s)
  for(const m of crowd)live(m,now()/1000)
  if(!scenes.size&&!crowd.size&&!list.length)return seldom
})
let tidied=0
// Came by while two were at it: the car stands empty, its driver shows with the next word of the fight.
function late(o,car){const s=scene(o,car);if(!s)return;for(const q of s.people)q.state='free';const q=s.people.find(q=>q.pulled);fight(s,o.fight);if(q&&!o.out&&!o.police&&!o.mupo){q.fig=person(s,q);s.fight.q=q}}
// 221: where the player stands meanwhile, after the walking (220) has had its say.
const walking=onFrame(221,()=>{
  if(!own)return seldom
  const {scene:s}=own,t=age(s)
  if(!city()||!net.online||down()||G.push||p.seat||G.rescue||w.game)return drop('Jäi pooleli')
  if(p.ride){own=null;return}
  if(p.moving&&!own.moved)return drop('Jätsid auto sinnapaika')
  own.moved=own.moved&&p.moving
  if(s.back!==undefined||s.lost===true||s.taken)return void(own=null)
  const at=R.taker(Math.min(t,s.T.end),s.T,s.way,s.o.side),q=R.toWorld(s.o,at)
  if(blocked(q.x,q.z,p.y,.2))return drop('Uksele ei pääse ligi')
  p.x=q.x;p.z=q.z;p.a=Math.atan2(Math.sin(s.o.a+at.a),Math.cos(s.o.a+at.a));p.moving=at.walking;p.speed=0
  if(s.T.shove&&t>=s.T.shove&&!s.shoved){s.shoved=true;sound.thud(2)}
  if(s.T.take&&t>=s.T.take&&own.ours&&!own.taking)take(s)
})
// The hand on the handle. B2453: also of whoever gets into an empty one (board.js).
export function reaching(o,q,side){
  const j=o?.body?.userData.joints,mine=side>0?1:0;if(!j||o.act||!(q.reach>0))return
  j.arms[mine].rotation.x=1.25*q.reach+.15*q.jerk;j.forearms[mine].rotation.x=.2*q.reach
}
// 472.5: the arms of whoever does it, once every player has their pose (sync.js 470).
const arms=onFrame(472.5,()=>{
  if(!scenes.size)return seldom
  for(const s of scenes.values()){
    const o=s.o.by===net.id?G.actors.get('me'):G.actors.get(s.o.by)
    // Whoever waits on the back seat till the player is in is still seen there, in the car that is the player's now.
    if(s.taken&&o?.userData?.people)seatPeople(o,codeOf(o.userData.people%256,seatsOf([{seat:'driver'},...s.people.filter(q=>q.state==='in'&&!q.fig)])))
    if(s.taken||s.back!==undefined)continue
    const j=o?.body?.userData.joints
    if(!j||o.act||playerOf(s.o.by===net.id?'me':s.o.by)?.ride)continue
    const q=R.taker(age(s),s.T,s.way,s.o.side),mine=s.o.side>0?1:0;if(age(s)>s.T.end+.3)continue
    if(q.reach>0)reaching(o,q,s.o.side)
    if(q.hold>0)for(const i of [0,1]){j.arms[i].rotation.x=1.02*q.hold;j.forearms[i].rotation.x=.3+.35*q.pull}
    if(q.pull||q.reel){j.body.rotation.x=.3*q.pull+.35*q.reel;hinge(j.body);if(q.reel)for(const i of [0,1])j.arms[i].rotation.set(.9*q.reel,0,(i?1:-1)*1.1*q.reel)}
    o.body.userData.outline?.()
  }
})
onPrompt(29,()=>own?true:false)
onEvent(131,(e,by)=>{
  const o=e.jackf||e.jackend||e.jackhit,s=o&&typeof o.id==='string'&&scenes.get(o.id)
  if(!s?.fight)return
  const fine=Number.isFinite(o.x)&&Number.isFinite(o.z)&&Math.hypot(o.x-s.o.x,o.z-s.o.z)<80
  if(e.jackhit){if(s.o.by===net.id&&fine&&s.fight.q.fig&&Math.hypot(o.x-s.fight.q.fig.position.x,o.z-s.fight.q.fig.position.z)<3)hitBack(s,{x:o.x,z:o.z});return}
  if(by!==s.o.by||by===net.id)return
  if(e.jackf){if(fine&&Number.isFinite(o.a))s.fight.goal=o}
  else if(o.k==='down')beaten(s,['blow','car','shot','blast'].includes(o.how)?o.how:'blow',fine?{x:o.x,z:o.z}:null,true)
  else if(o.k==='home')home(s)
})
// The traffic waits for them.
const movers=[]
onSetup(()=>town.movers.push(()=>{
  movers.length=0
  for(const m of crowd)movers.push({x:m.x,y:m.f.position.y,z:m.z,a:m.a,v:m.did?.speed||0})
  for(const s of scenes.values()){
    const y=s.car.actor.position.y
    if(s.fight?.q.fig){const {x,z}=s.fight.q.fig.position;movers.push({x,y,z,a:0,v:0})}
    // Nor does anybody drive through where they are about to get out.
    else if(!s.fight)for(const q of s.people)if(q.state!=='free'&&s.back===undefined){const o=R.places(q.d,q.room).out,at=R.toWorld(s.o,{x:q.side*o.x,z:o.z});movers.push({x:at.x,y,z:at.z,a:0,v:0})}
  }
  return movers
}))
G.carjack=begin
G.carjacked=id=>{const s=scenes.get(id);if(s)taken(s)}
testApi({carjack:{begin:id=>begin(find(id)),find,scenes,crowd,people:id=>{const c=find(id);return c&&peopleOf(c)},get own(){return own},temper:id=>{const c=find(id);return c&&R.moodAt({id,type:c.type,side:-1,police:c.police,mupo:c.mupo,taxi:c.taxi})?.mood}}})
