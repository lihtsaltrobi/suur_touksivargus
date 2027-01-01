// B2116: life on the road of the long-haul driver on the page: the yawns and the dark edge, what happens on the way (a tree over the road, a
// moose, a check …) and what one does about it, who comes along and tells a story, the rest stops at real petrol stations, the escort car
// of a wide load, the radio of a column. The rules are haul-life-rules.js, the server decides and counts (server/haul-life.mjs), the words
// are haul-life-lines.js. Without a haul and away from the rest stops nothing runs here but a look now and then.
import * as L from './haul-life-rules.js'
import {words,yawns,riders,calls} from './haul-life-lines.js'
import {stops,nearest,atStop,REACH} from './haul-stops.js'
import {ahead,aside} from './haul-ahead.js'
import {over} from './screen.js'
import {spruce,board,cone,escort} from './haul-life-art.js'
import {loads,along,tailOf,TAIL,inYard} from './haul-rules.js'
import {byId} from './haul-places.js'
import {me,t,job,atWheel,roadStep,send,metres,onSaid} from './haul.js'
import * as beasts from './beasts-art.js'
import {vest} from './business-people.js'
import {patrolCar,dress} from './patrol.js'
import {pedestrian,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {headingTo} from './facing.js'
import {chauffeur} from './chauffeur.js'
import {freeSeat} from './hitch-rules.js'
import {setExtras,slab} from './props-rules.js'
import {releaseMouse} from './input.js'
import {way as guide} from './business.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,w,p,ui,net,town,scene,outside,down,onSetup,onFrame,onPrompt,ask,testApi,distance,floor,seldom} from './game.js'

const pick=l=>l[Math.floor(Math.random()*l.length)]
const roadsNear=()=>{const l=[];for(const o of town.tiles.values())if(Math.abs(o.x-p.x)<620&&Math.abs(o.z-p.z)<620)l.push(...o.ways);return l}
export const state={column:[],along:[],asked:0}
const watchers=new Set();export const onLife=f=>watchers.add(f)

// ---- Tired: the edge of the picture darkens, a yawn now and then. A plain layer over the picture: no pass, no shader.
let veil=null,shade=-1,yawnAt=0,napTill=0
function dark(n){
  if(!veil){if(!n)return;veil=document.createElement('div');veil.id='haul-veil';over(veil)}
  if(n!==shade){shade=n;veil.style.opacity=n;veil.style.display=n||napTill?'':'none'}
}
function drowse(){
  const n=me&&atWheel()&&!napTill?L.edge(me.tired):0;dark(n?Math.round((.25+n*.6)*20)/20:0)
  if(!n||Math.abs(p.speed||0)<4||G.elapsed<yawnAt)return
  if(yawnAt){toast(pick(yawns));veil.classList.add('yawn');setTimeout(()=>veil.classList.remove('yawn'),1500)}
  yawnAt=G.elapsed+(me.tired>=L.tired.heavy?55:95)+Math.random()*30
}
function nap(){if(!veil){dark(.01)}napTill=G.elapsed+2.2;veil.style.display='';veil.classList.add('nap');setTimeout(()=>{napTill=0;veil.classList.remove('nap');shade=-1},2200)}
export const rest=id=>send({rest:id})

// ---- What happens on the way. at: {x, z, a, width} where it stands; set: what is drawn there; work: hands at it.
let ev=null
const blocks=[]
// The officer in plain dark clothes under the vest.
const officer={model:0,skin:0,hair:1,hairColor:4,gear:0,bag:3,jewel:0,tall:6,mass:6,fit:[5,3,1,3,1,2]}
const person=(x,z,look,who,colour,profile)=>{const o=pedestrian(scene,look,profile,true);o.position.set(x,floor(x,z),z);folk(o,{name:who,model:o,talk:false,role:true});if(colour!=null)vest(o,colour);return o}
const drop=()=>{if(!ev)return;for(const o of ev.set)dispose(o);setExtras('haul-life',[]);blocks.length=0;ev=null}
function begin(){
  const q=me?.life;if(!q||!job()){drop();return}
  if(ev?.id===q.id)return
  drop();ev={id:q.id,q,set:[],at:null,tries:0,from:metres(),work:null,said:false,next:0}
  toast(words[q.id].see);sound[q.id==='rehv'?'thud':'beep'](q.id==='rehv'?6:undefined)
}
// Where it can stand: on the road ahead, as far as one needs to stop; what is close by the lorry waits till it stands.
function stage(){
  const e=ev,kind=L.events[e.id].at;if(e.at||G.elapsed<e.next)return;e.next=G.elapsed+.8
  if(kind==='road'||kind==='side'){
    const far=Math.max(75,Math.min(170,60+Math.abs(p.speed||0)**2/5)),q=atWheel()&&ahead(roadsNear(),p.x,p.z,p.a,far);if(!q||!town.current(q.x,q.z)?.built){e.tries++;return}
    e.at=q;return build(e,q)
  }
  if(!t||Math.abs(p.speed||0)>.5)return
  if(kind==='self')return void(e.at={...spot(TAIL-2.1,1.9),here:true}) // beside the last axle, on the side of the verge
  if(kind==='park'){const q=spot(TAIL+.9,.5);e.at={...q,here:true};const o=person(q.x,q.z,2,words.varas.who,null);o.rotation.y=headingTo(q,{x:t.x,z:t.z});e.man=o;e.set.push(o);return}
  const c=Math.cos(p.a),s=Math.sin(p.a),q={x:p.x-c*2.6-s*1.4,z:p.z+s*2.6-c*1.4} // before the driver's door
  e.at={...q,here:true};e.man=person(q.x,q.z,1,words[e.id].who,2);e.set.push(e.man)
}
const spot=(d,side)=>{const [x,z]=along(t,d,side);return {x,z}}
function build(e,q){
  const y=(x,z)=>floor(x,z)
  if(e.id==='puu'){
    // From the verge over one's own lane; its top hangs over the other one.
    const m=aside(q,q.width*.12),g=spruce(scene,Math.max(7.5,q.width+2));g.position.set(m.x,y(m.x,m.z)-.05,m.z);g.rotation.y=q.a+Math.PI;e.set.push(g)
    setExtras('haul-life',[slab(m.x,m.z,Math.max(6.5,q.width),1.1,y(m.x,m.z)+1.1,q.a)]);blocks.push({x:m.x,y:y(m.x,m.z),z:m.z});e.solid=true;return
  }
  if(e.id==='poder'){
    const m=aside(q,q.width*.2);e.moose={...m,go:0};blocks.push({x:m.x,y:y(m.x,m.z),z:m.z})
    if(!beasts.loaded())beasts.load();return
  }
  const m=aside(q,q.width/2+1.5),b=aside(q,q.width/2+2.6),o=person(m.x,m.z,e.id==='haal'?rider(e.q.who).look:e.id==='kaal'?0:1,words[e.id].who,{kaal:1}[e.id]??null,e.id==='politsei'?officer:undefined)
  if(e.id==='politsei')dress(o,'POLITSEI')
  o.rotation.y=q.a+Math.PI/2;e.man=o;e.set.push(o)
  if(e.id==='haal'){const j=o.userData.joints;if(j){e.thumb=j}return}
  const g=board(scene,words[e.id].sign,e.id==='kaal'?'#2f6b4a':'#1f4e8c');g.position.set(b.x,y(b.x,b.z),b.z);g.rotation.y=q.a;e.set.push(g)
  setExtras('haul-life',[slab(b.x,b.z,1.3,.2,y(b.x,b.z)+1.6,q.a)])
  if(e.id==='politsei'){const c=aside({...q,x:q.x-Math.sin(q.a)*8,z:q.z-Math.cos(q.a)*8},q.width/2+2.4),v=patrolCar(scene);v.position.set(c.x,y(c.x,c.z)+.08,c.z);v.rotation.y=q.a;e.set.push(v);setExtras('haul-life',[slab(b.x,b.z,1.3,.2,y(b.x,b.z)+1.6,q.a),slab(c.x,c.z,1.9,4.4,y(c.x,c.z)+1.5,q.a)])}
  else for(const k of [-1,0,1]){const c=aside({...q,x:q.x-Math.sin(q.a)*k*2.4,z:q.z-Math.cos(q.a)*k*2.4},q.width/2+.5),o2=cone(scene,c.x,c.z);o2.position.y=y(c.x,c.z);e.set.push(o2)}
}
const rider=id=>riders.find(r=>r.id===id)||riders[0]
function moose(e,dt){
  const m=e.moose;if(!m.o){if(!beasts.loaded())return;m.o=beasts.beast(scene,'poder',{buck:true});m.o.name='Põder';e.set.push(m.o);m.o.rotation.order='YXZ'}
  if(!m.go){m.o.position.set(m.x,floor(m.x,m.z),m.z);m.o.rotation.y=headingTo(m,p);m.o.userData.pose('look',Math.floor(G.elapsed/2.5)%2);if(distance(m)<9&&Math.abs(p.speed||0)>4)away(m,true);return}
  m.go+=dt;const v=m.fast?7:2.2,a=m.dir;m.x-=Math.sin(a)*v*dt;m.z-=Math.cos(a)*v*dt;m.o.position.set(m.x,floor(m.x,m.z),m.z);m.o.rotation.y=a;m.o.userData.pose(m.fast?'run':'walk',Math.floor(m.go*(m.fast?9:7)))
}
function away(m,fast){if(m.go)return;m.go=.01;m.fast=fast;m.dir=ev.at.a-Math.PI/2;blocks.length=0;if(fast)answer(-1)}
const answer=way=>{const e=ev;if(!e||e.sent&&performance.now()-e.sent<1500)return;e.sent=performance.now();send({life:{id:e.id,way}})}
// Done: what stood there goes, the moose on its own legs.
function done(m){
  const e=ev,q=words[m.id],say=m.way===-1?q.pass:m.id==='haal'&&m.way===0?'':q.ways[m.way]?.[1];if(m.waived)toast('Raha ei olnud · jäi hoiatuseks');else if(say)toast((m.fine?'Trahv €'+m.fine+' · ':'')+say)
  if(m.id==='rehv'||m.id==='puu'){if(m.way===0)sound.thud(2);else sound.clang(5)}
  if(m.id==='haal'&&m.way===0){piece=0;story()}
  if(!e||e.id!==m.id)return
  if(e.moose?.o&&e.at){away(e.moose,m.way===0);const o=e.moose;e.set=e.set.filter(q=>q!==o.o);gone.push(o);setTimeout(()=>{gone.splice(gone.indexOf(o),1);dispose(o.o)},9000)}
  drop()
}
const gone=[]
function choose(){
  const e=ev,q=words[e.id],rules=L.events[e.id].ways,name=e.id==='haal'?rider(e.q.who).who:q.who,man=e.man
  releaseMouse();const how=man?{who:man}:{here:true,tale:true}
  ui.choose(name,e.id==='haal'?rider(e.q.who).ask:e.q.fast&&q.fast||q.ask,q.ways.map(([label],i)=>[label,()=>{
    if(ev!==e)return
    if(rules[i].taps){e.work={n:0,of:rules[i].taps,way:i};toast(e.id==='puu'?'Saag on kabiini taga · tule välja ja mine puu juurde':'Tungraud on haagise küljes · mine tagumise ratta juurde');return}
    if(e.id==='poder'&&i===0||e.id==='varas'&&i===0)sound.horn(0,{x:p.x,z:p.z})
    answer(i)}]),how)
}
let tapAt=0
function tap(){if(performance.now()-tapAt<240)return;tapAt=performance.now();const k=ev.work;k.n++;if(ev.id==='puu'){sound.rustle(.3);sound.thud(.8)}else sound.clang(4);if(k.n>=k.of)answer(k.way)}
const verbs={kaal:'Räägi kaalumehega',politsei:'Räägi politseiga',puu:'Vaata puud',poder:'Vaata põtra',rehv:'Vaata rehvi',praam:'Räägi kaimehega',varas:'Vaata, kes seal on',haal:'Räägi hääletajaga'}
const workLabel=e=>(e.id==='puu'?'Sae tüve · ':'Keera rattapolte · ')+e.work.n+'/'+e.work.of
const inReach=e=>e.at&&!e.at.here?distance(e.at)<(p.ride?30:7):!!e.at||e.tries>5
onPrompt(76.36,()=>{ // at the wheel
  const e=ev;if(!e||!atWheel()||Math.abs(p.speed||0)>.6||e.work||e.moose?.go||!inReach(e))return false
  return ask('E',verbs[e.id],choose)
})
onPrompt(77.86,()=>{ // on foot
  const e=ev;if(!e||p.ride||p.seat||down()||p.room!=='city')return false
  if(e.work&&e.at&&distance(e.at)<(e.id==='puu'?5:3.4))return ask('E',workLabel(e),tap)
  return !e.work&&inReach(e)&&distance(e.at||me.lorry||p)<8&&ask('E',verbs[e.id],choose)
})
function watch(e){
  if(!e.at){if(L.events[e.id].at==='side'&&e.tries>25)answer(e.id==='haal'?1:0);return} // nowhere to put it: nobody is kept waiting for what is not there
  const d=distance(e.at),behind=(e.at.x-p.x)*-Math.sin(p.a)+(e.at.z-p.z)*-Math.cos(p.a)<0
  if(e.at.here?metres()-e.from>(e.id==='rehv'?700:120)&&Math.abs(p.speed||0)>2:d>400||atWheel()&&behind&&d>34&&(p.speed||0)>2)answer(-1)
}

// ---- Who came along: seated for everybody (as hitch.js does), a piece of the story as the way goes on.
let piece=0,mine=false
function story(){const h=me?.hitch;if(!h)return;const r=rider(h.id);toast(r.who+': '+r.pieces[piece])}
function beside(){
  const h=me?.hitch,on=!!h&&atWheel()&&roadStep()
  if(on&&!p.hitch){const at=freeSeat(w.others,net.id,'Rig',!!p.nav);if(at){p.hitch={at,look:rider(h.id).look};mine=true;net.update()}}
  else if(!on&&mine){if(p.hitch)delete p.hitch;mine=false;net.update()}
  if(!on)return
  const n=L.pieceAt(metres()-h.from,rider(h.id).pieces.length);if(n>piece&&!ev){piece=n;story()}
}

// ---- The escort car of a wide load: before the lorry on its road, its lamps turning. It gives way to nobody and stops nobody.
let car=null,carAt=0,goal=null
function lead(dt){
  const j=job(),on=j&&loads[j.load].escort&&roadStep()&&atWheel()&&!inYard(byId[j.to],p.x,p.z,30)&&!G.sailing
  if(!on){if(car){dispose(car.g);car=null;goal=null}return}
  if(G.elapsed>carAt){carAt=G.elapsed+.35;const q=ahead(roadsNear(),p.x,p.z,p.a,26+Math.abs(p.speed||0)*1.1);if(q)goal={...aside(q,q.width>5?q.width*.22:0)}}
  if(!goal)return
  // B2388: it is driven there, and goes round what stands on its way (chauffeur.js).
  if(!car||Math.hypot(goal.x-car.x,goal.z-car.z)>90){car??=escort(scene);car.x=goal.x;car.z=goal.z;car.a=goal.a;car.y=floor(goal.x,goal.z);car.by=chauffeur(car,goal.a,'Van');car.to=null}
  if(car.to!==goal){car.to=goal;const on=18;car.by.follow([[car.x,car.z],[goal.x,goal.z],[goal.x-Math.sin(goal.a)*on,goal.z-Math.cos(goal.a)*on]])}
  const left=-((goal.x-car.x)*Math.sin(goal.a)+(goal.z-car.z)*Math.cos(goal.a))
  car.a=car.by.go(Math.max(0,Math.min(27,Math.abs(p.speed||0)+left*.7)),dt)
  car.g.position.set(car.x,car.y=floor(car.x,car.z,car.y),car.z);car.g.rotation.y=car.a;car.blink(G.elapsed)
}

// ---- The rest stops: a driver before the shop of a real station, a board with the café's name.
// Ten drivers, each in clothes of his or her own; nobody looks like the player.
const trucker=i=>({model:i===3||i===8?1:0,skin:0,hair:[1,0,1,2,0,1,0,1,3,0][i],hairColor:[6,1,4,5,6,1,3,2,0,6][i],gear:0,bag:3,jewel:0,tall:3+i*3%6,mass:[10,7,9,5,10,6,7,9,7,8][i],fit:[[4,6,0,1,2,10],[1,2,1,5,0,4],[7,8,0,1,2,2],[0,9,1,3,0,4],[4,4,1,10,2,10],[5,10,1,5,1,2],[1,11,2,7,4,10],[6,3,0,1,2,2],[7,6,0,2,0,4],[7,4,1,3,2,2]][i]})
let cafe=null,talkN=0
export const stopNear=()=>atStop(p.x,p.z)
export const closest=()=>nearest(p.x,p.z)
export function guideStop(){const s=closest();if(s){guide(s.name,{x:s.at[0],z:s.at[1]});toast('Kaardil: '+s.name+', '+s.town)}}
function inn(){
  const s=p.room==='city'&&!w.game?nearest(p.x,p.z):null
  if(cafe&&(!s||s.id!==cafe.s.id||s.d>170)){for(const o of cafe.set)dispose(o);setExtras('haul-cafe',[]);cafe=null}
  if(cafe||!s||s.d>130)return
  // Before the shop's window (the canopy's own ground has a roof: only where there is no other within a meal's reach). A station by the edge of a tile (Narva) may belong to the next one.
  const tiles=new Set([[0,0],[6,0],[-6,0],[0,6],[0,-6]].map(([u,v])=>town.current(s.at[0]+u,s.at[1]+v)));for(const t of tiles)if(!t?.built)return
  let f=null,best=60;for(const t of tiles)for(const o of t.forecourts||[]){const d=Math.hypot(o.x-s.at[0],o.z-s.at[1])+(o.roof?40:0);if(d<best){best=d;f=o}}
  if(!f)return
  const c=Math.cos(f.a),n=Math.sin(f.a),at=(u,v)=>({x:f.x+u*c+v*n,z:f.z-u*n+v*c}),m=at(-f.l/2+.4,-.9),b=at(f.l/2-.5,-1.2)
  const o=person(m.x,m.z,s.look,s.who,4,trucker(stops.findIndex(q=>q.id===s.id)));o.rotation.y=f.a+Math.PI;const g=board(scene,s.name,'#7a3f22','#fff2d8');g.position.set(b.x,floor(b.x,b.z),b.z);g.rotation.y=f.a
  setExtras('haul-cafe',[slab(b.x,b.z,1.3,.2,floor(b.x,b.z)+1.6,f.a)]);cafe={s,man:o,at:m,a:o.rotation.y,set:[o,g]}
}
const meal=id=>[L.rests[id].name+' · €'+L.rests[id].cost,()=>rest(id)]
function chat(){
  const {s,man}=cafe,how={who:man};releaseMouse()
  ui.choose(s.who,s.tales[talkN++%s.tales.length],[['Küsi nõu',()=>ui.choose(s.who,s.advice,[['Aitäh',()=>{}]],how)],meal('kohv'),meal('supp'),['Head teed!',()=>{}]],how)
}
onPrompt(77.88,()=>cafe&&!p.ride&&!p.seat&&!down()&&!p.carry&&p.room==='city'&&!isDown(cafe.man)&&distance(cafe.at)<2.6&&ask('E','Räägi · '+cafe.s.who,chat))

// ---- The column.
export const askNear=()=>{if(performance.now()-state.asked>2500){state.asked=performance.now();send({near:true})}}
export const join=k=>send({join:k}),leave=()=>send({leave:true})
let callAt=0
export function call(i){if(performance.now()-callAt<1600)return;callAt=performance.now();send({cb:i})}

// ---- What the server says; every frame.
onSaid(m=>{
  if(Array.isArray(m.along))state.along=m.along
  if(Array.isArray(m.column))state.column=m.column
  if(m.note)toast(m.note)
  if(m.cb){sound.tick();if(m.cb.by!==net.id)toast('Raadio · '+m.cb.name+': „'+calls[m.cb.i]+'“')}
  if(m.did==='rest'){if(m.rest==='uinak')nap();else sound.rustle(.4);toast(L.rests[m.rest].said)}
  if(m.did==='leave')toast('Sõidad nüüd omaette')
  if(m.did==='take')askNear()
  if(m.did==='life')done(m)
  if(m.over){drop();if(m.over.hitch){const r=rider(m.over.hitch);setTimeout(()=>toast(r.who+': '+r.pieces.at(-1)),9200)}}
  if(m.me){if(!m.me.hitch)piece=0;begin()}
  for(const f of watchers)f()
})
let slowAt=0
onFrame(304.66,dt=>{
  if(performance.now()>slowAt){slowAt=performance.now()+700;inn();if(me)drowse();if(me)beside()}
  if(cafe&&!isDown(cafe.man)&&distance(cafe.at)<60&&stepNpc(cafe.man,G.elapsed)){cafe.man.userData.eyes?.blink(G.elapsed);const want=distance(cafe.at)<9?headingTo(cafe.at,p):cafe.a;cafe.man.rotation.y+=Math.atan2(Math.sin(want-cafe.man.rotation.y),Math.cos(want-cafe.man.rotation.y))*Math.min(1,dt*4)}
  for(const m of gone)moose({moose:m},dt)
  const j=me&&job();if(!j&&!car)return cafe||gone.length?undefined:seldom
  lead(dt)
  const e=ev;if(!e)return
  stage();if(!ev)return
  if(e.moose)moose(e,dt)
  if(e.man&&!isDown(e.man)&&distance(e.at)<90&&stepNpc(e.man,G.elapsed)){e.man.userData.eyes?.blink(G.elapsed);if(e.thumb&&e.thumb.arms){e.thumb.arms[1].rotation.set(-.25,0,1.15);e.thumb.forearms[1].rotation.set(0,0,.4)}if(e.id==='politsei'||e.id==='kaal'){const l=e.man.userData.joints;if(l?.arms&&distance(e.at)>12){l.arms[1].rotation.set(0,0,2.4+Math.sin(G.elapsed*4)*.3)}}}
  watch(e)
})
onSetup(()=>town.movers.push(()=>blocks))
testApi({haulLife:{L,stops,state,get ev(){return ev},get cafe(){return cafe},get car(){return car},get gone(){return gone},choose,tap,answer,roadsNear,ahead,rest,join,call,leave,askNear,inReach:()=>!!ev&&inReach(ev)}})
