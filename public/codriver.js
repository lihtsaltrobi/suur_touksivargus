// B1953: Kaardi-Heldur, the nervous navigator beside the driver. He waits with his paper map at two places and comes
// along when he is asked (E, or the phone's Kaardilugeja); he reads the real road ahead (road-ahead-rules.js), tells the
// driver off for what the game itself has noticed (the last hit, the red light, the police, the map's route) and calms
// down on a good stretch (codriver-rules.js). Pushed too far he gets out and walks, and is found by the road a little
// later. Words are a bubble at the edge of the screen; a recorded clip plays when there is one (voice.js). Nothing here
// changes how the car drives.
import {about as aboutLine} from './goal-rules.js'
import {offer} from './pad-extras.js'
import {T,group,sign,dispose} from './art.js'
import {navigator,pose} from './codriver-art.js'
import {name,heldur,fits,seatFree,navOf,posts,runs,runOf,START,GOAL,graded,pays,better,revive,GOING,SULK} from './codriver-rules.js'
import {textOf,numbers} from './codriver-lines.js'
import {graphing,onRoad,straightOn,alongRoute,readAhead,nextCall,callName,rankOf,lead} from './road-ahead-rules.js'
import {sit,seatOf} from './seats.js'
import {lastHit} from './physics.js'
import {rammed} from './things.js'
import {red,shown} from './signals-play.js'
import {limitNow} from './speeding.js'
import {shots} from './speed-cameras.js'
import {signalled} from './traffic-stop.js'
import {crimes} from './chase.js'
import {paving,stony} from './surface.js'
import {distance as lineDistance} from './shapes.js'
import {folk,isDown} from './folk.js'
import {inside} from './city.js'
import {speak} from './voice-rules.js'
import {load,save,stale} from './name-store.js'
import {track} from './job-registry.js'
import {earn} from './earn.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {releaseMouse} from './input.js'
import {mount,card,row,list,heading,button,actions,text,chip,note,label} from './phone-ui.js'
import {G,onFrame,onUi,onKey,onPrompt,onSetup,ask,testApi,p,w,net,ui,town,outside,scene,distance,floor,phoneApp,cab,seldom,everybody} from './game.js'
import {show as onScreen} from './screen.js'

const store='kaardilugeja',$=id=>document.getElementById(id)
let mem=revive(),memOf=null,H=null
let joined=false,type='',away=0,back=null,tries=0,walker=null,run=null,met=0
const remember=()=>{if(memOf!==null)save(store,memOf,mem)}
function recall(){
  if(!p.name||memOf===p.name&&!stale(store))return
  memOf=p.name;mem=load(store,memOf,revive,revive)
}
const taken=()=>w.others.filter(q=>seatOf(q)?.with===net.id).map(q=>seatOf(q).at)
const car=()=>p.room==='city'&&!w.game&&!p.seat&&!!p.ride&&fits(p.ride)&&!cab.riding
const room=()=>car()&&seatFree(taken(),p.hitch)
const aboard=()=>joined&&car()&&p.ride===type
const speed=()=>Math.hypot(p.speed||0,p.side||0)

