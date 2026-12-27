// B1596: Inkasso-Ilmar of Võlakotkas OÜ (inkasso-rules.js). While the phone Pank's loan is overdue (the server's account
// record, bank-rules.js lending) he turns up behind the debtor in the city in a dark suit with a briefcase and walks
// after them. Reaching them, he asks the server for a visit ({money:{caught:true}}); the server alone decides what he
// takes (server/money.mjs dun: cash first, then the account, at most €300, once in 2 minutes), and sends him itself every
// 10 minutes when nobody is caught. With nothing to take, he takes the car the debtor sits in (a city ride set to null
// is gone, as at Kapajev's). Then he waits a little way off. The loan paid, he says "Meeldiv koostööd teha." and goes.
// He never strikes anyone. The phone tells about the due time 30 minutes before and when it passes.
import {sign,pedestrian,dispose,group,box} from './art.js'
import {stand} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {collector,lines,lineAt,pace,chase,behind,told,notice} from './inkasso-rules.js'
import {lending} from './bank-rules.js'
import {purse} from './purse.js'
import {dismount} from './dismount.js'
import {enclosed} from './physics.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onFrame,onSetup,testApi,p,w,G,net,outside,floor,seldom} from './game.js'

const clock=()=>net?.now?net.now():Date.now() // the server's clock, which set the due time
let me=null,mode='',until=0,pending=0,said='',quiet=0,n=0,lost=0,visits=0,last=null
const seen={warn:0,late:0}
const pos={x:0,z:0,a:0}

function build(){
  const g=group(outside)
  // A dark suit and trousers, black shoes, sunglasses, short black hair; a briefcase in the right hand.
  const o=stand(pedestrian(g,0,{model:0,hair:0,hairColor:1,skin:0,gear:2,fit:[5,2,1,2,1,2],bag:3,jewel:0},true))
  o.name=collector.name
  const hand=o.userData.joints.forearms[1]
  const bag=group(hand,0,-.4,-.02)
  box(bag,0x2a1d14,0,-.14,0,.42,.3,.1);box(bag,0x8a7a52,0,.04,0,.12,.05,.02)
  folk(o,{name:collector.name,role:true,lines:[lines.wait]}) // B1920
  me={g,o,bubble:null}
}
function say(text,ms=5000){
  said=text;quiet=clock()+ms
  if(!me)return
  if(me.bubble)dispose(me.bubble)
  me.bubble=sign(me.o,text,0,2.45,0,Math.min(5.2,.12*text.length+.7),.34,'#ffffff','#1a1a1f',true)
}
function remove(){if(me){if(me.bubble)dispose(me.bubble);dispose(me.g);me=null}mode=''}
function appear(metres=pace.appear){
  Object.assign(pos,behind(p,metres))
  if(!me)build()
  mode='come';until=0
}
// With nothing to take he takes the car: the debtor steps out and the ride is gone (null) once out.
function takeCar(){
  if(!p.ride||!enclosed(p.ride)||!G.rideId)return false
  const id=G.rideId
  dismount()
  setTimeout(()=>{if(G.rideId!==id)net.change({['ride:'+id]:null},null,()=>{})},1500)
  return true
}
// The server's word on a visit (purse.js onDun).
function visited(d){
  visits++;last=d
  if(p.room==='city'&&!w.game){
    // A visit the server sent him on: he is there, right next to you.
    if(!me||Math.hypot(pos.x-p.x,pos.z-p.z)>pace.keep*2)appear(pace.keep)
  }
  const car=d.car&&!d.done&&takeCar()
  toast(told(d)+(car?' · auto viidi ära':''))
  sound.thud?.(1)
  if(d.done){say(lines.bye,6000);mode='leave';until=clock()+8000;return}
  say(d.car?(car?lines.car:lines.empty):lineAt(lines.took,n++),6000)
  mode='wait';until=clock()+lending.catchGap
}
onSetup(()=>{purse.onDun=visited})

onFrame(346.2,dt=>{
  const now=clock(),l=purse.account().loan
  const note=notice(l,now,seen)
  if(note){toast(note);sound.ping?.()}
  const city=p.room==='city'&&!w.game,due=!!l&&now>=l.due
  if(!city){if(me)remove();return seldom}
  if(due&&!me){appear();say(lines.hello,7000)}
  if(!due&&me&&mode!=='leave'){say(lines.bye,6000);mode='leave';until=now+8000} // paid back in the app
  if(!me)return seldom
  if(mode==='leave'&&now>until)return remove()
  if(isDown(me.o)){until=Math.max(until,now+2000);return} // B1920: nobody is dunned from the ground
  const t=now/1000,target={x:p.x,z:p.z}
  let far=Math.hypot(pos.x-p.x,pos.z-p.z)
  if(mode==='leave'){const away={x:pos.x+(pos.x-p.x),z:pos.z+(pos.z-p.z)};chase(pos,away,dt,pace.slow+1)}
  else if(far>pace.lost){
    // Out of sight (a car, a train): a few seconds later he parks his own car behind you and comes on foot.
    if(!lost)lost=now+4000
    else if(now>lost){lost=0;Object.assign(pos,behind(p,pace.back));toast(lines.drive)}
  }else{
    lost=0
    if(mode==='wait'&&now>until)mode='come'
    far=chase(pos,target,dt,mode==='wait'?pace.slow:pace.walk,mode==='wait'?pace.keep:0)
    if(mode==='come'&&far<=pace.reach&&now>pending&&net.online){
      pending=now+3000;mode='wait';until=now+20000 // the answer (a visit) or, if he came too soon, a wait
      net.send({money:{caught:true}})
    }
  }
  const o=me.o
  o.position.set(pos.x,floor(pos.x,pos.z),pos.z);o.rotation.y=pos.a
  stepNpc(o,t,1596)
  if(me.bubble&&now>quiet){dispose(me.bubble);me.bubble=null}
  if(mode==='come'&&far<30&&now>quiet+5000)say(lineAt(lines.chase,n++))
  else if(mode==='wait'&&now>quiet+9000)say(lines.wait)
})

testApi({inkasso:{collector,lines,
  get shown(){return me?{x:pos.x,z:pos.z,mode,said,far:Math.hypot(pos.x-p.x,pos.z-p.z)}:null},
  get visits(){return visits},get last(){return last},
  // For the browser check: the test server's loan clock (server/msg/money.mjs, testClock only), and him at a spot.
  hurry:ms=>net.send({money:{test:{loan:ms}}}),
  place(metres){Object.assign(pos,behind(p,metres));if(me)mode='come'}
}})
