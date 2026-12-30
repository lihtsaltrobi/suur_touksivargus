// B2249: the pay of the long stories on the page (tale-rules.js, server/tales.mjs): a story says when it begins, is given up and
// ends; the server looks at the way and pays. An end the server has not answered yet is kept in this browser and told again, after a
// lost connection or a reload too, so it is paid once whatever happens.
import {taleOf,payFor,payText,nextText,firstPay} from './tale-rules.js'
import {earned,earn} from './earn.js'
import {toast} from './hud.js'
import {ping} from './sound.js'
import {net,stats,onSetup,onUi,testApi} from './game.js'

const KEY='lugude-lopud'
let view=null,ends=[],owner='',next=0
const send=o=>net.online&&net.send({tales:o})
function load(){const who=net.uid||'';if(owner===who)return;owner=who;view=null;next=0;try{const l=JSON.parse(localStorage.getItem(KEY)||'{}')[who];ends=Array.isArray(l)?l.filter(e=>taleOf(e?.id)&&typeof e.run==='string').slice(0,20):[]}catch{ends=[]}}
function save(){try{const all=JSON.parse(localStorage.getItem(KEY)||'{}');if(ends.length)all[owner]=ends;else delete all[owner];localStorage.setItem(KEY,JSON.stringify(all))}catch{}}
const had=id=>view?.had?.[id]||{first:false,today:0}
// What a run that ends now would pay this player, and the words for who offers it.
export const payNow=id=>payFor(taleOf(id),had(id))
export const offered=id=>{const n=payNow(id);return n?'+€'+n:'täna rahata'}
export const all=id=>payText(taleOf(id))
export function begin(id){load();send({begin:id})}
export function quit(id){load();send({quit:id})}
export const running=id=>!!view?.open?.[id]
export const known=()=>!!view
// The end. Without a run at the server (a story begun before B2249, or away from the server) it pays as it always did: old, its reason.
export function end(id,old,reason){
  load();const run=view?.open?.[id]
  if(!run)return old?earn(stats,old,reason):0
  const n=payNow(id);ends.push({id,run,old,reason});save();next=0;tick();return n
}
const settled=run=>{const i=ends.findIndex(e=>e.run===run);if(i<0)return null;const [e]=ends.splice(i,1);save();return e}
function heard(m){
  load();if(m.view)view=m.view
  if(m.end){
    const e=settled(m.end.run);if(!e)return // told already
    if(m.end.euros){earned(m.end.euros,'tale');ping()}
    toast(taleOf(m.end.id).title+' · '+(m.end.euros?(m.end.first?'esimene kord · ':'')+'+€'+m.end.euros:'tehtud')+(m.end.next?' · '+m.end.next:''))
  }
  if(m.wait)next=Date.now()+m.wait+500
  if(m.error&&m.run){const e=settled(m.run);if(!e)return;send({quit:e.id});if(e.old)earn(stats,e.old,e.reason);toast(taleOf(e.id).title+' · ühendus katkes teel'+(e.old?' · +€'+e.old:', seekord raha ei tule'))}
}
function tick(){
  if(!net.online||!net.uid)return;load()
  const now=Date.now();if(now<next)return
  if(!view){next=now+4000;return send({view:true})}
  if(ends.length){next=now+4000;send({end:{id:ends[0].id,run:ends[0].run}})}
}
onSetup(()=>{net.onTales=heard})
addEventListener('touks-back',()=>{next=0})
onUi(462,tick)
testApi({tales:{get view(){return view},get ends(){return ends},begin,end,quit,payNow,heard,first:id=>firstPay(taleOf(id)),nextText}})
