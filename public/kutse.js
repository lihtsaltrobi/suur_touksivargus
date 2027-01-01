// B888: Patarei merevaade and "Ootamatu kutse". A wooden terrace and pier on the shore below
// the Patarei fortress with benches, a railing and a telescope (the B889 binoculars). Now and then
// a made-up call-up letter to a voluntary forest camp arrives in the phone's Post app (or from the
// terrace mailbox); a yes takes the bus to the camp: sticks, fire, tent, water, then a compass leg
// against the clock. 'Tagasi linna' at the camp drives back to Patarei at any time. Kept per name.
import {about} from './goal-rules.js'
import {follow} from './mission-starts.js'
import {group,box,cyl,orb,dispose,sign,batch,white,ink} from './art.js'
import {setExtras} from './props-rules.js'
import {seat,setBenches} from './bench-rules.js'
import {buildCamp} from './camp.js'
import {cover} from './winter.js'
import {scene,afar,seldom} from './game.js'
import * as K from './kutse-rules.js'
import * as tale from './tales.js'
import {taleOf,payText} from './tale-rules.js'
import {aegna} from './boat-rules.js'
import {binocular} from './boats.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {mount,button,actions,card,text,row,empty} from './phone-ui.js'
import {G,onFrame,onPrompt,onSetup,onUi,testApi,ask,p,w,ui,net,town,outside,distance,floor,down,phoneApp,deed} from './game.js'
import {releaseMouse} from './input.js'
import * as named from './name-store.js'

const store='kutse',joined=Date.now()
let state=K.fresh(),owner,skew=0,view=null,camp=null,el=null,shown=''
const now=()=>Date.now()+skew // the test hook moves this clock instead of waiting
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return // B1622: or the server's copy changed under it
  owner=name
  state=named.load(store,name,v=>K.revive(v,now()),K.fresh)
}
function save(){named.save(store,owner,state)}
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

// Re-seat the scenery when live elevations replace a flat fallback tile.
const parts={}
let grids=[]
function showCamp(){
  const stamp=[cover.snow.value]
  for(const x of [-200,90])for(const z of [-85,185])
    stamp.push(town.current(K.camp.x+x,K.camp.z+z)?.grid)
  if(!camp||stamp.some((v,i)=>v!==grids[i])){
    if(camp)dispose(camp)
    grids=stamp
    camp=buildCamp(outside,parts,floor,cover.snow.value)
  }
  load()
  parts.sticks.forEach((o,i)=>o.visible=state.on&&!state.sticks.includes(i))
  parts.fire.visible=state.on&&state.fire
  parts.fire.scale.y=1+.1*Math.sin(G.elapsed*9)+.05*Math.cos(G.elapsed*15)
  parts.tent.visible=state.on&&state.tent
  parts.crate.visible=!(state.on&&state.water)
}
// Weather sets the base fog each frame. Fade into a closer tree line only here.
onFrame(501,()=>{
  if(!camp)return seldom
  const depth=Math.max(0,Math.min(1,(320-distance(K.camp))/100))
  const scale=1-.62*depth
  scene.fog.near*=scale;scene.fog.far*=scale
})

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
const toCamp=()=>travel({...K.arrive,a:K.aim(K.fire,K.arrive)},'Metsalaagri buss · Kõrvemaa')
const toCity=()=>travel(K.home,'Tagasi linna · Patarei merevaade')

// ---- The letter and the mission.
const sender='Kodukaitse Õppekeskus (väljamõeldud)'
const body='Tere! Kutsume sind vabatahtlikule metsalaagrile: korja oksi ja tee lõke, pane telk püsti, leia allikas ja toidupakk ning jõua kompassiga '+K.leg.seconds+' sekundiga kontrollpunkti. Osalemine on vabatahtlik, loobumine ei maksa midagi. Buss viib laagrisse; "Tagasi linna" buss toob Patareisse tagasi millal tahes. Tasu: '+payText(taleOf('kutse'))+' ja '+K.badgeName+'. — Laagri korraldaja'
function accept(){
  load()
  if(!K.accept(state))return false
  save();tale.begin('kutse');sound.blip()
  if(!toCamp())toast('Kutse vastu võetud · metsalaagri buss väljub Patarei merevaate juurest')
  return true
}
function decline(){load();if(K.decline(state,now())){save();toast('Kutsest loobutud · midagi ei juhtu')}}
function read(){
  load();releaseMouse()
  if(state.on)return ui.choose('Metsalaager','Laager käib.\n'+K.text(state,now()),[
    ...atCamp()?[]:[['Sõida laagrisse',toCamp]],['Loobu laagrist',()=>{if(K.quit(state,now())){save();tale.quit('kutse');toast('Metsalaager jäi pooleli')}}],['Sulge',()=>{}]])
  ui.choose('Kutse vabatahtlikule metsalaagrile','Saatja: '+sender+'\n\n'+body,[['Nõustun · '+tale.offered('kutse'),accept],['Loobun',decline]])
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
  if(!K.finish(state))return 0
  save();const sum=tale.end('kutse',taleOf('kutse').least[1],'kutse');sound.ping();deed('job')
  toast('🎖 Kontrollpunkt käes! '+K.badgeName+' · buss "Tagasi linna" ootab')
  return sum
}

