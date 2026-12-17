// B888: Patarei merevaade and "Ootamatu kutse". A wooden terrace and pier on the shore below
// the Patarei fortress with benches, a railing and a telescope (the B889 binoculars). Now and then
// a made-up call-up letter to a voluntary forest camp arrives in the phone's Post app (or from the
// terrace mailbox); a yes takes the bus to the camp: sticks, fire, tent, water, then a compass leg
// against the clock. 'Tagasi linna' at the camp drives back to Patarei at any time. Kept per name.
import {group,box,cyl,orb,spire,sign,tree,batch,white,ink} from './art.js'
import {post,setExtras} from './props-rules.js'
import * as K from './kutse-rules.js'
import {aegna} from './boat-rules.js'
import {binocular} from './boats.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,onPrompt,onSetup,onUi,testApi,ask,p,w,ui,net,town,outside,distance,floor,down,phoneApp,deed} from './game.js'
import {releaseMouse} from './input.js'

const store='kutse',joined=Date.now()
let state=K.fresh(),owner,skew=0,view=null,camp=null,el=null,shown=''
const now=()=>Date.now()+skew // the test hook moves this clock instead of waiting
function load(){
  const name=p.name||''
  if(owner===name)return
  owner=name
  try{state=K.revive(JSON.parse(localStorage.getItem(store)||'{}')[name],now())}catch{state=K.fresh()}
}
function save(){try{const all=JSON.parse(localStorage.getItem(store)||'{}');all[owner]=state;localStorage.setItem(store,JSON.stringify(all))}catch{}}
const step=()=>{load();return K.stepOf(state)}
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&!down()&&!G.boat&&!G.heli
const atCamp=()=>p.room==='city'&&distance(K.camp)<400

// ---- Patarei: terrace on the shore, pier over the water. Local x along the shore, -z out to sea.
const wood=0xa77c52,dark=0x5b4636,rail=0x3d434b,walls=[]
const wall=(u,v,w,d,h)=>{const q=K.terrace.world(u,v);walls.push({x:q.x,z:q.z,w,d,top:h,h:0,a:K.terrace.a,c:Math.cos(K.terrace.a),s:Math.sin(K.terrace.a)})}
// Walkable floors (tops a step above the ground) and railings; heights follow the ground at the terrace.
wall(0,0,K.deck.w,K.deck.d,.2)
wall(0,(K.pier.from+K.pier.to)/2,K.pier.w,K.pier.to-K.pier.from+.2,.24)
for(const s of [-1,1])wall(s*(K.pier.w/2+.05),(K.pier.from+K.pier.to)/2+.3,.12,K.pier.to-K.pier.from-.6,1.25)
wall(0,K.pier.to+.05,K.pier.w+.2,.12,1.25)
for(const s of [-1,1])wall(s*(K.deck.w+K.pier.w)/4+s*.05,K.deck.d/2-.06,(K.deck.w-K.pier.w)/2-.1,.12,1.2)
for(const s of [-1,1])wall(s*(K.deck.w/2-.06),0,.12,K.deck.d,1.2)
function bench(g,u,v){
  const b=group(g,u,0,-v)
  box(b,wood,0,.5,0,1.9,.08,.5);box(b,wood,0,.85,.26,1.9,.4,.06)
  for(const s of [-1,1])box(b,dark,s*.8,.25,0,.08,.5,.45)
}
function scopeModel(g,u,v){
  const t=group(g,u,0,-v)
  cyl(t,rail,0,.65,0,.14,1.3,.14);box(t,ink,0,.02,0,.7,.05,.7)
  cyl(t,0x2a5fa8,0,1.42,-.2,.22,1.1,.22).rotation.x=Math.PI/2-.25
}
function buildView(){
  const g=group(outside,K.terrace.x,0,K.terrace.z,K.terrace.a);g.name=K.view.name
  const {w:W,d:D}=K.deck
  box(g,wood,0,.1,0,W,.2,D)
  for(let u=-W/2+1;u<W/2;u+=1)box(g,0x8e6744,u,.205,0,.04,.01,D)
  const L=K.pier.to-K.pier.from,mid=-(K.pier.from+K.pier.to)/2
  box(g,wood,0,.12,mid,K.pier.w,.24,L+.2)
  for(let v=K.pier.from+1;v<=K.pier.to;v+=3)for(const s of [-1,1])cyl(g,dark,s*(K.pier.w/2-.1),-.9,-v,.28,2.2,.28)
  // Railing: posts and a top rail along the pier and the seaward edge.
  const railing=(u0,v0,u1,v1)=>{
    const n=Math.max(1,Math.round(Math.hypot(u1-u0,v1-v0)/1.6))
    for(let i=0;i<=n;i++)cyl(g,rail,u0+(u1-u0)*i/n,.7,-(v0+(v1-v0)*i/n),.07,1.1,.07)
    const b=box(g,rail,(u0+u1)/2,1.22,-(v0+v1)/2,.08,.08,Math.hypot(u1-u0,v1-v0));b.rotation.y=Math.atan2(u1-u0,v1-v0)
  }
  const pw=K.pier.w/2
  for(const s of [-1,1]){railing(s*pw,K.pier.from,s*pw,K.pier.to);railing(s*pw,D/2,s*W/2,D/2);railing(s*W/2,D/2,s*W/2,-D/2)}
  railing(-pw,K.pier.to,pw,K.pier.to)
  for(const u of [-14,-8,8,14])bench(g,u,1.6)
  scopeModel(g,0,K.pier.to-1.2)
  // Lamp posts and the mailbox.
  for(const u of [-19,19]){cyl(g,rail,u,1.8,-3.4,.1,3.6,.1);orb(g,0xfff3c4,u,3.7,-3.4,.4,.4,.4)}
  const m=group(g,17.5,0,2.6)
  cyl(m,rail,0,.55,0,.08,1.1,.08);box(m,0x2a5fa8,0,1.25,0,.5,.45,.35);box(m,white,0,1.3,-.18,.32,.05,.01)
  batch(g)
  sign(g,'PATAREI MEREVAADE',0,2.9,3.8,6,.9,'#2a5fa8','#fff9e9')
  for(const u of [-2.6,2.6])cyl(g,rail,u,1.3,3.8,.1,2.6,.1)
  sign(g,'POSTKAST',17.5,1.85,2.42,.9,.22,'#2a5fa8','#ffffff').rotation.y=Math.PI
  // The camp bus stop: the pole always stands, the bus stops while the call-up is on.
  cyl(g,rail,-18,1.4,3,.1,2.8,.1)
  sign(g,'METSALAAGRI BUSS',-18,2.75,3.07,1.2,.38,'#4c6b2f','#ffffff')
  return g
}

