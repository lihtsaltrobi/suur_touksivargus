// B2212: the places aboard a submarine: the sonar, the bow window with the lamp, the grab; for the captain and for whoever rides along
// (rules: sub-crew-rules.js, sonar-rules.js), and the wrecks in the bay that one looks for with them (wreck-rules.js, wreck-art.js).
// The server decides what has been found (server/msg/wrecks.mjs). sub.js drives the boat, moves the camera and draws the boats.
import {T} from './art.js'
import {subs,isSub} from './sub-rules.js'
import * as C from './sub-crew-rules.js'
import * as S from './sonar-rules.js'
import {wrecks,ids as wreckIds,mayTake} from './wreck-rules.js'
import {rules,art,root,parts} from './deep.js'
import {ships,waterline as sea} from './yacht.js'
import {afloat} from './ships.js'
import {boats} from './boat-rules.js'
import {view as bookOf,extend} from './nature-book.js'
import {toast} from './hud.js'
import {show} from './screen.js'
import * as sound from './sound.js'
import {G,onFrame,onUi,onKey,onSetup,testApi,p,w,net,camera,ui,pad,seldom} from './game.js'

const {keys,actors}=G
export const crew={post:'',lamp:{a:0,b:-.1},claw:C.fresh(),lit:'',sonar:{a:0,step:1}}
// The submarine this page is aboard of, or null: {type, id (its captain's), captain (I am), x, y, z, a, depth, speed 0…1 of what it can}.
const me={type:'',id:0,captain:false,x:0,y:0,z:0,a:0,depth:0,speed:0}
const last={x:0,z:0,t:0,v:0}
export function aboard(){
  const b=G.boat;if(w.game||p.dead)return null
  if(b?.dive){Object.assign(me,{type:b.type,id:net.id,captain:true,x:b.x,y:G.sub.height(b),z:b.z,a:b.a,depth:b.dive.depth,speed:Math.abs(b.speed)});return me}
  const s=p.seat;if(!isSub(s?.type)||!s.with)return null
  const o=actors.get(s.with);if(!o)return null
  const q=o.position,t=G.elapsed;if(t-last.t>.3){last.v=t-last.t<1?Math.hypot(q.x-last.x,q.z-last.z)/(t-last.t):0;last.x=q.x;last.z=q.z;last.t=t}
  me.type=s.type;me.id=s.with;me.captain=false;me.x=q.x;me.y=q.y;me.z=q.z;me.a=o.rotation.y;me.depth=G.sub.depthOf(s.type,q);me.speed=last.v;return me
}
const key=c=>!ui.still&&keys.has(c)?1:0
const across=()=>!ui.still&&pad.on?pad.side:key('KeyD')-key('KeyA'),along=()=>!ui.still&&pad.on?pad.forward:key('KeyW')-key('KeyS')
const others=m=>w.others.filter(q=>q.seat?.with===m.id||q.id===m.id)
// Who else aboard has a place already: two may listen, but there is one lamp and one grab.
const taken=(m,post)=>others(m).find(q=>q.post?.k===post)
export function go(post){
  const m=aboard();if(!m||post===crew.post)return false
  if(!C.open(post,m.type,m.depth)){toast(C.posts[post]+' · sukeldu enne');return false}
  const q=post&&post!=='sonar'&&taken(m,post);if(q){toast(C.posts[post]+' · seal on '+(q.name||'keegi'));return false}
  crew.post=post;crew.claw=C.fresh();G.vehicleLook=0;G.pitch=post==='grab'?.5:post==='lamp'?.1:.22
  if(post==='sonar')ear.at=0
  p.post=C.pack(post,crew);sound.ping?.();return true
}
const leave=()=>{crew.post='';p.post=undefined}
// The captain at the sonar or the grab has his hands full: the boat drifts to a stop and keeps its depth.
export const busy=()=>crew.post==='sonar'||crew.post==='grab'
export function toggleWindow(){go(crew.post==='lamp'?'':'lamp')}

