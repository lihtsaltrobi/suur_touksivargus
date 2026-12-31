// B1494: the Põlva–Võru gang war (gang-rules.js). In Southeast Estonia a clash now and then stands on a road:
// three lads a side in their colours, shouting a silly reason in turn, then going at each other
// with fists and feet until one side lies on the ground (B1829), or, by the meeting's seed, parting after some shouting or
// shoving, or leaving together (B1833). E within 4 m lets you back a side, make peace or walk on; an estate (Volask V70) driving past starts
// a row about the car. Never in peaceful mode or a room.
// B1922: the same clash for every player near by. Each 150 m square of that countryside has one or none for three minutes
// by the shared clock; the fight runs on every page from the same seed and the same few events (gang-rules.js run()), which
// go through the note of shared-people.js. One player at a time is asked, and paid as before.
import {T,group,sign,figure,dispose} from './art.js'
import {stand} from './bystanders.js' // B1528
import {folk} from './folk.js'
import {awayFrom} from './falls.js'
import {inSoutheast,reach,sides,sideOf,reasonOf,carRow,answers,outcome,fight,size,meeting,run,STEP,up,dice,moodOf,peaceChance,copsAt,talked} from './gang-rules.js'
import {fightPose} from './fists.js'
import {tumble,stance} from './physics.js'
import {stepNpc} from './npc-motion.js'
import {express} from './face-art.js'
import {nearest,along} from './canvass-rules.js'
import {GANG,present,seedOf,parse,middle,endOf,hows} from './shared-people-rules.js'
import {noteOf,mine,busy,known,keysHere,lateFor,tellTaken,take,letGo,report,tileAt} from './shared-people.js'
import {damage} from './wounds.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,stats,ui,net,town,outside,floor,down,seldom,inTime} from './game.js'
import {releaseMouse} from './input.js'
import {earn} from './earn.js'
import {peaceBy,bruise} from './ties-rules.js' // B2121

