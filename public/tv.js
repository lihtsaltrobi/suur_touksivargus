// B1514: the "Mullijaht" crew of the made-up channel Kanal Kraan at the Tervisekassa door, Lastekodu 48 (tv-rules.js).
// Reporter Mirjam Mullikas holds her microphone to passers-by about the sparkling-water taps, the camera operator
// films her (a red REC light blinks) and the boom operator holds the sound pole over her. Within 8 m she comes over
// to you; within 4 m E gives an interview (three questions). Running past or walking off: "Miks te põgenete?!", and
// walking through the camera's picture without stopping: "Sattusid kaadrisse". Each browser draws its own crew, only
// within 150 m. A finished interview asks the server to air it: it checks your position against the crew and lets
// one identity on Tõuksi Tõde's pages once in 30 minutes (server/tv.mjs).
import {T,group,box,orb,cyl,sign,figure,pedestrian,dispose} from './art.js'
import {stepNpc} from './npc-motion.js'
import {stand} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {wardrobe} from './crowd.js'
import {show,crew,spots,reach,pace,wait,lines,interview,visitors,visitorRoute,routeAt,facing,react,canAsk,inShot,crossing,pick,shown,ending} from './tv-rules.js'
import {toast,mapMarks} from './hud.js'
import {onFrame,onPrompt,onSetup,testApi,ask,p,w,ui,net,town,outside,floor,down,seldom,afar} from './game.js'
import {releaseMouse} from './input.js'

let me=null,speed=0,lx=0,lz=0,last='',aired=null
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!ui.modal&&!down()&&!(p.dead>0)
const home=spots.reporter

// A figure on its own group, turned to a, standing on the ground.
function person(who,at,look,profile,a){
  const g=group(outside,at.x,floor(at.x,at.z),at.z,a)
  const actor=stand(figure(g,look,profile))
  folk(g,{name:who,model:actor,role:who===crew.reporter.name,lines:['Vaikust palun, me oleme eetris!','Ära vaata kaamerasse, vaata Mirjamit.']}) // B1920
  return {g,actor,j:actor.userData.joints,x:at.x,z:at.z}
}
function build(){
  const cam=spots.camera,boomAt=spots.boom
  // The reporter: a red coat, copper hair, the microphone with the show's logo cube in her right hand.
  const r=person(crew.reporter.name,home,1,{model:1,hair:3,hairColor:5,skin:1,gear:0,fit:[5,6,1,2,1,2],bag:3,jewel:1},facing(home.x,home.z,cam.x,cam.z))
  r.g.name=crew.reporter.name+' · '+show.name
  const mic=group(r.j.forearms[1],0,-.34,-.02)
  cyl(mic,0x1d1f24,0,0,-.1,.045,.24,.045).rotation.x=Math.PI/2
  orb(mic,0x2b2e35,0,0,-.25,.11,.11,.12)
  const logo=group(mic,0,0,-.15);box(logo,0xff3f8e,0,0,0,.1,.1,.08)
  for(const s of [-1,1]){const l=sign(logo,'MJ',s*.051,0,0,.08,.08,'#ff3f8e','#ffffff');l.rotation.y=s*Math.PI/2}
  const tag=sign(r.g,crew.reporter.name+' · '+show.name,0,2.2,0,2.3,.3,'#ff3f8e','#ffffff',true)
  // The camera operator: the camera on the right shoulder, a red light on top.
  const c=person('Operaator',cam,0,{model:0,hair:1,hairColor:1,skin:2,gear:3,fit:[0,2,0,1,0,6],bag:3,jewel:0},facing(cam.x,cam.z,home.x,home.z))
  const rig=group(c.j.body,.29,1.6,-.12)
  box(rig,0x2a2c31,0,0,0,.2,.24,.56);cyl(rig,0x111215,0,0,-.33,.16,.12,.16).rotation.x=Math.PI/2
  box(rig,0x2a2c31,0,.17,.05,.05,.1,.2);box(rig,0x111215,-.13,.05,.12,.06,.08,.1) // handle, viewfinder
  const side=sign(rig,show.channel.toUpperCase(),.102,-.02,0,.42,.1,'#ffffff','#ff3f8e');side.rotation.y=Math.PI/2
  const rec=new T.Mesh(new T.SphereGeometry(.03,8,6),new T.MeshBasicMaterial({color:0xff1a1a}));rec.userData.own=true;rec.position.set(0,.25,-.18);rig.add(rec)
  // The boom operator: a long pole held up over the reporter, a fluffy microphone at its end.
  const b=person('Helimees',boomAt,2,{model:0,hair:6,hairColor:0,skin:3,gear:0,fit:[4,8,2,1,4,10],bag:3,jewel:0},facing(boomAt.x,boomAt.z,home.x,home.z))
  const pole=group(b.j.body,.05,1.75,-.15);pole.rotation.x=-1.15
  cyl(pole,0x9aa0a8,0,1.4,0,.035,2.8,.035);orb(pole,0x8d8d86,0,2.85,0,.2,.34,.2)
  // Their arms stay up on the camera and the pole: they stand, so nothing else poses them.
  c.j.arms[1].rotation.set(1,0,.2);c.j.forearms[1].rotation.set(1.9,0,0);c.j.arms[0].rotation.set(1.15,0,-.35);c.j.forearms[0].rotation.set(.7,0,0)
  for(const arm of b.j.arms)arm.rotation.set(2.5,0,0);for(const f of b.j.forearms)f.rotation.set(.3,0,0)
  const k={g:[r.g,c.g,b.g],r,c,b,mic,rec,tag,bubble:null,quiet:0,mode:'idle',cool:0,askCool:0,target:null,next:0,seen:new Map(),
    nextPiece:0,scan:0,shot:{},answer:null,visitors:[],nextVisitor:0,serial:1}
  return k
}
function drop(){if(me){for(const g of me.g)dispose(g);for(const v of me.visitors)dispose(v.actor);if(me.answer)dispose(me.answer.mesh);me=null}}
function say(text){
  if(!me)return
  if(me.bubble)dispose(me.bubble)
  me.bubble=sign(me.r.g,text,0,2.62,0,Math.min(4.8,.15*text.length+.6),.34,'#ffffff','#172537',true)
  me.quiet=net.now()+3500;last=text
}