// ---- The Post app on the phone.
function draw(force){
  if(!el)return
  load()
  const k=K.stepOf(state),key=k+state.badge+state.done+(state.on?K.text(state,now()):'')
  if(!force&&key===shown)return
  shown=key
  const out=[],go=(text,fn)=>button(text,()=>{phoneApp.toggle();fn()},'go')
  if(k==='letter')out.push(card(row({lead:'post',title:'Kutse vabatahtlikule metsalaagrile',sub:'Saatja: '+sender}),text(body),
    actions(button('Loobun',()=>{decline();draw(true)}),go('Nõustun',accept))))
  else if(state.on)out.push(card(row({lead:'route',title:'Metsalaager käib',sub:K.text(state,now())}),!atCamp()&&go('Sõida laagrisse',toCamp)))
  else out.push(empty('post','Postkast on tühi','Siia tulevad sulle saadetud kirjad. Patarei merevaate postkastis võib üks juba oodata.',button('Juhata sinna',()=>{w.trip?.choose({kind:'place',name:K.view.name,x:K.view.x,z:K.view.z});toast('Tee on kaardil · '+K.view.name);phoneApp.close(false)},'go','route')))
  if(state.badge)out.push(card(row({lead:'star',title:K.badgeName,sub:'Laagreid '+state.done})))
  el.replaceChildren(...out)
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
  return seldom
},{turn:true})

// ---- Frame work: draw what is near, keep the floors at ground height, run the compass leg.
let ground=0,tick=0,seated
onFrame(106,()=>{
  if(w.game||p.room!=='city'||distance(K.terrace)>400)return afar(distance(K.terrace),400)
  // Floors and railings join whichever tile holds them; a tile that rebuilds gets them again.
  for(const s of walls){const t=town.tiles.get(Math.round(s.x/300)+','+Math.round(s.z/300));if(t&&!t.solids.includes(s))t.solids.push(s)}
  ground=floor(K.terrace.x,K.terrace.z)
  for(const s of walls)s.h=ground+s.top
  if(seated!==ground){
    seated=ground
    setBenches('merevaade',K.bench.map(q=>seat(q.x,q.z,K.terrace.a,0,0,ground+.54,1.9,0,{view:'merevaade'})))
  }
})
onFrame(492,()=>{
  const city=p.room==='city'&&!w.game
  const near=city&&distance(K.terrace)<700
  if(near){view??=buildView();view.visible=true;view.position.y=ground}else if(view)view.visible=false
  if(city&&distance(K.camp)<450)showCamp()
  else if(camp){dispose(camp);camp=null;setExtras('kutse',[]);setBenches('kutse',[]);Object.keys(parts).forEach(k=>delete parts[k])}
  return city?afar(Math.min(distance(K.terrace),distance(K.camp)),700):seldom
})
onFrame(303,()=>{
  if(w.game)return
  load()
  if(!state.on&&!state.letter)return seldom
  if(state.on&&state.run&&p.room==='city'){
    const r=K.check(state,p,now())
    if(r==='late'){save();sound.thud?.(1);toast('Aeg sai otsa · alusta uuesti kompassipostist')}
    if(r==='done')finish()
  }
  // B946: an unfinished camp waits quietly in the city (Post app, Patarei bus); its steps show only at the camp.
  if(state.on&&atCamp()&&(state.run||!G.objective))G.goal('kutse',K.text(state,now(),p))
  // B2272: a letter is told once; then only the dot on the phone says it waits.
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
  const base=town.water;town.water=(x,z,least)=>!K.onPier(x,z)&&base(x,z,least)
  const {box}=mount('post','Post');el=box
  phoneApp.addApp('post',{title:'Post',el:box,show:on=>{if(on)draw(true)}})
})
follow('kutse',{done(){load();return state.done>0}}) // B2024: the start on the map
about('kutse',{quit(){if(K.quit(state,now())){save();tale.quit('kutse');toast('Metsalaager jäi pooleli')}}})
testApi({kutse:{load,get state(){load();return state},step,K,accept,decline,read,toCamp,toCity,pick,finish,save,
  letter(){load();state.letter=true;state.next=0;save()},
  act:k=>act({light:K.light,pitch:K.pitch,drink:K.drink,start:K.start}[k],k),
  skip(s){skew+=s*1000},text:()=>K.text(state,now(),p),
  built:()=>({view:!!view?.visible,camp:!!camp?.visible,tent:!!parts.tent?.visible,walls:walls.map(s=>s.h)}),
  marks:()=>mapMarks.map(m=>m.label)}})