// ---- Coming and going.
function seat(line){
  type=p.ride;joined=true;away=0;back&&clearBack();if(walker){dispose(walker.o);walker=null}
  tries=0;sense.reset()
  H??=heldur({at:G.elapsed});H.piece(G.elapsed,line,5)
  p.nav={m:H.mood,s:-1};net.update();draw()
}
export function invite(line){
  if(joined)return toast(aboard()?'Kaardi-Heldur juba istub kõrval':'Kaardi-Heldur ootab, kuni istud autosse')
  if(car()&&!room())return toast('Esiiste on hõivatud')
  if(H&&H.mood===GOING)H.fresh(G.elapsed)
  const again=away||back?'back':mem.met?'again':'hello'
  if(!mem.met){mem.met=true;remember()}
  if(room())return seat(line||again)
  joined=true;type='';met=G.elapsed;toast('Kaardi-Heldur tuleb kaasa · istu autosse, ta istub kõrvale');draw()
}
function gone(){joined=false;type='';delete p.nav;net.update();hide();draw()}
export function dismiss(){
  if(run)stopRun('Sõit jäi pooleli')
  if(aboard()){H.piece(G.elapsed,'bye',12);const b=H.now(G.elapsed);step(b?.text);if(b&&!mem.muted)speak(b.text,walker?.o)}
  if(back)clearBack()
  away=0;gone();toast('Kaardi-Heldur läks oma teed · kutsu telefonist, kui igatsed')
}
// Out on his own side and off along the pavement, back the way the car came; a word over his head.
function step(words){
  if(walker)dispose(walker.o)
  const c=Math.cos(p.a),s=Math.sin(p.a),o=group(outside);o.body=navigator(o)
  o.position.set(p.x+c*1.6,p.y,p.z-s*1.6);o.rotation.y=p.a-Math.PI/2
  folk(o,{name,model:o.body,lines:['Ma jalutan. Jalutamine on ohutu.','Kaart on minu käes. Mõtle selle peale.']}) // B1920
  if(words)over(o,words)
  walker={o,t:0,a:p.a,out:0}
}
function over(o,words){if(o.words)dispose(o.words);o.words=sign(o,words,0,2.4,0,Math.min(5,.115*words.length+.6),.34,'#fff8e8','#1d2a3a',true)}
function walkOff(dt){
  const {o}=walker,go=1.75*dt;walker.t+=dt
  if(walker.t>16||distance(o.position)>140){dispose(o);walker=null;return}
  if(walker.t>5&&o.words){dispose(o.words);o.words=null}
  if(isDown(o))return
  // Three metres to the side first, then along.
  const side=walker.out<3,a=side?walker.a-Math.PI/2:walker.a+Math.PI,x=o.position.x-Math.sin(a)*go,z=o.position.z-Math.cos(a)*go
  const y=floor(x,z,o.position.y)
  if(blocked(x,z,y)||town.water(x,z)){walker.out+=side?3:0;o.rotation.y=a;return}
  walker.out+=go;o.position.set(x,y,z);o.rotation.y=a
  o.body.userData.animate(walker.t*1.15,true,false,false)
}
const blocked=(x,z,y)=>G.walls.some(b=>inside(b,x,z,.3)&&b.h>y+.9)
function storm(){
  const line=H.now(G.elapsed)?.text;step(line);if(line&&!mem.muted)speak(line,walker.o)
  if(run)stopRun('Kaardi-Heldur läks jala · sõit jäi pooleli')
  away=G.elapsed+70+Math.random()*30;tries=0
  joined=false;type='';delete p.nav;net.update();hide();draw()
}
// Found again by the road ahead, a little ashamed, with room to stop beside him.
function clearBack(){if(back)dispose(back.o);back=null}
function wait(o,x,z,a){o.position.set(x,floor(x,z),z);o.rotation.y=a}
function reappear(){
  if(tries>=3){away=0;return}
  const way=car()&&sense.way;if(!way||speed()<3)return
  let s=0
  for(let i=1;i<way.points.length;i++){
    const [x,z]=way.points[i-1],[u,v]=way.points[i],len=Math.hypot(u-x,v-z);s+=len
    if(s<65||len<1)continue
    const dx=(u-x)/len,dz=(v-z)/len,st=way.steps.find(q=>Math.hypot(q.n.x-u,q.n.z-v)<.6),off=(st?.in?.way.width||7)/2+1.3
    const X=u-dz*off,Z=v+dx*off
    if(!town.current(X,Z)?.ways.length||town.water(X,Z)||blocked(X,Z,floor(X,Z))||sense.graph&&onRoad(sense.graph,X,Z,dx,dz)?.d<off-1.2)continue
    const o=group(outside);o.body=navigator(o);wait(o,X,Z,Math.atan2(-dz,dx))
    folk(o,{name,model:o.body,role:true,talk:false});over(o,'Halloo! Mina siin!')
    back={o,x:X,z:Z,at:G.elapsed};tries++;away=0;return
  }
}

