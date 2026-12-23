// B1177 (M109): the residents (resident-rules.js) as one meets them: the figure with its walk and its acts, the bench, the
// stall or the board they use, the door of their home with its lit pane, a word with them (E), and the fright.
// Where they are comes from the shared clock, the same for everybody. Off the plan (a shot, a blast, a car, a talk) they are
// only on the pages that saw it, until they are back with the plan (step()). Drawn within `near` metres: the figure is one
// draw, what they hold a second, a name or a word over the head comes only close by.
import {T,group,box,cyl,orb,sign,bake,pedestrian,dispose,hinge,ink} from './art.js'
import {folk,isDown} from './folk.js'
import {stand} from './bystanders.js'
import {stepNpc,poseNpc} from './npc-motion.js'
import {hearers} from './startle.js'
import {kinds} from './startle-rules.js'
import {pose as habitPose} from './walker-habits-rules.js'
import {seat,place as onBench,freeEnd,setBenches,sitters} from './bench-rules.js'
import {live as weather,offView} from './weather-npc-rules.js'
import {headingOf} from './facing.js'
import {cityMinutes} from './clock.js'
import {today} from './daypart.js'
import {inside} from './shapes.js'
import {load,save} from './name-store.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {people,where,mapOf,setOut,lightOn,lineAt,heed,startle,hold,step,spotOf,scared,calmed,talkFor} from './resident-rules.js'
import {onFrame,onPrompt,testApi,ask,p,w,town,net,outside,floor,down as playerDown} from './game.js'

export const near=90,gone=100
const reach=2.4,named=16,store='residents'
const now=()=>net.now()/1000,clock=()=>cityMinutes(net.now(),net.epoch)
const unseen=(x,z)=>offView(weather.view,x,z)
const ease=k=>k*k*(3-2*k)

// ---- Whom this player has talked to, per name, in this browser.
let met=null,owner=null
const knows=()=>{if(met&&owner===p.name)return met;owner=p.name;return met=load(store,p.name||'',v=>new Set(Array.isArray(v)?v.filter(k=>people.some(r=>r.id===k)):[]),()=>new Set())}

