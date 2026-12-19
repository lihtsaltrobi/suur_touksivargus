// B1494: the Põlva–Võru gang war (gang-rules.js). In Southeast Estonia a clash now and then stands on a road
// 25–35 m from you: three lads a side in their colours, shouting a silly reason in turn and swinging at each
// other. E within 4 m lets you back a side, make peace or walk on; an estate (Kombi-Kalle) driving past starts
// a row about the car. Local to each browser like the shady types; never in peaceful mode or a room.
import {group,sign,figure,dispose} from './art.js'
import {stand} from './bystanders.js' // B1528
import {inSoutheast,every,last,size,reach,sides,reasonOf,carRow,answers,outcome} from './gang-rules.js'
import {nearest,along} from './canvass-rules.js'
import {damage} from './wounds.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onFrame,onPrompt,testApi,ask,p,w,stats,ui,net,town,outside,floor,down} from './game.js'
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
function lad(g,side,i,seed){
  const k=seed+i*7+(side==='voru'?3:0)
  const o=group(g,(side==='polva'?-1:1)*(1.3+(i%2)*.5),0,(i-1)*1.1)
  // A jacket in the side's colour (appearance.js shades: 8 green for Põlva, 3 navy for Võru) over dark trousers.
  const actor=stand(figure(o,k%4,{model:0,hair:k%8,hairColor:k%10,skin:k%4,gear:k%3===0?1:0,fit:[6,side==='polva'?8:3,1,2,0,2],bag:0,jewel:0}),true)
  o.rotation.y=side==='polva'?Math.PI/2:-Math.PI/2
  o.userData={side,phase:k,actor}
  return o
}
function build(seed){
  const q=spot(seed)
  if(!q)return null
  const g=group(outside,q.x,floor(q.x,q.z),q.z);g.name='Gängisõda';g.rotation.y=q.a
  const lads=[]
  for(const side of ['polva','voru'])for(let i=0;i<size;i++)lads.push(lad(g,side,i,seed))
  for(const side of ['polva','voru'])sign(g,sides[side].name,(side==='polva'?-1:1)*2,2.5,0,1.8,.3,'#'+sides[side].jacket.toString(16).padStart(6,'0'),'#ffffff',true)
  return {g,lads,x:q.x,z:q.z,seed,reason:reasonOf(seed>>>3),until:net.now()+last*1000,bubble:null,turn:0,talked:false,car:false,winner:'',over:0}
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
  if(!clash)return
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
  // Swinging at each other, or the losers running off and the winners cheering.
  for(const o of c.lads){
    const {side,actor}=o.userData,lost=c.winner&&c.winner!=='peace'&&c.winner!=='brawl'&&side!==c.winner
    o.userData.phase+=dt*(lost?9:6)
    if(lost){o.position.x+=(side==='polva'?-1:1)*3*dt;o.rotation.y=side==='polva'?-Math.PI/2:Math.PI/2}
    else if(c.winner==='peace'){o.position.y=0}
    else o.position.y=Math.max(0,Math.sin(o.userData.phase)*.12)
    const arms=actor.userData.joints?.arms
    if(arms&&!lost)arms.forEach((a,i)=>{a.rotation.x=c.winner==='peace'?0:-1.2+Math.sin(o.userData.phase+i*Math.PI)*.9})
    const legs=actor.userData.joints?.legs
    if(legs)legs.forEach((l,i)=>{l.rotation.x=lost?Math.sin(o.userData.phase+i*Math.PI)*.6:0})
  }
})
onPrompt(226.7,()=>{
  if(!clash||clash.talked||!calm()||p.ride||down()||ui.modal)return false
  if(Math.hypot(clash.x-p.x,clash.z-p.z)<reach)return ask('E','Gängisõda · sekku',talk)
  return false
})
testApi({gangs:{get clash(){return clash&&{x:clash.x,z:clash.z,reason:clash.reason,winner:clash.winner,talked:clash.talked,car:clash.car}},
  spawn(seed=5){drop();clash=build(seed);return !!clash},talk,settle,drop,line:()=>line,inSoutheast:()=>inSoutheast(p.x,p.z)}})
