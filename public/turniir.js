// B2034: the tournament before the Viru Gate in play. The show comes from the shared clock (turniir-rules.js sample()), a bout
// from the server (net.onTurniir); both end in the same few words for a figure (what it does and since when), which
// turniir-pose.js turns into arms, so a stroke looks the same whoever makes it. The two knights, the herald and those who
// watch are there only while the player is near. E by the herald borrows a sword and a shield: a click or F strikes, the
// right button or Z holds the shield up, X gives up; R2 and L2 on a controller, two buttons on a phone.
import './turniir-art.js'
import {group,sign,dispose} from './art.js'
import {armed,gates,rope,ropeSolid} from './turniir-art.js'
import {person,drop,say,live} from './vargamae-people.js'
import {poseNpc,stepNpc} from './npc-motion.js'
import {fence} from './turniir-pose.js'
import {headingOf,headingTo} from './facing.js'
import {isDown} from './folk.js'
import {setExtras} from './props-rules.js'
import {track} from './job-registry.js'
import {quits} from './pad-extras.js'
import {releaseMouse} from './pointer.js'
import {toast,mapMarks} from './hud.js'
import {earned} from './earn.js'
import {citySpan,clockText} from './clock.js'
import * as sound from './sound.js'
import * as R from './turniir-rules.js'
import {G,onSetup,onFrame,onKey,onPrompt,testApi,ask,p,w,net,ui,town,touch,outside,floor,down,distance,afar,seldom} from './game.js'

const {M,knights}=R,eye=R.world(R.herald.u,R.herald.v)
mapMarks.push({x:eye.x,z:eye.z,color:R.knights[0].color,icon:'!',label:'Mõõgaturniir'})
let bout=null,wait=null,made=null,held=null,asked=-1e9,heard=0,showT=null,idle=0,linked=true
const now=()=>net.now(),me=()=>bout?bout.f.findIndex(f=>f.id===net.id):-1
const mine=()=>me()>=0&&!bout.over
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!p.carry&&!p.swimming&&!down()&&!G.boat&&!G.heli
const showNow=()=>held||R.showAt(now(),net.epoch)
const send=o=>net.send({pos:p,turniir:o})

