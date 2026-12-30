// B1581: fly on holiday from Tallinn airport. The ticket desk in front of the terminal (E) lists the next departures
// of the timetable with their made-up airlines and prices; a ticket seats the passenger in that plane at its stand.
// Its run out (push-back, taxi, take-off and the turn onto its course) is the shared timetable's, on this browser's
// own copy of the clock, which K (⏩) moves on to the take-off run. Past it the plane flies on alone towards the place
// (K or a short wait skips most of the way) and where its course leaves Estonia it always fails, a different way each
// time: the captain speaks, smoke, a dive, a flash and black, and the passenger wakes up at the nearest hospital.
// C switches between the view from behind and a window seat. Rules in flight-rules.js.
//
// All of it happens in this browser only. Other players see the scheduled plane as always; the passenger's snapshot
// sits in that plane during the run out and then stays where the run ended, some 600–800 m up, far above the fog that
// hides it, until the crash (moving it on would load tiles all the way, and a jump would show the loading screen).
// No server state, so no newspaper story either: the news only prints what the server saw.
import {T,box,group,sign,person,batch,dispose} from './art.js'
import {desk,departures,label,wait,failure,failures,script,hospitalFor,woke,shapes,crossing,into} from './flight-rules.js'
import {wake as spotAt} from './hospital-rules.js'
import {level} from './airport-rules.js'
import {ride,clockNow,takenNow} from './airport.js'
import {countryData} from './trip.js'
import {datum} from './streets.js'
import {perMinute} from './flights-rules.js'
import {toast,mapMarks} from './hud.js'
import {folk,isDown} from './folk.js'
import {releaseMouse} from './pointer.js'
import {loading} from './loading.js'
import * as sound from './sound.js'
import {levelHorizon} from './camera-settings.js'
import {toward,linearRate} from './frame-rules.js'
// B1636: the nose eases at the rate of the old min(1,dt) at 60 Hz, alike at any frame rate.
const nose=linearRate(1)
import {G,onFrame,onKey,onPrompt,onUi,onSetup,ask,testApi,p,w,net,town,stats,ui,camera,outside,cover,distance,floor,afar,seldom} from './game.js'
import {show as onScreen,over} from './screen.js'

let f=null,last='',forced=null,note=null,view='chase',fade=null,say=null,frame=null,kiosk=null,border=null,puffs=[],clouds=[]
const cruise=230,climb=9,top=1500
// The country outline for the border, once the map's /country has come (trip.js asks for it at the start).
countryData().then(d=>{border=shapes(d.land)}).catch(()=>{})
const now=()=>clockNow()+(f?.skew||0)
const hours=s=>{const m=Math.round(s/perMinute),h=Math.floor(m/60);return (h?h+' h ':'')+m%60+' min'}

// ---- Overlays: the captain's word, the fade, the window frame.
function speak(who,text,seconds=6){
  if(!say)return
  say.querySelector('b').textContent=who;say.querySelector('span').textContent=text
  say.hidden=false;say.until=performance.now()+seconds*1000;sound.ping()
}
const shade=(k='')=>{if(fade)fade.className=k}
onSetup(()=>{
  fade=document.createElement('div');fade.id='flightfade'
  say=document.createElement('div');say.id='flightsay';say.lang='et';say.hidden=true;say.innerHTML='<b></b><span></span>'
  frame=document.createElement('div');frame.id='flightwin';frame.hidden=true;frame.innerHTML='<i></i>'
  over(frame);onScreen(say,'speech',{home:'notes'});over(fade)
})
onUi(467,()=>{
  if(note&&performance.now()-note.at>400&&!loading()){
    // On the ground once its height is known: before, the hospital's tile was not there to ask.
    if(!G.heli&&Math.abs(p.y-floor(p.x,p.z))>2){p.y=floor(p.x,p.z)+.1;G.vy=0}
    toast(note.text);speak(note.who,note.text,9);note=null
  }
  if(say&&!say.hidden&&performance.now()>say.until)say.hidden=true;if(frame)frame.hidden=!(f&&view==='window')})