// ---- What they hold, in the hand or before them; one mesh each, shared.
const hand=(j,i,make,key)=>{const g=group(j.forearms[i],0,-.32,-.05);make(g);return bake(g,'b1177-'+key)}
const cup=g=>{cyl(g,0xc4573a,0,.02,-.05,.09,.13,.09);cyl(g,0x5a3420,0,.088,-.05,.075,.01,.075)}
const pages=c=>g=>{box(g,c,.12,0,-.08,.3,.03,.22);box(g,0xf7f1e2,.12,.02,-.08,.27,.03,.2)}
const props={
  // As the street sweepers' (daypart.js): the vest and the broom, in the figure's own frame.
  sweep:(j,o)=>{
    const g=group(o);box(g,0xff7a00,0,1.27,0,.6,.56,.38);box(g,0xe8f0ff,0,1.12,0,.61,.05,.39)
    const stick=cyl(g,0x8a6a3a,.05,.82,-.5,.04,1.5,.04);stick.rotation.x=.42;box(g,0x3a3a3a,.05,.1,-.82,.5,.1,.14)
    return bake(g,'b1177-broom')
  },
  coffee:j=>hand(j,1,cup,'cup'),
  smoke:j=>hand(j,1,g=>{const c=cyl(g,0xf6f3ea,0,.01,-.09,.022,.022,.1);c.rotation.x=Math.PI/2;c.scale.set(.022,.1,.022);box(g,0xff5a1f,0,.01,-.145,.02,.02,.012)},'smoke'),
  read:j=>hand(j,0,pages(0x7a2f3b),'book'),
  note:j=>hand(j,0,pages(0x2f5d50),'notes'),
  phone:j=>hand(j,0,g=>{box(g,0x16181c,0,0,-.06,.08,.16,.02);box(g,0x9fd8ff,0,0,-.047,.066,.13,.008)},'phone'),
}
// ---- What stands on the street for them: made when near, in the frame of its place (+z the way it faces).
const goods={
  // The fifth bucket stands on the ground, so that one sees her face between the others.
  leida(g){[0xff5469,0xffd23f,0xffffff,0xb45cff,0xff8a3d].forEach((c,i)=>{const x=[-.7,-.42,.42,.7,-.5][i],y=i<4?.95:.13,z=i<4?0:.62;cyl(g,0x5f7d8a,x,y,z,.22,.26,.22);for(const [u,v,h] of [[-.06,-.04,.1],[.07,0,.16],[0,.07,.08],[-.02,-.08,.18]]){cyl(g,0x3f7a4a,x+u,y+.17,z+v,.02,.2,.02);orb(g,c,x+u,y+.21+h,z+v,.13,.12,.13)}})},
  hilja(g){for(let i=0;i<9;i++){const x=(i%5-2)*.31,z=i<5?.12:-.14,c=[0xb23a3a,0x2f4a6b,0xf0e6d2,0x3f7a4a,0x8a5a8c][(i*2)%5];box(g,c,x,.88,z,.2,.07,.2);box(g,0xf7f1e2,x,.92,z+.07,.2,.015,.04);box(g,c,x+.12,.88,z-.03,.06,.06,.09)}},
  volli(g){for(let i=0;i<14;i++)box(g,[0x7a2f3b,0x2f4a6b,0x4b5f52,0x9b7b4f,0x3b3f46][i%5],-.68+i*.1,.99,-.12,.075,.25+.05*(i%3),.18);for(let i=0;i<4;i++)box(g,[0x9b7b4f,0x7a2f3b,0x2f5d50,0x31375a][i],-.52+i*.34,.88,.17,.22,.05,.16)},
}
const awning={leida:0x2f8f6b,hilja:0xb23a3a,volli:0x31506b}
const things={
  bench(g){
    for(const z of [-.12,.06,.24])box(g,0x9a6b3f,0,.44,z-.06,1.8,.05,.15)
    for(const y of [.64,.82])box(g,0x9a6b3f,0,y,-.3,1.8,.13,.04)
    for(const x of [-.72,.72]){box(g,ink,x,.21,0,.06,.42,.42);box(g,ink,x,.65,-.32,.05,.5,.05)}
  },
  stall(g,r){
    box(g,0xb08a5a,0,.8,0,1.7,.06,.7);box(g,0xf0e6d2,0,.6,.33,1.7,.36,.03)
    for(const x of [-.78,.78])for(const z of [-.28,.28])box(g,0x7a5a3a,x,.4,z,.06,.8,.06)
    for(const x of [-.82,.82])box(g,0x7a5a3a,x,1.15,-.32,.05,2.3,.05)
    for(let i=0;i<6;i++){const c=box(g,i%2?0xf7f1e2:awning[r.id],-.79+i*.316,2.24,.02,.316,.04,1.05);c.rotation.x=.14}
    goods[r.id]?.(g)
  },
}
// Knees and hips of one who sits (k 0..1), as the players and the bench sitters do (sync.js, weather-npc.js).
function sit(j,k){
  for(const i of [0,1]){j.legs[i].rotation.set(1.53*k,0,(i?1:-1)*.06);j.shins[i].rotation.set(-1.52*k,0,0);j.arms[i].rotation.set(.42*k,0,(i?1:-1)*.08);j.forearms[i].rotation.set(.62*k,0,0)}
}
// The hands of an act: t seconds, kept slow. The right one is arms[1].
const sip=(t,every)=>{const s=t%every;return s<2.6?Math.sin(Math.PI*s/2.6):0}
const acts={
  sweep(j,t){const s=Math.sin(t*2.6);for(const i of [0,1]){j.arms[i].rotation.set(.75+.12*s,0,(i?-1:1)*.22);j.forearms[i].rotation.set(.75-i*.25,0,0)}j.body.rotation.y=.22*s},
  board(j,t){j.body.rotation.x=-.42;j.body.position.set(0,0,0);hinge(j.body);for(const i of [0,1]){j.arms[i].rotation.set(.95+.12*Math.sin(t*2.2+i*2),0,0);j.forearms[i].rotation.set(.35,0,0)}},
  greet(j,t){const s=t%11;if(s<1.8){j.arms[1].rotation.set(2.5,0,-.25+.25*Math.sin(t*9));j.forearms[1].rotation.set(.3,0,0)}else for(const i of [0,1]){j.arms[i].rotation.set(-.28,0,(i?1:-1)*.42);j.forearms[i].rotation.set(1.25,0,0)}},
  sell(j,t){const s=Math.sin(t*.9);j.arms[0].rotation.set(.62+.12*s,0,-.1);j.forearms[0].rotation.set(.7,0,0);j.arms[1].rotation.set(.7-.16*s,0,.1+.12*Math.sin(t*.55));j.forearms[1].rotation.set(.75+.15*s,0,0);j.body.rotation.y=.16*Math.sin(t*.55)},
  smoke(j,t){const k=ease(sip(t,7));j.arms[1].rotation.set(.25+.75*k,0,.1);j.forearms[1].rotation.set(.75+1.25*k,0,0);j.arms[0].rotation.set(-.06,0,-.19);j.forearms[0].rotation.set(.42,0,0)},
  cool(j,t){j.arms[1].rotation.set(.9,0,.05);j.forearms[1].rotation.set(1.5+.3*Math.sin(t*7),0,0);j.arms[0].rotation.set(-.25,0,-.4);j.forearms[0].rotation.set(1.2,0,0)},
  note(j,t){j.arms[0].rotation.set(.55,0,.12);j.forearms[0].rotation.set(1.05,0,0);const on=t%14<6;j.arms[1].rotation.set(on?.6:.03,0,on?-.15:.13);j.forearms[1].rotation.set(on?1.1+.06*Math.sin(t*11):.05,0,0);j.body.rotation.y=on?0:.4*Math.sin(t*.45)},
  phone:(j,t)=>habitPose('phone',j,t),
  wait(j,t){habitPose('look',j,t);if(t%12<2.4){j.arms[0].rotation.set(.6,0,.15);j.forearms[0].rotation.set(1.35,0,0)}},
  coffee(j,t){const k=ease(sip(t,8));j.arms[1].rotation.set(.45+.5*k,0,.06);j.forearms[1].rotation.set(.75+1.05*k,0,0)},
  read(j,t){for(const i of [0,1]){j.arms[i].rotation.set(.62,0,(i?-1:1)*.1);j.forearms[i].rotation.set(1.0+(i&&t%9<.7?.3:0),0,0)}j.body.rotation.x-=.05},
  rest(j,t){j.body.rotation.y=.2*Math.sin(t*.35)},
}
const seated=new Set(['coffee','read','rest'])

