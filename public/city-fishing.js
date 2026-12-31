// B892, B1943, B2105: fishing at the waters of fish-rules.js. E held swings the mark over the water, let go it casts; the
// float says when to pull; a small fish comes up at once, a big one is a short fight: E held winds the line in, let go it
// runs, A and D (the stick) keep it out of the reeds. The server says what bites and pays (server/fishing.mjs). The others
// near by see the rod, the line, where the fish fights and what comes out. The old angler of a place knows what bites now.
import {T,group,sign,dispose} from './art.js'
import {catchFish} from './animals.js'
import {poseResident} from './care-art.js'
import {folk,isDown} from './folk.js'
import {G,p,w,ui,net,town,outside,distance,onFrame,onPrompt,onKey,onUi,onSetup,ask,testApi,pad,seldom,inTime} from './game.js'
import {toast} from './hud.js'
import {now as calendar} from './season.js'
import {shared as climate} from './climate.js'
import {headingOf} from './facing.js'
import {speak} from './voice-rules.js'
import * as sound from './sound.js'
import {ring} from './water-rings.js'
import * as F from './fish-rules.js'
import {earned} from './earn.js'
import {track} from './job-registry.js'
import {cap,mine,caught,gotBook,whileOut} from './fish-book.js'
import {show} from './screen.js'
import {clearings,floors} from './clearings.js'

const time=()=>net.now(),{spots}=F
// B2105: no tree or lamp before the rod or the eyes at the waters that lie on an open shore.
// The woods of the land cover ask the tile's own list (verges.js).
const open=F.spotIds.slice(3).map(id=>{const q=F.world(spots[id],0,-2.5);return [q.x,q.z,7]})
clearings.push(...open)
floors.push(t=>{for(const q of open)if(Math.max(Math.abs(q[0]-t.x),Math.abs(q[1]-t.z))<157)t.keep.push(q)})
const rods=new Map(),shows=new Set(),marks=new Map()
let A=null,loading=false,failed=0,look=0,near=null,here=null,place=null
// own: {id, stage: 'aim' | 'fly' | 'wait' | 'pull' | 'fight' | 'land', …}
let own=null,rest=0,last=0,taught=0
const nowThere=()=>F.nowAt(time(),{season:calendar.season,...climate()},net.epoch)
const iced=id=>F.icy(id,climate()?.season||calendar.season)
export const surface=q=>{const y=town.waterAt?.(q.x,q.z)??null,ice=calendar.season==='winter';return y===null?town.height(q.x,q.z)+(ice?.1:.2):y+(ice?.08:0)}
const out=s=>headingOf(s.out.x,s.out.z),off=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI
// The way the player looks, from straight out over the water, positive to their right.
const aimed=s=>Math.max(-F.aimMost,Math.min(F.aimMost,-off(p.a-out(s))))
const free=()=>!w.game&&p.room==='city'&&!p.ride&&!p.seat&&!p.swimming&&!p.carry
const level=id=>Math.abs(p.y-town.height(p.x,p.z))<3.5||!!spots[id].deck
const spotHere=()=>{const id=F.spotAt(p);return id&&free()&&level(id)?id:null}
function load(){
  if(A||loading||G.elapsed<failed)return
  loading=true
  import('./fishing-art.js').then(m=>{A=m;loading=false;look=0}).catch(e=>{loading=false;failed=G.elapsed+20;console.warn('The fishing things did not load:',e)})
}
const steer=()=>pad.on&&Math.abs(pad.side)>.15?pad.side:(w.keys.has('KeyD')||w.keys.has('ArrowRight')?1:0)-(w.keys.has('KeyA')||w.keys.has('ArrowLeft')?1:0)
const onTouch=()=>document.body.classList.contains('touch')

