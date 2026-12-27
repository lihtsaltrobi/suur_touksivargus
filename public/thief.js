// B1521: MC Mähe, the shoplifter at Pelgu Poeke in Pelgulinn (thief-rules.js). The server keeps one thief for
// everyone (server/thief.mjs): all players see him pace at the shop door, see who leads him away and that he is
// gone until the next one comes. E close to him tries a grab, three fist blows make him give up; then walk him to
// a police station and E hands him over. The server checks both from its own copy of your position and pays the
// reward into the purse itself. His track plays from a boombox at the door when the owner's file is in place.
import {headingTo,faceToward} from './facing.js'
import {T,group,box,orb,cyl,sign,figure,dispose} from './art.js'
import {thief as who,shop,door,out,along,spot,pace,reach,blows,grab,slip,tune,tuneLevel,lines} from './thief-rules.js'
import {pan,behind} from './tourists-rules.js'
import {nearestHome} from './police-play.js'
import {locals} from './local-npcs.js'
import {extras} from './shops.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {musicVolume} from './music.js'
import {G,onFrame,onPrompt,onSetup,onUi,testApi,ask,p,w,ui,net,outside,floor,down,camera,afar} from './game.js'
import {releaseMouse} from './input.js'
import {toward,linearRate} from './frame-rules.js'

let view=null,me=null,hits=0,slipUntil=0,pending=0,said='',last=''
const t=()=>net.now()/1000
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!ui.modal&&!down()&&!(p.dead>0)
const mine=()=>view?.phase==='caught'&&view.with===net.id

// The look: a baby face with pink cheeks and a pacifier, an oversized yellow hoodie with the hood down, a pink
// cap turned back, a gold chain with a big gold pacifier, baggy jeans, white trainers and a bag of crisps.
function build(){
  const g=group(outside);g.name=who.name+' · '+who.title
  const actor=figure(g,0,{model:0,hair:0,hairColor:1,skin:2,gear:0,fit:[0,11,0,1,0,4],bag:0,jewel:2})
  const body=actor.userData.joints?.body||actor
  orb(body,0xf2c14e,0,1.5,.2,.5,.26,.26) // the hood, down on the back
  box(body,0xdca93a,0,1.02,-.2,.36,.2,.04) // the front pocket
  for(const d of [-1,1])orb(body,0xff8fa3,d*.105,1.7,-.145,.075,.05,.03) // cheeks
  orb(body,0xffffff,0,1.655,-.19,.11,.075,.03);orb(body,0x7fd3ff,0,1.655,-.205,.05,.05,.04) // the pacifier
  cyl(body,0x1b1b1f,0,1.922,0,.452,.167,.437);orb(body,0xff4fa3,0,1.999,0,.448,.201,.445);orb(body,0x1b1b1f,0,1.86,.19,.387,.054,.336) // cap, peak back
  orb(body,0xffd23f,0,1.36,-.22,.17,.17,.05);orb(body,0xffd23f,0,1.27,-.24,.09,.06,.05) // gold pacifier on the chain
  const bag=group(body,.36,.86,0);box(bag,0xf4f4f4,0,0,0,.22,.34,.3);for(const y of [-.08,.06])box(bag,0x2f6fd6,0,y,0,.23,.04,.31)
  orb(bag,0xffc93c,0,.2,0,.16,.14,.2) // crisps sticking out
  const tag=sign(g,who.name,0,2.2,0,1.3,.3,'#ff4fa3','#ffffff',true)
  // The boombox stands at the door, where the track comes from.
  const bx=door.x+out.x*.7+along.x*2.1,bz=door.z+out.z*.7+along.z*2.1
  const boom=group(outside,bx,floor(bx,bz),bz,door.a)
  box(boom,0x23252b,0,.22,0,.7,.36,.22);box(boom,0xb8bec8,0,.44,0,.5,.04,.04)
  for(const d of [-1,1]){cyl(boom,0x55585f,d*.2,.22,.115,.13,.02,.13).rotation.x=Math.PI/2;cyl(boom,0x111111,d*.2,.22,.12,.07,.02,.07).rotation.x=Math.PI/2}
  const c={g,actor,body,tag,boom,bubble:null,quiet:0,phase:0,x:spot.x,z:spot.z}
  // Fists, shots and cars meet him like the shady types (local-npcs.js); holding a thief is no assault.
  c.local={actor:g,name:who.name,lawful:true,hit:(kind,from)=>hit(kind,from)}
  locals.add(c.local)
  return c
}
function drop(){if(me){locals.delete(me.local);dispose(me.g);dispose(me.boom);me=null}}
function say(text){
  if(!me)return
  if(me.bubble)dispose(me.bubble)
  me.bubble=sign(me.g,text,0,2.65,0,Math.min(4.6,.15*text.length+.6),.34,'#ffffff','#172537',true)
  me.quiet=net.now()+4000
}
function send(o){
  if(!net.online)return toast('Ühendus puudub')
  pending=net.now()+3000;net.send({thief:o})
}
// The grab: six in ten hold; otherwise he wriggles free for a moment (fists always work).
function tryGrab(force){
  if(!view||view.phase!=='stealing'||net.now()<slipUntil||net.now()<pending)return
  if(force===true||force!==false&&grab(Math.random()))return send({catch:true})
  slipUntil=net.now()+slip;last=lines.slip;toast(lines.slip);say('Mitte täna, onu!');sound.thud(2)
}
function offer(){
  releaseMouse()
  ui.choose(who.name+' · '+who.title,'Ta toppis just krõpsupaki hupparisse ja vaatab sind üle lutipudeli. Võtad ta kinni?',[
    ['Haara kinni',()=>tryGrab()],['Lase tal olla',()=>{}],
  ],{who:me?.g,tale:true})
}
function hit(kind,from){
  if(!view||view.phase!=='stealing'||net.now()<pending)return
  if(from&&me)faceToward(me.g,from.x,from.z)
  hits=kind==='blow'?hits+1:blows
  sound.thud(3)
  if(hits<blows){say(['Ai! Mu lutt!','Ära löö, ma räpin!'][hits%2]);last='Löök · '+hits+'/'+blows;toast(who.name+' · '+last);return}
  hits=0;send({catch:true,how:kind})
}
function handOver(){
  if(!mine()||net.now()<pending)return
  send({handover:true})
}
function receive(m){
  const before=view
  view={phase:m.phase,round:m.round,since:m.since,with:m.with,name:m.name,back:m.back}
  if(m.error||m.done||view.phase!==before?.phase)pending=0
  if(m.error){last=m.error;toast(m.error);return}
  if(m.done){
    last=(m.done.paid?'+€'+m.done.paid+' · ':'Tasu jäi seekord maksmata (teenistuse limiit) · ')+m.done.text+' · '+m.done.station
    toast(last);sound.ping()
    return
  }
  if(mine()&&!(before?.phase==='caught'&&before.with===net.id)){hits=0;last=lines.caught;toast(lines.caught);say('Okei, okei, lutt on maas…')}
  else if(before?.phase==='caught'&&before.with===net.id&&view.phase==='stealing'){last=lines.escaped;toast(lines.escaped)}
}
onSetup(()=>{net.onThief=receive;if(net.thief)receive(net.thief)})