const see=130,call=45
let clash=null,line='',look=0
const spots=new Map() // by key: where, once its tile was there
const none=new Set(),met=new Set() // keys where nobody stands, or this player has done with them; those already called out
const calm=()=>p.room==='city'&&!w.game&&!p.chill&&!(p.dead>0)
const off=q=>Math.hypot(q.x-p.x,q.z-p.z)
// The middle of a road in this square, or null.
function spot(seed,q,tile){
  for(let i=0;i<6;i++){
    const x=q.x+(dice(seed,20+i)-.5)*130,z=q.z+(dice(seed,30+i)-.5)*130
    let best=null
    for(const way of tile.ways){
      if(way.line.length<2)continue
      const n=nearest(way.line,x,z)
      if(n.d<35&&(!best||n.d<best.n.d))best={way,n}
    }
    const at=best&&along(best.way.line,best.n.s)
    if(at&&Math.abs(at.x-q.x)<76&&Math.abs(at.z-q.z)<76)return at
  }
  return null
}
function lad(g,q,seed){
  const {side,i}=q,k=seed+i*7+(side==='voru'?3:0),o=group(g,q.x,0,q.z)
  // A jacket in the side's colour (appearance.js shades: 8 green for Põlva, 3 navy for Võru) over dark trousers.
  const actor=stand(figure(o,k%4,{model:0,hair:k%8,hairColor:k%10,skin:k%4,gear:k%3===0?1:0,fit:[6,side==='polva'?8:3,1,2,0,2],bag:0,jewel:0}),true)
  o.rotation.y=q.a
  o.userData={q,phase:k,actor,fall:null}
  // B1920: out of the fight, down the way the blow sent him; the rest take it for the first punch.
  folk(o,{name:sides[side].name+' '+(i+1),model:actor,lines:['Ära sega vahele!','See on meie asi.'],lies:()=>!up(o.userData.q),hit(kind,from){
    if(!clash||!up(o.userData.q))return
    const way=awayFrom(from,o.getWorldPosition(new T.Vector3()))??0
    report(clash.k,clash,['h',clash.lads.indexOf(o),Math.max(0,hows.indexOf(kind)),Math.round(way%6.2832*100)]);sound.thud(3)
  }})
  return o
}
function build(k,seed,q,mood){
  const g=group(outside,q.x,floor(q.x,q.z),q.z);g.name='Gängisõda';g.rotation.y=q.a
  const sim=meeting(seed);if(mood)sim.mood=mood
  const lads=sim.lads.map(q=>lad(g,q,seed))
  const tags=['polva','voru'].map(side=>sign(g,sides[side].name,(side==='polva'?-1:1)*2,2.5,0,1.8,.3,'#'+sides[side].jacket.toString(16).padStart(6,'0'),'#ffffff',true))
  const {kind,cx,cz,n}=parse(k),end=endOf(kind,cx,cz,n)
  return {k,g,lads,tags,sim,first:mood,ev:null,seen:null,near:null,mine:'',paid:false,done:false,cops:0,x:q.x,z:q.z,seed,reason:reasonOf(seed>>>3),t0:end-180e3,bubble:null,said:'',phase:''}
}
const secs=(c,now=net.now())=>(now-c.t0)/1000
// The meeting as it stands by the events so far. New ones: from the start again, so that a late one falls where it belongs.
function follow(c,t){
  const ev=noteOf(c.k)?.ev,sign=ev?.map(e=>e[0]+e[1]).join()
  if(ev&&sign!==c.ev){
    c.ev=sign;const at=ev.map(e=>[e[0],secs(c,e[1]),...e.slice(2)]).sort((a,b)=>a[1]-b[1]),old=c.sim
    c.events=at;c.sim=meeting(c.seed);if(c.first)c.sim.mood=c.first
    run(c.sim,at,t);c.sim.lads.forEach((q,i)=>{const u=c.lads[i].userData;u.q=q;if(up(q)||q.down!==old.lads[i].down)u.fall=null})
    return []
  }
  return c.events?run(c.sim,c.events,t):[]
}
function drop(){if(clash){if(mine(clash.k))letGo(clash.k,clash);dispose(clash.g);clash=null}}
function say(c,side,text){
  if(c.said===side+text)return
  if(c.bubble){dispose(c.bubble);c.bubble=null}
  c.said=side+text
  if(text)c.bubble=sign(c.g,text,(side==='polva'?-1:side==='voru'?1:0)*1.8,3.05,0,Math.min(5,.15*text.length+.6),.34,'#ffffff','#172537',true)
}
function talk(){
  const c=clash
  if(!c||c.done||c.sim.winner||c.sim.answered)return
  if(busy(c.k))return tellTaken(c.k,'Gängisõda')
  take(c.k,c,{where:()=>({x:c.x,z:c.z}),no(){if(busy(c.k))tellTaken(c.k,'Gängisõda')},ok(){
    if(clash!==c)return letGo(c.k,c)
    c.done=c.open=true;releaseMouse()
    ui.choose('Gängisõda · '+sides.polva.name+' vs '+sides.voru.name,'„'+c.reason+'“ '+(!c.sim.since||c.sim.mood==='shout'||c.sim.mood==='friends'?'Praegu veel ainult karjutakse.':c.sim.mood==='shove'?'Juba tõugeldakse.':'Rusikad juba käivad.'),answers.map(([label,id])=>[label,()=>settle(id)]),{who:c,tale:true})
  }})
}
function settle(id){
  const c=clash
  if(!c||!mine(c.k)||c.sim.winner||c.sim.answered)return
  c.open=false
  // B1833: a side you back is worth a fight whatever the mood was, and it wins; paid when it has won.
  if(sides[id]){
    c.mine=id;report(c.k,c,['b',sideOf.indexOf(id)]);line=sides[id].name+': „Näe, abi tull! Nüüd läts lahti!“'
    return toast('🥊 '+line)
  }
  if(id==='peace'){
    const r=outcome('peace',dice(c.seed,3),Math.min(1,peaceChance(c.sim.mood)+peaceBy(tie('polva'),tie('voru'))));pay(r);if(r.winner)net.send?.({suhted:{kaklus:'peace'}})
    return report(c.k,c,['e'])
  }
  pay(outcome(id));letGo(c.k,c)
}
const tie=k=>net.ties?.[k]?.n||0 // B2121
function pay(r){
  line=r.text
  if(r.money){earn(stats,r.money,'gang');sound.ping()}
  if(r.health)damage(r.health,null,'Fists')
  toast(r.text);net.update()
}
// The police within sight: an officer on foot, a patrol car of the traffic, or you in one.
function police(c){
  const near=q=>Math.hypot(q.x-c.x,q.z-c.z)<copsAt
  return p.ride&&p.patrol&&near(p)||G.officers.some(o=>near(o.position))||[...town.tiles.values()].some(t=>t.cars.some(q=>q.police&&q.actor.parent&&near(q.actor.position)))
}
// The nearest one of the squares about, twice a second: over is one whose time is up or that has ended.
const over=k=>{const r=noteOf(k),e=r?.ev?.find(e=>e[0]!=='q'&&e[0]!=='u');return e?net.now()-e[1]>170e3:lateFor(k)>0}
function gather(){
  if(clash&&(off(clash)>see+30||over(clash.k)&&!(clash.sim.over&&secs(clash)<clash.sim.over)))drop()
  if(clash||!inSoutheast(p.x,p.z)||p.chill)return
  let best=null
  const here=new Set([...keysHere('g',see).filter(k=>present(seedOf(k),GANG)),...known('g').filter(r=>off(r)<see).map(r=>r.k)])
  for(const k of here){
    if(none.has(k)||over(k))continue
    const seed=seedOf(k),{cx,cz}=parse(k),q=middle('g',cx,cz),tile=!spots.has(k)&&tileAt(q.x,q.z)
    if(!tile&&!spots.has(k))continue
    if(tile)spots.set(k,spot(seed,q,tile))
    const at=spots.get(k)
    if(!at){none.add(k);continue}
    if(off(at)<see&&(!best||off(at)<off(best.at)))best={k,seed,at}
  }
  if(best){
    clash=build(best.k,best.seed,best.at);follow(clash,secs(clash))
    if(clash.sim.over&&secs(clash)>clash.sim.over){none.add(best.k);drop()}
  }
}
onFrame(324,()=>{
  if(p.room!=='city'||w.game){drop();return seldom}
  if(G.elapsed>=look){look=G.elapsed+.5;if(none.size>200||spots.size>200){none.clear();spots.clear()}gather()}
  const c=clash
  if(!c)return inTime(look-G.elapsed)
  c.g.position.y=floor(c.x,c.z) // B1914: the ground may come in later than they do
  const now=net.now(),t=secs(c,now),d=off(c),s0=c.sim.winner
  for(const e of follow(c,t))if(d<25)sound.thud((e.kind==='down'?4:e.kind==='hit'?2:1)*(1-d/25))
  const s=c.sim
  if(s.over&&t>s.over){none.add(c.k);return drop()}
  if(d<call&&!met.has(c.k)&&calm()){met.add(c.k);toast('🥊 '+sides.polva.name+' ja '+sides.voru.name+' on jälle kokku saanud')}
  // What starts it: somebody comes near, or has looked on for a while; the estate; the police (B1829, B1833).
  if(!s.since&&!s.winner&&calm()){
    if(d<call)c.near??=G.elapsed
    if((d<fight.near||G.elapsed-(c.near??G.elapsed)>fight.patience)&&!(c.told>G.elapsed)){c.told=G.elapsed+2;report(c.k,c,['s'])}
  }
  if(!s.car&&!s.ended&&p.ride==='Estate'&&d<25&&!(c.drove>G.elapsed)){c.drove=G.elapsed+2;report(c.k,c,['c']);toast('🚗 Võrukad: '+carRow[0]+' · Põlvakad: '+carRow[1])}
  if(s.car)c.reason=carRow[1]
  if(!s.winner&&!s.asked&&G.elapsed>=c.cops){c.cops=G.elapsed+.5;if(d<see&&police(c))report(c.k,c,['p'])}
  if(c.open&&!ui.modal){c.open=false;if(!s.answered)letGo(c.k,c)} // the question was closed
  if(s.winner&&s.winner!==s0&&!s.ended)line=sides[s.winner].name+' jäid peale'
  if(s.winner&&!c.paid){c.paid=true;if(s.winner===c.mine&&d<copsAt&&!down()){const r=outcome(s.winner),o=s.winner==='polva'?'voru':'polva';pay({...r,health:bruise(tie(s.winner),tie(o))});net.send?.({suhted:{kaklus:s.winner}})}}
  // Shouting in turn every 3 s; then the winners, or the last words of those who part.
  const turn=Math.floor(now/3000)
  if(!s.winner)say(c,turn%2?'polva':'voru',turn%3===0?(turn%2?sides.polva.shout:sides.voru.shout):s.car&&turn%2===0?carRow[0]:c.reason)
  else if(!s.ended)say(c,s.winner,sides[s.winner].shout+' '+sides[s.winner].shout)
  else{
    const second=t-s.ended>(s.winner==='police'?1.2:talked/2),lads=s.lads
    say(c,second?'voru':'polva',s.words[second?1:0]);line=s.words.join(' ')
    // The names go along with their side; those who leave together need none.
    for(const [i,side] of sideOf.entries()){
      const own=lads.filter(q=>q.side===side)
      c.tags[i].visible=s.winner!=='peace';c.tags[i].position.z=own.reduce((s,q)=>s+q.z,0)/size
    }
    if(c.bubble)c.bubble.position.z=s.winner==='peace'?lads.reduce((s,q)=>s+q.z,0)/lads.length:c.tags[second?1:0].position.z
  }
  const part=s.n<0?1:Math.min(1,Math.max(0,t/STEP-s.n))
  for(const o of c.lads)pose(c,o,t,part)
})
const cos=Math.cos,sin=Math.sin
// One lad's place and pose. The joints: arms and legs swing forward with x > 0 (facing.js).
function pose(c,o,at,part){
  const s=c.sim,fists=!s.winner,u=o.userData,{q,actor}=u,j=actor.userData.joints,side=q.side,left=!!s.ended,lost=!fists&&!left&&side!==s.winner
  const phase=u.phase+at*9,x=(q.px??q.x)+(q.x-(q.px??q.x))*part,z=(q.pz??q.z)+(q.z-(q.pz??q.z))*part
  const lying=!up(q)&&(q.rise==null||at-q.rise<.55)
  const g=c.g,a=g.rotation.y
  o.position.set(x,floor(g.position.x+x*cos(a)+z*sin(a),g.position.z-x*sin(a)+z*cos(a),g.position.y)-g.position.y,z)
  o.rotation.y=q.a
  if(!j||actor.userData.unseen)return
  if(lying){
    // B1920: one struck by a player goes down the way of the blow.
    u.fall??=q.blow?tumble(c.seed+q.i,true,{shot:q.blow[0]===0,was:stance(actor),turn:q.a+a-q.blow[1]}):tumble(Math.floor(q.down*1000)+q.i,true)
    u.fall(actor,q.rise==null?Math.min(1.1,at-q.down):1.1+at-q.rise);return
  }
  stepNpc({position:o.position,userData:actor.userData},at)
  if(lost)return
  if(!left)express(actor,fists?'angry':'happy') // B1293
  if(left){ // B1833: a handshake across the middle before they leave together
    const t=at-s.ended
    if(s.winner==='peace'&&t>.7&&t<talked){j.arms[1].rotation.set(1.15+.12*sin(t*14),0,-.12);j.forearms[1].rotation.set(.3,0,0)}
    return
  }
  if(!fists){ // the winners: fists in the air, hopping
    o.position.y+=Math.max(0,sin(phase)*.14)
    j.arms.forEach((m,i)=>{m.rotation.set(2.75+.2*sin(phase+i),0,(i?1:-1)*.25);j.forearms[i].rotation.set(.15,0,0)})
    return
  }
  if(q.act?.k==='push'){ // both hands against his chest
    const k=sin(Math.PI*Math.min(1,(at-q.act.at)/.5))
    j.arms.forEach((m,i)=>{m.rotation.set(1+.5*k,0,(i?-1:1)*.08);j.forearms[i].rotation.set(1.3*(1-k),0,0)});j.body.rotation.x=-.16*k
    return
  }
  if(s.mood==='shove'&&s.since&&!q.act)return // hands down between two shoves
  // The guard up; while they only shout, the right fist is shaken at the other side.
  if(!q.act||!fightPose(j,q.act,at-q.act.at))fightPose(j,{k:'block'},0)
  if(!s.since||s.mood==='shout'||s.mood==='friends'){j.arms[1].rotation.set(1.9+.3*sin(phase*.9),0,.1);j.forearms[1].rotation.set(.9+.4*sin(phase*.9),0,0)}
}
onPrompt(226.7,()=>{
  if(!clash||clash.done||clash.sim.winner||clash.sim.answered||!calm()||p.ride||down()||ui.modal)return false
  if(off(clash)<reach)return ask('E','Gängisõda · sekku',talk)
  return false
})
testApi({gangs:{get clash(){const c=clash,s=c?.sim;return c&&{k:c.k,x:c.x,z:c.z,reason:c.reason,said:c.said,winner:s.winner,mood:s.mood,seed:c.seed,talked:c.done,by:noteOf(c.k)?.by||0,car:s.car,fighting:!!s.since,t:secs(c),
    lads:c.lads.map(({userData:{q},position:o})=>({side:q.side,x:o.x,z:o.z,a:q.a,hp:q.hp,up:up(q),act:q.act?.k||''}))}},
  moodOf,
  // For pictures (dev/facing.mjs): one here whoever's turn it is.
  spawn(seed=5,mood){
    drop();const k=keysHere('g',1)[0],{cx,cz}=parse(k),t=town.current(p.x,p.z),at=t&&spot(seed,middle('g',cx,cz),t)
    if(at)clash=build(k,seed,at,mood);return !!clash},
  talk,settle,drop,line:()=>line,inSoutheast:()=>inSoutheast(p.x,p.z)}})