// ---- The desk: a kiosk with a clerk, built while its tile is loaded.
function build(t){
  const k=group(outside,desk.x+1.6,t.height(desk.x+1.6,desk.z),desk.z,desk.a-Math.PI)
  box(k,0x27325e,0,.55,0,2.6,1.1,.8);box(k,0xd8dde6,0,1.13,.08,2.7,.06,.95);box(k,0x39414d,0,1.5,-.8,2.6,3,.12)
  box(k,0x1fa37a,0,3.05,-.3,2.9,.14,1.3);box(k,0xffc21a,0,.75,.41,2.6,.12,.02)
  sign(k,'✈ LENNUPILETID',0,2.62,-.72,2.5,.5,'#1fa37a','#ffffff');sign(k,'Igale poole! Tingimused kehtivad.',0,.45,.42,2.2,.26,'#27325e','#ffffff')
  batch(k)
  k.clerk=group(k,0,0,-.4,Math.PI)
  folk(k.clerk,{name:'Piletimüüja',model:person(k.clerk,3,{model:1,hair:2}),role:true,off:[0,0]}) // B1920: down behind the desk
  return k
}
onFrame(488,()=>{
  if(p.room!=='city'||w.game)return
  const t=town.tiles.get(Math.round(desk.x/300)+','+Math.round(desk.z/300))
  if(kiosk&&kiosk.built===t?.built)return afar(distance(desk),400)
  if(kiosk){dispose(kiosk.g);kiosk=null}
  if(t?.built)kiosk={built:t.built,g:build(t)}
},{turn:true})
const mark={x:desk.x,z:desk.z,color:0x1fa37a,icon:'🎫',label:'Lennupiletid · igale poole'}
onUi(468,()=>{if(!mapMarks.includes(mark))mapMarks.push(mark)})
const free=()=>!f&&!w.game&&p.room==='city'&&!p.ride&&!p.seat&&!p.carry&&!G.passenger&&!G.heli&&!G.boat&&!G.rescue&&!(p.dead>0)
onPrompt(178,()=>{if(free()&&!isDown(kiosk?.g.clerk)&&distance(desk)<2.6&&Math.abs(p.y-floor(desk.x,desk.z))<2)return ask('E','Lennupiletid · vali sihtkoht',open)})
export function open(){
  if(!free())return
  const time=clockNow(),list=departures(time,6,takenNow())
  releaseMouse()
  return ui.choose('Lennupiletid · Tallinna lennujaam','Lendame igale poole! Hind sisaldab istekohta, lahjat kohvi ja kapteni juttu. Raha tagasi ei anta.',[
    ...list.map(d=>[label(d)+(d.cancelled?' · tühistatud, lennuk viidi ära':wait(d,time)<60?' · kohe':''),()=>buy(d),d.cancelled||stats.money<d.price]),
    ['Ei lenda täna',()=>{}]],{who:kiosk?.g.clerk})
}
export function buy(d){
  if(!free()||d.cancelled)return false
  if(w.wanted>0){toast('Turvakontroll · tagaotsitav lennukisse ei pääse');return false}
  if(stats.money<d.price){toast('Piletiks ei jätku raha · €'+d.price);return false}
  stats.money-=d.price;net.update()
  toast('Pilet ostetud · '+d.name+' → '+d.place+' · €'+d.price)
  board(d);return true
}
// The passenger sits in the plane at its stand. Waiting for the push-back passes at once.
function board(d){
  shade('black')
  const r=Math.random(),fail=failures.find(q=>q.id===forced)||failure(r,last);last=fail.id;forced=null
  const time=clockNow(),skew=time<d.start-3?d.start-3-time:0
  f={dep:d,skew,phase:'gate',fail,lines:script(d.place,fail,r),said:{},q:{...d.at(d.start)},puffs:0}
  ride.q=f.q;G.heli=f;G.flight=f;G.keys.clear();G.aimHeld=G.fireHeld=false;G.vehicleLook=0;G.pitch=.16;view='chase'
  setTimeout(()=>shade(),450)
  if(skew>40)toast('Ootasid väravas '+hours(skew)+' · pardaleminek!')
}
// The run is over: from where it turned onto its course, straight on towards the place.
function away(){
  const e=f.dep.at(f.dep.end),c={x0:e.x,z0:e.z,a:e.a,alt:e.alt,v:e.speed,t:0,s:0,pitch:.1}
  const hit=border&&crossing(border,c.x0,c.z0,c.a)
  c.D=hit?hit.d:30000;f.c=c;f.phase='cruise';f.q.fixed=true
  // The snapshot stays where the run ended, high above the fog where nobody sees it: moving it would load other tiles.
}
// K: on to the take-off run, or most of the way to the border.
export function skip(){
  if(!f||fade?.className)return
  const time=now()
  if(f.phase==='gate'||f.phase==='out'){if(time<f.dep.roll-2){f.skew+=f.dep.roll-2-time;toast('Kiirkerisid · lennuk on rajal')}return}
  if(f.phase==='cruise'&&f.c.s<f.c.D-9000){
    const c=f.c,to=c.D-8000,min=Math.round((to-c.s)/c.v/60)
    shade('black')
    setTimeout(()=>{if(f?.c!==c)return;c.s=to;c.t=Math.max(c.t,30);c.v=cruise;c.alt=top;shade();toast('⏩ '+(min||1)+' minutit hiljem · '+Math.round(c.D/1000-c.s/1000)+' km piirini')},380)
  }
}
const toggle=()=>{view=view==='chase'?'window':'chase';G.vehicleLook=0}
function end(){
  ride.q=null;G.heli=null;G.flight=null;f=null
  for(const o of [...puffs,...clouds])o.m.visible=false
}
// The passenger wakes up at the hospital nearest the crash.
function wake(){
  const {x,z}=f.q,h=hospitalFor(x,z),s=spotAt(h),place=f.dep.place
  end()
  Object.assign(p,{x:s.x,z:s.z,a:s.a,y:floor(s.x,s.z)+.1,dead:0,fall:0});G.vy=0
  town.update(p.x,p.z,net.now()/1000)
  stats.health=100;cover.start(false);net.update()
  // Told once the hospital's tiles are in and the loading screen (loading.js) has gone.
  note={who:'🏥 '+h.name,text:woke(h,place),at:performance.now()}
  shade('black');setTimeout(()=>shade(),900)
}

