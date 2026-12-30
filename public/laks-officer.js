// B2135 part 2: Laksu- ja Molliamet's officers in the city (laks-officer-rules.js), after Inkasso-Ilmar (inkasso.js). While a tax
// bill is late (e-Laks, elaks.js tax.view()), an officer in a navy uniform, a head taller than anyone, turns up behind the
// debtor and walks after them; from the third visit on a second walks beside him. Reaching the player he asks the server
// ({laks:{caught:true}}), which alone decides what is taken; then a laks (a slap: the game slows for a moment, a smack, the hat
// flies, a little health) or a moll (the player falls for a moment). E beside him opens e-Laks: pay or put the bill off there.
// Run away, and he comes round by car; strike him down, and the next visit is a moll.
import {sign,pedestrian,dispose,group,box,cyl} from './art.js' // cyl, box: the hat that flies
import {stand} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {chase,behind} from './inkasso-rules.js'
import {officer,lines,lineAt,pace,blow,hurtBy,told} from './laks-officer-rules.js'
import {tax} from './elaks.js'
import {damage} from './wounds.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onFrame,onPrompt,ask as prompt,testApi,p,w,net,outside,floor,seldom,stats} from './game.js'

const clock=()=>net?.now?net.now():Date.now()
let me=null,mode='',until=0,pending=0,said='',quiet=0,n=0,lost=0,visits=0,last=null,struck=false,hat=null
const pos={x:0,z:0,a:0}

function figure(g,name,x){
  // A navy uniform and black shoes: a head taller than anyone.
  const o=stand(pedestrian(g,0,{model:0,hair:0,hairColor:1,skin:1,gear:0,coat:0x1c2a4a,fit:[10,0,0,0,1,2],bag:0,jewel:0},true))
  o.name=name;o.scale.setScalar(1.18);o.position.x=x
  folk(o,{name,role:true,lines:[lines.wait]})
  return o
}
function build(two){
  const g=group(outside)
  const o=figure(g,officer.name,0),o2=two?figure(g,officer.second,1.2):null
  me={g,o,o2,two,bubble:null}
}
function say(text,ms=5000){
  said=text;quiet=clock()+ms
  if(!me)return
  if(me.bubble)dispose(me.bubble)
  me.bubble=sign(me.o,text,0,2.5,0,Math.min(5.2,.12*text.length+.7),.34,'#ffffff','#1c2a4a',true)
}
function remove(){if(me){if(me.bubble)dispose(me.bubble);dispose(me.g);me=null}mode=''}
function appear(metres=pace.appear){
  const two=Math.max(tax.view()?.slaps||0,last?.slaps||0)>=2||struck
  if(me&&me.two!==two)remove()
  Object.assign(pos,behind(p,metres))
  if(!me)build(two)
  mode='come';until=0
}
// The hat flies off: a little cap that spins away and falls, on this screen only.
function hatOff(){
  if(hat)dispose(hat.g)
  const g=group(outside,p.x,floor(p.x,p.z)+1.9,p.z)
  cyl(g,0xff6b6b,0,0,0,.2,.1,.2);box(g,0xff6b6b,0,-.04,-.16,.26,.02,.12)
  hat={g,vx:Math.sin(pos.a+Math.PI)*2.5,vz:Math.cos(pos.a+Math.PI)*2.5,vy:4,t:0}
}
// The server's word on a visit.
function visited(v){
  if(!v)return
  visits++;last=v;struck=false
  // A visit the server sent: they are there, right next to you; from the second laks on, the next visit is by two.
  if(p.room==='city'&&!w.game&&(!me||Math.hypot(pos.x-p.x,pos.z-p.z)>pace.keep*2||me.two!==(v.slaps>=2)))appear(pace.keep)
  const kind=v.kind==='moll'?'moll':'laks'
  say(kind==='moll'?lines.moll:lines.laks,4000)
  sound.thud?.(1)
  w.slowmo?.('blast',0)
  hatOff()
  const h=hurtBy(kind,stats.health)
  if(h>0)damage(h,null,officer.firm)
  if(kind==='moll'&&p.ride==null&&!p.seat){const t=net.now?net.now():Date.now();p.ko=p.fall=t;p.fallAngle=pos.a}
  toast(told(v))
  setTimeout(()=>{if(!me)return;if(v.done){say(lines.bye,6000);mode='leave';until=clock()+8000}else say(v.took?lines.took:lines.empty,6000)},2500)
  mode=v.done?'leave':'wait';until=clock()+(v.done?10000:120000)
}
tax.visited=visited

