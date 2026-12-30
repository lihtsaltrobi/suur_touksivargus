// B1069: eating and drinking by hand. An order puts the food into the right hand (stats.snack, for the
// others p.food in the snapshot) and F takes a bite until it is gone; every bite gives its share of the
// health or the faster sprint. Rules: bite-rules.js, foods: foods.js, drawings: food-art.js.
import {group,box,orb,dispose} from './art.js'
import {takeBite,bitesIn,biteTime,lift} from './bite-rules.js'
import {foodOf} from './foods.js'
import {looks,serve} from './food-art.js'
import {boostUntil} from './shop-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,onKey,onFrame,testApi,p,stats,w,net,ui,down,seldom} from './game.js'

// Hands the food over; the gun goes to the belt so that the hand is free.
export function give(key){
  const food=foodOf(key)
  if(!food)return
  stats.snack={k:key,left:bitesIn(food),b:0};w.fists=true;G.aimHeld=G.fireHeld=false
  p.food=stats.snack;net.update()
}
const free=()=>!p.ride&&!p.carry&&!p.swimming&&!down()&&!G.rescue&&!G.heli&&!G.boat&&!ui.modal&&!w.game?.key
function bite(){
  const food=foodOf(stats.snack.k),r=food?takeBite(stats,food,net.now()):null
  if(!food)stats.snack=null
  if(!r)return
  if(r.boost)w.boostUntil=boostUntil(w.boostUntil||0,performance.now(),r.boost)
  sound.munch(food.drink)
  // The last bite still goes to the mouth with an empty hand.
  if(r.last)toast(food.name+(food.drink?' on joodud':' on söödud'))
  // B1590: a bottle or a can left over goes to the empties (enn.js).
  if(r.last&&food.look==='soda')w.events.dispatchEvent(new CustomEvent('empty',{detail:{name:food.name}}))
  p.food=stats.snack||undefined;net.update()
}
// Before F picks up a crate (60). A room that uses the keys itself keeps its F.
onKey(59,e=>{
  if(e.code!=='KeyF'||!stats.snack||!free())return
  bite();return true
})
let held='',told=0
onFrame(308,()=>{
  if(p.dead>0)stats.snack=null
  p.food=stats.snack||undefined
  if(!stats.snack){held='';return seldom}
  if(!free())return
  const food=foodOf(stats.snack.k)
  if(held!==stats.snack.k){held=stats.snack.k;told=G.elapsed+6} // B2272: said once; the touch button and the menu keep it
  if(food&&G.elapsed<told)G.objective=(G.objective?G.objective+' · ':'')+'F '+(food.drink?'lonks':'amps')+' · '+food.name+' · '+stats.snack.left+' jäänud'
})
const mix=(a,b,u)=>a+(b-a)*u
// Draws what q holds on the actor o, after the walk cycle. Hidden while the hands do something else.
export function serveHand(o,q){
  const j=o.body?.userData.joints,s=q.food,food=s&&j&&foodOf(s.k)
  const on=!!food&&!q.ride&&!q.carry&&!q.aim&&!(q.weapon>0)&&!q.act&&!q.swimming&&!q.climb&&!o.pose&&!o.act
  if(o.snack&&(!on||o.snack.k!==s.k||o.snack.left!==s.left)){dispose(o.snack.g);if(o.snack.fork)dispose(o.snack.fork);o.snack=null}
  if(!on)return
  const onPlate=food.look==='plate',up=lift((net.now()-s.b)/1000)
  if(!o.snack){
    const f=Math.min(1,s.left/bitesIn(food)),g=onPlate?group(o.body,.02,1.04,-.5):serve(j,food.look,f,food.i)
    if(onPlate)looks.plate(g,f)
    let fork=null
    if(onPlate){fork=group(j.forearms[1],0,-.38,-.05);box(fork,0xc9ccd2,0,-.1,0,.02,.26,.02);orb(fork,0xa8581c,0,-.24,0,.08,.06,.08)}
    o.snack={k:s.k,left:s.left,g,fork}
  }
  // The right hand goes from before the chest to the mouth. The food stays level, a drink tips, and the
  // fork points down at the plate and then at the mouth.
  const [left,right]=j.arms,x=mix(.5,1.02,up),bend=mix(1.05,1.6,up)
  right.rotation.set(x,.3*up,-mix(.12,.34,up));j.forearms[1].rotation.set(bend,0,0)
  if(!onPlate){o.snack.g.rotation.x=-(x+bend)+(food.drink?.9*up:0);return}
  left.rotation.set(1.05,0,.5);o.snack.fork.rotation.x=-(x+bend)-1.3*up;j.body.rotation.x=-.06*(1-up)
}
testApi({snack:{give,get held(){return stats.snack},biteTime}})