// ---- The forest camp: a clearing ringed by pines and birches.
let seed=888
const rand=()=>(seed=(seed*16807)%2147483647)/2147483647
function pine(g,x,z,s){
  const t=group(g,x,0,z);t.scale.setScalar(s)
  cyl(t,0x6b4a35,0,2,0,.4,4,.4);spire(t,0x2f5a32,0,5,0,3.6,4,3.6);spire(t,0x356a3a,0,7.2,0,2.6,3.4,2.6);spire(t,0x3d7743,0,9,0,1.6,2.6,1.6)
}
const parts={}
function buildCamp(){
  const g=group(outside,K.camp.x,0,K.camp.z);g.name=K.camp.name
  const at=q=>[q.x-K.camp.x,q.z-K.camp.z]
  cyl(g,0x6f8a3a,0,.02,0,64,.04,64)
  const forest=group(g),trunks=[]
  for(let i=0,n=0;i<900&&n<170;i++){
    const a=rand()*Math.PI*2,r=34+rand()*200,x=Math.cos(a)*r,z=Math.sin(a)*r
    const [cx,cz]=at(K.checkpoint)
    if(Math.hypot(x-cx,z-cz)<8)continue
    rand()<.6?pine(forest,x,z,.8+rand()*.6):tree(forest,x,0,z,.8+rand()*.5);n++
    trunks.push(post(K.camp.x+x,K.camp.z+z,.35,999))
  }
  setExtras('kutse',trunks) // B936: the woods are solid
  batch(forest)
  const base=group(g)
  // Fire ring, the tent spot (pegs), the spring with a ration crate, the compass post, the bus stop.
  const [fx,fz]=at(K.fire)
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2;orb(base,0x7d7f82,fx+Math.cos(a)*.9,.12,fz+Math.sin(a)*.9,.4,.3,.4)}
  const [tx,tz]=at(K.tent)
  for(const [u,v] of [[-1.4,-1.8],[1.4,-1.8],[-1.4,1.8],[1.4,1.8]])cyl(base,0xd9c28a,tx+u,.15,tz+v,.06,.3,.06)
  box(base,0x3f5a2a,tx,.03,tz,2.6,.04,3.4)
  const [sx,sz]=at(K.spring)
  cyl(base,0x4a7fb0,sx,.03,sz,2.6,.06,2.6);for(let i=0;i<7;i++){const a=i/7*Math.PI*2;orb(base,0x8d8f8a,sx+Math.cos(a)*1.4,.15,sz+Math.sin(a)*1.4,.5,.4,.5)}
  box(base,0x556b2f,sx+2.4,.3,sz,.9,.6,.6)
  const [px,pz]=at(K.post)
  cyl(base,0xc8a064,px,.8,pz,.16,1.6,.16);box(base,0xe8e2d0,px,1.5,pz,.5,.5,.06)
  const [cx,cz]=at(K.checkpoint)
  cyl(base,0xc8a064,cx,.7,cz,.14,1.4,.14);box(base,0xff7a1a,cx,1.35,cz,.42,.42,.42);box(base,white,cx,1.35,cz,.44,.2,.44)
  const [bx,bz]=at(K.campStop)
  cyl(base,0x8d949b,bx,1.4,bz,.1,2.8,.1);box(base,0x2b2b31,bx+.9,.45,bz+.4,1.6,.08,.4)
  batch(base)
  sign(g,'TAGASI LINNA · PATAREI',bx,2.7,bz+.07,1.6,.36,'#4c6b2f','#ffffff')
  sign(g,'KOMPASSIPOST · '+K.leg.bearing+'°',px,2.05,pz+.05,1.4,.3,'#e8e2d0','#202838')
  sign(g,'METSALAAGER · väljamõeldud õppelaager',0,3.6,-6,4.6,.6,'#4c6b2f','#fff9e9',true)
  sign(g,'KP',cx,2,cz,.6,.36,'#ff7a1a','#ffffff',true)
  // What changes with the steps: sticks on the ground, the fire, the tent.
  parts.sticks=K.sticks.map(q=>{const [x,z]=at(q),s=group(g,x,.1,z,rand()*3);for(let i=0;i<3;i++)cyl(s,0x7a5532,(i-1)*.15,.05,0,.08,1.2,.08).rotation.x=Math.PI/2;return s})
  parts.fire=group(g,fx,0,fz)
  for(let i=0;i<4;i++){const l=cyl(parts.fire,0x6b4a35,0,.15,0,.12,1.2,.12);l.rotation.set(Math.PI/2,i*Math.PI/4,0)}
  parts.flame=[spire(parts.fire,0xff8a1c,0,.6,0,.8,1,.8),spire(parts.fire,0xffd34a,0,.55,0,.45,.7,.45)]
  parts.tent=group(g,tx,0,tz)
  const roof=(s)=>{const b=box(parts.tent,0x4f7a3a,s*.62,.8,0,.06,1.85,3.2);b.rotation.z=s*.72}
  roof(-1);roof(1);box(parts.tent,0x3b5a2c,0,.75,1.6,1.4,1.4,.04)
  parts.crate=box(g,0xb08a4a,sx+2.4,.75,sz,.7,.3,.5)
  return g
}
function campLook(){
  const s=state,k=K.stepOf(s)
  parts.sticks.forEach((o,i)=>o.visible=!s.on||!s.sticks.includes(i))
  const lit=s.on&&s.fire
  for(const f of parts.flame){f.visible=lit;if(lit)f.scale.y=1+Math.sin(G.elapsed*9+f.id)*.18}
  parts.tent.visible=s.on&&s.tent
  parts.crate.visible=!(s.on&&s.water)
  return k
}