onPrompt(44,()=>{
  if(!me||mode==='leave'||Math.hypot(pos.x-p.x,pos.z-p.z)>4||p.ride)return false
  return prompt('E','Räägi ametnikuga · maksa või ajata e-Laksis',()=>{say(lines.wait,5000);tax.open()})
})

onFrame(346.3,dt=>{
  const now=clock(),v=tax.view(),late=(v?.late||0)>0
  const city=p.room==='city'&&!w.game
  if(hat){hat.t+=dt;hat.vy-=9.8*dt;hat.g.position.x+=hat.vx*dt;hat.g.position.z+=hat.vz*dt;hat.g.position.y=Math.max(floor(hat.g.position.x,hat.g.position.z)+.05,hat.g.position.y+hat.vy*dt);hat.g.rotation.y+=6*dt;if(hat.t>6){dispose(hat.g);hat=null}}
  if(!city){if(me)remove();return seldom}
  if(late&&!me){appear();say(lines.hello,7000)}
  if(!late&&me&&mode!=='leave'){say(lines.bye,6000);mode='leave';until=now+8000} // paid or put off in the app
  if(!me)return seldom
  if(mode==='leave'&&now>until)return remove()
  if(isDown(me.o)){if(!struck){struck=true;toast(officer.name+': „'+lines.hit+'“')}until=Math.max(until,now+2000);return}
  const t=now/1000
  let far=Math.hypot(pos.x-p.x,pos.z-p.z)
  if(mode==='leave'){const away={x:pos.x+(pos.x-p.x),z:pos.z+(pos.z-p.z)};chase(pos,away,dt,pace.slow+1)}
  else if(far>pace.lost){
    if(!lost)lost=now+4000
    else if(now>lost){lost=0;Object.assign(pos,behind(p,pace.back));toast(lines.drive)}
  }else{
    lost=0
    if(mode==='wait'&&now>until)mode='come'
    far=chase(pos,{x:p.x,z:p.z},dt,mode==='wait'?pace.slow:pace.walk,mode==='wait'?pace.keep:0)
    if(mode==='come'&&far<=pace.reach&&now>pending&&net.online){
      pending=now+3000;mode='wait';until=now+20000
      tax.ask({caught:true,hit:struck||undefined})
    }
  }
  me.o.position.set(pos.x,floor(pos.x,pos.z),pos.z);me.o.rotation.y=pos.a
  stepNpc(me.o,t,2135)
  if(me.o2){const sx=pos.x+Math.cos(pos.a)*1.3,sz=pos.z-Math.sin(pos.a)*1.3;me.o2.position.set(sx-pos.x,floor(sx,sz)-floor(pos.x,pos.z),sz-pos.z);me.o2.rotation.y=0;stepNpc(me.o2,t+.4,2136)}
  if(me.bubble&&now>quiet){dispose(me.bubble);me.bubble=null}
  if(mode==='come'&&far<30&&now>quiet+5000)say(lineAt(lines.chase,n++))
  else if(mode==='wait'&&now>quiet+9000)say(lines.wait)
})

testApi({laks:{officer,lines,
  get shown(){return me?{x:pos.x,z:pos.z,mode,said,two:me.two,far:Math.hypot(pos.x-p.x,pos.z-p.z)}:null},
  get visits(){return visits},get last(){return last},
  place(metres){Object.assign(pos,behind(p,metres));if(me)mode='come'}
}})