onKey(25.6,e=>{
  const m=aboard();if(!m||G.bino||ui.still)return
  if(e.code==='KeyR'){if(!e.repeat)go(following(m));return true}
  if(e.code==='KeyB'&&!m.captain){toggleWindow();return true}
  if(e.code==='Space'){
    if(crew.post==='grab'){if(!crew.claw.state)letGo=true;return true}
    if(crew.post==='sonar'){call(m);return true}
  }
})
let letGo=false

// ---- What one reads in the line under the map. The same words for keys, finger and controller (pad-street-rules.js names the buttons).
const lines={
  sonar:m=>'Sonar · A/D keerab kiirt · W/S kaugemale või lähemale'+(m.captain?'':' · Space ütleb kaptenile')+(C.open('grab',m.type,m.depth)?' · R haarats':' · R tagasi'),
  grab:m=>crew.claw.state?'Haarats liigub · hoidke laeva paigal':'Haarats · WASD nihutab · Space laseb alla · R tagasi',
  lamp:m=>'Ninaaken · hiir vaatab ringi, lamp käib kaasa'+(m.captain?' · W/S gaas':'')+' · B tagasi'
}
// For the buttons of a finger and a controller (input.js, gamepad.js): the place, what R goes on to, and whether another steers.
const now={post:'',next:'',rider:false,deep:false}
const following=m=>{let to=C.nextPost(crew.post);for(let i=0;i<2&&to&&(!C.open(to,m.type,m.depth)||to!=='sonar'&&taken(m,to));i++)to=C.nextPost(to);return to}
export function places(){
  const m=aboard();if(!m)return null
  const to=following(m);now.post=crew.post;now.next=to?C.posts[to]:crew.post?'Tagasi':'';now.rider=!m.captain;now.deep=C.open('lamp',m.type,m.depth)&&(!m.captain||m.depth>5);return now
}
export const line=()=>{const m=crew.post&&aboard();return m?lines[crew.post](m):''}
onFrame(300.5,()=>{
  const s=p.seat;if(!isSub(s?.type))return seldom
  if(s.with&&!w.game)G.goal('subcrew',line()||'Kaasas · R sonar · B ninaaken')
})