// ---- What he sees and hears. Everything is a signal the game already has; the graph of the road is made from the loaded
// tiles, one tile a frame, only when they change, and asked four times a second.
const sense={
  graph:null,job:null,parts:[],way:null,next:0,said:[],list:[],bend:null,off:0,wrong:0,lost:0,onWay:false,old:null,v:[],fast:0,slow:0,still:0,air:0,high:0,ms:0,most:0,
  hits:lastHit.n,posts:rammed.n,redAt:red.crossed,wanted:0,shots:shots.count,pulled:false,shock:-9,
  reset(){Object.assign(this,{said:[],bend:null,off:0,wrong:0,lost:0,onWay:false,v:[],fast:0,slow:0,still:0,air:0,high:0,hits:lastHit.n,posts:rammed.n,redAt:red.crossed,wanted:w.wanted,shots:shots.count,pulled:signalled(),shock:G.elapsed-1})}
}
const did=(kind,o)=>{if(!deaf(kind))H.did(G.elapsed,kind,o);if(run)run.counts[kind]=(run.counts[kind]||0)+(mayCount(kind)?1:0)}
// For the run's list a long scrape is one complaint, not sixty.
const counted=new Map()
function mayCount(kind){const t=counted.get(kind)??-9;if(G.elapsed-t<3)return false;counted.set(kind,G.elapsed);return true}
const deaf=()=>!H
function build(){
  if(sense.job){
    const {done,value}=sense.job.next()
    if(done){sense.graph=value;sense.job=null}
    return
  }
  const parts=[];for(const t of town.tiles.values())if(t.ways?.length)parts.push(t.ways)
  if(parts.length===sense.parts.length&&parts.every((q,i)=>q===sense.parts[i]))return
  sense.parts=parts;sense.job=graphing(parts)
}
const known=(x,z)=>!!town.current(x,z)?.ways.length&&town.tiles.size>3
const near=(list,x,z)=>Math.abs(list.x-x)<450&&Math.abs(list.z-z)<450
function read(v){
  const hx=-Math.sin(p.a)*(p.speed<0?-1:1),hz=-Math.cos(p.a)*(p.speed<0?-1:1),at=onRoad(sense.graph,p.x,p.z,hx,hz)
  sense.at=at;sense.way=null;sense.list=[]
  const trip=w.trip,line=trip?.goal&&!trip.partial&&trip.route
  if(line&&line.now.off<20){
    const [u,q]=line.points[line.now.i+1]||[line.now.x,line.now.z],[a,b]=line.points[line.now.i],l=Math.hypot(u-a,q-b)||1
    if((u-a)/l*hx+(q-b)/l*hz>-.2)sense.way=alongRoute(sense.graph,{points:line.points,i:line.now.i,x:line.now.x,z:line.now.z},Math.max(90,v*9))
  }
  if(!sense.way&&at&&(!line||line.now.off>=20)&&!at.link.wrong)sense.way=straightOn(sense.graph,at,Math.max(90,v*9),known)
  if(!sense.way)return
  const signals=[],rails=[],graded=[],cams=[]
  for(const t of town.tiles.values())if(near(t,p.x,p.z)){if(t.signals?.length)signals.push(...t.signals);if(t.rails?.length)rails.push(...t.rails);if(t.cams)cams.push(...t.cams.filter(c=>!c.thing.was));for(const g of t.grades||[])if(g.line)graded.push(g.line)}
  sense.list=readAhead(sense.way,{signals,rails,cams,level:(x,z)=>!graded.some(l=>lineDistance(l,x,z)<12)})
  const limit=limitNow();for(const o of sense.list)if(o.kind==='camera'){o.limit=limit??o.limit;o.fast=!!o.limit&&v*3.6>o.limit+5}
  // A red light is a call of its own; one that flashes at night is none.
  for(let i=sense.list.length;i--;){const o=sense.list[i];if(o.kind==='lights'){const s=shown(o.signal,o.arm);if(!s)sense.list.splice(i,1);else{o.state=s;if(s==='red')o.kind='red'}}}
}
const held=()=>{ // a red light, a queue or somebody ahead: a good reason to stand or creep
  if(sense.list.some(o=>o.kind==='red'&&o.s<60||o.kind==='rail'&&o.s<25))return true
  const fx=-Math.sin(p.a),fz=-Math.cos(p.a),ahead=q=>{const dx=q.x-p.x,dz=q.z-p.z,f=dx*fx+dz*fz;return f>0&&f<22&&Math.abs(dx*fz-dz*fx)<3}
  for(const t of town.tiles.values())if(near(t,p.x,p.z)){if(t.cars.some(c=>!c.stolen&&c.actor.visible&&ahead(c.actor.position))||t.walkers.some(c=>c.actor.visible&&ahead(c.actor.position)))return true}
  return town.transit.pieces().some(ahead)||w.others.some(ahead)
}
function calls(v,t){
  sense.said=sense.said.filter(q=>t-q.at<45&&(Math.hypot(q.x-p.x,q.z-p.z)<350))
  const c=nextCall(sense.list,v,sense.said.map(q=>q.o))
  if(!c)return
  const at=(o,note)=>sense.said.push({o:{kind:o.kind,dir:o.dir,x:o.x,z:o.z},x:o.x,z:o.z,at:t,note})
  // In a sulk he watches it go by.
  if(H.mood>=SULK){at(c.o);return}
  if(c.o.kind==='junction'&&t-(H.log.at(-1)?.t??-9)<7||c.o.kind==='bridge'&&v>0&&sense.list.some(o=>o!==c.o&&o.s<c.o.s+v*3&&rankOf(o)>2)){if(c.o.kind==='junction')at(c.o);return}
  if(H.call(t,callName(c.o,c.also),rankOf(c.o),c.o)){
    at(c.o);if(c.also)at(c.also)
    Object.assign(H.log.at(-1),{place:c.o.kind,s:Math.round(c.o.s),v:+v.toFixed(1),at:[Math.round(c.o.x),Math.round(c.o.z)]})
    if(c.o.kind==='bend'&&c.o.sharp>1)sense.bend={x:c.o.x,z:c.o.z,at:t,near:1e9}
  }
}
function watch(dt,t){
  const v=speed(),s=sense
  // The last hit: a thing knocked over, another vehicle, a wall; a light touch or a slide along it is a scrape.
  if(rammed.n!==s.posts){
    s.posts=rammed.n;s.hits=lastHit.n
    if(t-s.shock>1)did(/lamp|sign|stop|Light|Post|bollard/.test(rammed.kind)?'post':lastHit.normal>5?'crash':'scrape')
    s.shock=t
  }
  if(lastHit.n!==s.hits){
    s.hits=lastHit.n;const n=lastHit.normal
    if(n>5){s.shock=t;did(lastHit.met?'car':'crash',{hard:Math.min(1,(n-5)/18)})}
    else if(t-s.shock>1.5&&(n>1.5||lastHit.along>4))did('scrape')
  }
  if(red.crossed!==s.redAt){s.redAt=red.crossed;if(red.crossed?.state==='red')did('redlight')}
  if(w.wanted>s.wanted)did(w.crime===crimes.redLight?'ticket':'police')
  // Speeding: a patrol car signals to stop, or a camera has taken a picture (B1695).
  if(signalled()!==s.pulled){s.pulled=signalled();if(s.pulled)did('ticket')}
  if(shots.count!==s.shots){s.shots=shots.count;did('flash')}
  s.wanted=w.wanted
  // Off the road: on no street, no yard of stone and nothing paved.
  s.off=v>3.5&&G.grounded&&!town.onRoad(p.x,p.z)&&!stony(p.x,p.z)&&!paving(p.x,p.z)?s.off+dt:0
  if(s.off>.3){s.off=-6;did('offroad')}
  s.wrong=v>4&&p.speed>0&&s.at?.link.wrong&&s.at.along>.85&&s.at.d<s.at.link.way.width/2+1?s.wrong+dt:Math.min(0,s.wrong)
  if(s.wrong>.9){s.wrong=-10;did('wrongway')}
  // Off the map's way after having been on it, with the same destination.
  const goal=w.trip?.goal,now=w.trip?.route?.now
  if(goal!==s.old){s.old=goal;s.onWay=false}
  if(goal&&now){
    if(now.off<9)s.onWay=true
    s.lost=s.onWay&&now.off>20&&v>3?s.lost+dt:0
    if(s.lost>.15){s.onWay=false;s.lost=0;did('wrongturn')}
  }
  // A stamp on the brakes, not a crash: 30 km/h gone within a second.
  s.v.push([t,v]);while(s.v.length>2&&t-s.v[1][0]>1)s.v.shift()
  const [t0,v0]=s.v[0]
  if(v0>12&&t>t0&&v0-v>8.5&&t-s.shock>1.2){s.shock=t;did('brake')}
  s.air=!G.grounded&&v>6?Math.max(s.air,0)+dt:0
  if(s.air>.42&&s.air-dt<=.42)did('jump')
  s.high=G.grounded&&p.y-town.height(p.x,p.z,p.y-1.5)>2.4&&p.y-town.height(p.x,p.z)>2.4?s.high+dt:0
  if(s.high>.3&&s.high-dt<=.3)did('roof')
}
// The slower signals, four times a second: too fast, too slow, standing about, a bend well taken.
function mind(dt,v,t){
  const s=sense,kmh=v*3.6,limit=limitNow()
  s.fast=limit&&kmh>limit+30?s.fast+dt:0;if(s.fast>2.2){s.fast=-20;did('toofast')}
  s.slow=limit>=40&&kmh>2&&kmh<17&&!w.wanted?s.slow+dt:kmh<=2?Math.min(s.slow,8):0
  if(s.slow>13){s.slow=0;if(!held())did('slow')}
  const was=s.still;s.still=v<.4?s.still+dt:0
  if(was===0&&s.still>0&&s.list.some(o=>o.kind==='red'&&o.s<22)&&t-s.shock>3)did('goodstop')
  if(s.still>28){s.still=0.01;if(!held()&&!run?.over)did('stop')}
  if(s.bend){
    const d=Math.hypot(s.bend.x-p.x,s.bend.z-p.z),b=s.bend
    if(d<b.near)b.near=d
    else if(d>b.near+14||t-b.at>14){s.bend=null;if(b.near<14&&t-b.at<14&&t-s.shock>t-b.at&&v>5&&Math.random()<.45)did('goodbend')}
  }
}

