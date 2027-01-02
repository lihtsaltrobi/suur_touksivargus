// B2122: what the police know of the player (known-rules.js): the page says who saw which trait, the server keeps it (server/wanted.mjs
// saw) and sends it back as {teada}. The things known stand as signs under the stars; the phone's page "Otsitav" (a press on the signs
// opens it) says where each was learnt and what helps against it, and there the mask from Alma äri goes on and off.
import {traits,keys,sources,looks,visible,learn,any,fresh,recognised,haste,masked} from './known-rules.js'
import {pursuit,sightText} from './chase.js'
import {enclosed} from './physics.js'
import {el,mount,card,text,note,heading,list,row,redraw,keyed,actions,button,empty} from './phone-ui.js'
import {signs} from './known-signs.js'
import {mates} from './map-view.js'
import {toast} from './hud.js'
import {G,p,w,net,onSetup,onFrame,phoneApp,seldom,testApi} from './game.js'

export const shut=()=>enclosed(p.ride||p.seat?.type)
let now=null,at=-1
// How the player looks now, worked out at most ten times a second.
export function current(){
  if(G.elapsed-at<.1&&now&&G.elapsed>=at)return now
  at=G.elapsed;let n=0
  for(const q of w.others||[])if((q.room??'city')==='city'&&Math.hypot(q.x-p.x,q.z-p.z)<15&&mates.of(q))n++
  return now=looks(p,{plate:p.ride?G.rideId:'',mates:n})
}
export const known=()=>net.known||(net.known={})
const front=(e,d)=>d>.01?(-Math.sin(p.a)*(e.x-p.x)-Math.cos(p.a)*(e.z-p.z))/d:1
// Whether the eye e, d metres off, knows the player again.
export const knows=(e,d,run=false)=>recognised(known(),p,current(),{d,front:front(e,d),shut:shut(),run})
// What somebody at e can make out: the traits' keys.
export const noticed=(e,d)=>visible(p,current(),{d,front:front(e,d),shut:shut()})
const wait=new Map() // by → the traits not told yet
let sendAt=0
export function report(ks,by){
  const l=current(),news=ks.filter(k=>l[k]&&known()[k]?.v!==l[k]);if(!news.length)return
  net.known=learn(fresh(known(),net.now()),l,news,by,net.now());draw()
  const s=wait.get(by)||new Set();for(const k of news)s.add(k);wait.set(by,s)
}
export const told=(e,d,by)=>report(noticed(e,d),by)
export const spread=()=>haste(known(),p,any(known())?current():null)
onFrame(402,()=>{
  if(!wait.size)return seldom
  if(G.elapsed<sendAt)return
  sendAt=G.elapsed+.3
  const [by,s]=wait.entries().next().value;wait.delete(by)
  if(net.online)net.send({crime:{saw:[...s],by}})
})

// ---- The mask: bought once, kept, on and off by hand.
const OWN='touks.mask'
export const ownsMask=()=>{try{return localStorage.getItem(OWN)==='1'}catch{return masked(p)}}
export function gotMask(){try{localStorage.setItem(OWN,'1')}catch{}wearMask(true)}
export function wearMask(on){
  const {mask,...rest}=p.profile||{};p.profile=on?{...rest,mask:1}:rest;at=-1;net.update();draw()
  toast(on?known().face?'Mask on ees. Sinu nägu nad juba teavad.':'Mask on ees. Nägu ei näe keegi.':'Võtsid maski eest')
}

// ---- The signs under the stars.
let shown='',box=null,open=false
// B2124: the police file (record.js) stands on the same page: its parts, and the word that one looks at it.
export const onFile={parts:()=>[],ask(){},redraw(){if(open)page()}}
export function draw(){
  const k=known(),l=any(k)?current():null,list_=w.wanted>0?keys.filter(q=>k[q]).map(q=>[q,k[q].v===l[q]&&!(q==='face'&&masked(p))]):[],mark=list_.join()
  if(mark!==shown){shown=mark;signs(list_)}
  if(open)page()
}
const ago=t=>{const s=Math.max(0,(net.now()-t)/1000);return s<60?'äsja':Math.round(s/60)+' min tagasi'}
function page(){
  const k=fresh(known(),net.now()),l=current(),wanted=w.wanted>0,own=ownsMask(),on=masked(p)
  redraw(box,
    wanted?card(el('b','ph-big','★'.repeat(Math.ceil(w.wanted/10))),text([w.crime,sightText[w.sight]].filter(Boolean).join(' · '))):note(any(k)?'Praegu ei otsi sind keegi, aga seda mäletavad nad veel.':''),
    ...any(k)?[heading('Mida nad sinust teavad'),list(...keys.filter(q=>k[q]).map(q=>{
      const e=k[q],same=e.v===l[q]&&!(q==='face'&&on)
      return keyed(row({lead:q,title:traits[q].name,sub:sources[e.by][0].toUpperCase()+sources[e.by].slice(1)+' · '+ago(e.at)+(same&&wanted?'. '+traits[q].change:''),value:q==='face'&&on&&e.v===l[q]?'kaetud':same?'klapib':'vana info'}),'k'+q)
    }))]:[empty('face',wanted?'Nad teavad ainult kohta':'Praegu sind ei otsita',wanted?'Kao siit enne, kui keegi sind lähemalt näeb.':'')],
    heading('Mask'),own?actions(button(on?'Võta mask eest':'Pane mask ette',()=>wearMask(!on),on?'':'go')):text('Alma äris müüakse kootud näomaske. Pane see ette enne tegu, siis ei tea keegi su nägu.'),...onFile.parts())
}
onSetup(()=>{
  ;({box}=mount('otsitav','Otsitav'))
  phoneApp.addApp('otsitav',{title:'Otsitav',el:box,when:()=>w.wanted>0||any(known())||ownsMask(),show:v=>{open=v;if(v){onFile.ask();page()}}})
  net.onKnown=()=>{at=-1;draw()}
})
let next=0
onFrame(406,()=>{if(G.elapsed<next)return seldom;next=G.elapsed+.5;if(shown||w.wanted>0||open)draw();return seldom})
testApi({known:{get all(){return known()},current,knows,noticed,report,wearMask,gotMask,get signs(){return shown}}})