// ---- The sonar. A ping goes out along the beam; every echo is heard when it is due and only then stands on the picture.
const ear={at:0,due:[],marks:[],loud:null,reach:300,cv:null}
const reach=()=>S.reaches[crew.sonar.step]
function things(m){
  const out=[],far=reach()
  for(const id of wreckIds){const q=wrecks[id];if(Math.hypot(q.x-m.x,q.z-m.z)<far+20)out.push({x:q.x,z:q.z,big:q.big})}
  for(const s of ships.values())if(s.pose)out.push({x:s.pose.x,z:s.pose.z,big:.6})
  for(const l of afloat())for(const s of l)if(Math.hypot(s.x-m.x,s.z-m.z)<far)out.push({x:s.x,z:s.z,big:.9})
  for(const q of w.others)if(q.id!==m.id&&q.boat&&boats[q.boat])out.push({x:q.x,z:q.z,big:q.sub?.5:.3})
  const R=rules();if(!R)return out
  // Shoals only where a small echo would come back at all.
  const W=R.wood,near=Math.min(far,190),t=net.now()/1000,at={}
  for(let i=Math.floor((m.x-near)/W);i<=(m.x+near)/W;i++)for(let j=Math.floor((m.z-near)/W);j<=(m.z+near)/W;j++){const s=R.shoalOf(i,j);if(!s||R.kinds[s.kind].many<20)continue;R.swimming(s,t,at);out.push({x:at.x,z:at.z,big:.34,soft:true})}
  return out
}
// Straight to the ear: the water outside is muffled, the instrument is not.
function beep(hz,loud,long,clean){
  const s=sound.audio();if(!s||loud<=0)return
  const {ctx,speech}=s,t=ctx.currentTime,g=ctx.createGain(),o=ctx.createOscillator(),f=ctx.createBiquadFilter()
  o.type=clean?'triangle':'sine';o.frequency.setValueAtTime(hz,t);if(!clean)o.frequency.linearRampToValueAtTime(hz*.82,t+long)
  f.type='lowpass';f.frequency.value=700+2600*loud*loud;f.Q.value=.6
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5*loud,t+(clean?.006:.06));g.gain.exponentialRampToValueAtTime(.0008,t+long+.25*loud+.08)
  o.connect(f);f.connect(g);g.connect(speech);o.start(t);o.stop(t+long+.5);o.onended=()=>g.disconnect()
}
function listen(m,dt){
  crew.sonar.a=S.wrap(crew.sonar.a+across()*S.turnRate*dt)
  const v=along(),was=listen.held||0;listen.held=Math.abs(v)>.6?Math.sign(v):0
  if(listen.held&&listen.held!==was){const n=Math.max(0,Math.min(S.reaches.length-1,crew.sonar.step+listen.held));if(n!==crew.sonar.step){crew.sonar.step=n;ear.at=0;ear.due.length=0}}
  const t=G.elapsed
  if(t>=ear.at){
    ear.at=t+S.period(reach());ear.reach=reach();ear.sent=t;ear.way=m.a-crew.sonar.a
    beep(1180,.42,.1,true)
    const R=rules(),noise=S.noiseOf(m.speed/subs[m.type].speed,m.depth);ear.noise=noise
    ear.due=S.echoes({x:m.x,z:m.z,way:ear.way,reach:ear.reach,noise,things:things(m),floor:R&&((x,z)=>R.depthAt(x,z))}).map(e=>({...e,due:t+S.delay(e.d)}))
  }
  while(ear.due.length&&ear.due[0].due<=t){
    const e=ear.due.shift(),q=S.tone(e);beep(q.hz,q.loud,q.long,q.clean)
    ear.marks.push({x:e.x,z:e.z,d:e.d,level:e.level,kind:e.kind,t,way:ear.way});if(ear.marks.length>70)ear.marks.shift()
    if(!ear.loud||e.level>ear.loud.level||t-ear.loud.t>3||e.kind==='hard'&&ear.loud.kind!=='hard')ear.loud={...ear.marks.at(-1)}
  }
}
// What the operator says to the captain is the echo he has just heard, as the ear gives it: a side and about how far.
let called=-9
function call(m){
  if(m.captain||G.elapsed-called<1.2)return
  const q=ear.loud;if(!q||G.elapsed-q.t>6){toast('Kaja pole · keera kiirt edasi');return}
  called=G.elapsed;const b=S.wrap(m.a-q.way);net.send({wreck:{o:'call',b,r:q.d}});toast('Kaptenile: kaja '+S.inWords(b,q.d))
}
const SIZE=236,MID=SIZE/2
function board(){
  if(!ear.cv){ear.cv=document.createElement('canvas');ear.cv.width=ear.cv.height=SIZE*2;ear.cv.id='subsonar';ear.cv.setAttribute('role','img');ear.cv.setAttribute('aria-label','Sonari ekraan');ear.cv.hidden=true;show(ear.cv,'panel')}
  return ear.cv
}
function paint(m){
  const c=board().getContext('2d'),R=MID-15,t=G.elapsed,turn=crew.sonar.a,far=ear.reach
  c.setTransform(2,0,0,2,0,0);c.fillStyle='#172233';c.fillRect(0,0,SIZE,SIZE);c.translate(MID,MID)
  c.fillStyle='#0b2b2c';c.beginPath();c.arc(0,0,R,0,7);c.fill()
  // Where the beam points, and the sound on its way out.
  c.save();c.beginPath();c.arc(0,0,R,0,7);c.clip()
  c.fillStyle='rgba(114,246,173,.13)';c.beginPath();c.moveTo(0,0);c.arc(0,0,R,turn-Math.PI/2-S.beam,turn-Math.PI/2+S.beam);c.fill()
  const out=(t-ear.sent)*S.speed/2/far;if(out<1){const w0=S.wrap(m.a-ear.way);c.strokeStyle='rgba(114,246,173,.75)';c.lineWidth=2;c.beginPath();c.arc(0,0,R*out,w0-Math.PI/2-S.beam,w0-Math.PI/2+S.beam);c.stroke()}
  for(const q of ear.marks){
    const old=(t-q.t)/11;if(old>=1)continue
    const u=q.x-m.x,v=q.z-m.z,d=Math.hypot(u,v);if(d>far)continue
    // Wide as the beam is, sharp when it is something hard: the middle of what one hears again and again is where it lies.
    const b=S.wrap(m.a-q.way)-Math.PI/2,r=d/far*R,half=S.beam*(q.kind==='hard'?.5:.85),g=(1-old)*(1-old)*(q.kind==='hard'?.6+.4*q.level:.3+.5*q.level)
    c.strokeStyle=`rgba(${q.kind==='hard'?'190,255,214':'110,214,160'},${g.toFixed(3)})`;c.lineWidth=q.kind==='hard'?3+3*q.level:6+4*q.level;c.beginPath();c.arc(0,0,Math.max(2,r),b-half,b+half);c.stroke()
  }
  c.restore()
  c.strokeStyle='rgba(114,246,173,.28)';c.lineWidth=1;for(const f of [1/3,2/3,1]){c.beginPath();c.arc(0,0,R*f,0,7);c.stroke()}
  c.beginPath();c.moveTo(0,-R);c.lineTo(0,R);c.moveTo(-R,0);c.lineTo(R,0);c.stroke()
  c.fillStyle='#fff';c.beginPath();c.moveTo(0,-7);c.lineTo(4.5,6);c.lineTo(-4.5,6);c.fill()
  c.save();c.rotate(turn);c.fillStyle='#ffca28';c.beginPath();c.moveTo(0,-R-1);c.lineTo(5.5,-R-11);c.lineTo(-5.5,-R-11);c.fill();c.restore()
  c.font='700 13px DM, Arial';c.textBaseline='middle';c.textAlign='left';c.fillStyle='#fff';c.fillText(far+' m',-MID+7,MID-11)
  c.textAlign='right';c.fillText(m.depth<.35?'pinnal':Math.round(m.depth)+' m sügaval',MID-7,MID-11)
  if(ear.noise>.3){c.textAlign='left';c.fillStyle='#ffca28';c.fillText(m.depth<3?'lained segavad':'mootor segab',-MID+7,-MID+11)}
}
onUi(402.4,()=>{
  const m=crew.post==='sonar'&&!G.covered?aboard():null,on=!!m;if(ear.cv?.hidden===on||!ear.cv&&on)board().hidden=!on
})
let drawn=0

