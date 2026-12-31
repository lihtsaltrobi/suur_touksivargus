// B2317: what the page knows of the bank's deals (server/deals.mjs): the day's offers and one's own open deal. The page only asks. An act names
// the deal and its count, so it is told again after a break in the line until it is answered, and still counts once.
import {euro,firms} from './deal-rules.js'
import {earned} from './earn.js'
import {toast} from './hud.js'
import {active as scene} from './cutscene.js'
import {onSetup,onUi,testApi,net} from './game.js'

export let view=null
export const changed=[]
let waiting=null,asked=0,owner=''
const KEY='tehing-loeti'
const now=()=>performance.now()
export const open=()=>view?.open||null
export const busy=()=>!!waiting
// then({ok, error, say, good, over, view}): the answer to this act alone; one that was done already by another tab has neither ok nor error.
export function send(op,o={},then=()=>{}){
  if(waiting)return false
  if(!net.online){toast('Pole ühendust');return false}
  const s=open();waiting={o:{op,...s&&op!=='take'?{id:s.id,n:s.n}:{},...o},at:now(),tries:0,then};net.send({deals:waiting.o});return true
}
export function look(force){if(!net.online||!force&&now()<asked)return;asked=now()+5000;net.send({deals:{view:true}})}
const seen=()=>{try{return localStorage.getItem(KEY)||''}catch{return ''}},see=id=>{try{localStorage.setItem(KEY,id)}catch{}}
// How a deal ended, in one line. d: euros more or less than one put in.
export const told=l=>firms[l.firm].name+' · '+(l.how==='good'?'läks hästi · +'+euro(l.d):l.how==='bad'?'läks halvasti · kaotasid '+euro(-l.d):'tehing lõpetatud · tasu '+euro(-l.d))
function receive(m){
  const first=!view;view=m.view||view
  const w=waiting&&m.op===waiting.o.op?waiting:null
  if(w&&m.error==='Oota hetk'&&w.tries<5){w.at=now()-3400;return} // told again soon
  if(w)waiting=null
  const l=view?.last
  if(l&&l.id!==seen()){
    // One that ended while nobody looked, or on another device, is told once; an old one of a new browser is not.
    if(l.how==='good'&&(w||!first))earned(l.d,'deal')
    if(!w&&(!first||Date.now()-l.at<864e5))toast('📱 Pank: '+told(l))
    see(l.id)
  }
  if(w){if(m.error)toast(m.error);w.then(m)}
  for(const f of changed)f()
}
onSetup(()=>{net.onDeals=receive})
onUi(463,()=>{
  if(!net.online||!net.uid||scene()||document.getElementById('loading')?.hidden===false)return
  if(owner!==net.uid){owner=net.uid;view=null;waiting=null;asked=0}
  if(!view)look()
  if(waiting&&now()-waiting.at>4000){
    if(++waiting.tries>4){const w=waiting;waiting=null;toast('Ühendus katkes. Proovi uuesti.');w.then({});look(true);return}
    waiting.at=now();net.send({deals:waiting.o})
  }
})
testApi({deals:{get view(){return view},get waiting(){return waiting},send,look,test:o=>net.send({deals:{test:o}})}})