// ---- One of them on the street.
const shown=new Map() // id -> me
let making=0
function build(r){
  const g=group(outside),o=stand(pedestrian(g,0,r.look,true));o.name=r.name
  if(r.child)o.scale.multiplyScalar(.7) // a child's height, as daypart.js
  const me={r,g,o,j:o.userData.joints,state:null,off:{x:0,z:0},last:null,held:null,holds:null,sits:0,y:null,a:null,over:null,said:'',until:0,n:-1,facing:0,look:null}
  folk(o,{name:r.name,talk:false,minor:!!r.child,
    onDown(){me.state=hold(me.state||{...me.q},now(),1e9,'down');say(me,'')},
    onUp(){me.state=hold(me.state||{...me.q},now(),2,'breath');me.shaken=true}})
  shown.set(r.id,me);return me
}
function drop(me){dispose(me.g);shown.delete(me.r.id)}
// Words over the head for a few seconds; '' takes them off. The name stands there otherwise, for one who knows them.
function over(me,text,name){
  if(me.said===text)return
  me.said=text
  if(me.over){dispose(me.over);me.over=null}
  if(!text)return
  const k=me.o.scale.y
  me.over=name?sign(me.o,text,0,2.32,0,(.13*text.length+.34)/k*.9,.27/k*.9,'#172537','#ffffff',true):sign(me.o,text,0,2.5,0,Math.min(4.8,.12*text.length+.7)/k*.9,.34/k*.9,'#ffffff','#172537',true)
}
function say(me,text,secs=5){me.word=text;me.until=now()+secs;if(!text)over(me,'')}
function talk(me){
  const t=now(),first=!knows().has(me.r.id)
  say(me,lineAt(me.r,clock(),today(),++me.n),6);sound.blip();me.facing=t+talkFor
  // One on the way stops for it and catches up afterwards.
  if(me.state?.mode==='back'||!me.state&&me.q.walking)me.state=hold(me.state||me.q,t,talkFor,'talk')
  if(first){knows().add(me.r.id);save(store,p.name||'',[...knows()]);toast('Uus tuttav: '+me.r.name+', '+me.r.what)}
}
function frighten(me,x,z){
  if(isDown(me.o)||me.q.inside&&!me.state)return false
  const running=me.state?.mode==='run'
  me.state=startle(me.r,me.state||me.q,x,z,now());me.facing=0;me.look=null;me.shaken=true
  if(!running)say(me,scared[Math.floor(now()*7)%scared.length],3)
  return true
}
hearers.add((x,z,kind)=>{
  for(const me of shown.values()){
    const v=me.o.position,act=heed(kind,Math.hypot(v.x-x,v.z-z))
    if(!act||!me.o.visible)continue
    if(act==='run')frighten(me,x,z)
    else if(!me.state&&!me.q.walking)me.look={x,z,until:now()+kinds[kind].watch}
  }
})
// This player's car coming at them.
function cars(){
  const v=Math.abs(p.speed||0)
  if(!p.ride||v<6)return
  const s=Math.sign(p.speed),fx=-Math.sin(p.a)*s,fz=-Math.cos(p.a)*s
  for(const me of shown.values()){
    if(!me.o.visible||me.state?.mode==='run')continue
    const dx=me.o.position.x-p.x,dz=me.o.position.z-p.z,ahead=dx*fx+dz*fz
    if(ahead>0&&ahead<v*.9&&Math.abs(dx*fz-dz*fx)<1.9)frighten(me,p.x,p.z)
  }
}
const spot={},players=()=>[p,...w.others].filter(o=>o.bench)
function update(me,q,t,dt,minutes,day){
  const {r,o,j}=me,fell=isDown(o)
  const was=me.state;me.q=q
  me.state=step(r,was,q,t,dt,unseen)
  if(was?.mode==='wait'&&me.state?.mode==='back'&&me.shaken){me.shaken=false;say(me,calmed[Math.floor(t)%calmed.length],4)}
  const s=me.state,at=s?spotOf(r,s,spot):q
  o.visible=!!s||!q.inside
  if(!o.visible){me.last=null;me.sits=0;me.y=null;me.a=null;over(me,'');return}
  // Off and on the plan the places differ by a step or two (a sweeper's stroke, a bench): walked, never jumped.
  let X=at.x,Z=at.z,face=at.a
  const m=mapOf(r.id),here=!s&&!q.walking?m.places[q.place]:null,bench=here?.kind==='bench'?m.bench:null
  if(bench){const side=freeEnd(bench,-1,players())||-1,b=onBench(bench,bench,side);X=b.x;Z=b.z;face=b.a}
  if(me.last){
    const mode=(s?s.mode:'plan')+(bench?'b':'')
    if(mode!==me.mode){me.mode=mode;me.off.x=me.last.x-X;me.off.z=me.last.z-Z;if(Math.hypot(me.off.x,me.off.z)>4)me.off.x=me.off.z=0}
    const L=Math.hypot(me.off.x,me.off.z),k=L>1e-3?Math.max(0,1-1.3*dt/L):0
    me.off.x*=k;me.off.z*=k
  }else{me.off.x=me.off.z=0;me.mode=null;me.sits=bench&&seated.has(q.act)?1:0}
  X+=me.off.x;Z+=me.off.z
  const settled=Math.hypot(me.off.x,me.off.z)<.12,moving=me.last&&Math.hypot(X-me.last.x,Z-me.last.z)>.002
  me.last={x:X,z:Z}
  // Down on the bench and up again, before the body moves on.
  const sits=!!bench&&seated.has(q.act)&&settled
  me.sits=Math.max(0,Math.min(1,me.sits+(sits?1.6:-3)*dt))
  const ground=floor(X,Z),k=ease(me.sits)
  me.y=me.y===null||Math.abs(ground-me.y)>1.2?ground:me.y+(ground-me.y)*Math.min(1,dt*10)
  if(!settled&&moving)face=headingOf(-me.off.x,-me.off.z)
  if(t<me.facing&&!k)face=headingOf(p.x-X,p.z-Z);else if(me.look&&t<me.look.until)face=headingOf(me.look.x-X,me.look.z-Z)
  me.a=me.a===null?face:me.a+Math.atan2(Math.sin(face-me.a),Math.cos(face-me.a))*Math.min(1,dt*7)
  o.position.set(X,k&&m.bench?me.y+(m.bench.y-.73*o.scale.y/.9-me.y)*k:me.y,Z);o.rotation.y=me.a
  // The walk, then the act over it.
  const act=!s&&(settled||q.act==='sweep')?q.act:''
  if(moving&&!k)stepNpc(o,t,r.v*100);else{poseNpc(j,0,0,t);if(o.userData.gait)o.userData.gait.time=t}
  if(!o.userData.unseen&&!fell){
    if(k)sit(j,k)
    if(act&&(!seated.has(act)||k>.8)&&!(t<me.facing&&act!=='sell'&&!k))acts[act]?.(j,t+r.v*31,me)
  }
  const holds=act&&props[act]?act:s||!q.walking&&!act?null:holdsOnWay(r,q)
  if(holds!==me.holds){if(me.held)dispose(me.held);me.held=holds?props[holds](j,o):null;me.holds=holds}
  o.userData.eyes?.blink(t)
  if(fell)return
  const d=Math.hypot(X-p.x,Z-p.z)
  if(t<me.until&&me.word&&d<30)over(me,me.word)
  else over(me,d<named&&knows().has(r.id)?r.name:'',true)
}
// Between two places of the same work the broom comes along.
const holdsOnWay=(r,q)=>r.id==='maret'&&q.walking&&q.place!=='home'&&q.place!=='pink'&&q.place!=='koor'?'sweep':null