// ---- What lies on the floor: built in parts while nobody is near, kept while one is within sight of it.
const lying=new Map() // id → {plan, wreck, find}
const clawThings=[],seenGot=new Set();let paint1=null,artIn=null,asked=false
// The same paint for the boats, the wrecks and the grab: one program.
export const material=()=>paint1??=art().body({shine:.35,both:true})
const mineAlready=id=>seenGot.has(id)||!!bookOf('wreck')?.seen[id]
// The thing is there for whoever has not had it, and for one who has when somebody else is aboard.
const thereFor=(m,id)=>!mineAlready(id)||!!m&&others(m).length>0
function bring(m){
  if(!m&&!lying.size)return
  const from=m||camera.position;if(!root())return
  if(!artIn){if(!asked){asked=true;import('./wreck-art.js').then(a=>{artIn=a},()=>{asked=false})}return}
  for(const id of wreckIds){
    const q=wrecks[id],d=Math.hypot(q.x-from.x,q.z-from.z);let l=lying.get(id)
    if(d<280&&!l){lying.set(id,l={plan:artIn.plan(id)});return}
    if(!l)continue
    if(d>420){for(const o of [l.wreck,l.find])if(o){o.removeFromParent();o.geometry.dispose()}lying.delete(id);continue}
    if(l.plan){
      if(l.plan.step())return
      l.wreck=l.plan.mesh(material());l.find=artIn.find(id,material());l.plan=null
      for(const [o,y,x,z] of [[l.wreck,0,q.x,q.z],[l.find,q.find.up,q.find.x,q.find.z]]){o.position.set(x,-q.floor+y,z);o.rotation.y=q.a;o.visible=false;root().add(o);parts(o)}
      return
    }
  }
  if(!clawThings.length)clawThings.push(makeClaw())
}
function makeClaw(){
  const c=artIn.claw(material()),g=new T.Group();g.name='Haarats';g.visible=false;c.arm=c.wire.clone();g.add(c.g,c.wire,c.arm);root().add(g);parts(c.wire,c.open,c.shut);c.all=g;return c
}
export const at=(m,u,v,out)=>{const f=C.bow(m.type)+v,c=Math.cos(m.a),s=Math.sin(m.a);out.x=m.x+u*c-f*s;out.z=m.z-u*s-f*c;return out}
const spot={x:0,y:0,z:0},place={x:0,z:0}
// One grab of a boat: where it hangs, on what wire, what it holds.
function hang(n,m,u,v,down,shut,held){
  const c=clawThings[n]??=makeClaw();at(m,u,v,place)
  const y=m.y+C.wireUp(m.type),bowAt=at(m,0,-.6,{});c.all.visible=true
  c.g.position.set(place.x,y-down,place.z);c.g.rotation.y=m.a+Math.sin(G.elapsed*.8)*.12;c.open.visible=!shut;c.shut.visible=shut
  c.wire.position.set(place.x,y+.3,place.z);c.wire.scale.set(1,down,1)
  const dx=place.x-bowAt.x,dz=place.z-bowAt.z,l=Math.hypot(dx,dz)||1;c.arm.position.set(place.x,y+.3,place.z);c.arm.visible=!(crew.post==='lamp'&&m.id===aboard()?.id);c.arm.scale.set(1.9,l,1.9);c.arm.rotation.set(0,Math.atan2(dx,dz),0,'YXZ');c.arm.rotation.x=Math.PI/2
  const f=held&&lying.get(held)?.find;if(f){f.position.set(place.x,y-down-1.18,place.z);f.rotation.y=m.a;f.visible=true;f.inGrab=G.elapsed}
}