// ---- The bubble at the edge of the screen: his words, how he is, and one button to hush him.
let el=null,shownText=''
const faces=['🙂','😟','😡','😒','🚪']
function hide(){shownText='';if(el)el.hidden=true}
function bubble(words,mood){
  if(!el)return
  if(words===shownText)return
  shownText=words;el.hidden=!words
  if(!words)return
  el.dataset.mood=mood;el.querySelector('i').textContent=faces[mood]||faces[0];el.querySelector('p').textContent=words
  el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')
}
export function mute(on=!mem.muted){
  mem.muted=on;remember();draw()
  if(on){H?.hush();hide();toast('Kaardi-Heldur vaikib · K või telefon lubab tal jälle rääkida')}
  else{toast('Kaardi-Heldur räägib jälle');if(aboard())H.piece(G.elapsed,'loud',5)}
}
// B1953: before the fists' K (which is for the feet only).
onKey(18.5,function codriverKeys(e){
  if(e.code!=='KeyK'||e.repeat||ui.modal||!aboard())return
  mute();return true
})

offer('KeyK',()=>aboard()&&(mem.muted?'Luba Kaardi-Helduril rääkida':'Kaardi-Heldur vait'))

// ---- The run: from A to B with him, his mark at the end.
function begin(q){
  run={q,at:G.elapsed,counts:{},over:false};sense.reset();counted.clear()
  w.trip?.choose({kind:'place',name:q.to.label,x:q.to.x,z:q.to.z,reach:12})
  H.piece(G.elapsed,'start',9);toast('Sõit algas · '+q.name);draw()
}
function stopRun(why){run=null;if(why)toast(why);draw()}
function finish(){
  const {q,counts,at}=run,r=graded(counts,q.metres),time=Math.round(G.elapsed-at),mine={grade:r.grade,cost:r.cost,time},best=better(mine,mem.best[q.id])
  run=null
  const was=mem.best[q.id];if(best){mem.best[q.id]=mine;remember()}
  const pay=pays[r.grade];if(pay)earn(w.stats,pay,'codriver')
  H.piece(G.elapsed,'grade.'+r.grade,12);sound.ping()
  const box=document.createElement('div');box.id='codriverResult';box.lang='et'
  const line=(tag,words,cls)=>{const e=document.createElement(tag);e.textContent=words;if(cls)e.className=cls;box.append(e);return e}
  line('b',String(r.grade),'mark g'+r.grade);line('span','Hinne viiest · '+q.name+' · '+clock(time),'about')
  line('q',H.log.at(-1).text)
  line('h3',r.list.length?'Kaebused':'Kaebusi ei ole. Heldur kontrollis kaks korda.')
  if(r.list.length){const ul=document.createElement('ul');for(const c of r.list.slice(0,6)){const li=document.createElement('li');li.textContent=c.text;ul.append(li)}box.append(ul)}
  line('small',(pay?'Tasu +€'+pay:'Tasu ei ole')+(best?was?' · uus parim tulemus':' · esimene tulemus':' · parim '+was.grade+', '+clock(was.time)))
  releaseMouse();ui.choose('Sõida kaardilugejaga',box,[['Selge',()=>{}]]);draw()
}
const clock=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0')
function guide(q){w.trip?.choose({kind:'place',name:'Start · '+q.name,x:q.from.x,z:q.from.z,reach:12});toast('Tee starti on kaardil · '+q.from.label);phoneApp.close?.(false)}
track('codriver',{note:()=>''})

