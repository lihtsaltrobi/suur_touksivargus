// B1483: Christmas gifts. At a shop counter with gifts (shop-rules.js gifts:true) you pick a gift and a player
// from the phone contacts (online now or talked with before); the server stores it (server/gifts.mjs) and you
// pay when it says so. The receiver's courier walks over with the parcel, at once in the game or after their
// next join, and hands it over: only then does the server open it, once, and the money or the treat is theirs.
import {headingOf} from './facing.js'
import {stepNpc} from './npc-motion.js'
import {box,group,figure,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {gifts,courier,note} from './gift-rules.js'
import {give} from './snack.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {onFrame,onSetup,testApi,p,w,stats,ui,net,outside,floor,phoneApp,seldom} from './game.js'
import {releaseMouse} from './input.js'
import {earn} from './earn.js'
import {sayOver} from './chats-bubble.js'

const queue=[],asked=new Map()
let man=null,last=''
// The counter: a gift, then who gets it.
export function counter(shop){
  releaseMouse()
  ui.choose('Jõulukingid · '+shop.name,'Kuller viib kingi saajale kohale, ka siis, kui ta praegu mängus pole. Sul on €'+stats.money+'.',
    Object.entries(gifts).filter(([,g])=>!g.card).map(([id,g])=>[g.name+' · €'+g.price,()=>to(id),stats.money<g.price]),{here:true})
}
export function to(id){
  if(!net.pid)return toast('Telefonil pole levi · proovi hiljem')
  const people=(phoneApp?.people?.()||[]).slice(0,9)
  if(!people.length)return toast('Kontakte pole · saata saab mängus olijatele ja neile, kellega oled telefonis rääkinud')
  ui.choose(gifts[id].name+' · kellele?','Vali saaja.',people.map(c=>[c.name+(c.online?' · mängus':''),()=>send(c.id,id)]),{here:true})
}
function send(to,item){
  if(stats.money<gifts[item].price)return toast('Raha ei jätku')
  asked.set(to+':'+item,performance.now());net.send({gift:{to,item}})
}
onSetup(()=>{
  net.onGift=m=>{
    if(m.giftFail!=null){last=m.giftFail;toast('Kink jäi saatmata · '+m.giftFail)}
    if(m.giftSent){
      // Paid once, for the gift the server has stored (on the server itself for a synced purse, B1496).
      const g=gifts[m.giftSent.item]
      if(g){if(!m.giftSent.paid)stats.money=Math.max(0,stats.money-g.price);sound.blip();last='Kink saadetud · '+g.name+' → '+m.giftSent.name+' · €'+g.price;toast(last);net.update()}
    }
    for(const gift of m.gifts||[])if(!queue.some(q=>q.n===gift.n)){queue.push(gift);toast('📦 Kuller on teel · '+note(gift.from,gift.item))}
    if(m.giftOpened)opened(m.giftOpened)
    if(m.giftGone!=null){const i=queue.findIndex(q=>q.n===m.giftGone);if(i>=0)queue.splice(i,1);if(man?.gift.n===m.giftGone)leave()}
  }
})
function opened(r){
  const g=gifts[r.item],i=queue.findIndex(q=>q.n===r.n)
  if(i>=0)queue.splice(i,1)
  if(!g)return
  if(g.money&&!r.paid)earn(stats,g.money,'gift') // B1496: paid means the server put it in the purse
  if(g.food)give(g.food)
  sound.ping();last=note(r.from,r.item)+' · '+g.line;toast(last);net.update()
  if(man?.gift.n===r.n)leave()
}
// The courier: a figure in a red jacket and cap with the parcel in front, walking up to you.
function build(gift){
  const a=(gift.n*2.399)%(Math.PI*2),x=p.x+Math.sin(a)*courier.from,z=p.z+Math.cos(a)*courier.from
  const g=group(outside,x,floor(x,z),z);g.name='Kuller'
  const actor=figure(g,gift.n%4,{model:gift.n%2,hair:gift.n%8,hairColor:gift.n%10,skin:gift.n%4,gear:2,fit:[6,6,1,2,0,2],bag:0,jewel:0})
  box(g,0xc8102e,0,1.02,-.4,.42,.32,.32);box(g,0xf2c14e,0,1.02,-.4,.44,.06,.34);box(g,0xf2c14e,0,1.02,-.4,.06,.34,.34)
  sayOver(g,gift.from?'Sulle on pakk! Saatis '+gift.from+'.':'Sulle on pakk!')
  folk(g,{name:'Kuller',model:actor,role:true,lines:['Pakk tuleb, pakk tuleb!']}) // B1920: he brings it once he is up
  return {g,actor,gift,x,z,phase:0,asked:false,away:0}
}
function leave(){if(man)man.away=performance.now()+5000}
let tick=0
// Steps by the wall clock (at most a quarter second), so a slow computer's courier still keeps his pace.
onFrame(323,()=>{
  const t=performance.now(),dt=tick?Math.min(.25,(t-tick)/1000):0;tick=t
  const here=p.room==='city'&&!w.game&&!(p.dead>0)
  if(man&&(!here||man.away&&performance.now()>man.away&&!isDown(man.g))){dispose(man.g);man=null}
  if(!here)return
  if(!man&&queue.length)man=build(queue[0])
  if(!man)return seldom
  if(isDown(man.g))return
  const dx=p.x-man.x,dz=p.z-man.z,d=Math.hypot(dx,dz)
  if(man.away){man.x-=dx/(d||1)*courier.pace*dt;man.z-=dz/(d||1)*courier.pace*dt}
  else if(d>60){const a=Math.atan2(-dx,-dz);man.x=p.x+Math.sin(a)*courier.from;man.z=p.z+Math.cos(a)*courier.from}
  // He stops a little inside reach, so the hand-over is never left a rounding error away.
  else if(d>courier.reach){const k=Math.min(d-courier.reach+.1,courier.pace*(d>12?1.6:1)*dt)/d;man.x+=dx*k;man.z+=dz*k}
  else if(!man.asked){man.asked=true;net.send({giftOpen:man.gift.n});sayOver(man.g,gifts[man.gift.item]?.card?'Tervitus merelt!':'Häid pühi!',0,2.6,0)}
  const moved=Math.hypot(man.x-man.g.position.x,man.z-man.g.position.z)
  man.g.rotation.y=man.away?headingOf(-dx,-dz):headingOf(dx,dz) // B1830: he came backwards, the parcel behind him
  man.g.position.set(man.x,floor(man.x,man.z),man.z);man.g.visible=true
  // B1551: the walkers' own gait (npc-motion.js) from where the figure stands, so the feet keep pace.
  stepNpc({position:man.g.position,userData:man.actor.userData},performance.now()/1000)
  const {arms,forearms}=man.actor.userData.joints;arms.forEach((a,i)=>{a.rotation.set(.62,0,(i?-1:1)*.06);forearms[i].rotation.set(.75,0,0)}) // both hands on the parcel
})
testApi({gifts:{counter,send,get queue(){return queue.map(q=>({...q}))},get courier(){return man&&{x:man.x,z:man.z,n:man.gift.n,asked:man.asked}},line:()=>last}})