// ---- The lamp and what it is held on.
const beamWay={x:0,y:0,z:0}
export function wayOf(m,a,b){const y=m.a-a,c=Math.cos(b);beamWay.x=-Math.sin(y)*c;beamWay.y=Math.sin(b);beamWay.z=-Math.cos(y)*c;return beamWay}
let hold=0,sentAt=-9,named=''
function look(m,dt){
  Object.assign(crew.lamp,C.aimed(-G.vehicleLook,.12-G.pitch))
  if(!m.captain&&(across()||along())){G.vehicleLook=Math.max(-C.lampReach.a,Math.min(C.lampReach.a,G.vehicleLook-across()*dt));G.pitch=Math.max(-.33,Math.min(1.1,G.pitch-along()*dt*.8))}
  const way=wayOf(m,crew.lamp.a,crew.lamp.b);spot.x=m.x-Math.sin(m.a)*C.bow(m.type);spot.y=m.y+C.lampUp;spot.z=m.z-Math.cos(m.a)*C.bow(m.type)
  let on=false
  for(const id of wreckIds){
    const q=wrecks[id],d=Math.hypot(q.x-spot.x,q.z-spot.z);if(d>q.r+C.lampFar)continue
    if(named!==id&&C.lights(spot,way,{x:q.x,y:sea()-q.floor+1.5,z:q.z})){named=id;toast('Põhjas on '+q.ship+(thereFor(m,id)?' · otsi lambiga, mis sinna jäi':' · leid on juba käes'))}
    if(crew.lit===id||!thereFor(m,id)||!C.lights(spot,way,{x:q.find.x,y:sea()-q.floor+q.find.up+.4,z:q.find.z}))continue
    on=true;if((hold+=dt)>C.lampHold&&G.elapsed-sentAt>2){sentAt=G.elapsed;net.send({wreck:{o:'light',id}})}
  }
  if(!on)hold=0
}
export const holding=()=>Math.min(1,hold/C.lampHold)