// ---- The player's own sword. What it does shows at once; the server's word on it follows.
const own={cut:null,last:-1e9,up:false,aim:false,spent:false,n:0}
const foeOf=i=>bout.f[1-i]
function placeOf(f){
  if(f.knight!==undefined)return made?.people[knights[f.knight].id]?.g.position||{x:f.x,z:f.z}
  return f.id===net.id?p:net.players.find(q=>q.id===f.id)
}
function cut(){
  const i=me(),t=now(),f=bout?.f[i]
  if(i<0||ui.modal||bout.over||t<bout.start||f.act?.k==='reel'&&t<f.act.t+M.reel)return
  const quick=t<f.counter
  if(t-own.last<M.cooldown&&!quick)return
  // Turned to the other one, as long as that is where the player is looking about.
  const foe=placeOf(foeOf(i))
  if(foe){
    const to=headingTo(p,foe),off=Math.atan2(Math.sin(to-p.a),Math.cos(to-p.a)),d=distance(foe)
    if(Math.abs(off)<1.2&&d<4)p.a+=off
    if(d>1.55&&d<3.2&&!G.push)G.push={angle:p.a,at:t,duration:.32,distance:Math.min(M.step,d-1.5),used:0}
  }
  own.last=t;own.cut={k:'cut',t,side:own.n++%2,quick};own.up=false
  send({cut:1})
}
const hold={cut,aim(on){own.aim=!!on}}
function shieldArm(){
  const i=me(),want=!ui.modal&&(own.aim||G.keys.has('KeyZ')),f=bout.f[i],cutting=own.cut&&now()-own.cut.t<M.windup
  if(!want){own.spent=false;if(own.up){own.up=false;send({guard:0})}return}
  if(own.up&&f.tired&&!f.guard){own.up=false;own.spent=true}
  if(!own.up&&!own.spent&&!cutting&&now()>=bout.start&&!(f.act?.k==='reel'&&now()<f.act.t+M.reel)){own.up=true;own.since=now();send({guard:1})}
}
function enter(){
  const i=me(),at=R.world(R.marks[i].u,R.marks[i].v)
  Object.assign(own,{cut:null,last:-1e9,up:false,aim:false,spent:false,n:0})
  w.fists=true;G.aimHeld=G.fireHeld=false;G.push=null;G.vy=0
  Object.assign(p,{x:at.x,z:at.z,a:R.facing(R.marks[i],R.marks[1-i]),y:floor(at.x,at.z)+.09});net.update()
  toast(touch.on?'Mõõk ja kilp käes · Löö lööb, Tõrju tõstab kilbi':'Mõõk ja kilp käes · klõps või F lööb · parem klõps või Z tõrjub')
}
function receive(o){
  if(o.error)return toast(R.errors[o.error]||'Praegu ei saa')
  if(o.won){if(o.paid){earned(o.paid,R.reason);sound.ping()}return toast(o.paid?'Turniir võidetud! +€'+o.paid:'Turniir võidetud! Selle tunni auhinnaraha on otsas, au jääb')}
  if(!('bout' in o))return
  const was=bout;bout=o.bout;wait=o.wait
  if(!bout){heard=0;return}
  if(bout.n!==was?.n){heard=bout.last?.n||0;if(me()>=0&&!bout.over)enter()}
  if(bout.last&&bout.last.n!==heard){heard=bout.last.n;if(now()-bout.last.t<1500)event(bout.last.r,1-bout.last.by,bout.last.by)}
  if(bout.over&&!was?.over)ending()
}
function event(r,on,by){
  const at=placeOf(bout.f[on]);if(!at)return
  effect(r,at)
  const m=me()
  if(r==='hit'&&on===m){const from=placeOf(bout.f[by]);if(from&&!G.push)G.push={angle:headingTo(from,p),at:now(),duration:.25,distance:M.push,used:0}}
  if(r==='parry'&&on===m)toast(touch.on?'TÕRJE! · löö kohe vastu':'TÕRJE! · klõps kohe: vastulöök loeb topelt')
  if(r==='hit'&&!bout.over&&made?.people.heerold)say(made.people.heerold,bout.f[0].name+' '+bout.f[0].life+' : '+bout.f[1].life+' '+bout.f[1].name,2.4)
}
function ending(){
  const m=me(),h=made?.people.heerold,win=bout.f[bout.win]
  if(h)say(h,!win?'Viik! Kohtunik sõi samal ajal saiakest.':bout.why==='left'?win.name+' võitis. Vastasel läks piim keema.':win.name+' võitis! Kaotajale supp ja kott jääd.',5)
  if(m>=0&&bout.win===1-m)toast(bout.why==='left'?'Loobusid · mõõk läks tagasi':'Kaotasid · keegi ei surnud, mõõk läks tagasi. Proovi uuesti!')
  if(m>=0&&bout.win===-1)toast('Viik · keegi ei põlvita')
}

// ---- What is seen and heard of a stroke, the same for a show and a bout.
const words={hit:['TABAS!','#ff5a4d','#fff4d6'],parry:['TÕRJE!','#ffd21f','#1a1a2a'],block:['KILP','#dfe6ee','#1d2430'],miss:['mööda','#ffffff','#52606e']},pops=[]
function effect(r,at){
  const d=distance(at),[text,ink,ground]=words[r],y=floor(at.x,at.z)
  if(d<R.near.hear){if(r==='hit')sound.thud(9*(1-d/R.near.hear));if(r!=='miss')sound.clang(r==='hit'?d+9:d,{x:at.x,y:y+1.3,z:at.z})}
  if(d>60)return
  const g=group(outside,at.x,y+2.3,at.z),s=sign(g,text,0,0,0,r==='block'||r==='miss'?.8:1.15,.34,ground,ink,true);s.renderOrder=10
  pops.push({g,born:G.elapsed});if(pops.length>4)dispose(pops.shift().g)
}

