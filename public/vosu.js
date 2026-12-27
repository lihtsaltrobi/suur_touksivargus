// B1595: the band Pudelipost at their suvila in Võsu (vosu-rules.js, the house in vosu-art.js). While they record, the
// four of them play in the studio behind the window, the REC lamp is lit, their made-up song comes from the house on
// the stage bus (heard in the yard, gone at 55 m) and the words float over the roof. Every 7 minutes they come out for
// a 2-minute break: Liis and Marko at the table with the Laineviin, Kriss and Siim throwing hoops, a line now and then
// (voiced when the clip exists, a bubble only otherwise). E by the yard: challenge Liis at "viis miinust" on the rules
// and keys of the Varbola court (horse-court.js). A win pays once a city day and puts your name in their song; a loss
// and they laugh and offer a rematch. Local to each browser; the song and the breaks run on the server clock.
import {follow} from './mission-starts.js'
import {headingTo} from './facing.js'
import './vosu-art.js'
import {lamps} from './vosu-art.js'
import {group,box,orb,sign,figure,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {centre,world,house,members,memberOf,inside,onBreak,watch,doorStep,gate,byGate,phase,breakThrow,step,beat,level,lyricAt,
  banter,speakEvery,hail,say,lineAt,band,match,waitSpot,talkSpot,reach,rim,built,fresh,revive,dayOf,won,paid,window_} from './vosu-rules.js'
import {arc} from './plugins/horse/rules.js'
import {horseCourt,hand} from './horse-court.js'
import {stageBus} from './stage-audio.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import * as named from './name-store.js'
import {G,onPrompt,onFrame,onSetup,testApi,ask,p,w,net,ui,stats,outside,distance,floor,deed,afar} from './game.js'
import {releaseMouse} from './input.js'

const store='vosu'
let state=fresh(),owner
function load(){const name=p.name||'';if(owner!==name||named.stale(store)){owner=name;state=named.load(store,name,revive,fresh)}return state}
const save=()=>named.save(store,owner,state)
const now=()=>net.now()/1000
const day=()=>dayOf(net.now(),net.epoch??0)
const middle={x:centre[0],z:centre[1]}
const windowAt=world((window_.u0+window_.u1)/2,house.v0)
const door=world(doorStep.u,doorStep.v),gateAt=world(gate.u,gate.v)
let forced=null // a test phase {kind,start}
const phaseNow=()=>{const t=now();return forced?{kind:forced.kind,into:t-forced.start,left:1e9,start:forced.start}:phase(t)}

// ---- The four of them. q.at/q.to/q.face as the Varbola lads, so horse-court.js can walk Liis on the court.
const people={}
let roof=null,lyric=null,lyricText='',ball=null
// The floor of the house, as vosu-art.js lays it: over the highest corner of the plinth.
const houseFloor=()=>Math.max(...[[house.u0,house.v0],[house.u1,house.v0],[house.u0,house.v1],[house.u1,house.v1]].map(([u,v])=>{const q=world(u,v);return floor(q.x,q.z)}))+.3
function guitar(body,color){
  const g=group(body,0,0,0)
  const b=orb(g,color,.04,1.0,-.24,.34,.42,.1);b.rotation.z=-.5
  const neck=box(g,0x3b2a1a,-.28,1.2,-.25,.05,.6,.03);neck.rotation.z=1.05
  return g
}
function build(){
  for(const m of members){
    const g=group(outside),body=figure(g,m.look,m.profile)
    g.name=m.name;sign(g,m.name,0,2.05,0,1,.28,'#1b2a44','#ffd36b',true)
    const inst=inside[m.id].pose==='guitar'?guitar(body,m.id==='liis'?0x1c1c1c:0xc06a22):null
    folk(g,{name:m.name,model:body,role:true,onDown:()=>{if(m.id==='liis'&&court.game)court.stop('Liis on pikali · viis miinust jäi pooleli')}}) // B1920
    people[m.id]={m,g,body,inst,where:'in',at:{...world(inside[m.id].u,inside[m.id].v)},to:null,via:null,face:null,mode:'',bubble:null,until:0}
  }
  roof=group(outside)
  ball=group(outside);orb(ball,0xd8621f,0,0,0,.24,.24,.24);box(ball,0x1a1a1a,0,0,0,.245,.012,.012);box(ball,0x1a1a1a,0,0,0,.012,.245,.012)
}
function talkOver(q,text,ms=4500){
  if(!q)return
  if(q.bubble)dispose(q.bubble)
  // From inside the house, over the roof (above the words of the song), so it shows from the yard.
  q.bubble=sign(q.g,text,0,q.where==='in'?house.h+house.ridge+1.2:2.35,0,Math.min(3.6,.16*text.length+.6),.38,q.m.voice==='w'?'#fff4f8':'#f4f8ff','#1d2233',true)
  q.until=net.now()+ms;last=text
}
let last=''
const sayLine=([id,text],ms)=>talkOver(people[id],text,ms)
// Where one of them should be now.
function want(q,ph){
  if(q.mode==='play'||q.stay>net.now())return 'out'
  return ph.kind==='break'?'out':'in'
}
function place(q,t,dt,ph,fl,beatT){
  const {g,body,m}=q,j=body.userData.joints
  const where=want(q,ph)
  const round=q.mode!=='play'&&byGate.includes(m.id)?{...gateAt}:null
  // Out of the door one after another, not all in one file at once.
  const turn=members.indexOf(m)*1.8
  if(where==='out'&&q.where==='in'&&(q.mode==='play'||ph.kind!=='break'||ph.into>=turn)){q.where='out';q.at={...door};q.to=null;q.via=round}
  // Come along well into the break (or a house built late): they are at their spots already.
  if(q.where==='out'&&q.mode!=='play'&&ph.kind==='break'&&ph.into>turn+16&&q.at.x===door.x&&q.at.z===door.z){const b=onBreak[m.id];q.at={...world(b.u,b.v)};q.via=null}
  if(where==='in'&&q.where==='out'&&!q.to){q.to={...door};q.via=round}
  if(where==='out'&&q.mode!=='play'&&q.to&&q.to.x===door.x&&q.to.z===door.z)q.to=null // the break again: back out
  if(q.mode==='play')q.via=null
  if(q.where==='in'){
    const s=inside[m.id],at=world(s.u,s.v),look=world(s.u,s.v-5)
    q.at={...at};g.rotation.y=headingTo(at,look)
    if(q.inst)q.inst.visible=true
    body.userData.animate(t,false);body.position.y=0
    if(s.pose==='drums'){
      g.position.set(at.x,fl+.5-.04,at.z);body.position.y=-.4
      j.legs.forEach((l,i)=>{l.rotation.x=1.45;l.rotation.z=(i?1:-1)*.2;j.shins[i].rotation.x=-1.4})
      j.arms.forEach((a,i)=>{a.rotation.x=.8+.35*Math.max(0,Math.sin((beatT*2+i*.5)*Math.PI));a.rotation.z=(i?1:-1)*.25;j.forearms[i].rotation.x=.7})
      j.body.rotation.x=.08
    }else{
      g.position.set(at.x,fl,at.z)
      j.body.rotation.y=.1*Math.sin(beatT*Math.PI/2+m.look);j.body.rotation.x=.04*Math.sin(beatT*Math.PI)
      if(s.pose==='keys')j.arms.forEach((a,i)=>{a.rotation.x=.95+.08*Math.sin(t*9+i*2);a.rotation.z=(i?1:-1)*.1;j.forearms[i].rotation.x=.55})
      else{j.arms[0].rotation.x=.95;j.arms[0].rotation.z=-.35;j.forearms[0].rotation.x=.6
        j.arms[1].rotation.x=.55+.18*Math.sin(beatT*Math.PI*2);j.arms[1].rotation.z=.2;j.forearms[1].rotation.x=1.05}
    }
    return
  }
  if(q.inst)q.inst.visible=false
  // Out in the yard: walk to the spot, then face what they look at.
  const stand=court.game&&watch[m.id]||onBreak[m.id]
  const goal=q.via||q.to||(q.mode==='play'?q.at:q.stay>net.now()?q.front:world(stand.u,stand.v))
  const dx=goal.x-q.at.x,dz=goal.z-q.at.z,d=Math.hypot(dx,dz)
  const passed=d<=.15&&!!q.via;if(passed)q.via=null
  const moving=d>.15
  if(moving){const s=Math.min(d,dt*(1.55+.1*members.indexOf(m)));q.at.x+=dx/d*s;q.at.z+=dz/d*s}
  else if(!passed&&q.to&&where==='in'&&q.to.x===door.x&&q.to.z===door.z){q.where='in';q.to=null;return}
  const lookAt=moving?{x:q.at.x-dx,z:q.at.z-dz}:q.face||(m.id==='kriss'||m.id==='siim'?rim:p)
  g.position.set(q.at.x,floor(q.at.x,q.at.z)+.08,q.at.z);g.rotation.y=headingTo(q.at,lookAt)
  body.position.y=0;body.userData.animate(t,moving)
  // At the table a bottle goes up now and then.
  if(!moving&&q.mode!=='play'&&(m.id==='liis'||m.id==='marko')){
    const up=Math.max(0,Math.sin(t*.7+m.look*2))**8
    j.arms[1].rotation.x=.3+2*up;j.forearms[1].rotation.x=.4+1.2*up
  }
}
// Kriss and Siim throw in turns on a break, while no match is on.
function hoops(ph,t,dt){
  if(ph.kind!=='break'||court.game){ball.visible=false;return}
  const b=breakThrow(ph.into),q=people[b.who]
  if(!q||isDown(q.g)||q.where!=='out'||Math.hypot(q.at.x-world(onBreak[b.who].u,onBreak[b.who].v).x,q.at.z-world(onBreak[b.who].u,onBreak[b.who].v).z)>.5){ball.visible=false;return}
  ball.visible=true
  const base=floor(rim.x,rim.z),h=hand(q.at.x,q.at.z,Math.atan2(q.at.x-rim.x,q.at.z-rim.z))
  if(b.u===null){ball.position.set(h.x,floor(q.at.x,q.at.z)+1.22,h.z);return}
  const dx=rim.x-q.at.x,dz=rim.z-q.at.z,d=Math.hypot(dx,dz),miss=b.made?0:(b.k%2?.7:-.5)
  const s={x:h.x,z:h.z,X:rim.x+dx/d*miss,Z:rim.z+dz/d*miss},a=arc(s,b.u)
  ball.position.set(a.x,base+a.y,a.z);ball.rotation.x+=12*dt // B1052: 12 rad/s, not 0.2 a frame
  if(b.u>.9&&b.made&&hoops.k!==b.k){hoops.k=b.k;sound.clang()}
  // The thrower's arms up as it leaves the hands.
  if(b.u<.3){const j=q.body.userData.joints;j.arms.forEach(a=>{a.rotation.x=2.6});j.forearms.forEach(f=>{f.rotation.x=.2})}
}

// ---- The match: Liis is the bot of the shared court.
let later=[]
const after_=(ms,fn)=>later.push({at:net.now()+ms,fn})
function end(winner){
  const q=people.liis
  if(winner==='player'){
    load();const sum=won(state,stats,day(),p.name);save()
    sound.ping();if(sum)deed('job')
    sayLine(say.win)
    after_(3500,()=>sayLine(say.winToo))
    return toast('Võitsid Liisi · '+band+' lubab su nime järgmise loo sõnadesse'+(sum?' · +€'+sum:''))
  }
  sound.blip();sayLine(say.lose)
  after_(2500,()=>sayLine(say.loseToo))
  after_(4500,()=>{if(!court.game&&distance(talkSpot)<25){for(const o of Object.values(people))o.until=0;releaseMouse();ui.choose(band,'Liis: „'+say.rematch[1]+'“',[['Revanš',startMatch],['Hiljem',()=>{if(q)q.stay=0}]],{who:()=>people.liis?.g,sudden:true})}})
  // B1983: she comes and stands before the player to ask, and does not go in meanwhile.
  if(q){q.face=p;q.stay=net.now()+16000;q.front={x:p.x-Math.sin(p.a||0)*2.3,z:p.z-Math.cos(p.a||0)*2.3};q.to=q.via=null}
}
const court=horseCourt({rules:match,name:'Liis',bot:()=>people.liis,wait:waitSpot,end})
function startMatch(){
  if(court.game)return
  if(!people.liis)build()
  const q=people.liis;q.stay=0
  if(q.where==='in'){q.where='out';q.at={...door};q.to=null;q.via=null}
  court.start()
  sayLine(say.start)
}
function talk(){
  load();releaseMouse()
  const ph=phaseNow(),[id,text]=ph.kind==='rec'?say.busy:paid(state,day())?say.again:say.invite
  ui.choose(band,memberOf(id).name+': „'+text+'“',[['Liis · viis miinust',startMatch],['Hiljem',()=>{}]],{who:()=>people[id]?.g||people.liis?.g})
}

// ---- The song from the house, on the stage bus: the shared clock, so everyone hears the same bar.
const bus=stageBus('vosu',.5)
let n=0,next=0,near=false
onFrame(212,dt=>{
  const d=distance(middle),city=p.room==='city'&&!w.game
  if(!city||d>built){
    bus.quiet()
    if(people.kriss){for(const q of Object.values(people)){q.g.visible=false;if(q.bubble){dispose(q.bubble);q.bubble=null}}ball.visible=false;if(lyric){dispose(lyric);lyric=null;lyricText=''}}
    if(lamps.rec)lamps.rec.visible=false
    return afar(d,built)
  }
  if(!people.kriss)build()
  const t=now(),ph=phaseNow(),fl=houseFloor(),ms=net.now()
  const into=ph.kind==='rec'?ph.into:0,beatT=into/(4*step)
  if(lamps.rec)lamps.rec.visible=ph.kind==='rec'&&Math.floor(t*1.2)%2===0
  bus.play(ph.kind==='rec'?{key:'vosu'+ph.start,from:ph.start,step,events:beat}:null,level(distance(windowAt)),t)
  for(const q of Object.values(people)){
    q.g.visible=true
    if(isDown(q.g)){if(q.bubble){dispose(q.bubble);q.bubble=null}continue}
    place(q,t,dt,ph,fl,beatT)
    if(q.bubble&&ms>q.until){dispose(q.bubble);q.bubble=null}
  }
  court.play(dt)
  hoops(ph,t,dt)
  // The words of the song over the roof while they record.
  const words=ph.kind==='rec'?lyricAt(into,load().song):''
  if(words!==lyricText){
    if(lyric){dispose(lyric);lyric=null}
    lyricText=words
    if(words){const q=world((window_.u0+window_.u1)/2,(house.v0+house.v1)/2);roof.position.set(q.x,fl+house.h+house.ridge+.5,q.z);lyric=sign(roof,words,0,0,0,Math.min(5,.15*words.length+.6),.42,'#fffbe8','#5a4a10',true)}
  }
  for(const l of later.filter(l=>ms>=l.at))l.fn()
  later=later.filter(l=>ms<l.at)
  // On a break, a line from one of them every few seconds while you are near.
  const close=d<hail
  if(ph.kind==='break'&&!court.game&&!ui.modal&&close&&(!near||ms>=next)){
    const id=members[n%members.length].id,q=people[id]
    if(q.where==='out'&&!isDown(q.g))talkOver(q,lineAt(banter[id],Math.floor(n/members.length)+id.length))
    n++;next=ms+speakEvery*1000
  }
  near=close
})
onFrame(305,()=>{
  if(w.game||p.room!=='city'||!court.game)return afar(distance(middle),built)
  const line=court.line()
  G.objective=G.objective?line+' · '+G.objective:line
})
onPrompt(174.2,()=>{
  if(p.room!=='city'||w.game||p.ride||p.carry)return false
  if(court.prompt())return true
  if(isDown(people.liis?.g))return false
  if(court.game||distance(talkSpot)>reach)return false
  return ask('E',band+' · viis miinust',talk)
})
onSetup(()=>load())
n=Math.floor(Math.random()*members.length*3)
// Where the check stands to look at the studio window and over the yard: {x,z,a}, a facing the target.
const view=(u,v,tu,tv)=>{const q=world(u,v),t=world(tu,tv);return {...q,a:Math.atan2(q.x-t.x,q.z-t.z)}}
const views={studio:view((window_.u0+window_.u1)/2,house.v0-5,(window_.u0+window_.u1)/2,house.v0),yard:view(-3,-10,-3,0)}
follow('vosu',{done(){return paid(load(),day())}}) // B2024: the start on the map: done for today
testApi({vosu:{middle,rim,talkSpot,waitSpot,door,window:windowAt,views,spots:match.spots,get state(){return load()},get game(){return court.game},
  phase:()=>phaseNow(),force(kind,ago=0){forced=kind?{kind,start:now()-ago}:null},
  people:()=>Object.fromEntries(Object.entries(people).map(([k,q])=>[k,{where:q.where,mode:q.mode,x:q.at.x,z:q.at.z,visible:q.g.visible}])),
  get said(){return last},get lyric(){return lyricText},get music(){return bus.gain},get ball(){return ball?.visible?{x:ball.position.x,y:ball.position.y,z:ball.position.z}:null},
  start:startMatch,take:()=>court.take(),stop:()=>court.stop(),hold:ms=>court.hold(ms),talk,end,reset(){state=fresh();save()},day}})
