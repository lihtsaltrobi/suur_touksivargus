// B2084: what goes on in the casino's rooms. They are made ahead, a few milliseconds a picture, when somebody comes near the house, and kept while one
// is about; the hall's doors open when the hall stands. Walls, stairs, galleries and the lift (the shared one, mall-lift.js), the people (people.js),
// the stage's hours, sound (music.js), drinks at the round bar. The tables and machines say that they open soon until a game adds itself
// (seat.js addTable). Chips and the cashier: till.js, cashier.js (B2070).
import {readied} from '../../precompile.js'
import {isWebGPU} from '../../renderer-rules.js'
import {T,group} from '../../art.js'
import {finish} from '../../build-steps.js'
import {sharer,work} from '../../picture-share.js'
import {frame} from '../../venues.js'
import {mallLift} from '../../mall-lift.js'
import {stageBus} from '../../stage-audio.js'
import {clockText} from '../../clock.js'
import {buy,priceOf,effect} from '../../shop-rules.js'
import {give} from '../../snack.js'
import {releaseMouse} from '../../input.js'
import {toast} from '../../hud.js'
import {sending} from '../../paper.js'
import * as sound from '../../sound.js'
import {G,onFrame,seldom,testApi,p,stats,net,ui,touch,scene,camera,renderer} from '../../game.js'
import {fill} from './index.js'
import {rooms} from './room.js'
import {people} from './people.js'
import {L,house,low,high,hallDoor,floorAt,lidOver,zoneOf,isUp,inShaft,onDeck} from './plan.js'
import {setNow,nextSet,sets} from './folk-rules.js'
import {reach,games,places} from './places.js'
import {shop,drinks,roles,said,soon} from './lines.js'
import {marker} from './front-rules.js'
import {openTill,shutTill,tickTill,till} from './till.js'
import {counterNear,openCashier,paying,tickCashier,viewCashier,leaveCashier} from './cashier.js'
import {openSeats,tickSeats,viewSeat,keySeat,shutSeats,taken,crowd} from './seat.js'
import './pokker/table.js'
import './rulett/table.js'
import './blackjack/table.js'
import './automaat/table.js' // B2082
import {turnWheel} from './onneratas/table.js'
import {trackOf,setSongs,room as hum,hush} from './music.js'