// Where the catcher is: this player or another one's drawn figure.
function leader(){
  if(view.with===net.id)return p.room==='city'&&!p.ride?{x:p.x,z:p.z,a:p.a}:null
  const o=G.actors.get(view.with),q=w.others.find(u=>u.id===view.with)
  return o&&q&&!q.ride?{x:o.position.x,z:o.position.z,a:o.rotation.y}:null
}
onFrame(343,dt=>{
  const city=p.room==='city'&&!w.game,shopFar=Math.hypot(p.x-spot.x,p.z-spot.z)
  const lead=city&&view?.phase==='caught'?leader():null
  const wanted=city&&(shopFar<260||!!lead&&Math.hypot(lead.x-p.x,lead.z-p.z)<260)
  if(!wanted){if(me)drop();tuneAt(Infinity);return afar(shopFar,260)}
  if(!me)me=build()
  const c=me,now=net.now(),legs=c.actor.userData.joints?.legs,arms=c.actor.userData.joints?.arms
  c.boom.position.y=floor(c.boom.position.x,c.boom.position.z)
  if(view?.phase==='stealing'){
    const q=pace(t()),moved=Math.hypot(q.x-c.x,q.z-c.z)
    c.x=q.x;c.z=q.z
    if(Math.hypot(p.x-c.x,p.z-c.z)<6&&!q.walking)c.g.rotation.y=headingTo(c,p)
    else c.g.rotation.y=q.a
    c.phase=moved>.001?c.phase+dt*8:0
    c.local.down=false;c.g.visible=true
    if(arms)arms.forEach(a=>{a.rotation.x=0})
    // A line now and then while someone is near.
    if(Math.hypot(p.x-c.x,p.z-c.z)<16&&now>c.quiet+5000){const l=lines.stealing;say(l[(view.round+Math.floor(now/9000))%l.length])}
  }else if(view?.phase==='caught'&&lead){
    // Led by the arm: at the catcher's right side, half a step behind, hands behind his back.
    const bx=lead.x+Math.sin(lead.a)*.35+Math.cos(lead.a)*.8,bz=lead.z+Math.cos(lead.a)*.35-Math.sin(lead.a)*.8
    const moved=Math.hypot(bx-c.x,bz-c.z)
    const k=toward(linearRate(8),dt) // B1052: the same at any frame rate
    c.x+=(bx-c.x)*k;c.z+=(bz-c.z)*k
    c.g.rotation.y=lead.a
    c.phase=moved>.05?c.phase+dt*8:0
    c.local.down=true;c.g.visible=true
    if(arms)arms.forEach((a,i)=>{a.rotation.x=-.5;a.rotation.z=(i?-1:1)*.25})
  }else{c.g.visible=false;c.local.down=true}
  c.g.position.set(c.x,floor(c.x,c.z),c.z)
  if(legs)legs.forEach((l,i)=>{l.rotation.x=Math.sin(c.phase+i*Math.PI)*.5})
  if(c.bubble&&now>c.quiet){dispose(c.bubble);c.bubble=null}
  tuneAt(Math.hypot(c.boom.position.x-p.x,c.boom.position.z-p.z),c.boom.position)
})
// Before the shop door (shops.js, 165): he paces right in front of it.
onPrompt(164.5,()=>{
  if(!view||!free()||!me)return false
  if(view.phase==='stealing'&&Math.hypot(me.x-p.x,me.z-p.z)<reach.grab&&net.now()>=slipUntil&&net.now()>=pending)
    return ask('E',who.name+' · võta poevaras kinni',offer)
  if(mine()){
    const home=nearestHome(p.x,p.z)
    if(home&&Math.hypot(home.x-p.x,home.z-p.z)<reach.prompt)return ask('E','Anna '+who.name+' üle · '+(home.name||'politsei'),handOver)
  }
  return false
})
// Map pins: the shop while he steals there; the nearest station for the one who leads him.
const shopMark={x:spot.x,z:spot.z,color:0xff4fa3,icon:'🍼',label:'Pelgu Poeke · poevaras '+who.name}
const stationMark={x:0,z:0,color:0x1851a9,icon:'🚓',label:'Anna '+who.name+' politseile üle'}
onUi(466,()=>{
  const show=(m,on)=>{const i=mapMarks.indexOf(m);if(on&&i<0)mapMarks.push(m);else if(!on&&i>=0)mapMarks.splice(i,1)}
  show(shopMark,view?.phase==='stealing')
  const home=mine()&&nearestHome(p.x,p.z)
  if(home)Object.assign(stationMark,{x:home.x,z:home.z,label:'Anna '+who.name+' üle · '+(home.name||'politsei')})
  show(stationMark,!!home)
})
// The shop's clerk knows him (shops.js extras).
extras.push((v,s)=>s.id===shop.id?{tick:()=>view?.phase==='stealing'?'Müüja: „Jälle see '+who.name+' ukse taga! Võtke ta kinni!“':view?.phase==='gone'?'Müüja: „Aitäh, et ta ära viisite!“':''}:null)