// ---- He waits with his map at two places, unless he is with the player or has walked off.
const stands=new Map()
function standing(){
  const free=!joined&&!away&&!back&&!walker&&p.room==='city'&&!w.game
  for(const q of posts){
    let o=stands.get(q.id);const on=free&&distance(q)<130
    if(on&&!o){
      if(!town.current(q.x,q.z)?.ways.length)continue
      o=group(outside);o.body=navigator(o);wait(o,q.x,q.z,q.a);stands.set(q.id,o)
      folk(o,{name,model:o.body,role:true,talk:false});sign(o,'KAARDILUGEJA',0,2.3,0,1.7,.3,'#2f5f4a','#ffffff',true)
    }else if(!on&&o){dispose(o);stands.delete(q.id)}
  }
}
function about(){
  releaseMouse()
  ui.choose(name,'Tere. Ma loen kaarti. Ma olen väga rahulik inimene. Kas sul on auto?',[
    ['Tule kaasa',()=>invite()],
    ['Mis tööd sa teed?',()=>ui.choose(name,'Ütlen, kuhu poole tee keerab. Kui sa kuulad, on kõik hästi. Kui ei kuula, siis ma kirjutan selle üles.',[['Tule kaasa',()=>invite()],['Mõtlen veel',()=>{}]])],
    ['Head aega',()=>{}]])
}
onPrompt(73.5,function codriverPrompt(){
  if(p.seat||w.game)return false
  if(back&&distance(back)<9&&!isDown(back.o)){
    if(p.ride&&speed()>1.6)return false
    return room()?ask('E','Võta Heldur tagasi',()=>invite('back')):!p.ride&&ask('E','Leppige ära',()=>invite('back'))
  }
  if(run&&!run.over)return false
  if(aboard()&&speed()<1.6){const q=runs.find(r=>distance(r.from)<START);if(q)return ask('E','Alusta · '+q.name,()=>begin(q))}
  for(const [id,o] of stands){
    if(isDown(o)||distance(o.position)>(p.ride?6.5:2.6)||speed()>1.6&&p.ride)continue
    if(p.ride)return room()&&ask('E','Võta '+name+' peale',()=>invite())
    return ask('E','Räägi · '+name,about)
  }
  return false
})

