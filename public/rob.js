// B870: Rööv. On foot within 2 m of another player, E takes 20% of their cash (not the bank
// account). The server judges reach, calm mode and the victim's 10-minute rest, asks the
// victim's tab to hand the money over under a transfer id, and tells everyone the result.
import {rob,robbable,pocket} from './rob-rules.js'
import {crimes} from './chase.js'
import {offend} from './police-play.js'
import {report} from './bank.js'
import {toast} from './hud.js'
import {T,sign,dispose} from './art.js'
import * as sound from './sound.js'
import {G,onSetup,onPrompt,onFrame,ask,testApi,p,w,net,stats,scene,distance,down,seldom} from './game.js'
import {earn} from './earn.js'
import {mates} from './map-view.js'

const give=pocket(),paid=new Set(),log=[],pops=[]
// Players robbed lately (id → server time it ends), so the prompt skips them.
const resting=new Map()
const why={'self-calm':'Rahulikus režiimis ei saa röövida · P',calm:'Rahulikku mängijat ei saa röövida',away:'Eemal olevat mängijat ei saa röövida','on-foot':'Röövida saab ainult jalgsi',
  inside:'Sõidukis olijat ei saa röövida',down:'Praegu ei saa röövida',far:'Liiga kaugel',invalid:'Rööv ebaõnnestus'}
const min=ms=>Math.max(1,Math.ceil(ms/60000))
export function attempt(id){
  if(w.game)return
  const q=w.others.find(o=>o.id===id)
  const ruling=q?robbable({...p,id:net.id},{...q,room:p.room},net.now(),0):'invalid'
  // The server has the last word; the client only spares a pointless request.
  if(ruling!=='ok'&&ruling!=='far')return toast(why[ruling])
  net.send({pos:p,rob:{on:id}})
}
// The rest of a victim robbed lately, or another refusal from the server.
function refused(v){
  log.push({error:v.error,on:v.on})
  if(v.error==='rest')resting.set(v.on,net.now()+v.left)
  toast(v.error==='rest'?w.name(v.on)+' on hiljuti röövitud · uuesti '+min(v.left)+' min pärast':why[v.error]||why.invalid)
}
// Asked by the server: hand over the cash once per id (a repeat answers the same amount).
function handOver(a){
  const {n,again}=give(a.id,stats)
  net.send({rob:{id:a.id,n}})
  if(again)return
  log.push({lost:n,by:a.by})
  report(true)
  toast(n?(a.name||w.name(a.by))+' röövis sinult '+n+' €':(a.name||w.name(a.by))+' üritas sind röövida · taskud tühjad')
}
// B1496: d.paid means the server moved the money between the two purses itself; the victim learns it here.
function settled(d){
  log.push({done:d})
  if(d.n>0)resting.set(d.on,d.at+rob.every)
  if(d.paid&&d.on===net.id&&!paid.has(d.id)){
    paid.add(d.id);log.push({lost:d.n,by:d.by})
    toast(d.n?(d.name||w.name(d.by))+' röövis sinult '+d.n+' €':(d.name||w.name(d.by))+' üritas sind röövida · taskud tühjad')
  }
  if(d.by===net.id&&!paid.has(d.id)){
    paid.add(d.id)
    if(d.n>0){if(!d.paid)earn(stats,d.n,'rob');report(true);offend(crimes.robbery);sound.ping()}
    toast(d.n?'Röövisid '+d.n+' € · '+w.name(d.on):w.name(d.on)+' taskud on tühjad · alla '+rob.least+' €')
  }
  if(d.n>0)pop(d)
}
// RÖÖV! and the sum rising over the victim, seen by everyone near.
function pop(d){
  if(distance(d)>80)return
  const g=new T.Group();g.position.set(d.x,d.y,d.z)
  const label=sign(g,'RÖÖV!  −'+d.n+' €',0,2.8,0,1.9,.42,'#ffcf33','#5a1010',true)
  label.material.depthTest=false;label.renderOrder=10
  scene.add(g);pops.push({g,label,born:G.elapsed});rising()
}
const rising=onFrame(219,()=>{
  if(!pops.length)return seldom
  for(let i=pops.length;i--;){
    const f=pops[i],age=G.elapsed-f.born
    f.label.position.y=2.8+age*.35
    f.label.material.opacity=Math.min(1,Math.max(0,(2.2-age)/.6))
    if(age>2.2){dispose(f.g);pops.splice(i,1)}
  }
})
onSetup(()=>{
  net.onRob=v=>{
    if(v.ask)handOver(v.ask)
    if(v.error)refused(v)
    if(v.done)settled(v.done)
  }
})
// After the vehicle, crate and animal prompts, before graffiti: the nearest player on foot. B1740: never one's own gang.
onPrompt(196,()=>{
  if(w.game||p.ride||p.seat||p.carry||p.swimming||p.chill||down())return
  const q=w.others.filter(o=>!o.ride&&!o.seat&&!o.bus&&!o.chill&&!o.away&&!(o.dead>0)&&!mates.of(o)&&!(resting.get(o.id)>net.now())&&distance(o)<=rob.range&&Math.abs((o.y??p.y)-p.y)<1.2)
    .sort((u,v)=>distance(u)-distance(v))[0]
  return q&&ask('E','Rööv · '+w.name(q.id),()=>attempt(q.id))
})
testApi({rob:{attempt,log,spec:rob,get pops(){return pops.length}}})