// The track: loaded once, the first time someone stands near the shop with sound on. A missing file (no
// mp3 in public/audio yet) is asked for once and then left alone: no retries, nothing logged.
const music={state:'idle',buffer:null,ctx:null,src:null,gain:null,side:null}
const look=new T.Vector3()
function load(ctx){
  music.state='loading'
  fetch(tune.url).then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&ctx.decodeAudioData(b))
    .then(buf=>{music.buffer=buf||null;music.state=buf?'ready':'missing'}).catch(()=>{music.state='missing'})
}
function silence(){
  if(!music.src)return
  const {src,gain,side,ctx}=music;music.src=null
  try{gain.gain.setTargetAtTime(0,ctx.currentTime,.1)}catch{}
  setTimeout(()=>{try{src.stop()}catch{};src.disconnect();gain.disconnect();side.disconnect()},500)
}
function tuneAt(metres,at){
  const live=sound.outside(),level=p.room==='city'?tuneLevel(metres)*musicVolume():0
  if(!live||level<=0){silence();return}
  if(music.state==='idle')load(live.ctx)
  if(music.state!=='ready')return
  if(music.src&&music.ctx!==live.ctx)silence()
  if(!music.src){
    const {ctx,master}=live,src=ctx.createBufferSource(),gain=ctx.createGain(),side=ctx.createStereoPanner()
    src.buffer=music.buffer;src.loop=true;gain.gain.value=0;src.connect(gain);gain.connect(side);side.connect(master)
    // Everyone near hears the same bar: the loop runs on the shared clock.
    src.start(0,(net.now()/1000)%music.buffer.duration)
    Object.assign(music,{ctx,src,gain,side})
  }
  camera.getWorldDirection(look)
  const sx=at.x-p.x,sz=at.z-p.z,clock=music.ctx.currentTime
  music.gain.gain.setTargetAtTime(level*behind(look.x,look.z,sx,sz),clock,.2)
  music.side.pan.setTargetAtTime(pan(look.x,look.z,sx,sz),clock,.1)
}

testApi({thief:{rules:{shop,door,spot},get view(){return view&&{...view}},said:()=>last,
  get actor(){return me&&{x:me.x,z:me.z,visible:me.g.visible,down:!!me.local.down}},
  get tune(){return {state:music.state,playing:!!music.src,level:music.gain?.gain.value??0}},
  grab:(force=true)=>tryGrab(force),hit:(kind='blow')=>hit(kind,p),handover:()=>send({handover:true}),offer,
  back:()=>net.send({thief:{test:'back'}})}})