// ---- The level over the picture: how far the cast goes, or how tight the line is. And the card of a catch.
let bar=null,card=null,cardUntil=0
onSetup(()=>{
  bar=document.createElement('div');bar.id='fishing';bar.hidden=true;bar.innerHTML='<b></b><div><i></i></div><span></span>'
  card=document.createElement('div');card.id='fishCard';card.hidden=true;card.innerHTML='<b></b><strong></strong><span></span>'
  show(bar,'panel');show(card,'card');net.onFish=hear;whileOut(()=>!!own)
})
const write=(o,t)=>{if(o.textContent!==t)o.textContent=t}
function meter(kind,k,word,under){
  bar.hidden=false;if(bar.className!==kind)bar.className=kind
  write(bar.children[0],word);write(bar.children[2],under);bar.children[1].firstChild.style.left=Math.round(k*1000)/10+'%'
}
function showCard(name,size,text,kind=''){
  card.className=kind;write(card.children[0],name);write(card.children[1],size);write(card.children[2],text)
  card.hidden=false;card.style.animation='none';void card.offsetWidth;card.style.animation='';cardUntil=G.elapsed+4.2
}

// ---- One's own line.
function drop(id){const r=rods.get(id);if(!r)return;dispose(r.g);if(r.mark)dispose(r.mark);rods.delete(id)}
function stop(text,tell=true){
  if(!own)return
  if(tell&&own.sent)net.send({fish:{o:'drop'}})
  own=null;rest=G.elapsed+.35;G.busyHands=false;drop('me');if(text)toast(text)
}
function begin(){
  const id=spotHere();if(!id||own||!A)return
  const s=spots[id];p.a=out(s)-aimed(s)
  own={id,s,ice:iced(id),stage:'aim',t:0,r:0,a:0};G.busyHands=true;sound.tick()
}
function aim(){
  own.a=aimed(own.s);own.r=F.charge(own.t)
  own.at=own.ice?F.holeOf(own.s):F.target(own.s,p,own.a,own.r)
}
function release(){
  aim();own.stage='fly';own.t=0;own.sent=true;G.busyHands=false;own.bob=null
  net.send({fish:own.ice?{o:'cast',r:Math.round(own.r*1000)/1000}:{o:'cast',at:[Math.round(own.at.x*100)/100,Math.round(own.at.z*100)/100]}})
}
function pull(){
  if(own?.stage!=='wait'||!own.cast)return
  own.stage='pull';own.t=0;net.send({fish:{o:'strike'}});sound.tick(true)
}
function hear(m){
  if(!m)return
  if(m.by)return other(m)
  if(m.book)return gotBook(m.book)
  if(m.error){if(own&&own.stage!=='aim')stop(m.error,false);return}
  if(m.cast&&own?.sent&&!own.cast){own.cast=m.cast;own.at={x:m.cast.x,z:m.cast.z};return}
  if(m.lost)return own&&lose(m.lost,false)
  if(m.fight&&own){
    own.stage='fight';own.t=0;own.acc=0;own.f=F.hook(m.fight);G.busyHands=true
    own.base=headingOf(own.at.x-p.x,own.at.z-p.z);sound.thud(5);ring(own.at.x,own.at.z,1)
    if(!taught++)toast(onTouch()?'Suur kala! Hoia „Keri”, aga lase lahti, kui ta jookseb':'Suur kala! Hoia E ja keri, aga lase lahti, kui ta jookseb')
    return
  }
  if(m.got)land(m.got)
}
function lose(how,tell=true){
  const s=own.s,at=own.where||own.at
  if(tell)net.send({fish:{o:'lost'}})
  if(how==='break')sound.clang(2,at);else sound.thud(3)
  if(at)ring(at.x,at.z,1)
  stop(F.lostBy[how]+(how==='snag'?s.snag:''),false)
}
function land(g){
  const at=own?.where||own?.at||p;caught(g)
  if(g.pay)earned(g.pay,'fishing')
  sound.ping();ring(at.x,at.z,.8);showCatch('me',p,g.name,g.kg,g.cm,at,!!g.back)
  const pay=g.kept!==undefined?' · kaubaturule':g.pay?' · +€'+g.pay:g.back?'':' · selle tunni kalaraha on täis'
  if(!g.kg)showCard('Õnge jäi '+g.name,'','Koristustasu'+pay)
  else if(g.back)showCard(cap(g.name),F.weight(g.kg)+' · '+F.long(g.cm),g.back+' · '+(g.kinds?'uus liik, '+g.kinds.join('/'):F.back[Math.floor(Math.random()*F.back.length)]),'back')
  else showCard(cap(g.name),F.weight(g.kg)+' · '+F.long(g.cm),(g.table?'🏆 Kõigi aegade suurim kala!':g.top?'🏆 Kõige suurem '+g.name+' siin linnas!':g.kinds?'Uus liik! Püütud '+g.kinds.join('/'):g.record?'Sinu rekord!':'Sinu suurim '+F.weight(g.best))+pay,g.first||g.record?'best':'')
  stop('',false)
}
// The fish comes out of the water, hangs beside the angler, and one that is too small jumps back.
function showCatch(id,q,name,kg,cm,from,less){
  if(!A||!F.known(name)||w.game)return
  const o=kg?catchFish(outside,name,kg,cm):A.junk(outside,name);if(!o)return
  for(const c of shows)if(c.id===id){dispose(c.o);shows.delete(c)}
  const a=q.a||0,to=new T.Vector3(q.x+Math.cos(a)*.62-Math.sin(a)*.35,q.y+1.25,q.z-Math.sin(a)*.62-Math.cos(a)*.35)
  o.rotation.y=a+Math.PI/2;shows.add({id,o,from:new T.Vector3(from.x,surface(from),from.z),to,start:G.elapsed,less})
}
function moveCatch(c){
  const s=G.elapsed-c.start,o=c.o.position,up=Math.min(1,s/.55)
  if(w.game||s>(c.less?2.6:3.4)){if(c.less)ring(c.from.x,c.from.z,.6);dispose(c.o);shows.delete(c);return}
  const back=c.less&&s>1.9?(s-1.9)/.7:0,k=back?1-back:up
  const j=!c.less&&!rods.has(c.id)&&G.actors.get(c.id)?.body?.userData.joints
  if(j){j.arms[1].rotation.set(1.5*up,0,.5*up);j.forearms[1].rotation.set(.3,0,0)} // holds it up
  o.lerpVectors(c.from,c.to,k);o.y+=Math.sin(Math.PI*k)*1.1;c.o.userData.animate(s)
}