// ---- The grab.
const nothing=['Peotäis liiva','Vana kummik, vasak','Purk. Tühi','Kivi, mis nägi teistmoodi välja','Solvunud lest, läks tagasi']
let misses=0
function lift(m,dt){
  const g=crew.claw,R=rules();if(!R)return
  at(m,g.u,g.v,place);const y=m.y+C.wireUp(m.type);let under=null
  for(const id of wreckIds){const q=wrecks[id];if(thereFor(m,id)&&C.catches(place,q.find))under=id}
  const top=under?sea()-wrecks[under].floor+wrecks[under].find.up+1.1:sea()-R.clear(place.x,place.z)+.7
  const got=C.work(g,{way:{u:across(),v:along()},go:letGo,floor:Math.max(.5,y-top),going:m.speed},dt);letGo=false
  if(got==='down')sound.beep?.(true)
  if(got==='swung')toast('Laev liikus, haarats läks mööda · peatu enne')
  if(got==='shut'){
    sound.clang?.(5)
    if(y-top>C.grab.wire)toast('Tross on otsas · sukeldu sügavamale')
    else if(under){
      const no=mayTake({x:m.x,z:m.z,sub:{d:m.depth}},under,crew.lit===under?1:0,1e9)
      if(no)toast(no);else{g.held=under;net.send({wreck:{o:'take',id:under}})}
    }else toast(nothing[misses++%nothing.length]+' · keera haarats leiu kohale')
  }
  if(got==='up')g.held=''
}
// The answers.
function hear(m){
  if(m.error){crew.claw.held='';toast(m.error);return}
  if(m.call){const q=net.players.find(o=>o.id===m.by),b=aboard();if(b)toast((q?.name||'Sonar')+': kaja '+S.inWords(m.call.b,m.call.r));return}
  if(m.lit){if(crew.lit!==m.lit){crew.lit=m.lit;const f=wrecks[m.lit].find;sound.ping?.();toast('Leid: '+f.name+' · nina selle kohale ja haarats alla')}return}
  if(m.got){
    seenGot.add(m.got);const f=wrecks[m.got].find;crew.lit='';sound.ping?.();sound.beep?.(true)
    toast('Käes: '+f.name+' · Vrakiraamat '+m.many+'/'+m.of+(m.pay?' · +€'+m.pay:''));return
  }
  if(m.up){crew.lit='';if(!seenGot.has(m.up))toast('Haaratsis on '+wrecks[m.up].find.name+' · sul on see juba')}
}
onSetup(()=>{net.onWreck=hear;extend('wreck',{busy:()=>!!aboard()})}) // that there is a book is said ashore, not over the grab

onFrame(504.9,dt=>{ // before sub.js puts the camera where this place is
  const m=aboard()
  if(!m){if(crew.post)leave();crew.lit='';named='';return seldom}
  if(crew.post&&!C.open(crew.post,m.type,m.depth))leave()
  if(crew.post==='sonar'){listen(m,Math.min(dt,.1));if(G.elapsed-drawn>.07&&!ear.cv?.hidden){drawn=G.elapsed;if(ear.cv)paint(m)}}
  else if(crew.post==='lamp')look(m,dt)
  else if(crew.post==='grab')lift(m,Math.min(dt,.1))
  p.post=C.pack(crew.post,crew)
})
// The eye at a place, for sub.js: true when it has put it there. level: how high the sea is.
export function eye(m,level){
  if(crew.post==='lamp'){
    const f=C.bow(m.type)+.25;camera.position.set(m.x-Math.sin(m.a)*f,Math.min(level-.5,m.y+.15),m.z-Math.cos(m.a)*f)
    camera.rotation.set(.12-G.pitch,m.a+Math.max(-C.lampReach.a,Math.min(C.lampReach.a,G.vehicleLook)),0,'YXZ');return true
  }
  if(crew.post==='grab'){
    // From beside the bow, a little over it: the grab hangs in the upper half and what lies under it is seen past it.
    const g=crew.claw;at(m,g.u*.5-3.3,-.4,spot);const y=m.y+C.wireUp(m.type)+1.1;at(m,g.u,g.v,place)
    const low=y-1.1-g.down-1.7,dx=place.x-spot.x,dz=place.z-spot.z
    camera.position.set(spot.x,Math.min(level-.5,y),spot.z);camera.rotation.set(Math.atan2(low-y,Math.hypot(dx,dz)),Math.atan2(-dx,-dz)+.2+G.vehicleLook*.4,0,'YXZ');return true // beside the board with the air, not behind it
  }
  return false
}