// People coming out of the office: a figure walking out to the footpath and away along it. One being asked stops
// until they have answered.
function visit(now,dt){
  const c=me
  if(now>=c.nextVisitor&&c.visitors.length<visitors.most){
    const seed=(c.serial++*7919+Math.floor(now/1000))>>>0,profile=wardrobe(seed)
    const actor=stand(pedestrian(outside,seed%4,profile,true)),path=visitorRoute(seed)
    folk(actor)
    actor.position.set(path[0].x,floor(path[0].x,path[0].z),path[0].z)
    c.visitors.push({id:'tv:'+seed,actor,path,s:0})
    c.nextVisitor=now+visitors.every+Math.random()*visitors.spread
  }
  for(const v of [...c.visitors]){
    const q=c.target?.id===v.id?c.target:null,held=q&&(q.asked?now<(q.answered||Infinity)+1200:Math.hypot(c.r.x-v.actor.position.x,c.r.z-v.actor.position.z)<3)
    if(!held&&!isDown(v.actor))v.s+=visitors.speed*dt
    const o=routeAt(v.path,v.s)
    if(!o){dispose(v.actor);c.visitors.splice(c.visitors.indexOf(v),1);continue}
    v.actor.position.set(o.x,floor(o.x,o.z),o.z)
    v.actor.rotation.y=held?facing(o.x,o.z,c.r.x,c.r.z):facing(0,0,o.dx,o.dz)
    stepNpc(v.actor,performance.now()/1000,v.s)
  }
}
// The walkers of the tiles about the crew (city.js) and those coming out; a passer-by she has not asked lately.
function walkerNear(now){
  let best=null,d0=reach.walker
  for(const list of [me.visitors,...[...town.tiles?.values?.()||[]].map(t=>t.walkers||[])])for(const q of list){
    const a=q.actor
    if(!a?.visible||isDown(a)||now-(me.seen.get(q.id)??-Infinity)<wait.walkerAgain)continue
    const d=Math.hypot(a.position.x-home.x,a.position.z-home.z)
    if(d<d0){d0=d;best=q}
  }
  return best
}
function release(now){
  if(me.target)me.seen.set(me.target.id,now)
  me.target=null;me.next=now+wait.walkerGap
}
// The reporter's errand with a passer-by: up to them, the question, their answer, back.
function walkerTurn(now){
  const c=me,q=c.target
  if(!q){
    if(now<c.next||now<c.scan)return null
    c.scan=now+500
    const n=walkerNear(now)
    if(n)c.target={id:n.id,actor:n.actor,asked:0,answered:0}
    return null
  }
  const a=q.actor,d=Math.hypot(a.position.x-c.r.x,a.position.z-c.r.z)
  if(!a.visible||!a.parent||isDown(a)||Math.hypot(a.position.x-home.x,a.position.z-home.z)>reach.tether+3){release(now);return null}
  if(!q.asked&&d<reach.mic+.4){q.asked=now;say(pick(lines.ask,q.id))}
  if(q.asked&&!q.answered&&now>q.asked+wait.ask){
    q.answered=now
    if(c.answer)dispose(c.answer.mesh)
    const text=pick(lines.answer,q.id+':'+Math.floor(now/60000))
    c.answer={mesh:sign(a,text,0,2.52,0,Math.min(4.6,.15*text.length+.6),.34,'#ffecb7','#222036',true),until:now+wait.answer}
  }
  if(q.answered&&now>q.answered+wait.answer){release(now);return null}
  // Stand a mic's length from them, on her side.
  const dx=c.r.x-a.position.x,dz=c.r.z-a.position.z,l=Math.hypot(dx,dz)||1
  return {x:a.position.x+dx/l*reach.mic,z:a.position.z+dz/l*reach.mic,look:a.position,reach:!!q.asked}
}