// ---- Drawing a rod with its line and float: at the player's right hand, once the figure has its pose.
const hand=new T.Vector3(),tip=new T.Vector3(),end=new T.Vector3()
function draw(id,q,o){
  let r=rods.get(id);if(!r)rods.set(id,r=A.rod(outside))
  const j=G.actors.get(id)?.body?.userData.joints
  if(j){
    const heave=o.fight?.25+.45*o.strain:0
    j.arms[1].rotation.set(1.05+heave,0,.12);j.forearms[1].rotation.set(.55,0,0);j.arms[0].rotation.set(.95+heave,0,-.42);j.forearms[0].rotation.set(.75,0,0)
    if(o.fight)j.body.rotation.x=-.1-.12*o.strain
    j.forearms[1].updateWorldMatrix(true,false);hand.set(0,-.38,-.04);j.forearms[1].localToWorld(hand)
  }else hand.set(q.x+Math.cos(q.a)*.3,q.y+1.1,q.z-Math.sin(q.a)*.3)
  const way=o.at?headingOf(o.at.x-q.x,o.at.z-q.z):q.a,strain=o.strain||0
  r.pole.position.copy(hand);r.pole.rotation.set(-(o.lean??.75)+.25*strain,way+off((q.a-way))*.3,-(o.steer||0)*.55,'YXZ')
  r.bend(Math.min(1.1,strain)+(o.twitch||0));r.pole.translateY(-.35);r.tip(tip)
  r.bob.visible=!!o.at&&!o.fight;r.line.visible=!!o.at
  if(o.at){end.set(o.at.x,o.y,o.at.z);if(r.bob.visible){r.bob.position.copy(end);r.bob.rotation.set(o.tilt||0,0,0)}r.string(tip,end,o.sag??.35)}
  return r
}
// Its back cuts the water while it fights, higher when it runs: how big it is one sees only then.
function splash(r,q,run,power,a){
  r.back??=A.back(r.g);const t=G.elapsed
  r.back.scale.setScalar(.7+1.1*power);r.back.position.set(q.x,surface(q)-.12+(run?.1:0)+.05*Math.sin(t*5),q.z);r.back.rotation.y=a+.35*Math.sin(t*(run?9:4))
}
const flown=.55
// What the float shows: how deep it goes, how it leans, where it moves.
function floatAt(cast,at,t){
  const b=cast.bite,s=(t-b)/1000;let y=.02*Math.sin(t/500),tilt=0,go=0
  for(const n of cast.nibbles||[]){const k=(t-n)/1000;if(k>0&&k<.35)y-=.09*Math.sin(k/.35*Math.PI)}
  if(s>=0&&s<F.window+.5){
    const how=cast.how
    if(how==='dip')y=-.3-.05*Math.sin(t/40)
    else if(how==='tremble')y=-.1-.08*Math.sin(t/28)
    else if(how==='lift'){y=.1;tilt=Math.min(1.45,s*6)}
    else{y=-.16-.04*Math.sin(t/50);go=s*.9}
  }
  return {y,tilt,go,bites:s>=0&&s<F.window}
}
function mineAt(dt){
  const s=own.s
  if(!free()||!F.onSpot(s,p,1.2)||!level(own.id))return stop('Õng on sees')
  own.t+=dt
  if(own.stage==='aim'){
    if(ui.modal)return stop('')
    p.a=Math.max(out(s)-F.aimMost,Math.min(out(s)+F.aimMost,out(s)+off(p.a-out(s)-steer()*dt*.9)))
    p.moving=false;aim()
    if(own.t>.12&&!w.keys.has('KeyE'))release()
  }else if(own.stage==='fly'){
    if(own.t>=flown&&!own.wet){own.wet=true;ring(own.at.x,own.at.z,.5);sound.thud(2)}
    if(own.wet&&own.cast){own.stage='wait';own.t=0}
    if(own.t>6)return stop('Proovi uuesti')
  }else if(own.stage==='wait'){
    const on=floatAt(own.cast,own.at,time()).bites;if(on!==!!own.on){own.on=on;G.promptAt=0;if(on)sound.blip()}
    if(time()>own.cast.bite+F.window*1000+250)return lose('late')
  }else if(own.stage==='pull'){if(own.t>6)return stop('Proovi uuesti')}
  else if(own.stage==='fight'){
    if(ui.modal)return
    own.acc=Math.min(.25,own.acc+dt);const f=own.f,was=f.run,reel=w.keys.has('KeyE')
    while(own.acc>=F.fight.step&&!f.out){own.acc-=F.fight.step;F.play(f,{reel,steer:steer()})}
    p.moving=false;own.reel=reel
    const a=own.base-f.side*.55;own.where=own.ice?own.at:{x:p.x-Math.sin(a)*f.d,z:p.z-Math.cos(a)*f.d}
    if(f.run&&!was){sound.thud(4);ring(own.where.x,own.where.z,1)}
    if(G.elapsed>(own.rung||0)){own.rung=G.elapsed+(f.run?.22:.7);ring(own.where.x,own.where.z,f.run?.7:.3);if(reel&&!f.run)sound.tick()}
    if(G.elapsed>(own.told||0)){own.told=G.elapsed+.3;net.send({fish:{o:'at',q:[+own.where.x.toFixed(2),+own.where.z.toFixed(2),+f.pull.toFixed(2)]}})}
    if(f.out==='land'){own.stage='land';own.t=0;G.busyHands=false;net.send({fish:{o:'land'}})}
    else if(f.out)return lose(f.out)
  }else if(own.stage==='land'&&own.t>6)return stop('Proovi uuesti')
}
function drawMine(){
  const s=own,t=time()
  if(s.stage==='aim'){
    if(!s.ice){const r=draw('me',p,{lean:-.35-.3*s.r});r.mark??=A.mark(outside);r.mark.position.set(s.at.x,surface(s.at)+.06,s.at.z);r.mark.userData.animate(s.t)}
    else{const deep=!!F.schoolDeep(s.id,s.r,t,nowThere());draw('me',p,{lean:1.05,at:s.at,y:surface(s.at)-.1,sag:0,twitch:deep?.18+.12*Math.sin(t/35):0})}
    return
  }
  if(rods.get('me')?.mark){dispose(rods.get('me').mark);rods.get('me').mark=null}
  if(s.f){
    const f=s.f,q=s.where;if(!q)return
    const r=draw('me',p,{at:q,y:surface(q)-.05,fight:true,strain:f.pull,sag:2*Math.max(0,.25-f.pull),lean:.35,steer:steer()})
    return s.ice?undefined:splash(r,q,f.run,f.power,s.base-f.side*.55+(f.run?0:Math.PI))
  }
  const k=Math.min(1,s.stage==='fly'?s.t/flown:1),y=surface(s.at)
  if(k<1)return void draw('me',p,{at:{x:p.x+(s.at.x-p.x)*k,z:p.z+(s.at.z-p.z)*k},y:p.y+1.6+(y-p.y-1.6)*k+Math.sin(Math.PI*k)*1.6,sag:.1,lean:.9})
  const c=s.cast,fl=c?floatAt(c,s.at,t):{y:0,tilt:0,go:0},q=fl.go?{x:s.at.x+s.s.out.x*fl.go,z:s.at.z+s.s.out.z*fl.go}:s.at
  if(fl.bites&&t-(s.rung||0)>380){s.rung=t;ring(q.x,q.z,.4)}
  draw('me',p,{at:q,y:y+.05+fl.y,tilt:fl.tilt,sag:s.ice?0:.45,lean:s.ice?1.05:.85,twitch:fl.bites?.12:0})
}