// ---- Drawn with the rest of the deep, after the boats (sub.js 705).
// The lamp of a boat: {a, b} from whoever sits at it, or null: straight ahead, as it was.
export function lampOf(id){
  const m=aboard();if(m?.id===id&&crew.post==='lamp')return crew.lamp
  if(m?.id===id&&crew.post==='grab'&&!taken(m,'lamp'))return down
  for(const q of w.others)if(q.post?.k==='lamp'&&(q.id===id||q.seat?.with===id)){soft.a+=(q.post.a-soft.a)*.25;soft.b+=(q.post.b-soft.b)*.25;return soft}
  return null
}
const soft={a:0,b:0}
// While the grab is worked and nobody holds the lamp, it shines down on it.
const down={a:0,b:-.95,near:true}
const pose={type:'',x:0,y:0,z:0,a:0}
export function draw(below){
  const m=aboard();bring(m)
  for(const [id,l] of lying)if(l.wreck){
    const q=wrecks[id],near=below&&Math.hypot(q.x-camera.position.x,q.z-camera.position.z)<150
    l.wreck.visible=near;l.find.visible=near&&thereFor(m,id)
    if(near){l.wreck.position.y=sea()-q.floor;if(l.find.inGrab!==G.elapsed){l.find.position.set(q.find.x,sea()-q.floor+q.find.up,q.find.z);l.find.rotation.y=q.a}}
  }
  for(const c of clawThings)c.all.visible=false
  if(!below||!artIn)return
  let n=0
  if(m&&crew.post==='grab'){hang(n++,m,crew.claw.u,crew.claw.v,crew.claw.down,crew.claw.state==='up'||crew.claw.state==='shut',crew.claw.held);const g=crew.claw;down.a=Math.atan2(g.u,g.v+.5);down.b=-Math.min(1.05,Math.atan2(Math.max(3,g.down),g.v+.5))}
  for(const q of w.others)if(q.post?.k==='grab'&&n<2){
    const id=q.seat?.with||q.id,o=id===net.id?null:actors.get(id),cap=id===net.id?p:w.others.find(k=>k.id===id);if(!cap||!isSub(cap.boat))continue
    if(o&&Math.hypot(o.position.x-camera.position.x,o.position.z-camera.position.z)>60)continue
    if(o){pose.x=o.position.x;pose.y=o.position.y;pose.z=o.position.z;pose.a=o.rotation.y}else{const b=G.boat;if(!b?.dive)continue;pose.x=b.x;pose.y=G.sub.height(b);pose.z=b.z;pose.a=b.a}
    pose.id=id;pose.type=cap.boat;const g=q.post,k=soft2.get(q.id)||g;soft2.set(q.id,{a:k.a+(g.a-k.a)*.2,b:k.b+(g.b-k.b)*.2,c:k.c+(g.c-k.c)*.2});const e=soft2.get(q.id)
    hang(n++,pose,e.a,e.b,e.c,g.s===1,g.h||'')
  }
}
const soft2=new Map()
// A place that was kept over a reload (sub.js): taken again once one is aboard.
export const again=post=>{if(post)go(post)}
testApi({subCrew:{crew,C,S,wrecks,ear,lying,go,aboard:()=>{const m=aboard();return m&&{...m}},line,call:()=>call(aboard()),letGo:()=>{letGo=true},get hold(){return holding()},get claws(){return clawThings.length},hear,mine:mineAlready}})
