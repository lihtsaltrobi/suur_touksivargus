// B928: a caring task. Now and then a resident in need waits on the street with a
// "?" over their head; E opens a short talk, "Aitan" starts the task, U or the HUD
// button gives it up. Local to this player, like street conversations. Rules: care-rules.js.
import {group,person,sign,box,orb,dispose} from './art.js'
import {animal} from './animals.js'
import {inside} from './city.js'
import {needs,needFor,begin,accept,cancel,step,abandoned,reward,status,place,reach} from './care-rules.js'
import {ping,blip} from './sound.js'
import {toast} from './hud.js'
import {releaseMouse} from './input.js'
import {G,p,w,net,ui,stats,town,outside,onSetup,onFrame,onUi,onKey,onPrompt,ask,testApi,distance} from './game.js'

const every=30,wait=240
let n=0,t=null,fig=null,props=[],next=every,line=null,later=0,leaving=null
const ways=()=>[...town.tiles.values()].flatMap(q=>q.ways)
const ok=(x,z)=>!town.water?.(x,z)&&![...town.tiles.values()].some(q=>q.solids.some(b=>inside(b,x,z,.8)))
const say=text=>t.need.who+': „'+text+'“'

function clear(){
  if(fig)dispose(fig)
  for(const o of props)dispose(o)
  fig=null;props=[];t=null;next=G.elapsed+every
}
// The resident, with a "?" until helped and a heart after.
function build(){
  const at=t.at
  fig=group(outside,at.x,town.height(at.x,at.z),at.z,0)
  fig.body=person(fig,n%4)
  fig.mark=sign(fig,'?',0,2.45,0,.42,.5,'#ff5469','#ffffff',true)
  props=t.items.map(i=>{
    const g=group(outside,i.x,town.height(i.x,i.z),i.z,0)
    if(t.need.kind==='cat'){animal(g,'cat',1);sign(g,'Miisu',0,.9,0,.7,.24,'#fff3b0','#3a2a08',true)}
    else orb(g,[0xe23b3b,0xf4f4f0,0xb07a3c][props.length%3],0,.12,0,.22,.22,.22)
    return g
  })
}
function spawn(i=n,r=Math.random,near,far){
  const need=needFor(i),spot=place(need,ways(),p.x,p.z,r,ok,near,far)
  if(!spot)return null
  if(fig)clear()
  t=begin(need,spot.at,spot);t.since=G.elapsed;build();return t
}
function talk(){
  if(!t||t.phase!=='ask')return
  releaseMouse();blip()
  ui.choose(t.need.who,t.need.lines.join('\n'),[
    ['Aitan',()=>{if(t?.phase!=='ask')return;t=accept(t);fig.mark.visible=false;toast(say('Aitäh, et peatusid!'))}],
    ['Mitte praegu',()=>{if(t){later=G.elapsed+20;toast(say(t.need.later))}}],
  ])
}
// Given up from the HUD or with U: a neutral word and they walk on alone.
function quit(){
  if(t?.phase!=='help')return false
  toast(say(t.need.later)+' · abi jäi pooleli');t=cancel(t);clear();return true
}
function thank(){
  const sum=reward(t)
  stats.money+=sum;ping();n++
  toast(say(t.need.thanks)+' · +€'+sum)
  fig.mark.visible=false;sign(fig,'♥',0,2.45,0,.5,.5,'#ff5469','#ffffff',true)
  leaving={o:fig,until:G.elapsed+4};fig=null;t=null;clear()
}

onSetup(()=>{
  line=document.createElement('div');line.id='care';line.hidden=true
  line.innerHTML='<span></span><button type="button"><kbd>U</kbd>Loobu</button>'
  line.querySelector('button').onclick=e=>{e.currentTarget.blur();quit()}
  document.body.append(line)
})
// Not while riding: U there buys turbo (rides.js).
onKey(53,e=>e.code==='KeyU'&&!w.game&&!ui.modal&&!p.ride&&quit())
// After the pickups, before rides, the office and street talk.
onPrompt(77,()=>t?.phase==='ask'&&!w.game&&!p.ride&&G.elapsed>=later&&distance(t.at)<reach&&ask('E','Räägi · '+t.need.who+' vajab abi',talk))
onFrame(246,dt=>{
  if(leaving&&G.elapsed>leaving.until){dispose(leaving.o);leaving=null}
  if(w.game||p.room!=='city'){if(t)clear();return}
  if(!t){
    // Now and then, near the player.
    if(G.elapsed<next)return
    next=G.elapsed+every
    if(Math.random()<.45)spawn()
    return
  }
  if(t.phase==='ask'){
    fig.body.userData.animate?.(G.elapsed,false,false,false)
    fig.rotation.y=Math.atan2(p.x-t.at.x,p.z-t.at.z)
    if(distance(t.at)>200||G.elapsed-t.since>wait)clear()
    return
  }
  const was=t.at;t=step(t,p,dt)
  const moved=Math.hypot(t.at.x-was.x,t.at.z-was.z)
  fig.position.set(t.at.x,town.height(t.at.x,t.at.z),t.at.z)
  if(moved>1e-4)fig.rotation.y=Math.atan2(t.at.x-was.x,t.at.z-was.z)
  fig.body.userData.animate?.(G.elapsed*(moved?6:1),moved>1e-4,false,false)
  t.items.forEach((i,k)=>{if(i.got)props[k].visible=false})
  if(t.phase==='done')return thank()
  if(abandoned(t,p)){toast(say('Ah, küll ma ise hakkama saan.'));clear()}
})
onUi(310,()=>{
  if(!line)return
  const text=w.game?'':status(t,p)
  line.hidden=!text
  if(line.firstChild.textContent!==text)line.firstChild.textContent=text
})
testApi({care:{
  get task(){return t},get n(){return n},needs,
  // A resident of need i near the player, 3–20 m away.
  spawn:i=>{const s=spawn(i,()=>0,3,20);if(s)s.since=G.elapsed;return s&&{x:s.at.x,z:s.at.z,goal:s.goal,items:s.items}},
  talk,quit,line:()=>line.hidden?'':line.firstChild.textContent,prompt:()=>G.action?.label,
}})