// ---- The others.
function other(m){
  const q=w.others.find(q=>q.id===m.by)
  if(m.got&&q){
    showCatch(m.by,q,m.got.name,m.got.kg,m.got.cm,rods.get(m.by)?.o?.at||q,!!m.got.back)
    if(m.got.kg>=1&&!w.game&&near)toast(w.name(m.by)+' püüdis '+F.kinds[m.got.name].of+' · '+F.weight(m.got.kg)+' · '+F.long(m.got.cm))
  }
  if(m.over){marks.delete(m.by);return drop(m.by)}
  if(!A||w.game||!q)return
  if(m.cast&&Number.isFinite(m.cast.x)){marks.set(m.by,{at:{x:m.cast.x,z:m.cast.z},cast:m.cast,start:G.elapsed,until:m.cast.bite+20000})}
  const o=marks.get(m.by)
  if(m.fight&&o){o.fight=true;o.at={x:m.fight[0],z:m.fight[1]};o.strain=m.fight[2];o.until=time()+4000;ring(o.at.x,o.at.z,.35)}
}
function drawOther(id,o){
  const q=w.others.find(q=>q.id===id)
  if(!q||w.game||time()>o.until||q.swimming||q.ride){marks.delete(id);return drop(id)}
  const y=surface(o.at),k=Math.min(1,(G.elapsed-o.start)/flown)
  if(o.fight){o.seen??={...o.at};o.seen.x+=(o.at.x-o.seen.x)*.12;o.seen.z+=(o.at.z-o.seen.z)*.12;splash(draw(id,q,{at:o.seen,y:y-.05,fight:true,strain:o.strain,sag:.1,lean:.35}),o.seen,o.strain>.6,.5,headingOf(o.seen.x-q.x,o.seen.z-q.z))}
  else{const fl=floatAt({...o.cast,how:'dip'},o.at,time());draw(id,q,{at:{x:q.x+(o.at.x-q.x)*k,z:q.z+(o.at.z-q.z)*k},y:k<1?q.y+1.6+(y-q.y-1.6)*k+Math.sin(Math.PI*k)*1.6:y+.05+fl.y,sag:.45,lean:.85})}
  rods.get(id).o=o
}