// ---- The phone's Kaardilugeja.
let box=null
function draw(){
  if(!box||!phoneApp.open||phoneApp.app!=='codriver')return
  const state=aboard()?['kõrvalistmel','Heldur loeb kaarti.']:joined?['tuleb kaasa','Istu autosse, ta istub kõrvale.']:away||back?['jalutab','Ta on solvunud. Tee äärest leiab ta varsti üles, või helista kohe.']:['vaba','Kutsu ta ükskõik millisesse autosse, kus esiiste on vaba.']
  const go=b=>()=>{b();draw()}
  box.replaceChildren(
    card(heading(name,chip(state[0])),text(state[1]),actions(
      joined?button('Saada ära',go(dismiss),'bad'):button(away||back?'Kutsu tagasi':'Kutsu kaardilugeja',go(()=>invite()),'go'),
      button(mem.muted?'Luba rääkida':'Ole vait',go(()=>mute())))),
    heading('Sõida kaardilugejaga',run?chip('käib'):null),
    list(...runs.map(q=>{const b=mem.best[q.id];return row({lead:'route',title:q.name,sub:q.about+' · '+(q.metres/1000).toFixed(1).replace('.',',')+' km',value:b?'Hinne '+b.grade:'–',under:b?clock(b.time):'start '+q.from.label,fn:()=>guide(q)})})),
    run?actions(button('Katkesta sõit',go(()=>stopRun('Sõit katkestatud')),'bad')):note('Vali sõit, siis näitab kaart teed starti. Seal peatu koos Helduriga ja alusta. Mida vähem kaebusi, seda parem hinne ja tasu.'))
}
onSetup(()=>{
  el=document.createElement('div');el.id='codriver';el.lang='et';el.setAttribute('role','status');el.hidden=true
  el.innerHTML='<i aria-hidden="true"></i><div><b>Kaardi-Heldur</b><p></p></div><button type="button" title="Ole vait · K" aria-label="Kaardi-Heldur vait">🔇</button>'
  el.querySelector('button').onclick=()=>{if(p.seat)hush=true;else mute();hide()}
  onScreen(el,'speech',{home:'notes'})
  ;({box}=mount('codriver','Kaardilugeja'));phoneApp.addApp('codriver',{title:'Kaardilugeja',el:box,show:on=>{if(on)draw()}})
  w.events.addEventListener('deed',e=>{if(!aboard()||!H)return;const k=e.detail.kind;if(k==='npc'){sense.shock=G.elapsed;did('person')}else if(k==='wreck'){sense.shock=G.elapsed;did('wreck')}})
})
let hush=false // a passenger who does not want to read him