onFrame(344,dt=>{
  const v=dt>0?Math.hypot(p.x-lx,p.z-lz)/dt:0
  speed=v>30?0:speed*.6+v*.4;lx=p.x;lz=p.z
  const city=p.room==='city'&&!w.game,far=Math.hypot(p.x-home.x,p.z-home.z)
  if(!city||far>reach.drop){if(me)drop();return city?afar(far,reach.drop):seldom}
  if(!me){if(far>reach.build)return;me=build()}
  const c=me,r=c.r,now=net.now()
  visit(now,dt)
  // A closed interview (Esc, or a button that ended it) lets her go back to work.
  if(c.mode==='talk'&&!ui.modal){c.mode='idle';c.cool=Math.max(c.cool,now+wait.nudge)}
  const dp=Math.hypot(p.x-r.x,p.z-r.z),open=free()
  const lies=isDown(r.g) // B1920: no words, no walking until she is up
  if(lies){if(c.target)release(now);c.mode='idle';c.cool=now+wait.nudge;c.quiet=0}
  const ev=lies?null:react(c,{d:dp,speed,free:open},now)
  if(ev==='notice'){say(lines.notice);if(c.target)release(now);c.nudged=now}
  else if(ev==='fled'){say(lines.fled);toast(crew.reporter.name+': „'+lines.fled+'“')}
  // Where she goes and whom she looks at.
  let goal=home,look=spots.camera,reaching=false
  if(lies)goal={x:r.x,z:r.z}
  else if(c.mode==='talk'){goal={x:r.x,z:r.z};look=p;reaching=true}
  else if(c.mode==='chase'){
    const dx=r.x-p.x,dz=r.z-p.z,l=Math.hypot(dx,dz)||1
    goal=dp>reach.approach?{x:p.x+dx/l*reach.approach,z:p.z+dz/l*reach.approach}:{x:r.x,z:r.z};look=p;reaching=dp<reach.prompt
    if(now>c.nudged+wait.nudge&&dp<reach.prompt+2){c.nudged=now;say(lines.nudge)}
  }else{
    const turn=walkerTurn(now)
    if(turn){goal=turn;look=turn.look;reaching=turn.reach}
    else if(far<25&&now>c.nextPiece&&now>c.quiet){c.nextPiece=now+wait.piece;say(pick(lines.piece,Math.floor(now/wait.piece)))}
  }
  // Never far from the door: the camera and the cable stay where they are.
  const hx=goal.x-home.x,hz=goal.z-home.z,hl=Math.hypot(hx,hz)
  if(hl>reach.tether){goal={x:home.x+hx/hl*reach.tether,z:home.z+hz/hl*reach.tether}}
  const gx=goal.x-r.x,gz=goal.z-r.z,gl=Math.hypot(gx,gz),stepLen=Math.min(gl,pace.reporter*dt)
  if(gl>.05){r.x+=gx/gl*stepLen;r.z+=gz/gl*stepLen}
  r.g.rotation.y=gl>.3?facing(r.x,r.z,goal.x,goal.z):facing(r.x,r.z,look.x,look.z)
  r.g.position.set(r.x,floor(r.x,r.z),r.z)
  const clock=performance.now()/1000
  stepNpc({position:r.g.position,userData:r.actor.userData},clock)
  // The microphone: at her chin while she talks to the camera, held out to whoever answers.
  r.j.arms[1].rotation.set(reaching?1.3:.95,0,.12);r.j.forearms[1].rotation.set(reaching?.35:1.05,0,0)
  // The camera follows her; the boom operator turns with it.
  for(const o of [c.c,c.b]){o.g.rotation.y=facing(o.x,o.z,r.x,r.z);o.g.position.y=floor(o.x,o.z)}
  c.rec.visible=Math.floor(now/500)%2===0
  if(c.bubble&&now>c.quiet){dispose(c.bubble);c.bubble=null}
  if(c.answer&&now>c.answer.until){dispose(c.answer.mesh);c.answer=null}
  // Through the picture on foot without stopping.
  const inside=open&&c.mode!=='talk'&&inShot({x:c.c.x,z:c.c.z},{x:r.x,z:r.z},p.x,p.z)
  if(crossing(c.shot,inside,speed,now)){last=lines.shot;toast(lines.shot)}
})

