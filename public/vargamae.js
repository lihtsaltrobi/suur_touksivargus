// B1801: Vargamäe alive (vargamae-place.js: where, vargamae-talk.js: the quarrels, vargamae-rules.js: the jobs): Andres and Pearu at the border ditch,
// Krõõt, the farm hand, hens, a pig and the smoke of the sauna; and what a player does for either side. Water, mud, stones, the panels of the
// fence and the boards of the dam are this player's own: one mesh made anew when something changed, and a flood that rises and falls. The
// quarrel follows the shared clock and is the same for everybody.
import {follow} from './mission-starts.js'
import {T,group,box,sign,dispose,figure,parts} from './art.js'
import {folk,isDown} from './folk.js'
import {animal} from './animals.js'
import {headingOf} from './facing.js'
import {puff} from './puffs.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {releaseMouse} from './input.js'
import * as named from './name-store.js'
import {earn} from './earn.js'
import * as tale from './tales.js'
import {taleOf} from './tale-rules.js'
import {track} from './job-registry.js'
import {daylightAt} from './clock.js'
import {now as season} from './season.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,net,stats,ui,outside,town,distance,floor,down,seldom,afar} from './game.js'
import * as K from './old-farm-kit.js'
import {sheetMesh} from './vargamae-art.js'
import {person,drop as gone,say,live,pig as makePig,hen} from './vargamae-people.js'
import * as V from './vargamae-place.js'
import * as Talk from './vargamae-talk.js'
import * as R from './vargamae-rules.js'