// ---- The frame. After the driving (movement.js) and before the prompts.
let wasRide='',was={x:0,z:0},quarter=0,sent=''
onFrame(246,dt=>{
  recall()
  const t=G.elapsed
  if(walker)walkOff(dt)
  for(const o of stands.values())if(!isDown(o)){o.body.userData.animate(t,false,false,false);pose(o.body,0,t,false,false)}
  if(back){
    if(!isDown(back.o)){back.o.body.userData.animate(t,false,false,false);pose(back.o.body,0,t,true,false)}
    if(distance(back)>170||t-back.at>150){clearBack();if(!joined)away=t+45}
  }
  if(joined&&type&&p.ride!==type){
    // Out of the car: into the water with it, or he waits for the next one.
    if(!p.ride&&H&&(p.swimming||town.water(was.x,was.z)))did('water')
    if(run&&!p.ride)run.left??=t
    type='';delete p.nav;met=t
  }
  if(joined&&!type&&car()){if(room()){const over=t-met>4||p.ride!==wasRide;type=p.ride;sense.reset();if(run)run.left=undefined;if(!H)seat(mem.met?'again':'hello');else{p.nav={m:H.mood,s:-1};if(over&&wasRide&&p.ride!==wasRide)H.piece(t,'carchange',4)}}}
  if(joined&&!type&&t-met>900)gone() // a quarter of an hour on foot
  if(run?.left&&t-run.left>90)stopRun('Sõit jäi pooleli')
  if(!aboard()){if(!(joined&&H?.now(t)))passenger();else bubble(mem.muted?'':H.now(t).text,H.mood);if(away&&t>away&&car()){if(!sense.graph||sense.parts.length!==town.tiles.size)build();if((quarter+=dt)>.5&&sense.graph){quarter=0;read(speed());reappear()}}return}
  wasRide=p.ride;was.x=p.x;was.z=p.z
  // A player took his seat: he leaves politely.
  if(taken().includes(1)){H.piece(t,'full',12);step(H.now(t)?.text);if(run)stopRun('Sõit jäi pooleli');gone();toast('Kaardi-Heldur andis koha ära');return}
  const start=performance.now(),v=speed()
  build();watch(dt,t);quarter+=dt
  if(quarter>=.25&&sense.graph){read(v);mind(quarter,v,t);calls(v,t);quarter=0}
  const next=sense.list.find(o=>rankOf(o)>2),say=H.tick(t,dt,{v,busy:next&&v>0?next.s/v:Infinity})
  if(say==='out')return storm()
  const cur=H.now(t),words=cur&&!mem.muted?cur.text:''
  if(words&&words!==shownText)speak(words,G.actors.get('me'))
  bubble(words,H.mood)
  const key=H.mood+'|'+(words?cur.n:-1)
  if(key!==sent){sent=key;p.nav={m:H.mood,s:words?cur.n:-1};net.update()}
  if(run&&distance(run.q.to)<GOAL)finish()
  const ms=performance.now()-start;sense.ms+=(ms-sense.ms)*.02;sense.most=Math.max(sense.most,ms)
})
// The driver's navigator is heard by those who ride along: his words come with the driver's position.
function passenger(){
  const d=p.seat?.with&&!mem.muted&&!hush?w.others.find(q=>q.id===p.seat.with):null,n=d&&navOf(d),words=n?textOf(n.s):''
  if(!p.seat)hush=false
  if(words&&words!==shownText)speak(words,G.actors.get(d.id))
  bubble(words,n?.m||0)
}
onUi(247,standing)
onFrame(302.5,()=>{if(!run)return seldom;if(aboard())G.goal('codriver','Sõida, nagu kaardilugeja ütleb: '+run.q.name+' · '+clock(G.elapsed-run.at))})
// He sits in the driver's interpolated car, on every page.
const seated=new Map()
const seen=new Set()
onFrame(476,dt=>{
  seen.clear()
  for(const q of w.game?[]:everybody()){
    const n=q===p?(aboard()?p.nav:null):navOf(q),id=q===p?'me':q.id,car=n&&G.actors.get(id)
    if(!car||q!==p&&distance(q)>160)continue
    let o=seated.get(id)
    if(!o){o=group(scene);o.body=navigator(o);seated.set(id,o)}
    sit(o,car,q.ride,1,G.elapsed);pose(o.body,n.m,G.elapsed,n.s>=0);seen.add(id)
    // The glass of most cars is dark from outside: shouting, he leans out of his window with the arm in the air.
    o.out=Math.max(0,Math.min(1,(o.out||0)+(n.m===2&&n.s>=0?dt*4:-dt*3)))
    if(o.out>0){const k=o.out*o.out*(3-2*o.out);o.translateX(k*.1);o.translateY(k*.34);o.rotateZ(-.44*k)}
  }
  for(const [id,o] of seated)if(!seen.has(id)){dispose(o);seated.delete(id)}
})
aboutLine('codriver',{to:()=>run&&{x:run.q.to.x,z:run.q.to.z,label:run.q.to.label},quit:()=>storm()})
testApi({codriver:{
  invite,dismiss,mute,sense,posts,runs,get H(){return H},get mem(){return mem},get joined(){return joined},get aboard(){return aboard()},get back(){return back},get walker(){return walker},get run(){return run},stands,
  get away(){return away},set away(v){away=v},begin:id=>begin(runOf(id)),did,seated,finish:()=>finish(),leave:()=>storm(),text:()=>shownText
}})