// ---- The bench, the stall, the board and the door of each, while the player is near.
const set=new Map() // id:place -> {g, …}
let benchList=[]
function around(r,minutes,day){
  const m=mapOf(r.id)
  for(const k in m.places){
    const q=m.places[k],key=r.id+':'+k,board=q.kind==='spot'&&k==='silt'
    if(!board&&q.kind!=='bench'&&q.kind!=='stall'&&k!=='home')continue
    const d=Math.hypot(q.x-p.x,q.z-p.z);let it=set.get(key)
    if(it&&d>gone){dispose(it.g);set.delete(key);if(it.bench){m.bench=null;benchList=benchList.filter(b=>b!==it.bench);setBenches(store,benchList)}continue}
    const t=town.current(q.x,q.z)
    if(!it&&d<near&&t?.built&&!making){making=1;set.set(key,it=make(r,k,q,t,board))}
    if(!it)continue
    if(it.out)it.g.visible=setOut(r,k,minutes,day)
    if(it.pane){
      // The wall may come after the door, or be another one once the tile is built finely: the door goes to where it is.
      const back=wallOf(q)
      it.g.visible=back!==null
      if(back!==null&&back!==it.back){it.back=back;const e=back+.1;it.g.position.set(q.x+Math.sin(q.front)*e,floor(q.x+Math.sin(q.front)*(back+.5),q.z+Math.cos(q.front)*(back+.5)),q.z+Math.cos(q.front)*e)}
      const on=lightOn(r,minutes,day);if(on!==it.on){it.on=on;it.pane.material=on?warm:dark}}
  }
}
const warm=new T.MeshBasicMaterial({color:0xffc873}),dark=new T.MeshBasicMaterial({color:0x27313c}),paneGeo=new T.PlaneGeometry()
const round9=[-60,0,60].flatMap(u=>[-60,0,60].map(v=>[u,v]))
// How far before the place at a door (q) its house's wall is, in metres (behind: below 0); null: none there (yet).
// The house may belong to a tile beside this one.
function wallOf(q){
  const fx=Math.sin(q.front),fz=Math.cos(q.front),solids=[]
  for(const t of new Set(round9.map(([u,v])=>town.current(q.x+u,q.z+v))))for(const b of t?.solids||[])if(b.line&&b.minX<q.x+3&&b.maxX>q.x-3&&b.minZ<q.z+3&&b.maxZ>q.z-3)solids.push(b)
  for(let v=.5;v>-2.6;v-=.04)if(solids.some(b=>inside(b,q.x+fx*v,q.z+fz*v,0)))return +(v+.02).toFixed(2)
  return null
}
const doorPaint=[0x2f5d50,0x7a2f3b,0x31506b,0x8a5a2b]
function make(r,k,q,t,board){
  const fx=Math.sin(q.front),fz=Math.cos(q.front),put=(ahead,side=0)=>[q.x+fx*ahead+fz*side,q.z+fz*ahead-fx*side]
  if(q.kind==='bench'){
    const [x,z]=put(-.5),y=floor(x,z),g=group(outside,x,y,z,q.front);things.bench(g);bake(g,'b1177-bench')
    const bench=mapOf(r.id).bench=seat(x,z,q.front,0,0,y+.47,1.8,Math.PI)
    benchList.push(bench);setBenches(store,benchList)
    return {g,bench}
  }
  if(q.kind==='stall'){const [x,z]=put(.75),g=group(outside,x,floor(x,z),z,q.front);things.stall(g,r);bake(g,'b1177-stall-'+r.id);return {g,out:true}}
  if(board){
    const [x,z]=put(.9),g=group(outside,x,floor(x,z),z,q.front),b=group(g)
    for(const s of [-1,1]){const l=box(b,0x5a3a22,0,.46,s*.14,.62,.95,.04);l.rotation.x=-s*.26}
    bake(b,'b1177-board')
    const text=sign(g,'KOHV',0,.52,.175,.5,.2,'#22312b','#f7e9c8');text.rotation.x=-.26
    return {g,out:true}
  }
  // The home: a painted door on its wall, a step before it and a pane in the door that is lit when they are up. Not a window
  // of its own beside it: the wall has its windows already.
  const n=people.indexOf(r),g=group(outside,q.x,0,q.z,q.front),b=group(g) // around() puts it to the wall
  box(b,0xeee6d6,0,1.2,-.02,1.36,2.4,.18);box(b,doorPaint[n%4],0,1.12,.07,1.1,2.18,.06);box(b,0xd8b65a,.43,1.02,.12,.05,.14,.05)
  box(b,doorPaint[n%4],0,.56,.105,.76,.62,.02);box(b,0xeee6d6,0,1.6,.1,.86,.9,.02);box(b,0x9a958a,0,.06,.4,1.5,.12,.8);bake(b,'b1177-door-'+n%4)
  const pane=new T.Mesh(paneGeo,dark);pane.position.set(0,1.6,.114);pane.scale.set(.76,.8,1);g.add(pane)
  const cross=group(g,0,0,0);box(cross,0xeee6d6,0,1.6,.118,.05,.8,.02);box(cross,0xeee6d6,0,1.68,.118,.76,.05,.02);bake(cross,'b1177-cross')
  return {g,pane,on:false,back:NaN}
}