// ---- Smoke puffs (and feathers), clouds.
const ball=new T.IcosahedronGeometry(1,0)
function puff(x,y,z,color,size,life){
  let o=puffs.find(o=>!o.m.visible)
  if(!o){if(puffs.length>=48)return;o={m:new T.Mesh(ball,new T.MeshBasicMaterial({transparent:true,depthWrite:false}))};o.m.userData.tileGeometry=false;outside.add(o.m);puffs.push(o)}
  Object.assign(o,{age:0,life,size});o.m.material.color.setHex(color);o.m.position.set(x,y,z);o.m.visible=true
}
const sky=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.82,depthWrite:false})
function weather(q,dt){
  const on=f&&(f.phase==='cruise'||f.phase==='fail'),fx=-Math.sin(q?.a||0),fz=-Math.cos(q?.a||0)
  if(on&&!clouds.length)for(let i=0;i<14;i++){const m=new T.Mesh(ball,sky);m.userData.tileGeometry=false;m.visible=false;outside.add(m);clouds.push({m})}
  for(const c of clouds){
    if(!on){c.m.visible=false;continue}
    const {m}=c,ahead=(m.position.x-q.x)*fx+(m.position.z-q.z)*fz
    if(!m.visible||ahead<-90||Math.hypot(m.position.x-q.x,m.position.z-q.z)>520){
      const s=(m.visible?260:40)+Math.random()*240,side=(Math.random()-.5)*420
      m.position.set(q.x+fx*s-fz*side,q.y+(Math.random()-.4)*140,q.z+fz*s+fx*side)
      m.scale.set(18+Math.random()*30,7+Math.random()*9,18+Math.random()*30);m.visible=true
    }
  }
  for(const o of puffs){
    if(!o.m.visible)continue
    o.age+=dt;if(o.age>o.life){o.m.visible=false;continue}
    const k=o.age/o.life;o.m.scale.setScalar(o.size*(1+k*3));o.m.material.opacity=.85*(1-k);o.m.position.y+=dt*1.5
  }
}
// A point on the plane: x right, y up from the wheels, z back from the middle.
const local=(q,x,y,z)=>new T.Vector3(x,y,z).applyEuler(new T.Euler(q.tilt||0,q.a,q.bank||0,'YXZ')).add(new T.Vector3(q.x,q.y,q.z))
const engines=q=>q.kind==='prop'?[[-4.1,3.6,3.4],[4.1,3.6,3.4]]:[[-5.8,1.72,-.6],[5.8,1.72,-.6]]

