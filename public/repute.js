// B2119: how the street takes one for what one is known for (fame-effects.js): a passer-by says a word as one walks past, whoever
// one speaks to greets one so, and food costs what people think of one. The numbers are the server's (net.maine: near, as they are
// known where one stands, else s). Behind dark glasses from Alma äri nobody knows one for ten minutes: not the good side of it either.
import {remark,shopBy,known} from './fame-effects.js'
import {till} from './shop-rules.js'
import {bubble} from './chats-bubble.js'
import {canTalk,hash} from './talk.js'
import {toast} from './hud.js'
import {G,p,w,net,town,down,onFrame,onSetup,seldom,testApi} from './game.js'

const NEAR=5.5,APART=22,FAMED=11 // metres; seconds between two words, and for a known face
let until=0,own=null
export const hidden=()=>G.elapsed<until||p.profile?.mask===1 // B2122: nor behind a mask
export const repute=()=>hidden()?null:net.maine?.near||net.maine?.s||null
const prices=()=>{till.by=shopBy(repute())}
// The glasses on (gear 2 of appearance.js, so the others see them too), and off again.
export function hide(seconds){
  if(!(G.elapsed<until))own=p.profile?.gear??0
  until=G.elapsed+seconds;p.profile={...p.profile,gear:2};net.update();prices()
}
function bare(){until=0;if(p.profile?.gear===2)p.profile={...p.profile,gear:own};own=null;net.update();prices();toast('Võtsid tumedad prillid eest')}
export const greeting=id=>{const s=repute();return s?remark(s,hash(id)):null}
const said=new Map()
let next=0,last=null
onSetup(141,()=>{w.greeting=greeting;const was=net.onMaine;net.onMaine=m=>{was?.(m);prices()}})
onFrame(236,()=>{
  if(G.elapsed<next)return seldom
  next=G.elapsed+.5;if(until&&G.elapsed>=until)bare()
  const s=repute();if(!s||p.room!=='city'||w.game||w.wanted>0||down()||p.ride)return seldom
  let best=NEAR,who=null
  for(const t of town.tiles.values())for(const o of t.walkers){
    const q=o.actor.position,d=Math.hypot(q.x-p.x,q.z-p.z)
    if(d<best&&!o.mount&&!o.talking&&Math.abs(q.y-p.y)<1.6&&canTalk(o)&&!(G.elapsed-said.get(o.id)<600)){best=d;who=o}
  }
  if(!who)return seldom
  said.set(who.id,G.elapsed);if(said.size>300)said.delete(said.keys().next().value)
  const text=remark(s,hash(who.id));if(!text)return seldom
  if(bubble(who.actor,text,3)){last={id:who.id,text};next=G.elapsed+(known(s)?FAMED:APART)}
  return seldom
})
testApi({repute:{get last(){return last},get by(){return till.by},now:repute,hide,hidden,again(){said.clear();next=0}}})