// ---- Travel by bus: a fade of a trip, the rider steps off at the far stop.
function travel(to,label){
  if(!free())return false
  w.warp(to.x,to.z,to.a??0)
  town.update(p.x,p.z,net.now()/1000)
  p.y=floor(p.x,p.z)+.13
  G.grounded=true;G.wall=null;G.air=0;G.push=null;G.action=null
  net.update();sound.ping();toast('🚌 '+label)
  return true
}
const toCamp=()=>travel({...K.arrive,a:Math.PI},'Metsalaagri buss · Kõrvemaa')
const toCity=()=>travel(K.home,'Tagasi linna · Patarei merevaade')

// ---- The letter and the mission.
const sender='Kodukaitse Õppekeskus (väljamõeldud)'
const body='Tere! Kutsume sind vabatahtlikule metsalaagrile: korja oksi ja tee lõke, pane telk püsti, leia allikas ja toidupakk ning jõua kompassiga '+K.leg.seconds+' sekundiga kontrollpunkti. Osalemine on vabatahtlik, loobumine ei maksa midagi. Buss viib laagrisse; "Tagasi linna" buss toob Patareisse tagasi millal tahes. Tasu €'+K.pay+' ja '+K.badgeName+'. — Laagri korraldaja'
function accept(){
  load()
  if(!K.accept(state))return false
  save();sound.blip()
  if(!toCamp())toast('Kutse vastu võetud · metsalaagri buss väljub Patarei merevaate juurest')
  return true
}
function decline(){load();if(K.decline(state,now())){save();toast('Kutsest loobutud · midagi ei juhtu')}}
function read(){
  load();releaseMouse()
  if(state.on)return ui.choose('Metsalaager','Laager käib.\n'+K.text(state,now()),[
    ...atCamp()?[]:[['Sõida laagrisse',toCamp]],['Loobu laagrist',()=>{if(K.quit(state,now())){save();toast('Metsalaager jäi pooleli')}}],['Sulge',()=>{}]])
  ui.choose('Kutse vabatahtlikule metsalaagrile','Saatja: '+sender+'\n\n'+body,[['Nõustun · sõidan laagrisse',accept],['Loobun',decline]])
}
const pickNear=()=>K.stickNear(state,p)
function act(fn,msg){load();if(fn(state,now())){save();sound.blip();toast(msg);return true}return false}
function pick(i=pickNear()){
  load()
  if(!K.pick(state,i))return false
  save();sound.blip();toast('Oks · '+state.sticks.length+'/'+K.sticks.length+(state.sticks.length===K.sticks.length?' · vii lõkkeplatsile':''))
  return true
}
function finish(){
  const sum=K.finish(state,w.stats)
  if(!sum)return 0
  save();sound.ping();deed('job')
  toast('🎖 Kontrollpunkt käes! '+K.badgeName+' · +€'+sum+' · buss "Tagasi linna" ootab')
  return sum
}