// The interview: three questions in the game's choice panel, then the air time.
const title=()=>crew.reporter.name+' · „'+show.name+'“ · '+show.channel
function step(id,reply){
  if(!me)return
  if(id==='end'){
    last=ending(reply)
    ui.choose(title(),last,[['Aitäh!',finish]])
    return
  }
  const q=interview[id]
  last=shown(q.ask,reply)
  ui.choose(title(),last,q.answers.map(a=>[a.label,()=>step(a.next,a.reply)]))
}
function start(){
  if(!me)return
  releaseMouse()
  me.mode='talk';if(me.target)release(net.now())
  if(me.bubble){dispose(me.bubble);me.bubble=null}
  step(interview.start,null)
}
function finish(){
  if(!me)return
  const now=net.now()
  me.mode='idle';me.cool=me.askCool=now+wait.after
  say(lines.thanks);toast(lines.end)
  if(net.online)net.send({tv:{aired:true}})
}
onSetup(()=>{net.onTv=m=>{aired=m;if(m.aired)toast(lines.end+' · Tõuksi Tõde kirjutab sinust')}})
// Close to her, on foot: the E prompt (the shoplifter's 164.5 and the shop doors' 165 are elsewhere in town).
onPrompt(164.6,()=>{
  if(!me||!free()||me.mode==='talk'||isDown(me.r.g))return false
  if(canAsk(Math.hypot(me.r.x-p.x,me.r.z-p.z),true,net.now(),me.askCool))return ask('E',crew.reporter.name+' · '+lines.prompt,start)
  return false
})
mapMarks.push({x:home.x,z:home.z,color:0xff3f8e,icon:'📺',label:'„'+show.name+'“ · '+show.channel+' · Tervisekassa ees'})

testApi({tv:{spots,
  get state(){return me&&{mode:me.mode,x:me.r.x,z:me.r.z,target:me.target?.id??null,asked:!!me.target?.asked,answer:!!me.answer,visitors:me.visitors.length,cool:me.cool,rec:me.rec.visible,
    camera:{x:me.c.x,z:me.c.z,a:me.c.g.rotation.y},reporterA:me.r.g.rotation.y}},
  said:()=>last,get aired(){return aired},interview:start,reset(){if(me){me.cool=me.askCool=0;me.mode='idle'}},
  // For the check: forget whom she asked, and how far the nearest passer-by is now.
  walker(){
    if(!me)return null
    me.seen.clear();me.next=me.scan=0
    let d0=Infinity
    for(const list of [me.visitors,...[...town.tiles.values()].map(t=>t.walkers)])for(const q of list)if(q.actor.visible)d0=Math.min(d0,Math.hypot(q.actor.position.x-home.x,q.actor.position.z-home.z))
    return d0
  }}})
