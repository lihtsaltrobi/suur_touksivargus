// B1494: the Põlva–Võru gang war (gang-rules.js). In Southeast Estonia a clash now and then stands on a road
// 25–35 m from you: three lads a side in their colours, shouting a silly reason in turn, then going at each other
// with fists and feet until one side lies on the ground (B1829), or, by the meeting's seed, parting after some shouting or
// shoving, or leaving together (B1833). E within 4 m lets you back a side, make peace or walk on; an estate (Volask V70) driving past starts
// a row about the car. Local to each browser like the shady types; never in peaceful mode or a room.
import {T,group,sign,figure,dispose} from './art.js'
import {stand} from './bystanders.js' // B1528
import {folk} from './folk.js'
import {awayFrom} from './falls.js'
import {inSoutheast,every,last,reach,sides,reasonOf,carRow,answers,outcome,fight,size,lineup,brawl,won,up,seedOf,dice,moodOf,peaceChance,lasts,ends,copsAt,lastWords,shoves,depart,talked} from './gang-rules.js'
import {fightPose} from './fists.js'
import {tumble,stance} from './physics.js'
import {stepNpc} from './npc-motion.js'
import {headingOf} from './facing.js'
import {nearest,along} from './canvass-rules.js'
import {damage} from './wounds.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,stats,ui,net,town,outside,floor,down} from './game.js'
import {releaseMouse} from './input.js'
import {earn} from './earn.js'