// ---- The Post app on the phone.
const tag=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e}
function draw(force){
  if(!el)return
  load()
  const k=K.stepOf(state),key=k+state.badge+state.done+(state.on?K.text(state,now()):'')
  if(!force&&key===shown)return
  shown=key
  const li=tag('li','job')
  if(k==='letter'){
    li.append(tag('b','','✉ Kutse vabatahtlikule metsalaagrile'),tag('small','','Saatja: '+sender),tag('p','',body))
    const row=tag('div','row'),yes=tag('button','buy','Nõustun'),no=tag('button','','Loobun')
    yes.onclick=()=>{phoneApp.toggle();accept()};no.onclick=()=>{decline();draw(true)}
    row.append(yes,no);li.append(row)
  }else if(state.on){
    li.append(tag('b','','Metsalaager käib'),tag('small','',K.text(state,now())))
    if(!atCamp()){const go=tag('button','buy','Sõida laagrisse'),r=tag('div','row');go.onclick=()=>{phoneApp.toggle();toCamp()};r.append(go);li.append(r)}
  }else li.append(tag('small','','Postkast on tühi. Patarei merevaate postkastis võib kiri oodata.'))
  const rows=[li]
  if(state.badge)rows.push(tag('li','job','🎖 '+K.badgeName+' · laagreid '+state.done))
  el.replaceChildren(...rows)
}

// ---- Map pins: the terrace always, the camp while the call-up is on.
const marks={view:{x:K.view.x,z:K.view.z,color:0x2a5fa8,icon:'★',label:K.view.name},
  camp:{x:K.camp.x,z:K.camp.z,color:0x4c6b2f,icon:'⛺',label:'Metsalaager · Kõrvemaa'}}
onFrame(248,()=>{
  load()
  if(!mapMarks.includes(marks.view))mapMarks.push(marks.view)
  const i=mapMarks.indexOf(marks.camp)
  if(state.on&&i<0)mapMarks.push(marks.camp)
  if(!state.on&&i>=0)mapMarks.splice(i,1)
})

// ---- Frame work: draw what is near, keep the floors at ground height, run the compass leg.
let ground=0,tick=0
onFrame(106,()=>{
  if(w.game||p.room!=='city'||distance(K.terrace)>400)return
  // Floors and railings join whichever tile holds them; a tile that rebuilds gets them again.
  for(const s of walls){const t=town.tiles.get(Math.round(s.x/300)+','+Math.round(s.z/300));if(t&&!t.solids.includes(s))t.solids.push(s)}
  ground=floor(K.terrace.x,K.terrace.z)
  for(const s of walls)s.h=ground+s.top
})
onFrame(492,()=>{
  const city=p.room==='city'&&!w.game
  const near=city&&distance(K.terrace)<700
  if(near){view??=buildView();view.visible=true;view.position.y=ground}else if(view)view.visible=false
  if(city&&distance(K.camp)<500){camp??=buildCamp();camp.visible=true;camp.position.y=floor(K.camp.x,K.camp.z);load();campLook()}else if(camp)camp.visible=false
})
onFrame(303,()=>{
  if(w.game)return
  load()
  if(state.on&&state.run&&p.room==='city'){
    const r=K.check(state,p,now())
    if(r==='late'){save();sound.thud?.(1);toast('Aeg sai otsa · alusta uuesti kompassipostist')}
    if(r==='done')finish()
  }
  // B946: an unfinished camp waits quietly in the city (Post app, Patarei bus); its steps show only at the camp.
  if(state.on&&atCamp()&&(state.run||!G.objective))G.objective=K.text(state,now(),p)
  else if(state.letter&&!G.objective)G.objective=K.text(state,now())
})
// Now and then a letter: one roll a minute while in the city.
onUi(461,()=>{
  if(phoneApp.open&&phoneApp.app==='post')draw()
  if(++tick%660||w.game||p.room!=='city')return
  load()
  if(K.deliver(state,now(),Date.now()-joined,Math.random())){save();sound.blip();toast('✉ Sulle tuli kiri: Ootamatu kutse · ava telefon (O) → Post')}
})