// ---- The place: the old angler, his things and the signs on the water, only near it.
const signed=new Map()
function leavePlace(){
  if(!place)return
  dispose(place.g);place=null;for(const m of signed.values())dispose(m);signed.clear()
}
const grade=id=>{const q=F.world(spots[id],...spots[id].man);return town.height(q.x,q.z)+surface(F.target(spots[id],spots[id],0,.5))*.01}
function build(id){
  const s=spots[id],ice=iced(id),lift=q=>town.height(q.x,q.z)+(s.deck||0)
  place={id,ice,y:grade(id),says:[],n:0,...A.corner(outside,id,s,{at:(u,v)=>F.world(s,u,v),lift,water:surface,a:out(s),ice})}
  folk(place.man,{name:s.who,model:place.man.body,role:true,talk:false})
}
function word(){
  const {man,id}=place,list=F.tips(id,nowThere()),text=list[place.n++%list.length]
  for(const s of place.says)dispose(s.o);place.says=[]
  const words=text.split(' '),rows=[''];for(const x of words){if((rows.at(-1)+' '+x).length>38&&rows.at(-1))rows.push('');rows[rows.length-1]=(rows.at(-1)+' '+x).trim()}
  const o=group(man,0,2.62,0);rows.forEach((t,i)=>{sign(o,t,0,(rows.length-1-i)*.3,0,.35+t.length*.085,.27,'#ffffff','#1b2433',true).renderOrder=5})
  place.says.push({o,until:G.elapsed+3+text.length*.07});speak(text,man);toast(spots[id].who+': „'+text+'“')
}
const askable=()=>place&&!isDown(place.man)&&distance(place.man.position)<2.3
function gather(){
  near=w.game||p.room!=='city'?null:F.spotIds.find(id=>distance(spots[id])<75)||null
  if(!near){leavePlace();return}
  if(!A)return load()
  const lie=town.current?.(spots[near].x,spots[near].z);if(lie===undefined||lie===null)return
  // The ground and the water come when the tiles are there: whoever was built before them stands too low.
  if(place&&(place.id!==near||place.ice!==iced(near)||Math.abs(place.y-grade(near))>.05))leavePlace()
  if(!place)build(near)
  const list=iced(near)?[]:F.schools(near,time(),nowThere()),keys=new Set(list.map(q=>q.key))
  for(const [k,m] of signed)if(!keys.has(k)){dispose(m);signed.delete(k)}
  for(const q of list)if(!signed.has(q.key)){const m=A.signOf(outside,q.sign);m.scale.setScalar(1.25+1.1*q.r);m.position.set(q.x,surface(q)+.05,q.z);signed.set(q.key,m)}
}
onFrame(331,dt=>{
  if(G.elapsed>=look){look=G.elapsed+1;gather()}
  if(own)mineAt(dt)
  if(!near)return own?undefined:inTime(look-G.elapsed)
  for(const m of signed.values())m.userData.animate(G.elapsed)
  if(place){
    if(Math.abs(place.y-grade(place.id))>.05)look=0
    const q=place.man.position,close=distance(q)<9
    poseResident(place.man,G.elapsed,close?p.x-q.x:-Math.sin(out(spots[place.id])),close?p.z-q.z:-Math.cos(out(spots[place.id])))
    if(place.says[0]&&G.elapsed>place.says[0].until){dispose(place.says[0].o);place.says=[]}
  }
})
onFrame(485.6,()=>{
  if(own&&A)drawMine()
  if(marks.size)for(const [id,o] of marks)if(A)drawOther(id,o)
  if(shows.size)for(const c of shows)moveCatch(c)
  if(!own&&!marks.size&&!shows.size)return seldom
})
const held=()=>{G.action.held=true;return true}
// The prompt's own key goes no further than its action (actions.js), so what is held is noted here; its keyup lets it go.
onKey(32.5,e=>{
  // Both hands are on the rod: no sidestep and no jump while the mark swings or a fish fights.
  if(own&&G.busyHands&&!w.game&&!ui.modal&&/^(Key[WASD]|Arrow|Space|Shift)/.test(e.code)){w.keys.add(e.code);e.preventDefault();return true}
  if(e.code==='KeyE'&&near&&(own||G.action?.held)&&!w.game&&!ui.modal)w.keys.add('KeyE')
})
onPrompt(175.6,()=>{
  if(!near||w.game)return
  if(own){
    if(own.stage==='aim'){ask('E',own.ice?'Lase lahti õiges sügavuses':'Lase lahti ja viska',()=>{});return held()}
    if(own.stage==='wait'){const on=floatAt(own.cast,own.at,time()).bites;ask('E',on?'Tõmba!':'Tõmba välja',pull);return held()}
    if(own.stage==='fight'){ask('E','Keri (hoia)',()=>{});return held()}
    return ask('E','…',()=>{})
  }
  if(!free())return
  if(askable())return ask('E','Küsi nõu · '+spots[place.id].who,word)
  if(A&&G.elapsed>rest&&spotHere()){ask('E',iced(near)?'Lase sööt auku (hoia)':'Viska õng (hoia)',begin);return held()}
})
onUi(331,()=>{
  if(!bar)return
  if(card&&!card.hidden&&(G.elapsed>cardUntil||w.game))card.hidden=true
  const s=own,keys=onTouch()?'juhtpulk':'A ja D'
  if(!s||w.game){bar.hidden=true;return}
  if(s.stage==='aim'){
    const m=s.ice?F.depthAt(s.s,s.r).toFixed(1).replace('.',','):Math.round(s.s.reach[0]+(s.s.reach[1]-s.s.reach[0])*s.r)
    const hit=!s.ice&&F.schoolAt(s.id,s.at,time(),nowThere()),deep=s.ice&&F.schoolDeep(s.id,s.r,time(),nowThere())
    meter('cast'+(hit||deep?' good':''),s.r,s.ice?m+' m sügaval':m+' m',hit?F.signs[hit.sign]+' · lase!':deep?'Õngeots tukub · lase!':s.ice?'Vaata õngeotsa':'Sihi: '+(onTouch()?'juhtpulk':'A, D või hiir'))
  }else if(s.stage==='fight'){
    const f=s.f,wide=f.to&&f.side*f.to>.42
    meter('line'+(f.pull>.86?' red':f.slack>.3?' loose':''),f.pull,
      f.pull>.86?(onTouch()?'LASE LAHTI!':'LASE E LAHTI!'):f.slack>.3?'LÕDVALT! KERI!':wide?(f.to<0?'HOIA PAREMALE ▶':'◀ HOIA VASAKULE'):f.run?'TA JOOKSEB · ANNA JÄRELE':f.warn?'KOHE JOOKSEB…':'KERI',
      Math.max(1,Math.round(f.d))+' m'+(f.to?' · '+(f.to<0?'vasakul ':'paremal ')+s.s.snag+' ('+keys+')':'')+(f.tired>.75?' · väsinud':''))
  }else if(s.stage==='wait'&&s.on)meter('bite',0,F.manner[s.cast.how],'')
  else bar.hidden=true
  G.goal('fishing',s.stage==='wait'?floatAt(s.cast,s.at,time()).bites?F.manner[s.cast.how]:'Vaata korki, õng on vees':s.stage==='fight'?'Väsita suur kala ära':s.stage==='aim'?'Hoia ja lase õigel hetkel lahti':'Oota hetk, kala tuleb kaldale')
})
// B1881: the steps for the phone's Tööotsad.
track('fishing',{step:()=>own?{i:own.stage==='wait'?2:own.stage==='fight'?3:1,at:null}:spotHere()?{i:1,at:null}:{i:0,at:{x:spots.tiik.x,z:spots.tiik.z,label:spots.tiik.name}}})
testApi({fishing:{get state(){return own},rods,marks,get near(){return near},get place(){return place},signed,spots,now:nowThere,schools:()=>near?F.schools(near,time(),nowThere()):[],
  get bites(){return own?.stage==='wait'&&floatAt(own.cast,own.at,time()).bites},card:()=>card?.hidden?'':[...card.children].map(q=>q.textContent).join(' | '),bar:()=>bar?.hidden?'':bar.textContent,
  wish:(name,kg)=>net.send({fish:{o:'wish',name,kg}}),record:()=>mine()}})