// ---- The flight, before airport.js (205) draws the plane.
onFrame(204,dt=>{
  if(!f)return seldom
  if(w.game||p.room!=='city'||p.dead>0){end();return}
  const q=f.q,time=now()
  if(f.phase==='gate'||f.phase==='out'){
    if(time>=f.dep.end)away()
    else{
      Object.assign(q,f.dep.at(time),{fixed:false});f.phase=time<f.dep.start?'gate':'out'
      if(q.doing==='tõuseb õhku'&&q.alt>60&&!f.said.hello){f.said.hello=1;speak('📢 Kapten '+f.lines.captain,f.lines.hello)}
      Object.assign(p,{x:q.x,z:q.z,a:q.a,y:(q.y??floor(q.x,q.z))+1.2})
      return
    }
  }
  const c=f.c;c.t+=dt
  if(f.phase==='cruise'){
    c.v=Math.min(cruise,c.v+4*dt);c.alt=Math.min(top,c.alt+climb*dt);c.pitch+=((c.alt<top?.08:0)-c.pitch)*toward(nose,dt) // B1636
    c.s+=c.v*dt
    if(c.t>4&&!f.said.hello){f.said.hello=1;speak('📢 Kapten '+f.lines.captain,f.lines.hello)}
    if(c.t>24&&c.s<c.D-9000&&!f.said.auto){f.said.auto=1;skip()}
    if(c.s>c.D-6500&&!f.said.warn){f.said.warn=1;speak('📢 Kapten '+f.lines.captain,f.lines.warn,5)}
    if(c.s>=c.D){f.phase='fail';c.f=0;c.a0=c.a;G.shake=.9;sound.boom(20);speak('📢 Kapten '+f.lines.captain,f.lines.fail,7)}
  }else if(f.phase==='fail'){
    const k=c.f+=dt,turn=f.fail.turn||0
    c.v=Math.max(150,c.v-25*dt);c.a=c.a0+turn*Math.min(1,k/3)*Math.min(1,k/3)
    c.pitch=Math.max(-.55,c.pitch-dt*(k<1.2?.05:.24));c.alt=Math.max(30,c.alt+Math.sin(c.pitch)*c.v*dt)
    c.bank=Math.sin(k*2.7)*.32+(turn?.5*Math.sin(Math.min(1,k/3)*Math.PI):0)
    c.s+=c.v*Math.cos(c.pitch)*dt
    if(f.fail.smoke!=null||f.fail.feathers)for(f.puffs+=dt*16;f.puffs>=1;f.puffs--){
      const sides=engines(q),pick=f.fail.feathers?[sides[1]]:sides
      for(const [x,y,z] of pick){const v=local(q,x,y,z);puff(v.x,v.y,v.z,f.fail.smoke??0xffffff,q.kind==='prop'?1.1:1.6,2.6)}
      if(f.fail.feathers&&k<1.4){const v=local(q,sides[1][0],sides[1][1]+.5,sides[1][2]);puff(v.x+(Math.random()-.5)*4,v.y+(Math.random()-.5)*3,v.z+(Math.random()-.5)*4,0xffffff,.35,1.4)}
    }
    if(f.fail.stop&&k<3&&Math.random()<dt*3){const v=local(q,...engines(q)[Math.random()<.5?0:1]);puff(v.x,v.y,v.z,0x2b2b2b,.8,1);sound.pop(30)}
    if(k>3.4&&!f.said.last){f.said.last=1;speak('📢 Kapten '+f.lines.captain,f.lines.last,4)}
    if(k>5.6&&!f.said.flash){f.said.flash=1;shade('white');sound.boom(5);G.shake=1.2}
    if(k>6.1&&!f.said.black){f.said.black=1;shade('black')}
    if(k>7.4)return wake()
  }
  const fx=-Math.sin(c.a),fz=-Math.cos(c.a)
  Object.assign(q,{x:c.x0+fx*c.s,z:c.z0+fz*c.s,a:c.a,alt:c.alt,speed:c.v,doing:f.phase==='fail'?'kukub':'lendab',bank:c.bank||0,
    y:level(q)-datum+c.alt,tilt:c.pitch,fixed:true})
})
onFrame(206,dt=>{
  weather(f?.q,dt)
  if(f&&(f.phase==='cruise'||f.phase==='fail'))sound.roar(f.phase==='fail'?.7:.3)
})
// ---- The camera, after view.js (500): behind the plane, or at a window on its left with the wing in view.
onFrame(507,()=>{
  if(!f)return seldom
  const q=f.q
  if(!Number.isFinite(q.y))return
  const me=G.actors.get('me');if(me)me.visible=false
  const jolt=()=>(Math.random()-.5)*(G.shake||0)
  if(view==='window'){
    const [x,y,z]=q.kind==='prop'?[-1.42,2.75,-.6]:q.kind==='small'?[-.95,1.98,-1.4]:[-2.05,3.98,.27]
    const eye=local(q,x,y,z)
    camera.position.set(eye.x+jolt(),eye.y+jolt(),eye.z+jolt())
    camera.rotation.set(-.12-(G.pitch-.16)*.6,q.a+Math.PI/2+G.vehicleLook,levelHorizon()?0:-(q.bank||0)*.6,'YXZ') // B1131
  }else{
    const yaw=q.a+G.vehicleLook,d=q.length*1.15+10,dx=Math.sin(yaw),dz=Math.cos(yaw),x=q.x+dx*d,z=q.z+dz*d
    let y=q.y+5+d*Math.tan(Math.max(-.2,G.pitch))
    if(f.phase==='gate'||f.phase==='out')y=Math.max(y,floor(x,z)+1.5)
    camera.position.set(x+jolt(),y+jolt(),z+jolt())
    camera.rotation.set(-Math.max(-.2,G.pitch)+.06,yaw,0,'YXZ')
  }
  G.cabin=view==='window'
})
// ---- Keys and the prompt. Action keys do nothing in a passenger seat.
const idle=new Set(['KeyE','KeyF','KeyG','KeyQ','KeyR','KeyX','KeyT','KeyZ','KeyB','KeyU','Space','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6'])
onKey(4,e=>{
  if(!f)return
  if(e.code==='KeyK'){skip();return true}
  if(e.code==='KeyC'){toggle();return true}
  if(idle.has(e.code))return true
})
onPrompt(4,()=>{
  if(!f)return
  const time=now()
  if(f.phase==='fail')return ask('K','Hoia kinni!',()=>{},true)
  if(f.phase!=='cruise')return ask('K',time<f.dep.roll-2?'Kiirkeri stardini · C vaade':'Õhkutõus · C vaade',skip,true)
  return ask('K',f.c.s<f.c.D-9000?'Kiirkeri piirini · C vaade':'Kohe piiril · C vaade',skip,true)
})
onFrame(308,()=>{
  if(!f)return seldom
  if(w.game)return
  const d=f.dep,head='✈ '+d.name+' → '+d.place,time=now()
  if(f.phase==='gate')G.objective=head+' · pardal, lennuk lükatakse kohe välja'
  else if(f.phase==='out')G.objective=head+' · '+f.q.doing+(time<d.roll?' · start '+Math.max(1,Math.round((d.roll-time)/perMinute))+' min pärast':'')
  else if(f.phase==='cruise')G.objective=head+' · '+Math.round(f.c.v*3.6)+' km/h · '+Math.round(f.c.alt)+' m · piirini '+Math.max(0,Math.round((f.c.D-f.c.s)/1000))+' km'
  else G.objective=head+' · ⚠ tehniline probleem'
})
testApi({flight:{desk,open,buy,skip,toggle,
  departures:()=>departures(clockNow()),
  get state(){return f&&{phase:f.phase,place:f.dep.place,name:f.dep.name,price:f.dep.price,fail:f.fail.id,lines:f.lines,said:{...f.said},view,
    D:f.c?.D,s:f.c?.s,alt:f.c?.alt??f.q.alt,doing:f.q.doing,into:into[f.dep.place]}},
  get border(){return !!border},
  // Test only: the failure of the next flight, and a jump along the course (metres before the border).
  set next(id){forced=id},ahead(s){if(f)f.skew+=s},
  before(m){if(f?.c){f.c.s=Math.max(f.c.s,f.c.D-m);f.c.t=Math.max(f.c.t,30);f.said.auto=1}}}})