let next=0,carsAt=0
const kept=people.map(r=>({r,q:{},d:Infinity}))
onFrame(345.7,dt=>{
  const city=p.room==='city'&&!w.game
  if(!city){for(const me of [...shown.values()])drop(me);return}
  const t=now(),minutes=clock(),day=today(),ms=performance.now(),look=ms>=next
  if(look){next=ms+250;making=0}
  if(ms>=carsAt){carsAt=ms+100;cars()}
  dt=Math.min(dt,.1)
  for(const e of kept){
    const {r,q}=e;let me=shown.get(r.id)
    if(look||me){
      where(r,minutes,day,q)
      const x=me?.last?me.o.position.x:q.x,z=me?.last?me.o.position.z:q.z
      e.d=Math.hypot(x-p.x,z-p.z)
    }
    if(look){
      if(me&&e.d>gone){drop(me);me=null}
      if(!me&&e.d<near&&!q.inside&&!making&&town.current(q.x,q.z)?.built){making=1;me=build(r)}
      around(r,minutes,day)
    }
    if(me)update(me,q,t,dt,minutes,day)
  }
})
sitters.add(()=>[...shown.values()].filter(me=>me.sits>.2).map(me=>({x:me.last.x,y:mapOf(me.r.id).bench?.y??me.y,z:me.last.z})))
onPrompt(164.85,()=>{
  if(p.room!=='city'||w.game||p.ride||p.seat||p.carry||playerDown())return false
  let best=reach,one=null
  for(const me of shown.values()){
    if(!me.o.visible||isDown(me.o)||me.state?.mode==='run')continue
    const v=me.o.position,d=Math.hypot(v.x-p.x,v.z-p.z)
    if(d<best&&Math.abs(v.y-p.y)<1.8){best=d;one=me}
  }
  return !!one&&ask('E','Räägi'+(knows().has(one.r.id)?' · '+one.r.name:''),()=>talk(one))
})
testApi({residents:{
  get all(){const m=clock(),d=today();return people.map(r=>{const q=where(r,m,d);return {id:r.id,x:q.x,z:q.z,a:q.a,place:q.place,act:q.act,walking:q.walking,inside:q.inside}})},
  get shown(){return [...shown.values()].map(me=>({id:me.r.id,x:me.o.position.x,y:me.o.position.y,z:me.o.position.z,visible:me.o.visible,mode:me.state?.mode||'plan',place:me.q?.place,act:me.q?.act,holds:me.holds,said:me.said,down:isDown(me.o),sits:me.sits}))},
  places:id=>Object.fromEntries(Object.entries(mapOf(id).places).map(([k,q])=>[k,{x:q.x,z:q.z,kind:q.kind,front:q.front}])),
  get things(){return [...set.entries()].map(([key,o])=>({key,x:o.g.position.x,z:o.g.position.z,visible:o.g.visible,lit:o.on}))},
  ways:id=>mapOf(id).list.map(w=>({key:w.key,line:w.line})),
  talk:id=>{const me=shown.get(id);if(me)talk(me);return me?.word},
  forget(){save(store,p.name||'',[]);met=null}}})