const near=230
const pin={x:V.pin.x,z:V.pin.z,color:0xffce36,icon:'🌾',label:'Vargamäe · Andres ja Pearu'}
let state=R.fresh(),owner,set=null,said='',carry=null,swing=0,began=0
function load(){const name=p.name||'';if(owner===name&&!named.stale(R.store))return;owner=name;state=named.load(R.store,name,R.revive,R.fresh);if(set)set.stale=true}
const save=()=>{named.save(R.store,owner,state);if(set)set.stale=true}
const free=()=>p.room==='city'&&!w.game&&!p.seat&&!p.carry&&!p.ride&&!down()&&!G.passenger
const show=(title,body,answers,how)=>{releaseMouse();said=body;return ui.choose(title,body,answers,how)}
const seconds=()=>net.now()/1000
const dark=()=>daylightAt(G.minutes??720)<.35
// ---- What differs from player to player, as one mesh.
const ditchAt=(s,side=0,into)=>V.at(V.ditch,s,side,into),ground=(x,z)=>town.height(x,z)
const stoneSize=i=>.62+.12*((i*7)%3)
function stone(s,x,y,z,i){s.frame(x,y,z,i*1.7);s.box(K.colours.field,0,0,0,stoneSize(i),.5,.55,0,.12,1.05,.35)}
function board(s,x,y,z,a,tilt=0){s.frame(x,y,z,a);s.box(K.colours.board,0,0,0,2.1,.26,.07,0,tilt,1.05);for(const e of [-.8,.8])s.box(K.colours.oldLog,e,0,-.05,.07,.27,.05)}
function panel(s,x,z,dx,dz,lift=0){
  // Four metres of the roundpole fence by itself, about x,z along dx,dz.
  const g=lift?()=>0:ground,q=lift?[0,0]:[x,z];K.poleFence(s,[[q[0]-dx*1.6,q[1]-dz*1.6],[q[0]+dx*1.7,q[1]+dz*1.7]],g)
}
function redraw(){
  set.stale=false
  if(set.things)dispose(set.things);if(set.water)dispose(set.water)
  const s=new K.Sheet(),c=state
  // The mud still in the ditch, less with each spade.
  for(let i=c.clear;i<R.spots.length;i++){
    const q=ditchAt(R.spots[i]),k=1-(c.step==='kraav'&&i===c.clear?c.n/R.spades:0)*.75;s.frame(q.x,ground(q.x,q.z),q.z,Math.atan2(-q.dz,q.dx))
    for(let j=0;j<11;j++){const a=j*2.4,d=.22*Math.sqrt(j);s.box(j%4===3?K.colours.sod:K.colours.mud,Math.cos(a)*d*2.4,.16+.24*k*(1-d*.8),Math.sin(a)*d*.95,.7,.42*k+.08,.6,a,0,.8+.05*(j%5),.4)}
  }
  V.stones.forEach(([x,z],i)=>{if(i>=c.stones&&!(carry?.kind==='stone'&&carry.i===i))stone(s,x,ground(x,z)+.2,z,i)})
  for(let i=0;i<c.stones;i++){const q=V.hole(i);for(const e of [-.45,.42])stone(s,q.x+e,ground(q.x,q.z)+.2,q.z,i);stone(s,q.x,ground(q.x,q.z)+.62,q.z,i)}
  for(let i=0;i<V.panels.n;i++){if(carry?.kind==='panel'&&carry.i===i)continue;const q=V.panel(i,i<c.fence);panel(s,q.x,q.z,q.dx,q.dz)}
  const d=V.sluice,a=Math.atan2(-d.dz,d.dx)+Math.PI/2,y=ground(d.x,d.z)
  for(let i=0;i<c.boards;i++)board(s,d.x,y+.22+i*.27,d.z,a)
  if(c.boards===3&&(c.step!=='tamm'||c.n))for(let i=0;i<(c.step==='tamm'?c.n:3);i++){s.frame(d.x+.45,y+.4+.12*i,d.z,a);s.box(K.colours.sod,(i-1)*.6,0,0,.8,.4,.6,i,0,.9,.35)}
  for(let i=c.boards+(carry?.kind==='board'?1:0);i<3;i++){const u=V.planks;board(s,u.x,ground(u.x,u.z)+.12+.1*(2-i),u.z,.4+.1*i)}
  set.things=sheetMesh(s,outside,'Vargamäe asjad')
  // Water runs as far as the ditch is clear; behind a shut dam it stands to the brim.
  const full=R.flooded(c),end=c.clear<R.spots.length?R.spots[c.clear]-1:full?V.long-17.6:V.long-1,f=new K.Sheet(),line=V.stretch(V.ditch,1,end,0,2);f.frame()
  const l=line.map(([x,z],i)=>{const q=ditchAt(1+(end-1)*i/(line.length-1)),deep=full&&i>line.length*.55?.33:.14,wide=deep>.2?.72:.52;return [-1,1].map(e=>[q.x-q.dz*e*wide,ground(q.x,q.z)+deep,q.z+q.dx*e*wide])})
  for(let i=1;i<l.length;i++)f.quad(l[i-1][0],l[i-1][1],l[i][1],l[i][0],0xffffff)
  set.water=sheetMesh(f,outside,'Kraavi vesi');set.water.material=wet();set.water.castShadow=false;set.end=end
}
let liquid=null
const wet=()=>liquid??=new T.MeshStandardMaterial({color:season.season==='winter'?0xa9c3cf:0x3f6b7d,flatShading:true,roughness:.16})
// ---- Built when one comes near, thrown away far off.
function build(){
  set={stale:true,level:R.flooded(state)?1:0,floats:parts('box',9),things:null,water:null,lake:null,men:{},hens:[],smoke:0,pig:null,court:null,item:null,nextWord:0}
  const lines=who=>({lines:Talk.others[who]})
  set.men.andres=person('andres',V.quarrel.andres,{talk:false});set.men.pearu=person('pearu',V.quarrel.pearu,{talk:false})
  set.men.kroot=person('kroot',V.paths[0].at(-1).length?{x:V.paths[0].at(-1)[0],z:V.paths[0].at(-1)[1]}:V.wells[0],lines('kroot'));set.men.sulane=person('sulane',{x:49306.5,z:35536,a:-1.2},lines('sulane'))
  const lake=new T.Mesh(new T.PlaneGeometry(V.flood.x1-V.flood.x0,V.flood.z1-V.flood.z0).rotateX(-Math.PI/2),wet());lake.position.set((V.flood.x0+V.flood.x1)/2,0,(V.flood.z0+V.flood.z1)/2);lake.receiveShadow=true;lake.userData.tileGeometry=true;lake.name='Uputatud heinamaa';outside.add(lake);set.lake=lake
  set.floats.castShadow=false;set.floats.frustumCulled=false;outside.add(set.floats);for(let i=0;i<set.floats.count;i++)set.floats.setColorAt(i,tone.setHex(i%3?0xc9dfe6:0xa8b45a))
  const dog=group(outside,V.quarrel.andres.x-1.7,0,V.quarrel.andres.z-.9,2.6);dog.position.y=floor(dog.position.x,dog.position.z);dog.body=animal(dog,'dog',0);dog.name='Krants';set.dog=dog
  for(const [i,[x,z]] of [[49354,35495],[49355.5,35497],[49359,35496],[49349,35624],[49347.5,35622.5],[49350,35627]].entries())set.hens.push(hen(x,z,i))
}
const tone=new T.Color(),m4=new T.Matrix4(),q4=new T.Quaternion(),v3=new T.Vector3(),size=new T.Vector3(),upright=new T.Vector3(0,1,0)
function drop(){
  if(!set)return
  for(const o of Object.values(set.men))gone(o)
  for(const o of [set.things,set.water,set.lake,set.floats,set.dog,set.pig?.g,set.court?.g,set.item,...set.hens.map(h=>h.g)])if(o)dispose(o)
  set=null;carry=null
}
// ---- What one carries: before the chest, over the arms.
function lift(kind,i){
  carry={kind,i};const s=new K.Sheet()
  if(kind==='stone')stone(s,0,0,0,i);else if(kind==='board')board(s,0,0,0,0);else panel(s,0,0,1,0,1)
  set.item=sheetMesh(s,outside,'Kantav');set.stale=true;sound.rustle(.3)
}
function put(){carry=null;if(set?.item){dispose(set.item);set.item=null}if(set)set.stale=true}
function hands(dt){
  const me=G.actors.get('me'),j=me?.body?.userData.joints;if(!j)return
  const s=swing-G.elapsed
  if(carry){for(let i=0;i<2;i++){j.arms[i].rotation.set(.95,0,(i?-1:1)*.12);j.forearms[i].rotation.set(.75,0,0)}}
  else if(s>0){const k=Math.sin((1-s/.55)*Math.PI);for(let i=0;i<2;i++){j.arms[i].rotation.set(1.5-1.1*k,0,(i?-1:1)*.25);j.forearms[i].rotation.set(.35+.5*k,0,0)}j.body.rotation.x-=.35*k}
  if(set.item){const o=set.item,a=p.a||0,far=carry.kind==='panel'?.75:.55;o.position.set(p.x-Math.sin(a)*far,p.y+(carry.kind==='panel'?.75:1.12),p.z-Math.cos(a)*far);o.rotation.y=a}
}
const dig=()=>{swing=G.elapsed+.55}
const splash=(x,z,kind='mud')=>{for(let i=0;i<4;i++)puff(kind,x+(i%2-.5)*.4,floor(x,z)+.45,z+(i>1?.3:-.3),(i-1.5)*.5,.4,.7)}
// ---- Who wants what: the talks.
const titled={andres:'Andres',pearu:'Pearu'}
const goal=()=>state.step==='kraav'?ditchAt(R.where(state)):state.step==='kivid'?{x:V.potatoes[0]+16,z:V.potatoes[1]+10}:state.step==='aed'?V.panel(Math.min(state.fence,V.panels.n-1),false):state.step==='tamm'?V.sluice:V.court
function start(step){if(!R.take(state,step))return;put();began=G.elapsed;save();if(step!=='kohus')tale.begin('vargamae');sound.ping();const q=goal();w.destination={x:q.x,z:q.z};if(step==='kohus')toast('Vallakohus istub kase all tee ääres')}
function quit(){if(!R.quit(state))return;put();save();w.destination=null;toast('Jätsid töö pooleli · mis tehtud, see tehtud')}
function talk(who){
  load();const say=R.says
  if(state.step!=='idle'&&R.side(state.step)===who&&R.done(state))return paid(who)
  if(state.step!=='idle')return show(titled[who],R.says.busy[who],[['Lähen tagasi tööle',()=>{}],['Jätan pooleli',quit]])
  const news=state.news&&R.teller(state.news)===who?say.news[state.news]+'\n\n':''
  if(R.due(state))return show('Andres ja Pearu',news+say.court.call,[['Lähme · tunnistajatasu '+tale.offered('vargamae'),()=>start('kohus')],['Mina ei näinud midagi',()=>{}]],{voice:set?.men.andres.g})
  const job=R.offer(state,who),other=who==='andres'?state.p>state.a:state.a>state.p
  if(!job)return show(titled[who],news+say.none[who],[['Head riidlemist',()=>{}]])
  const text=job==='kraav'&&state.boards?say.offer.dam:say.offer[job],more=job==='aed'&&!dark()?'\n\n'+say.day:''
  const go=[(who==='andres'?'Aitan Andrest':'Aitan Pearut')+' · +€'+R.pay,()=>start(job)]
  show(titled[who],news+(other&&!news?say.other[who]+'\n\n':'')+text+more,job==='kraav'&&!state.boards?[go,['Kes ta täis ajas?',()=>show('Andres',say.who,[go,['Ei täna',()=>{}]])],['Ei täna',()=>{}]]:[go,['Ei täna',()=>{}]])
}
function paid(who){
  const step=state.step,sum=R.finish(state,seconds());if(!sum)return
  put();save();w.destination=null;earn(stats,sum,'vargamae');sound.ping()
  const back=who==='andres'?'pearu':'andres';if(set)say(set.men[back],R.says.shout[{kraav:'proud',kivid:'proud',aed:'caught',tamm:'angry'}[step]],5)
  show(titled[who],R.says.paid[step]+'\n\n'+R.says.rate[who],[['Aitäh · +€'+sum,()=>{}]])
}
function trial(){
  const from={voice:set?.court?.man},pick=v=>()=>show('Kohtumees',v.reply,[['…',()=>show('Vallakohus',R.after[0],[['…',()=>show('Vallakohus',R.after[1],[['Võtan tunnistajatasu',()=>{if(!R.judged(state))return;save();w.destination=null;tale.end('vargamae',taleOf('vargamae').least[1],'vargamae');toast('Mõlemad maksid trahvi · homme algab kõik otsast')}]],from)]],from)]],from)
  sound.thud(.5);show('Kohtumees',R.says.court.ask,R.verdicts.map(v=>[v.say,pick(v)]),from)
}
// ---- Every frame.
const go={to:null,see:null,speed:1.3,pose:'',talk:false,bow:0},spot={x:0,z:0}
const plan=()=>{go.to=null;go.see=null;go.speed=1.3;go.pose='';go.talk=false;go.bow=0;return go}
const post=(o,q)=>{if(Math.hypot(o.g.position.x-q.x,o.g.position.z-q.z)>.2){go.to=q;return true}return false}
onFrame(492,dt=>{
  load();if(!mapMarks.includes(pin))mapMarks.push(pin)
  if(w.game||p.room!=='city'){drop();return seldom}
  const d=distance(V.centre)
  if(!set){if(d>near||!town.current(p.x,p.z)?.built)return afar(d,near);if(R.answer(state,seconds()))save();build()}else if(d>near+60)return drop()
  if(state.step!=='idle'&&!G.objective)G.goal('vargamae',R.done(state)?(R.side(state.step)==='andres'?'Räägi Andresega':'Räägi Pearuga')+', töö on tehtud':R.line(state))
  dt=Math.min(dt,.1);if(set.stale)redraw()
  waters(dt);people(dt);creatures(dt);hands(dt)
})
function waters(dt){
  const want=R.flooded(state)?1:0;set.level+=Math.max(-dt/14,Math.min(dt/18,want-set.level))
  const y=ground(V.flood.low.x,V.flood.low.z)-.35+set.level*(V.flood.deep+.35);set.lake.visible=set.level>.02;set.lake.position.y=y
  // Bits of straw and light drift down with the water, as long as it runs.
  const t=G.elapsed,runs=set.end>30&&!R.flooded(state)
  set.floats.visible=runs
  if(runs){
    for(let i=0;i<set.floats.count;i++){const s=2+((t*1.1+i*set.end/set.floats.count)%(set.end-3)),q=ditchAt(s,.25*Math.sin(i*2.1+s*.3),spot);m4.compose(v3.set(q.x,ground(q.x,q.z)+.15,q.z),q4.setFromAxisAngle(upright,s*.4+i),size.set(i%3?.5:.2,.015,i%3?.05:.07));set.floats.setMatrixAt(i,m4)}
    set.floats.instanceMatrix.needsUpdate=true
  }
}
// When the work is done, who asked for it comes to the player with the pay.
function comes(o){
  if(state.step==='kohus'||R.side(state.step)!==o.id||!R.done(state))return false
  const q=o.g.position,d=distance(q);go.see=p;go.pose='hips'
  if(d>(o.moving?2:3.4)&&d<90){spot.x=p.x+(q.x-p.x)/d*1.7;spot.z=p.z+(q.z-p.z)/d*1.7;go.to=spot;go.speed=3}
  return true
}
const talks=(o,word,on)=>on&&!o.moving&&word?.who===o.id&&!ui.modal
const way=V.paths[0],wayLong=V.length(way),field={x:49304,z:35537}
function people(dt){
  const {andres,pearu,kroot,sulane}=set.men,A=V.quarrel.andres,B=V.quarrel.pearu,c=state,t=seconds(),me=distance(andres.g.position)<distance(pearu.g.position)?andres:pearu,word=Talk.now(t)
  const both=!isDown(andres.g)&&!isDown(pearu.g),home=c.step==='idle'||c.step==='kivid'&&!R.pig(c)
  if(home&&both&&word&&!ui.modal&&!andres.moving&&!pearu.moving){const o=set.men[word.who];if(set.word!==word.text&&!(o.bubble&&G.elapsed<o.until-0.2)){set.word=word.text;const other=o===andres?pearu:andres;if(other.bubble)say(other,'');say(o,word.text,Math.max(1,word.quarrel.lines[word.line].long-word.age))}}
  // ---- Andres.
  plan()
  const nap=c.step==='aed'&&!R.done(c)?R.awake(G.elapsed-began):''
  if(comes(andres));
  else if(c.step==='kraav'){const q=ditchAt(R.where(c)-4,3.1,spot);if(Math.hypot(andres.g.position.x-q.x,andres.g.position.z-q.z)>1.5||andres.moving){go.to=spot;go.speed=2.7}go.see=p;go.pose='hips'}
  else if(c.step==='kohus'){const q=court(-1.1);go.to=q;go.speed=3;go.see=V.court;go.pose='fold'}
  else if(c.step==='tamm'&&(c.boards>=2&&!c.trick||R.done(c)||set.angry)){
    const q=ditchAt(V.long-21,2.6,spot);set.angry=true;if(post(andres,q))go.speed=3.3;else if(c.boards&&c.boards<3&&!c.trick){R.act(c,'pull');save();say(andres,R.says.shout.pulled);sound.clang(distance(q));set.angry=false}
    else if(R.flooded(c)){if(G.elapsed>andres.until)say(andres,R.says.shout.angry,4);go.pose='fist';go.talk=true}else if(c.trick)set.angry=false
    if(go.to&&!andres.shouted){andres.shouted=true;say(andres,R.says.shout.comes,4)}go.see=p
  }else{
    andres.shouted=false;set.angry=false
    if(post(andres,A))go.speed=1.7
    if(nap){go.pose=nap==='awake'?'hips':'lean';go.bow=nap==='asleep'?.18:0;go.see=nap==='awake'?p:B;if(set.nap!==nap){set.nap=nap;say(andres,nap==='awake'?R.says.shout.wake:R.says.shout[nap],nap==='asleep'?6:2.6);if(nap==='awake')sound.bark(false,distance(andres.g.position),andres.g.position)}
      if(nap==='awake'&&carry?.kind==='panel'&&p.moving&&!p.jump&&(G.elapsed-began)%R.nap.every>R.nap.every-R.nap.look+.45)caught()}
    else{go.see=ui.modal&&me===andres&&distance(andres.g.position)<5?p:pearu.g.position;go.talk=talks(andres,word,home&&both);go.pose=go.talk?Talk.gesture('andres',word.k,word.line):word&&home?'fold':'hips'}
  }
  live(andres,dt,go)
  // ---- Pearu.
  plan()
  if(comes(pearu));
  else if(c.step==='kraav'&&!R.done(c)&&!c.trick&&c.clear>=2&&c.clear<R.spots.length){
    // Round to the plug that has just been dug, a sod under his arm.
    const q=ditchAt(R.spots[2]-1.2,-1.7,spot);if(post(pearu,q))go.speed=3;else{go.see=ditchAt(R.spots[2]);go.pose='point';if(R.act(c,'mud')){save();splash(q.x,q.z-1.4);sound.thud(.5);say(pearu,R.says.shout.mud,4);toast('Pearu ajas ühe koha jälle kinni')}}
  }else if(c.step==='kohus'){go.to=court(1.1);go.speed=3;go.see=V.court;go.pose='shrug'}
  else if(c.step==='tamm'){spot.x=V.planks.x+1.8;spot.z=V.planks.z+1.4;if(post(pearu,spot))go.speed=2.6;go.see=p;go.pose='point'}
  else if(c.step==='aed'){const q=ditchAt(V.panels.from-3.5,-5.2,spot);if(post(pearu,q))go.speed=2;go.see=p;go.pose='lean'}
  else if(R.pig(c)){if(post(pearu,B))go.speed=2;go.see=set.pig||p;go.pose='shrug'}
  else{if(post(pearu,B))go.speed=1.9;go.see=ui.modal&&me===pearu&&distance(pearu.g.position)<5?p:andres.g.position;go.talk=talks(pearu,word,home&&both);go.pose=go.talk?Talk.gesture('pearu',word.k,word.line):word&&home?'hips':'fold'}
  live(pearu,dt,go)
  // ---- Krõõt goes to and fro with her pails, the hand hoes.
  plan();{const L=wayLong,u=t%64;go.to=V.at(way,u<26?u/26*L:u<32?L:u<58?(58-u)/26*L:0,0,spot);go.speed=1.6;go.pose='yoke';go.see=V.wells[0]}
  live(kroot,dt,go)
  plan();go.pose='hoe';go.see=field;live(sulane,dt,go)
}
const court=side=>{spot.x=V.court.x+side;spot.z=V.court.z+2.3;return spot}
function caught(){
  const q=V.panel(carry.i,false);put();say(set.men.andres,R.says.shout.caught,4);sound.bark(false,distance(set.dog.position),set.dog.position);toast('Andres nägi · aiajagu läks tagasi oma kohale');splash(q.x,q.z,'dust')
}
let pecked=0
function creatures(dt){
  const t=G.elapsed,see=distance(set.dog.position)<60;if(see)set.dog.body.userData.animate?.(0)
  for(const h of set.hens){h.m.rotation.x=-.3*Math.max(0,Math.sin(t*3.2+h.i*2));const a=Math.sin(t*.13+h.i*1.9);h.g.rotation.y=a*2.5+h.i;h.g.position.x=h.x+a*.9;h.g.position.z=h.z+Math.cos(t*.11+h.i)*.8;if(t>pecked)h.g.position.y=floor(h.g.position.x,h.g.position.z)}
  if(t>pecked)pecked=t+.5
  // Smoke seeps from the sauna's door and from under the eaves of the house, there being no chimneys.
  if((set.smoke-=dt)<0){
    set.smoke=.34;const n=set.puffs=(set.puffs||0)+1,q=n%3?V.seep('saun',n%3>1?1.5:-1.7):n%2?V.seep('tagapere',3.7):V.seep('eespere',-6.2)
    if(Math.hypot(q.x-p.x,q.z-p.z)<170)puff(n%3?'fume':'steam',q.x,floor(q.x,q.z)+q.up,q.z,0,0,n%3?1.15:.9)
  }
  // The pig among the potatoes: it eats, and runs from whoever comes near; over the ditch it is Pearu's again.
  if(R.pig(state)&&!set.pig){const o=set.pig=makePig();o.x=49325;o.z=35534;say(set.men.pearu,R.says.shout.pig,4.5);toast('Pearu siga on kartulites')}
  if(set.pig){
    const o=set.pig,dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz)||1,brim=V.at(V.ditch,Math.max(4,49386-o.x),0,spot).z
    if(!R.pig(state)&&!o.off){dispose(o.g);set.pig=null;return}
    let vx=0,vz=0
    if(o.off){vx=(set.men.pearu.g.position.x-o.x)*.2;vz=3.6;if((o.gone-=dt)<0){dispose(o.g);set.pig=null;return}}
    else if(d<6.5&&free()){const k=(7-d)*.95;vx=dx/d*k;vz=dz/d*k;if(o.x<49298&&vx<0||o.x>49345&&vx>0)vx=0;if(o.z<35524.5&&vz<0)vz=0;if(t>(o.oink||0)){o.oink=t+1.6;sound.munch()}}
    const v=Math.hypot(vx,vz);o.x+=vx*dt;o.z+=vz*dt;if(v>.2){const e=headingOf(vx,vz)-o.a;o.a+=Math.atan2(Math.sin(e),Math.cos(e))*Math.min(1,dt*8)}
    o.way=(o.way||0)+v*dt;o.g.position.set(o.x,floor(o.x,o.z)+Math.abs(Math.sin(o.way*4))*.09*Math.min(1,v),o.z);o.g.rotation.set(v>.2?0:-.14-.05*Math.sin(t*7),o.a,0)
    if(!o.off&&o.z>brim-1.2&&R.act(state,'pig')){o.off=true;o.gone=3.5;save();say(set.men.pearu,R.says.shout.pigOut,5);toast('Siga läks koju')}
  }
  if(state.step==='kohus'&&!set.court){
    const g=group(outside,V.court.x,floor(V.court.x,V.court.z),V.court.z,V.court.a),s=new K.Sheet();s.box(K.colours.board,0,.78,0,2.1,.07,.85);for(const x of [-.9,.9])for(const z of [-.32,.32])s.box(K.colours.oldLog,x,.39,z,.09,.78,.09);s.box(0x7a1f1c,0,.825,0,1.5,.02,.86);s.box(0x3a2a1e,.1,.88,.05,.5,.09,.36);s.box(K.colours.frame,.1,.93,.05,.46,.01,.32);s.lathe(0xb08a3a,-.6,.1,[[.83,.09],[.9,.08],[.96,.02]],7)
    sheetMesh(s,g,'Kohtulaud');const man=group(g,0,0,1);const judge=figure(man,1,{model:0,hair:0,hairColor:6,skin:0,gear:4,fit:[5,2,1,2,1,2],bag:3,mass:10});folk(man,{name:'Kohtumees',model:judge,role:true,talk:false});man.rotation.y=0
    set.court={g,man,judge};sign(g,'Vallakohus',0,1.95,1.6,1.8,.36,'#6e4426','#ffffff').rotation.y=Math.PI
    for(const x of [-.75,.75])box(g,0x6b5138,x,1.05,1.64,.07,2.1,.07)
  }else if(state.step!=='kohus'&&set.court){dispose(set.court.g);set.court=null}
}
// ---- E.
const reach=(q,r)=>distance(q)<r
onPrompt(227.36,()=>{
  if(!set||!free()||state.step==='idle'||swing>G.elapsed)return false
  const c=state
  if(c.step==='kraav'){
    if(c.clear<R.spots.length){const q=ditchAt(R.spots[c.clear]);return reach(q,2.7)&&ask('E','Kaeva muda välja · '+c.n+'/'+R.spades,()=>{dig();R.act(c,'spade');save();splash(q.x,q.z);sound.thud(.45);if(c.n===0&&c.clear<R.spots.length){sound.pour(1.2)}if(R.done(c)||c.clear===R.spots.length&&!c.boards){say(set.men.andres,R.says.shout.clear,5);sound.pour(2.5)}const g=goal();w.destination={x:g.x,z:g.z}})}
    return c.boards>0&&reach(V.sluice,3.2)&&ask('E','Tõmba laud välja · '+(3-c.boards)+'/3',()=>{dig();R.act(c,'pull');save();sound.clang(2);sound.pour(2);splash(V.sluice.x-1,V.sluice.z,'spray');if(R.done(c))say(set.men.andres,R.says.shout.clear,5)})
  }
  if(c.step==='kivid'&&!R.done(c)){
    if(carry){const q=V.hole(c.stones);return reach(q,2.8)&&!R.pig(c)&&ask('E','Pane kivi aeda',()=>{dig();put();R.act(c,'stone');save();sound.thud(.8);splash(q.x,q.z,'dust');if(R.done(c))say(set.men.andres,R.says.shout.wall,5)})}
    const [x,z]=V.stones[c.stones];return !R.pig(c)&&Math.hypot(x-p.x,z-p.z)<2.3&&ask('E','Tõsta kivi üles',()=>{dig();lift('stone',c.stones);const h=V.hole(c.stones);w.destination={x:h.x,z:h.z}})
  }
  if(c.step==='aed'&&!R.done(c)){
    const i=c.fence
    if(carry){const q=V.panel(i,true);return reach(q,2.8)&&ask('E','Löö aiajagu maha',()=>{dig();put();R.act(c,'panel');save();sound.thud(.7);splash(q.x,q.z,'dust');if(R.done(c))say(set.men.pearu,R.says.shout.moved,5)})}
    return reach(V.panel(i,false),2.8)&&ask('E','Tõsta aiajagu üles',()=>{lift('panel',i);const q=V.panel(i,true);w.destination={x:q.x,z:q.z}})
  }
  if(c.step==='tamm'&&!R.done(c)){
    if(carry)return reach(V.sluice,3.2)&&ask('E','Lükka laud tammi ette',()=>{dig();put();R.act(c,'board');save();sound.clang(2);w.destination=null;if(R.flooded(c))sound.pour(2.5)})
    if(c.boards===3)return reach(V.sluice,3.2)&&ask('E','Tambi mätas peale · '+c.n+'/'+R.spades,()=>{dig();R.act(c,'sod');save();sound.thud(.6);splash(V.sluice.x,V.sluice.z);if(R.done(c))toast('Tamm peab · räägi Pearuga')})
    return reach(V.planks,2.8)&&ask('E','Võta laud',()=>{lift('board',c.boards);w.destination={x:V.sluice.x,z:V.sluice.z}})
  }
  return c.step==='kohus'&&reach(V.court,5)&&(Object.values(set.men).slice(0,2).every(o=>Math.hypot(o.g.position.x-V.court.x,o.g.position.z-V.court.z)<4)?ask('E','Astu kohtu ette',trial):ask('E','Kohtumees ootab kaebajaid',()=>{}))
})
onPrompt(227.37,()=>{
  if(!set||!free()||carry)return false
  let who='',d=3.1;for(const k of ['andres','pearu']){const e=distance(set.men[k].g.position);if(e<d&&!isDown(set.men[k].g)){d=e;who=k}}
  return !!who&&state.step!=='kohus'&&ask('E',who==='andres'?'Räägi Andresega':'Räägi Pearuga',()=>talk(who))
})
track('vargamae',{
  step(){if(state.step==='idle')return null;const g=R.done(state)?set?.men[R.side(state.step)].g.position||V.pin:goal();return {i:R.done(state)?2:1,at:{x:g.x,z:g.z}}},
  stop(){quit()}
})
follow('vargamae',{done(){load();return state.court>0}}) // B2024: the start on the map
testApi({vargamae:{get state(){return state},get set(){return set},get said(){return said},get carry(){return carry},load,save,quit,talk,start,trial,goal,redraw(){if(set)redraw()},put(o){state=R.revive(o);put();save()},word:()=>Talk.now(seconds())}})