let clash=null,nextAt=0,line=''
const calm=()=>p.room==='city'&&!w.game&&!p.chill&&!(p.dead>0)
// The middle of a road 25–35 m away, or null while the tile has no road.
function spot(seed){
  let best=null
  // The seed stays for the whole time window (B1833): no road that way, then another way round.
  for(let i=0;i<6&&!best;i++){
    const a=seed%628/100+i*Math.PI/3,r=25+seed%10,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r
    for(const way of town.current(x,z)?.ways||[]){
      if(way.line.length<2)continue
      const n=nearest(way.line,x,z)
      if(n.d<35&&(!best||n.d<best.n.d))best={way,n}
    }
  }
  return best&&along(best.way.line,best.n.s)
}
function lad(g,q,seed){
  const {side,i}=q,k=seed+i*7+(side==='voru'?3:0),o=group(g,q.x,0,q.z)
  // A jacket in the side's colour (appearance.js shades: 8 green for Põlva, 3 navy for Võru) over dark trousers.
  const actor=stand(figure(o,k%4,{model:0,hair:k%8,hairColor:k%10,skin:k%4,gear:k%3===0?1:0,fit:[6,side==='polva'?8:3,1,2,0,2],bag:0,jewel:0}),true)
  o.rotation.y=q.a
  o.userData={q,phase:k,actor,fall:null}
  // B1920: out of the fight, down the way the blow sent him; the rest take it for the first punch.
  folk(o,{name:sides[side].name+' '+(i+1),model:actor,lines:['Ära sega vahele!','See on meie asi.'],lies:()=>!up(q),hit(kind,from){
    q.hp=0;q.down=G.elapsed;q.act=null;const u=o.userData;u.rise=null
    const way=awayFrom(from,o.getWorldPosition(new T.Vector3())),yaw=o.rotation.y+(o.parent?.rotation.y||0)
    u.fall=tumble(net.now(),true,{shot:kind==='shot',was:stance(actor),turn:yaw-way});sound.thud(3)
    if(clash&&!clash.winner)brawlNow(clash)
  }})
  return o
}
function build(seed,mood=moodOf(seed)){
  const q=spot(seed)
  if(!q)return null
  const g=group(outside,q.x,floor(q.x,q.z),q.z);g.name='Gängisõda';g.rotation.y=q.a
  const lads=lineup().map(q=>lad(g,q,seed))
  const tags=['polva','voru'].map(side=>sign(g,sides[side].name,(side==='polva'?-1:1)*2,2.5,0,1.8,.3,'#'+sides[side].jacket.toString(16).padStart(6,'0'),'#ffffff',true))
  return {g,lads,tags,mood,back:'',answered:false,words:null,ended:0,cops:0,look:0,x:q.x,z:q.z,seed,reason:reasonOf(seed>>>3),until:net.now()+last*1000,bubble:null,turn:0,born:G.elapsed,since:0,talked:false,car:false,winner:'',over:0}
}
function drop(){if(clash){dispose(clash.g);clash=null}}
function say(side,text){
  if(clash.bubble)dispose(clash.bubble)
  clash.bubble=sign(clash.g,text,(side==='polva'?-1:side==='voru'?1:0)*1.8,3.05,0,Math.min(5,.15*text.length+.6),.34,'#ffffff','#172537',true)
}
function talk(){
  if(!clash||clash.talked||clash.winner)return
  clash.talked=true
  releaseMouse()
  ui.choose('Gängisõda · '+sides.polva.name+' vs '+sides.voru.name,'„'+clash.reason+'“ '+(!clash.since||clash.mood==='shout'||clash.mood==='friends'?'Praegu veel ainult karjutakse.':clash.mood==='shove'?'Juba tõugeldakse.':'Rusikad juba käivad.'),answers.map(([label,id])=>[label,()=>settle(id)]))
}
function settle(id){
  if(!clash||clash.winner||clash.answered)return
  const c=clash
  c.answered=true
  // B1833: a side you back is worth a fight whatever the mood was, and it wins; paid when it has won.
  if(sides[id]){
    c.back=id;brawlNow(c);line=sides[id].name+': „Näe, abi tull! Nüüd läts lahti!“';say(id,'„Näe, abi tull! Nüüd läts lahti!“')
    return toast('🥊 '+line)
  }
  const r=outcome(id,dice(c.seed,3),peaceChance(c.mood))
  pay(r)
  if(r.winner)finish(c,'peace','friends')
  else if(id==='peace')brawlNow(c)
}
function pay(r){
  line=r.text
  if(r.money){earn(stats,r.money,'gang');sound.ping()}
  if(r.health)damage(r.health,null,'Fists')
  toast(r.text);net.update()
}
function brawlNow(c){
  if(c.mood!=='fight')for(const o of c.lads){const q=o.userData.q;q.act=null;q.due=0}
  c.mood='fight';c.since||=G.elapsed;c.until=net.now()+(last+30)*1000
}
// No fight, or no more of it (B1833). how: 'calm', 'peace' or 'police' (gang-rules.js depart); the last words by kind.
function finish(c,how,kind){
  c.winner=how;c.ended=G.elapsed;c.over=net.now()+(how==='police'?9000:16000);c.until=c.over
  for(const o of c.lads)o.userData.q.act=null
  c.words=lastWords(kind,c.seed);say('polva',c.words[0]);line=c.words.join(' ')
}
// The police within sight: an officer on foot, a patrol car of the traffic, or you in one.
function police(c){
  const near=q=>Math.hypot(q.x-c.x,q.z-c.z)<copsAt
  return p.ride&&p.patrol&&near(p)||G.officers.some(o=>near(o.position))||[...town.tiles.values()].some(t=>t.cars.some(q=>q.police&&q.actor.parent&&near(q.actor.position)))
}
onFrame(324,dt=>{
  if(p.room!=='city'||w.game){if(clash)clash.g.visible=false;return}
  const now=net.now()
  if(clash&&(Math.hypot(clash.x-p.x,clash.z-p.z)>120||now>clash.until+8000||clash.over&&now>clash.over))drop()
  if(!clash){
    if(!calm()||!inSoutheast(p.x,p.z))return
    if(!nextAt)nextAt=now+every*300
    if(now<nextAt)return
    clash=build(seedOf(now))
    nextAt=now+every*1000*(clash?1:.05)
    if(!clash)return
    toast('🥊 '+sides.polva.name+' ja '+sides.voru.name+' on jälle kokku saanud')
  }
  const c=clash;c.g.visible=true
  c.g.position.y=floor(c.x,c.z) // B1914: the ground may come in later than they do
  // Shouting in turn every 3 s; driving past in the estate gives them a new reason.
  const t=Math.floor(now/3000)
  if(!c.car&&!c.ended&&p.ride==='Estate'&&Math.hypot(c.x-p.x,c.z-p.z)<25){c.car=true;c.reason=carRow[1];say('voru',carRow[0]);toast('🚗 Võrukad: '+carRow[0]+' · Põlvakad: '+carRow[1]);c.turn=t}
  else if(t!==c.turn&&!c.winner){c.turn=t;say(t%2?'polva':'voru',t%3===0?(t%2?sides.polva.shout:sides.voru.shout):c.reason)}
  // B1829: shouting at each other first, then the fight, then the winners' joy and the losers' flight.
  const fists=!c.winner,asked=!!ui.modal&&c.talked&&!c.answered,lads=c.lads.map(o=>o.userData.q),at=G.elapsed
  if(!c.since&&(Math.hypot(c.x-p.x,c.z-p.z)<fight.near||at-c.born>fight.patience))c.since=at
  if(fists&&c.since&&(c.mood==='fight'||c.mood==='shove')){
    for(const e of c.mood==='shove'?shoves(lads,at,dt):brawl(lads,at,dt,Math.random,asked||c.back)){
      const d=Math.hypot(c.x-p.x,c.z-p.z)
      if(d<25)sound.thud((e.kind==='down'?4:e.kind==='hit'?2:1)*(1-d/25))
    }
    const w=won(lads)
    if(w){
      c.winner=w;c.over=now+7000;say(w,sides[w].shout+' '+sides[w].shout);line=sides[w].name+' jäid peale'
      if(w===c.back&&Math.hypot(c.x-p.x,c.z-p.z)<copsAt&&!down())pay(outcome(w))
    }
  }
  // B1833: the moods without a fight end by themselves, not while you are being asked; the police end any.
  if(!c.winner&&!asked){
    if(at>=c.look){c.look=at+.5;c.cops=police(c)}
    if(c.cops)finish(c,'police','police')
    else if(c.since&&c.mood!=='fight'&&at-c.since>lasts[c.mood])finish(c,ends[c.mood],c.mood)
  }else if(asked&&c.since&&c.mood!=='fight')c.since+=dt
  if(c.ended){
    depart(lads,c.winner,at-c.ended,dt)
    if(c.words&&at-c.ended>(c.winner==='police'?1.2:talked/2)){say('voru',c.words[1]);c.words=null}
    // The names go along with their side; those who leave together need none.
    for(const [i,side] of ['polva','voru'].entries()){
      const own=lads.filter(q=>q.side===side)
      c.tags[i].visible=c.winner!=='peace';c.tags[i].position.z=own.reduce((s,q)=>s+q.z,0)/size
    }
    if(c.bubble)c.bubble.position.z=c.winner==='peace'?lads.reduce((s,q)=>s+q.z,0)/lads.length:c.tags[c.words?0:1].position.z
  }
  for(const o of c.lads)pose(c,o,at,dt,fists)
})
const cos=Math.cos,sin=Math.sin
// One lad's place and pose. The joints: arms and legs swing forward with x > 0 (facing.js).
function pose(c,o,at,dt,fists){
  const u=o.userData,{q,actor}=u,j=actor.userData.joints,side=q.side,left=!!c.ended,lost=!fists&&!left&&side!==c.winner
  u.phase+=dt*9
  // The beaten get up and run off along the road, each side its own way.
  if(!up(q)&&(lost||left)&&at-q.down>1.7)u.rise??=at
  const lying=!up(q)&&(u.rise==null||at-u.rise<.55)
  if(left&&!lying&&!up(q)){q.down=-1;u.rise=u.fall=null} // on his feet again: depart() walks him off
  if(lost&&!lying){const way=side==='polva'?-1:1;q.z+=way*fight.flee*dt;q.a=headingOf(0,way)}
  const g=c.g,a=g.rotation.y
  o.position.set(q.x,floor(g.position.x+q.x*cos(a)+q.z*sin(a),g.position.z-q.x*sin(a)+q.z*cos(a),g.position.y)-g.position.y,q.z)
  o.rotation.y=q.a
  if(!j||actor.userData.unseen)return
  if(lying){u.fall??=tumble(Math.floor(q.down*1000)+q.i,true);u.fall(actor,u.rise==null?Math.min(1.1,at-q.down):1.1+at-u.rise);return}
  stepNpc({position:o.position,userData:actor.userData},at)
  if(lost)return
  if(left){ // B1833: a handshake across the middle before they leave together
    const t=at-c.ended
    if(c.winner==='peace'&&t>.7&&t<talked){j.arms[1].rotation.set(1.15+.12*sin(t*14),0,-.12);j.forearms[1].rotation.set(.3,0,0)}
    return
  }
  if(!fists){ // the winners: fists in the air, hopping
    o.position.y+=Math.max(0,sin(u.phase)*.14)
    j.arms.forEach((m,i)=>{m.rotation.set(2.75+.2*sin(u.phase+i),0,(i?1:-1)*.25);j.forearms[i].rotation.set(.15,0,0)})
    return
  }
  if(q.act?.k==='push'){ // both hands against his chest
    const k=sin(Math.PI*Math.min(1,(at-q.act.at)/.5))
    j.arms.forEach((m,i)=>{m.rotation.set(1+.5*k,0,(i?-1:1)*.08);j.forearms[i].rotation.set(1.3*(1-k),0,0)});j.body.rotation.x=-.16*k
    return
  }
  if(c.mood==='shove'&&c.since&&!q.act)return // hands down between two shoves
  // The guard up; while they only shout, the right fist is shaken at the other side.
  if(!q.act||!fightPose(j,q.act,at-q.act.at))fightPose(j,{k:'block'},0)
  if(!c.since||c.mood==='shout'||c.mood==='friends'){j.arms[1].rotation.set(1.9+.3*sin(u.phase*.9),0,.1);j.forearms[1].rotation.set(.9+.4*sin(u.phase*.9),0,0)}
}
onPrompt(226.7,()=>{
  if(!clash||clash.talked||clash.winner||!calm()||p.ride||down()||ui.modal)return false
  if(Math.hypot(clash.x-p.x,clash.z-p.z)<reach)return ask('E','Gängisõda · sekku',talk)
  return false
})
testApi({gangs:{get clash(){return clash&&{x:clash.x,z:clash.z,reason:clash.reason,winner:clash.winner,mood:clash.mood,seed:clash.seed,talked:clash.talked,car:clash.car,fighting:!!clash.since,
    lads:clash.lads.map(({userData:{q},position:o})=>({side:q.side,x:o.x,z:o.z,a:q.a,hp:q.hp,up:up(q),act:q.act?.k||''}))}},
  moodOf,spawn(seed=5,mood){drop();clash=build(seed,mood);return !!clash},talk,settle,drop,line:()=>line,inSoutheast:()=>inSoutheast(p.x,p.z)}})
