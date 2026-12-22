// B1494: the Põlva–Võru gang war (gang-rules.js). In Southeast Estonia a clash now and then stands on a road
// 25–35 m from you: three lads a side in their colours, shouting a silly reason in turn, then going at each other
// with fists and feet until one side lies on the ground (B1829). E within 4 m lets you back a side, make peace or walk on; an estate (Kombi-Kalle) driving past starts
// a row about the car. Local to each browser like the shady types; never in peaceful mode or a room.
import {group,sign,figure,dispose} from './art.js'
import {stand} from './bystanders.js' // B1528
import {inSoutheast,every,last,reach,sides,reasonOf,carRow,answers,outcome,fight,lineup,brawl,won,up} from './gang-rules.js'
import {fightPose} from './fists.js'
import {tumble} from './physics.js'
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
  const a=seed%628/100,r=25+seed%10,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r
  let best=null
  for(const way of town.current(x,z)?.ways||[]){
    if(way.line.length<2)continue
    const n=nearest(way.line,x,z)
    if(n.d<35&&(!best||n.d<best.n.d))best={way,n}
  }
  return best&&along(best.way.line,best.n.s)
}
function lad(g,q,seed){
  const {side,i}=q,k=seed+i*7+(side==='voru'?3:0),o=group(g,q.x,0,q.z)
  // A jacket in the side's colour (appearance.js shades: 8 green for Põlva, 3 navy for Võru) over dark trousers.
  const actor=stand(figure(o,k%4,{model:0,hair:k%8,hairColor:k%10,skin:k%4,gear:k%3===0?1:0,fit:[6,side==='polva'?8:3,1,2,0,2],bag:0,jewel:0}),true)
  o.rotation.y=q.a
  o.userData={q,phase:k,actor,fall:null}
  return o
}
function build(seed){
  const q=spot(seed)
  if(!q)return null
  const g=group(outside,q.x,floor(q.x,q.z),q.z);g.name='Gängisõda';g.rotation.y=q.a
  const lads=lineup().map(q=>lad(g,q,seed))
  for(const side of ['polva','voru'])sign(g,sides[side].name,(side==='polva'?-1:1)*2,2.5,0,1.8,.3,'#'+sides[side].jacket.toString(16).padStart(6,'0'),'#ffffff',true)
  return {g,lads,x:q.x,z:q.z,seed,reason:reasonOf(seed>>>3),until:net.now()+last*1000,bubble:null,turn:0,born:G.elapsed,since:0,talked:false,car:false,winner:'',over:0}
}
function drop(){if(clash){dispose(clash.g);clash=null}}
function say(side,text){
  if(clash.bubble)dispose(clash.bubble)
  clash.bubble=sign(clash.g,text,(side==='polva'?-1:side==='voru'?1:0)*1.8,3.05,0,Math.min(5,.15*text.length+.6),.34,'#ffffff','#172537',true)
}
function talk(){
  if(!clash||clash.talked)return
  clash.talked=true
  releaseMouse()
  ui.choose('Gängisõda · '+sides.polva.name+' vs '+sides.voru.name,'„'+clash.reason+'“ Rusikad juba käivad.',answers.map(([label,id])=>[label,()=>settle(id)]))
}
function settle(id){
  if(!clash||clash.winner&&clash.winner!=='brawl')return
  const r=outcome(id,Math.random())
  line=r.text
  if(r.money){earn(stats,r.money,'gang');sound.ping()}
  if(r.health)damage(r.health,null,'Fists')
  toast(r.text);net.update()
  clash.winner=r.winner||(id==='walk'?'':'brawl')
  if(r.winner)clash.over=net.now()+6000
}
onFrame(324,dt=>{
  if(p.room!=='city'||w.game){if(clash)clash.g.visible=false;return}
  const now=net.now()
  if(clash&&(Math.hypot(clash.x-p.x,clash.z-p.z)>120||now>clash.until+8000||clash.over&&now>clash.over))drop()
  if(!clash){
    if(!calm()||!inSoutheast(p.x,p.z))return
    if(!nextAt)nextAt=now+every*300
    if(now<nextAt)return
    clash=build(Math.floor(now/1000)*2654435761>>>0)
    nextAt=now+every*1000*(clash?1:.05)
    if(!clash)return
    toast('🥊 '+sides.polva.name+' ja '+sides.voru.name+' on jälle kokku saanud')
  }
  const c=clash;c.g.visible=true
  // Shouting in turn every 3 s; driving past in the estate gives them a new reason.
  const t=Math.floor(now/3000)
  if(!c.car&&p.ride==='Estate'&&Math.hypot(c.x-p.x,c.z-p.z)<25){c.car=true;c.reason=carRow[1];say('voru',carRow[0]);toast('🚗 Võrukad: '+carRow[0]+' · Põlvakad: '+carRow[1]);c.turn=t}
  else if(t!==c.turn&&!c.winner){c.turn=t;say(t%2?'polva':'voru',t%3===0?(t%2?sides.polva.shout:sides.voru.shout):c.reason)}
  // B1829: shouting at each other first, then the fight, then the winners' joy and the losers' flight.
  const fists=!c.winner||c.winner==='brawl',lads=c.lads.map(o=>o.userData.q),at=G.elapsed
  if(!c.since&&(Math.hypot(c.x-p.x,c.z-p.z)<fight.near||at-c.born>fight.patience))c.since=at
  if(fists&&c.since){
    for(const e of brawl(lads,at,dt,Math.random,!!ui.modal&&c.talked&&!c.winner)){
      const d=Math.hypot(c.x-p.x,c.z-p.z)
      if(d<25)sound.thud((e.kind==='down'?4:e.kind==='hit'?2:1)*(1-d/25))
    }
    const w=won(lads)
    if(w){c.winner=w;c.over=now+7000;say(w,sides[w].shout+' '+sides[w].shout);line=sides[w].name+' jäid peale'}
  }
  for(const o of c.lads)pose(c,o,at,dt,fists)
})
const cos=Math.cos,sin=Math.sin
// One lad's place and pose. The joints: arms and legs swing forward with x > 0 (facing.js).
function pose(c,o,at,dt,fists){
  const u=o.userData,{q,actor}=u,j=actor.userData.joints,side=q.side,lost=!fists&&c.winner!=='peace'&&side!==c.winner
  u.phase+=dt*9
  // The beaten get up and run off along the road, each side its own way.
  if(!up(q)&&(lost||c.winner==='peace')&&at-q.down>1.7)u.rise??=at
  const lying=!up(q)&&(u.rise==null||at-u.rise<.55)
  if(lost&&!lying){const way=side==='polva'?-1:1;q.z+=way*fight.flee*dt;q.a=headingOf(0,way)}
  const g=c.g,a=g.rotation.y
  o.position.set(q.x,floor(g.position.x+q.x*cos(a)+q.z*sin(a),g.position.z-q.x*sin(a)+q.z*cos(a),g.position.y)-g.position.y,q.z)
  o.rotation.y=q.a
  if(!j||actor.userData.unseen)return
  if(lying){u.fall??=tumble(Math.floor(q.down*1000)+q.i,true);u.fall(actor,u.rise==null?Math.min(1.1,at-q.down):1.1+at-u.rise);return}
  stepNpc({position:o.position,userData:actor.userData},at)
  if(lost)return
  if(c.winner==='peace')return
  if(!fists){ // the winners: fists in the air, hopping
    o.position.y+=Math.max(0,sin(u.phase)*.14)
    j.arms.forEach((m,i)=>{m.rotation.set(2.75+.2*sin(u.phase+i),0,(i?1:-1)*.25);j.forearms[i].rotation.set(.15,0,0)})
    return
  }
  // The guard up; while they only shout, the right fist is shaken at the other side.
  if(!q.act||!fightPose(j,q.act,at-q.act.at))fightPose(j,{k:'block'},0)
  if(!c.since){j.arms[1].rotation.set(1.9+.3*sin(u.phase*.9),0,.1);j.forearms[1].rotation.set(.9+.4*sin(u.phase*.9),0,0)}
}
onPrompt(226.7,()=>{
  if(!clash||clash.talked||clash.winner||!calm()||p.ride||down()||ui.modal)return false
  if(Math.hypot(clash.x-p.x,clash.z-p.z)<reach)return ask('E','Gängisõda · sekku',talk)
  return false
})
testApi({gangs:{get clash(){return clash&&{x:clash.x,z:clash.z,reason:clash.reason,winner:clash.winner,talked:clash.talked,car:clash.car,fighting:!!clash.since,
    lads:clash.lads.map(({userData:{q},position:o})=>({side:q.side,x:o.x,z:o.z,a:q.a,hp:q.hp,up:up(q),act:q.act?.k||''}))}},
  spawn(seed=5){drop();clash=build(seed);return !!clash},talk,settle,drop,line:()=>line,inSoutheast:()=>inSoutheast(p.x,p.z)}})