// ---- Prompts: after the Ida-Virumaa works bus (228).
onPrompt(229,()=>{
  if(!free())return false
  if(distance(K.terrace)<60){
    if(distance(K.scope)<2.2)return ask('E','Pikksilm · vaata merele ja Aegnale',()=>{p.a=K.aim(aegna);binocular(true)})
    if(distance(K.mailbox)<2)return ask('E','Postkast · '+(step()==='letter'?'sulle on kiri':state.on?'metsalaager':'vaata posti'),()=>{load();if(!state.on&&!state.letter){state.letter=true;save()}read()})
    if(state.on&&distance(K.stop)<2.6)return ask('E','Metsalaagri buss · sõida Kõrvemaale',toCamp)
    if(K.bench.some(q=>distance(q)<1.4))return ask('E','Pink · merevaade',()=>toast('Laine loksub, kajakad kisavad. Põhjas paistab Aegna · pikksilm on kai otsas.'))
    return false
  }
  if(!atCamp())return false
  load()
  const k=K.stepOf(state)
  if(distance(K.campStop)<2.6)return ask('E','Tagasi linna · buss Patareisse',toCity)
  if(!state.on)return distance(K.fire)<3&&ask('E','Metsalaager',()=>toast('Laager on vaikne. Kutse tuleb postiga.'))
  if(k==='sticks'&&pickNear()>=0)return ask('E','Korja oks · '+state.sticks.length+'/'+K.sticks.length,()=>pick())
  if(distance(K.fire)<2.6&&k==='fire')return ask('E','Tee lõke üles',()=>act(K.light,'Lõke põleb · nüüd telk'))
  if(distance(K.tent)<3&&k==='tent')return ask('E','Pane telk püsti',()=>act(K.pitch,'Telk on püsti · otsi allikas'))
  if(distance(K.spring)<3.4&&k==='water')return ask('E','Võta vett ja toidupakk',()=>act(K.drink,'Vesi ja toit käes · kompassipost ootab'))
  if(distance(K.post)<2.4&&(k==='compass'||k==='run'))return ask('E','Kompassipost · '+K.leg.bearing+'° · '+K.leg.metres+' m · '+K.leg.seconds+' s',()=>act(K.start,'🧭 Mine '+K.leg.bearing+'° ('+K.point(K.leg.bearing)+') · '+K.leg.seconds+' s'))
})

onSetup(()=>{
  load()
  // The pier and the terrace are never water to swim in.
  const base=town.water;town.water=(x,z)=>!K.onPier(x,z)&&base(x,z)
  const nav=document.getElementById('phoneApps'),b=tag('button','','✉ Post')
  b.dataset.app='post';b.setAttribute('aria-pressed','false');b.title='Post';nav.append(b)
  const box=tag('div','app');box.id='postApp';box.lang='et';box.hidden=true
  el=tag('ol');el.id='postList';box.append(el)
  document.getElementById('contacts').before(box)
  phoneApp.addApp('post',{title:'Post',el:box,show:on=>{if(on)draw(true)}})
})
testApi({kutse:{get state(){load();return state},step,K,accept,decline,read,toCamp,toCity,pick,finish,save,
  letter(){load();state.letter=true;state.next=0;save()},
  act:k=>act({light:K.light,pitch:K.pitch,drink:K.drink,start:K.start}[k],k),
  skip(s){skew+=s*1000},text:()=>K.text(state,now(),p),
  built:()=>({view:!!view?.visible,camp:!!camp?.visible,tent:!!parts.tent?.visible,walls:walls.map(s=>s.h)}),
  marks:()=>mapMarks.map(m=>m.label)}})