// ---- The people, one a frame.
const cast=[...knights.map(k=>({id:k.id,...k.home})),R.herald,...R.watchers.map((q,i)=>({id:'turniirivaataja'+i,...q,watch:i}))]
function build(){
  const q=cast.find(q=>!made.people[q.id]&&(q.watch===undefined||R.awake(G.minutes)))
  if(!q)return
  const at=R.world(q.u,q.v),o=person(q.id,{...at,a:headingTo(at,R.ring)},{role:q.watch===undefined,...q.id===R.herald.id&&{talk:false},...q.watch===undefined&&q.id!==R.herald.id&&{lines:['Mina räägin ainult mõõgaga.','Kiiver on kinni, ma ei kuule.','Küsi heeroldilt.']}})
  made.people[q.id]=Object.assign(o,{home:at,watch:q.watch})
}
function open(){
  made={people:{},gears:new Map(),bars:null,shut:false};send({look:1})
}
function close(){
  for(const o of Object.values(made.people))drop(o)
  for(const e of made.gears.values()){dispose(e.sword);dispose(e.shield)}
  for(const q of pops.splice(0))dispose(q.g)
  if(made.bars)dispose(made.bars);setExtras('turniir',[]);made=null;showT=null
}
// The rope across both openings while somebody fights. Whoever is caught inside may walk out.
function shut(on){
  if(on===made.shut)return
  made.shut=on
  if(made.bars){dispose(made.bars);made.bars=null}
  if(!on)return setExtras('turniir',[])
  const base=floor(R.ring.x,R.ring.z);made.bars=group(outside,R.ring.x,base,R.ring.z,R.ring.a)
  const list=gates.map(line=>{const m=R.world((line[0][0]+line[1][0])/2,0),y=floor(m.x,m.z)-base;rope(made.bars,line,y);return ropeSolid(line,base+y)})
  setExtras('turniir',me()>=0||!R.inRing(p.x,p.z,.2)?list:[])
}
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),q={},view={}
// What fighter i of the bout is doing, for turniir-pose.js.
function acting(f,i,out){
  const t=now(),a=f.act;out.act='';out.age=0;out.guard=0;out.bow=0;out.left=null;out.side=0;out.quick=false;out.stopped=0
  if(bout.over){
    const e=(t-bout.over)/1000-.3
    if(e>0&&bout.why!=='left'){if(bout.win>=0){out.act=bout.win===i?'win':'kneel';out.age=e;out.left=Math.max(0,M.after/1000-e-.5)}else out.bow=Math.sin(Math.min(1,e/2.2)*Math.PI)}
    return out
  }
  if(t<bout.start){const e=(t-bout.start+M.count)/1000;out.bow=e>.8&&e<2.6?Math.sin((e-.8)/1.8*Math.PI):0;return out}
  let cutAct=a?.k==='cut'?a:null
  if(f.id===net.id&&own.cut&&t-own.cut.t<M.show&&!(a&&a.k!=='cut'&&a.t>own.cut.t))cutAct=own.cut
  const act=cutAct||a
  if(act){
    const e=Math.max(0,(t-act.t)/1000),long=act.k==='cut'?M.show/1000:act.k==='reel'?M.reel/1000:.6
    if(e<long){out.act=act.k;out.age=e;out.side=act.side||0;out.quick=!!act.quick;out.stopped=act.k==='cut'&&bout.last?.by===i&&bout.last.t>=act.t?R.strokeOf[bout.last.r]||0:0}
  }
  const up=f.id===net.id?own.up&&own.since:f.guard
  if(up)out.guard=Math.min(1,Math.max(0,t-up)/140)
  return out
}
const gear={sword:null,shield:null}
function knight(k,dt,show){
  const o=made.people[knights[k].id];if(!o||isDown(o.g))return
  if(o.bubble){if(G.elapsed>o.until){dispose(o.bubble);o.bubble=null;o.text=''}}
  const i=bout?bout.f.findIndex(f=>f.knight===k):-1,g=o.g.position,t=G.elapsed
  let to=o.home,see=null,speed=1.5
  if(show){R.sample(show.id,show.t,k,q);to=R.world(q.u,q.v);speed=Infinity;const u=R.sample(show.id,show.t,1-k,view);if(Math.abs(q.u)<3.4)see=R.world(u.u,u.v)}
  else if(i>=0){to=bout.f[i];speed=bout.over?0:3;see=placeOf(foeOf(i));acting(bout.f[i],i,q)}
  else{q.act='';q.guard=q.bow=q.age=0;q.left=null}
  if(o.fresh===undefined){o.fresh=false;if(show||i>=0){g.x=to.x;g.z=to.z}}
  const dx=to.x-g.x,dz=to.z-g.z,d=Math.hypot(dx,dz),far=speed===Infinity?1:d>5&&i>=0?1:d>.02?Math.min(1,speed*dt/d):0
  g.x+=dx*far;g.z+=dz*far;g.y=floor(g.x,g.z)
  const pace=dt>0?Math.min(4,d*far/dt):0;o.pace=(o.pace||0)+(pace-(o.pace||0))*Math.min(1,dt*9)
  const want=see?headingTo(g,see):d*far>.004?headingOf(dx,dz):o.pace>.3?o.a:headingTo(g,R.ring)
  o.a+=turn(o.a,want)*Math.min(1,dt*(see?9:5));o.g.rotation.y=o.a
  const walks=o.pace>.35
  if(walks){o.gait??={position:g,userData:o.body.userData};stepNpc(o.gait,t,k*3)} // a step left out for a frame still has its arms
  else{poseNpc(o.j,0,0,t+k*2);if(o.gait?.userData.gait)Object.assign(o.gait.userData.gait,{x:g.x,z:g.z,time:t,speed:0})}
  gear.sword=o.own.sword;gear.shield=o.own.shield
  fence(o.j,gear,q,t+k,{still:!walks})
  o.body.userData.eyes?.blink(t,false)
}
const plan={to:null,see:null,speed:1.2,pose:'',talk:false,bow:0}
function others(dt,show){
  const on=!!show||!!bout,cheers=G.elapsed-(made.cheer??-9)<1.6
  for(const c of cast){
    const o=made.people[c.id];if(!o||c.id===knights[0].id||c.id===knights[1].id)continue
    if(c.watch!==undefined&&!R.awake(G.minutes)&&distance(o.g.position)>25){drop(o);delete made.people[c.id];continue}
    if(isDown(o.g))continue
    const g=o.g.position;plan.to=Math.hypot(g.x-o.home.x,g.z-o.home.z)>.3?o.home:null
    plan.see=!on&&distance(g)<8?p:R.ring;plan.talk=c.watch===undefined&&!!o.bubble||cheers
    plan.pose=c.watch===undefined?o.bubble?'point':'hips':cheers&&c.watch%2===0?'fist':['fold','hips','','fold'][c.watch]
    live(o,dt,plan)
  }
}
// The herald's words between the fights, one now and then to who stands near.
const calls=['Kes julgeb? Mõõk on laenuks, au jääb endale!','Võitjale €'+R.prize+', kaotajale kogemus!','Kilp ette, telefon taskusse!','Rüütel otsib vastast. Hambaarst on teisel pool tänavat.']
function herald(show,dt){
  const o=made.people.heerold;if(!o||isDown(o.g))return
  if(show){const l=R.lineAt(show.id,show.t);if(l&&o.text!==l.text)say(o,l.text,3.4);return}
  if(bout){const left=Math.ceil((bout.start-now())/1000),s=left>2?bout.f[0].name+' ja '+bout.f[1].name+'! Kummardus!':left>0?left+'...':left>-1?'Mõõgad välja!':'';if(s&&o.text!==s)say(o,s,2);return}
  if((idle-=dt)>0||distance(o.g.position)>18||o.bubble)return
  idle=22
  const next=(R.nextShow(now(),net.epoch).start-now())/1000
  say(o,wait?wait.name+' ootab vastast! Kes julgeb?':next<100?'Rüütlid võitlevad varsti! Jää vaatama!':calls[Math.floor(R.luck(Math.floor(now()/22e3),3)*calls.length)],4.5)
}
// Swords and shields in the players' hands.
function hands(){
  if(!made)return
  for(const [id,e] of made.gears){
    const o=G.actors.get(id===net.id?'me':id),stay=bout?.f.some(f=>f.id===id)&&o?.body===e.body
    if(!stay){dispose(e.sword);dispose(e.shield);made.gears.delete(id)}
  }
  if(!bout)return
  bout.f.forEach((f,i)=>{
    if(f.knight!==undefined)return
    const o=G.actors.get(f.id===net.id?'me':f.id),player=f.id===net.id?p:net.players.find(u=>u.id===f.id)
    if(!o?.body?.userData.joints?.forearms||o.pose||!player)return
    let e=made.gears.get(f.id);if(!e)made.gears.set(f.id,e=armed(o.body))
    fence(o.body.userData.joints,e,acting(f,i,q),G.elapsed,{still:!player.moving&&!player.jump,own:true})
  })
}
onSetup(()=>{net.onTurniir=receive})
onFrame(493.8,dt=>{
  const d=p.room==='city'&&!w.game?distance(R.ring):Infinity
  if(d>R.near.drop){G.fence=null;if(made){close();bout=wait=null}return afar(d,R.near.drop)}
  if(!made){if(d>R.near.build||!town.current(R.ring.x,R.ring.z)?.built)return;open()}
  // A server that began anew knows nothing of the bout this page still has.
  if(net.online!==linked||bout&&now()>bout.start+M.length+M.after+4000){linked=net.online;bout=wait=null;if(linked)send({look:1})}
  build()
  // A bout's place is the player's own: a show waits for nobody, but is never begun over one (server/turniir.mjs).
  const show=bout?null:showNow(),m=mine()
  G.fence=m?hold:null
  if(m)shieldArm()
  shut(!!bout&&!bout.over||!!show&&show.t>4&&show.t<R.plan(show.id).over)
  knight(0,dt,show);knight(1,dt,show);others(dt,show);herald(show,dt)
  if(show){
    if(showT!==null&&showT.id===show.id&&show.t>showT.t&&show.t-showT.t<1)for(const b of R.landed(show.id,showT.t,show.t)){
      const o=made.people[knights[1-b.i].id];if(o)effect(b.r,o.g.position);if(b.r==='hit')made.cheer=G.elapsed
    }
    showT={id:show.id,t:show.t}
  }else{showT=null;if(bout?.last?.r==='hit'&&now()-bout.last.t<200)made.cheer=G.elapsed}
  for(let i=pops.length;i--;){const o=pops[i],age=G.elapsed-o.born;o.g.position.y+=dt*.35;if(age>1){dispose(o.g);pops.splice(i,1)}}
})
onFrame(477.4,()=>{if(!made||!bout&&!made.gears.size)return seldom;hands()})