const NEAR=75,FAR=190,turn=sharer(2),bus=stageBus('kasiino',.5),waitingLow=[...low,hallDoor],levels=new Map(house.levels.map(l=>[l.n,l]))
let A=null,folk=null,job=null,w=null,lift=null,liftRoot=null,zone='fuajee',greeted=false,turns=0,track='',objective=''
const shown={fuajee:true,saal:false,pokker:false}
// ---- Making them, ahead of the visit.
function begin(){
  const phone=!!touch.on;A=rooms({phone});folk=people({phone});A.root.add(folk.root)
}
function drop(){stop();A.free();folk.free();A=folk=job=null}
// The rooms first; the foyer's staff between the foyer and the hall, the rest after.
function* build(){
  begin();const s=A.steps;while(!A.ready.fuajee){s.next();yield}
  while(!folk.foyer){folk.steps.next();yield}
  while(!A.ready.saal){s.next();yield}
  while(!folk.enough){folk.steps.next();yield}
  while(!s.next().done)yield
  while(!folk.steps.next().done)yield
}
// What the card has not seen yet stops the picture when it is first drawn, and all of it at once is a third of a second at the door. So while one still
// walks up to it, one thing a picture is sent ahead: the programs, the pictures, then three corners of every mesh, drawn deep under the street.
let ahead=null
// Under WebGPU each thing goes through its whole first drawing without a trace (precompile.js readied), the foyer's first, some at a time: else the first
// pictures behind the door showed the sky where the walls were not ready yet. For that the rooms hang in the scene, hidden, till one enters.
const SOME=4
function* drawnAhead(rooms){
  const holder=group(scene),pairs=[];holder.visible=false;holder.name='Kasiino ette'
  if(!rooms.root.parent)holder.add(rooms.root)
  const take=r=>r.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&!pairs.some(e=>e[0]===o))pairs.push([o,o.material])})
  take(rooms.zones.fuajee);take(rooms.root)
  try{for(let i=0;i<pairs.length;i+=SOME){const ready=readied(pairs.slice(i,i+SOME));while(ready&&!ready())yield}}
  finally{if(rooms.root.parent===holder)holder.remove(rooms.root);scene.remove(holder)}
}
function* sent(rooms){
  const gpu=isWebGPU(renderer)
  let made=false;const done=()=>{made=true};if(gpu)done();else try{Promise.resolve(renderer.compileAsync(rooms.root,camera,scene)).then(done,done)}catch{done()}
  while(!made)yield
  for(const t of rooms.pictures){if(t.image.width*t.image.height>3e5&&!t.image.data)yield* sending(t);renderer.initTexture?.(t);yield}
  if(gpu)return yield* drawnAhead(rooms)
  const q=new T.Mesh(),list=[];rooms.root.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&!list.some(e=>e.geometry===o.geometry))list.push(o)});q.frustumCulled=q.castShadow=false;q.name='Kasiino ette';scene.add(q)
  try{for(const o of list){const g=o.geometry,{start,count}=g.drawRange;q.geometry=g;q.material=o.material;q.renderOrder=o.renderOrder;q.receiveShadow=o.receiveShadow;q.position.set(camera.position.x,-90,camera.position.z);g.setDrawRange(0,3);try{yield}finally{g.setDrawRange(start,count)}}}
  finally{scene.remove(q)}
}
const stop=()=>{ahead?.return();ahead=null}
onFrame(312,()=>{
  if(w)return void(job&&work(turn,job,4)?.done&&(job=null))
  if(ahead&&!document.hidden&&ahead.next().done)ahead=null
  const d=Math.hypot(p.x-marker.x,p.z-marker.z)
  if(A&&d>FAR)drop()
  if(d>NEAR||p.room!=='city')return seldom
  if(!A)job=build();if(job&&work(turn,job,2)?.done){job=null;ahead=sent(A)}
})
// ---- In and out.
function enter(world){
  w=world;stop();if(!A)job=build()
  while(!A?.ready.fuajee)if(job.next().done)break // somebody came straight from the map: the foyer is made at once
  Object.defineProperty(w.game,'carries',{get:()=>!!lift?.carries,configurable:true}) // view.js: the camera goes with the lift
  for(const n in shown)A.zones[n].visible=shown[n]=n==='fuajee' // seen in the very first picture, before the camera asks (show)
  for(const d of Object.values(A.doors))for(const g of d.leaves)g.visible=d===A.doors.saal
  w.root.add(A.root);w.shell={f:frame(0,0,0),place:{kind:'kodu'},h:L.H,size:{half:L.X,back:-L.Z}};w.lid={y:L.foyer.H,back:-99}
  liftRoot=group(w.root);lift=mallLift(house,liftRoot);liftRoot.traverse(o=>{o.castShadow=o.receiveShadow=false})
  greeted=false;zone='fuajee';track=''
  w.solids=A.ready.saal?low:waitingLow;p.y=.09;openTill();crowd.list=folk.list;openSeats(w.root)
}
function exit(){crowd.list=null;shutSeats();leaveCashier();shutTill();A.root.removeFromParent();lift.exit();bus.quiet();hush();liftRoot=lift=w=null}
// ---- Doors: they open for whoever comes near, and shut when nobody is.
function near(x,z,r){
  if(Math.hypot(p.x-x,p.z-z)<r&&p.y<2)return true
  for(const q of w.others)if(Math.hypot(q.x-x,q.z-z)<r&&q.y<2)return true
  for(const f of folk.list)if(f.how==='walk'&&f.y<1&&Math.hypot(f.x-x,f.z-z)<r*.7)return true
  return false
}
function doors(dt){
  const step=(d,on)=>{const to=on?1:0,v=d.open+Math.sign(to-d.open)*Math.min(Math.abs(to-d.open),dt*1.7);if(v!==d.open){d.set(v*v*(3-2*v));d.open=v}}
  if(A.ready.fuajee)step(A.doors.saal,A.ready.saal&&folk.enough&&near(0,L.Z,4.6))
  if(A.ready.pokker)step(A.doors.pokker,near(L.poker.door.x,L.back,3.4))
}
function show(camera){
  const c=camera.position,z=zoneOf(c.x,c.z,c.y),ds=A.doors.saal?.open>0,dp=A.doors.pokker?.open>0,is=n=>z===n||zone===n
  shown.fuajee=is('fuajee')||ds&&is('saal');shown.saal=A.ready.saal&&(is('saal')||ds||dp);shown.pokker=A.ready.pokker&&(is('pokker')||dp)
  for(const n in shown)if(A.zones[n].visible!==shown[n])A.zones[n].visible=shown[n]
  if(liftRoot.visible!==shown.saal)liftRoot.visible=shown.saal
  if(A.doors.saal){const v=shown.fuajee||shown.saal;for(const g of A.doors.saal.leaves)g.visible=v&&!(A.doors.saal.open>.6&&Math.hypot(c.x-g.position.x*.9,c.z-L.Z+.8)<1.9)}if(A.doors.pokker){const v=shown.saal||shown.pokker;for(const g of A.doors.pokker.leaves)g.visible=v}
}
// ---- What one may do: talk, drink, look at the tables.
const say=(role,who)=>{const l=said[role];releaseMouse();ui.choose(roles[role],l[turns++%l.length],[['Selge',()=>{}]],who?{who}:{here:true})}
const menu=who=>{releaseMouse();ui.choose(roles.baar,said.baar[0],[...drinks.map(d=>[d.name+' · €'+priceOf(d)+' · '+effect(d),()=>{
  if(stats.snack)return toast('Joo enne ära, mis käes on · F')
  const r=buy(stats,shop,d.id);toast(r.ok?r.text.replace('söö F-iga','joo F-iga'):r.text);if(!r.ok)return;sound.pour(1);give(r.food)
}]),['Vaatan veel',()=>{}]],who?{who}:{here:true})}
const tell=(name,text)=>()=>{releaseMouse();ui.choose(name,text,[['Jään ootama',()=>{}]],{here:true})}
const dealerOf=q=>{for(const f of folk.list)if(f.kind==='staff'&&f.on&&q.dealer&&Math.hypot(f.x-q.dealer.x,f.z-q.dealer.z)<.3)return f.o;return null}
const by=(x,z,r)=>Math.hypot(p.x-x,p.z-z)<r
function prompts(minutes){
  const up=isUp(p.y);if(lift.prompt(up?2:1))return
  if(up){
    if(by(L.vip.x,-L.Z+1.6,2.2))return w.prompt('E','VIP-lift · avame peagi',tell('VIP-korrus',soon.vip))
    if(by(L.salon.x,-L.Z+1.6,2.2))return w.prompt('E','Privaatsaal · avame peagi',tell('Privaatsaal',soon.privaat));return
  }
  const f=folk.close,r=Math.hypot(p.x,p.z),till=counterNear()
  if(till)return w.prompt('E','Kassa · vaheta žetoone',()=>openCashier(till))
  // B2081: two chairs of the blackjack tables stand by the bar: the nearer one counts.
  const q=reach(p.x,p.z);if(r<L.bar.r1+1.8&&r>L.bar.r1-.2&&!(q&&q.d<r-L.bar.r1))return w.prompt('E','Osta juua',()=>menu(f?.how==='baar'?f.o:null))
  if(q){const g=games.get(q.place.kind),{place}=q,seat=q.seat;return g?w.prompt('E',typeof g.label==='function'?g.label(place,seat):g.label||place.name,()=>g.start(place,seat)):w.prompt('E',place.name+' · avame peagi',place.dealer?()=>say(place.kind,dealerOf(place)):tell(place.name,soon[place.kind]))}
  if(f&&f.kind==='staff')return w.prompt('E','Räägi · '+roles[f.q.role].toLowerCase(),()=>say(f.q.role,f.o))
  if(f)return w.prompt('E','Räägi · '+roles[f.q.role].toLowerCase(),()=>say(f.q.role,f.o))
  if(by(L.staff.x,L.back,1.8))return w.prompt('E','Töötajate uks',tell('Töötajate uks',soon.tootajad))
  if(Math.abs(p.x)<L.stage.half&&p.z<L.back+2.6&&p.z>L.back+.5){const n=nextSet(minutes);return w.prompt('E','Lava kava',tell('Lava kava',sets.map(s=>clockText(s.at)+' '+s.name).join(' · ')+'. Järgmisena „'+n.name+'“ kell '+clockText(n.at)+'.'))}
}
// ---- Every picture.
let playing=-1,since=0 // the set whose music is on, and the second it began
function sounds(t,set){
  const inside=zone==='fuajee'?.35:zone==='pokker'?.4:isUp(p.y)?.8:1
  if(set){const i=sets.findIndex(s=>s.at===set.at);if(playing!==i){playing=i;since=Math.floor(t-set.since*1.875+3)}bus.play(set.since>3?trackOf(setSongs[i],since):null,inside*.9,t)}
  else playing=-1,bus.play(trackOf('saal',Math.floor(t/3600)*3600),inside*.45,t)
  hum(inside*(A.ready.saal?1:0),t)
}
function tick(dt){
  const t=net.now()/1000,minutes=G.minutes,set=setNow(minutes),up=isUp(p.y)
  zone=zoneOf(p.x,p.z,p.y);doors(dt);lift.carry(dt)
  w.solids=A.ready.saal&&folk.enough?lift.solids(levels.get(up?2:1)):waitingLow;lift.draw(dt,up?2:1)
  w.lid.y=inShaft(p.x,p.z)?lift.y+2.85:Math.max(p.y+2.3,lidOver(p.x,p.z,p.y))
  if(A.wheel)turnWheel(A.wheel,net.now())
  folk.move(t,dt,G.elapsed,set,p,shown,zoneOf,taken,camera.position)
  if(!greeted&&p.z<25.2){greeted=true;for(const f of folk.list)if(f.how==='valvur')f.hi=t;toast('Valvur: „Tere tulemast! Kuldne Tamm on täiskasvanutele.“')}
  tickTill();tickCashier(dt);const game=tickSeats(dt,net.now(),shown);sounds(t,set)
  if(game)return objective=game
  if(!paying())prompts(minutes)
  objective=!A.ready.saal||!folk.enough?'Kuldne Tamm · saali uksed avatakse kohe':'Kuldne Tamm · '+(set?'laval „'+set.name+'“':'laval kell '+clockText(nextSet(minutes).at))
  return objective
}
// The camera stays under the galleries and in the rooms: the lid of the place it is over, not only of the player's.
function view(camera){
  const taken=viewCashier(camera)||viewSeat(camera);if(taken){show(camera);return taken}
  const c=camera.position;show(camera)
  if(lift.riding)c.y=Math.min(c.y,lift.y+2.6)
  else{const top=isUp(p.y)?L.H-.3:lidOver(c.x,c.z,0)-.25;if(c.y>top&&top>p.y+1)c.y=top;if(isUp(p.y)&&onDeck(c.x,c.z)&&c.y<L.deck+.3)c.y=L.deck+.3}
  return false
}
fill({enter,exit,tick,view,key:keySeat,arm:(...a)=>lift?lift.arm(...a):Infinity,lift:house.lift,floor:(x,z,y)=>lift?.floor(x,z,y)??floorAt(x,z,y)})
testApi({casino:{get rooms(){return A},get folk(){return folk},get lift(){return lift},shown,places,show,till,make:()=>{if(!A)job=build();finish(job||(function*(){})());job=null},get done(){return !!A&&!job},get sent(){return !!A&&!job&&!ahead}}})