// ---- Keys, the herald's offer, the line above.
const kept=new Set(['KeyK','KeyQ','KeyR','Quote',...Array.from({length:10},(_,i)=>'Digit'+i)])
onKey(50.52,e=>{
  if(!G.fence||w.game||ui.modal)return
  if(e.code==='KeyX'){send({leave:1});return true}
  if(e.code==='KeyF'){if(!e.repeat)cut();return true}
  if(e.code==='KeyZ'||kept.has(e.code))return true // the shield is read in each frame; fists, guns and grenades wait
})
quits(()=>G.fence&&!w.game?'Turniir':'')
const join=kind=>{if(!net.online)return toast('Levi pole');send({join:kind});if(kind==='player'&&!wait)toast('Ootad vastast · heerold hüüab su nime')}
function talk(){
  releaseMouse()
  const show=showNow(),next=R.nextShow(now(),net.epoch),left=(next.start-now())/1000,who={who:made.people.heerold?.g},title=R.herald.name
  if(show||bout)return ui.choose(title,bout?'„Plats on kinni. Vaata ja õpi, järgmine oled sina.“':'„Praegu võitlevad rüütlid. Tule pärast nende suppi.“',[['Jään vaatama',()=>{}]],who)
  if(wait?.id===net.id)return ui.choose(title,'„Hüüan su nime, aga vastased uurivad kõik äkki oma telefoni.“',[['Ootan edasi',()=>{}],['Loobun ootamisest',()=>send({leave:1})]],who)
  const soon=left*1000<M.length+M.count+M.after+1000
  if(soon)return ui.choose(title,'„Rüütlite võitlus algab '+citySpan(left)+' pärast. Pärast seda saad ise mõõga.“',[['Ootan',()=>{}]],who)
  ui.choose(title,'„Mõõk ja kilp on laenuks. Viis tabamust ja vastane on põlvili, keegi ei sure. Võitja saab €'+R.prize+'. Rüütlid ise võitlevad kell '+R.hours.map(h=>clockText(h*60)).join(', ')+'.“',
    [['Võitlen rüütliga',()=>join('knight')],[wait?'Võitlen: '+wait.name:'Võitlen teise mängijaga',()=>join('player')],['Teine kord',()=>{}]],who)
}
onPrompt(-.9,()=>me()>=0) // nobody is talked to, nor robbed, in a bout and while its end is told
onPrompt(78.24,()=>{
  const o=made?.people.heerold
  if(!o||mine()||!free()||isDown(o.g)||distance(o.g.position)>3)return false
  return ask('E','Räägi · '+R.herald.name,talk)
})
function status(){
  const i=me(),f=bout.f[i],o=foeOf(i),left=bout.start-now()
  if(left>0)return 'Turniir · '+o.name+' · valmis… '+Math.ceil(left/1000)
  const keys=touch.on?'':now()<f.counter?' · VASTULÖÖK!':own.spent?' · käsi väsis':now()<bout.start+15e3?' · F lööb · Z tõrjub':' · X loobub'
  return 'Turniir · sina '+R.dots(f.life)+' : '+R.dots(o.life)+' '+o.name+' · '+Math.max(0,Math.ceil((bout.start+M.length-now())/1000))+' s'+keys
}
onFrame(304.2,()=>{
  if(!made||w.game)return seldom
  if(mine()){G.objective=status();return}
  if(G.objective||distance(R.ring)>16)return
  if(bout)G.objective='Turniir · '+bout.f[0].name+' '+R.dots(bout.f[0].life)+' : '+R.dots(bout.f[1].life)+' '+bout.f[1].name
  else if(wait?.id===net.id)G.objective='Turniir · ootad vastast '+Math.max(0,Math.ceil((wait.until-now())/1000))+' s'
  else{const s=showNow();if(s?.t>0){let q=[0,0];for(const b of R.plan(s.id).beats)if(b.t<=s.t)q=b.score;G.objective='Turniir · '+knights[0].name+' '+q[0]+' : '+q[1]+' '+knights[1].name}}
})
track('turniir',{step(){return mine()?{i:1,at:null,text:status()}:{i:0,at:{...eye,label:'Viru väravad'},text:''}},stop(){if(mine())send({leave:1})}})
testApi({turniir:{R,own,talk,join,cut,effect,get bout(){return bout},get wait(){return wait},get made(){return made},show:showNow,hands:id=>made?.gears.get(id),
  // Second t of show id, held there for a picture; hold(null) lets the clock go.
  hold(t,id=held?.id??1){held=t==null?null:{id,t}},say:text=>made?.people.heerold&&say(made.people.heerold,text)}})
