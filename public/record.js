// B2124: the player's police file (record-rules.js; the server keeps it, server/record.mjs, and says it as {toimik}): the part of the phone's
// page "Otsitav" that shows what stands in it and how one gets rid of it, the hearing over a video call, and giving oneself up in a chase.
import * as R from './record-rules.js'
import {crimes} from './chase.js'
import {cars as names} from './parody-names.js'
import {el,text,note,heading,list,row,keyed,actions,button,card} from './phone-ui.js'
import {current,onFile} from './known.js'
import {toast} from './hud.js'
import {labelsAt} from './areas.js'
import {G,p,w,net,ui,ask,town,down,distance,onSetup,onFrame,onPrompt,seldom,testApi} from './game.js'

const file=()=>net.record||null,send=o=>net.send({toimik:o})
export const rank=()=>file()?.rank||'puhas'
// More eyes are open where one is seen again and again.
let watched=1
export const watch=()=>watched

// ---- The page.
const hue=hex=>{ // a colour in a word
  const n=Number(hex)||0,r=n>>16&255,g=n>>8&255,b=n&255,hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo
  if(d<28)return hi<70?'must':hi<175?'hall':'valge'
  const h=((hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360
  return h<18||h>=340?'punane':h<42?hi<150?'pruun':'oranž':h<68?'kollane':h<165?'roheline':h<255?'sinine':h<300?'lilla':'roosa'
}
export const carName=v=>{const [type,color]=v.split('/');return (color?hue(color)+' ':'')+(names[type]||type)}
const cap=t=>t?t[0].toUpperCase()+t.slice(1):'',weight=n=>n<.12?'väike':n<.35?'keskmine':'suur'
export function parts(){
  const f=file();if(!f)return []
  const r=R.ranks[f.rank]||R.ranks.puhas,busy=w.wanted>0,wait=f.wait>net.now()?Math.ceil((f.wait-net.now())/6e4):0,also=[]
  if(f.photo)also.push(keyed(row({lead:'face',title:'Sinu pilt',sub:'Tehti vahistamisel. Näost tuntakse sind kohe ära, maskiga mitte.'}),'tpilt'))
  for(const v of f.cars)also.push(keyed(row({lead:'car',title:cap(carName(v)),sub:'On nimekirjas. Värvi see üle või sõida teisega.'}),'tauto'+v))
  if(f.clothes)also.push(keyed(row({lead:'clothes',title:f.same?'Need riided sinu seljas':'Riided, mida sa tihti kannad',sub:'On kirjas. Kanna midagi muud.'}),'triided'))
  for(const v of f.areas)also.push(keyed(row({lead:'plate',title:cap(v),sub:'Siin tegutsed sa tihti. Politsei hoiab silmad lahti.'}),'tkant'+v))
  return [heading('Toimik'),card(el('b','ph-big',r.name),text(r.text)),
    ...f.open.length?[list(...f.open.slice(0,6).map(([k,n])=>keyed(row({title:crimes[k],sub:R.cases[k].hurt?'Vägivald, lahendab ainult kohus':'Saab trahviga korda',value:weight(n)}),'t'+k)))]:[],
    ...also.length?[list(...also)]:[],
    ...f.open.length||f.photo?[heading('Kuidas puhtaks saada'),
      text((f.days?'Kui sa midagi uut ei tee, unustab politsei su '+(f.days===1?'homseks':f.days+' päevaga')+'.':'Leht on juba nii puhas, et sellest tüli ei tule.')+(busy?' Trahvi maksta ja kohtusse minna saab siis, kui sind enam ei otsita.':'')),
      f.fine||f.plea?actions(f.fine?button('Maksa trahv €'+f.fine,()=>send({pay:true}),busy?'':'go'):null,f.plea?button(wait?'Kohus '+wait+' min pärast':'Mine kohtusse',hearing):null):null,
      text('Tuttav Kadriorust võib ühe asja toimikust ära kaotada, kui sul on äpis Sõbrad sellist sõpra.')].filter(Boolean):[note('Kuritegusid ei ole kirjas.')]]
}
// The hearing: over a video call, as they are held now. Every answer says its price before it is chosen.
const pct=n=>Math.round(n*100)+' %'
export function hearing(){
  const f=file();if(!f?.plea)return
  if(w.wanted>0)return toast('Sind otsitakse. Kohus ootab.')
  if(f.wait>net.now())return toast('Kohtunik puhkab. Järgmine istung '+Math.ceil((f.wait-net.now())/6e4)+' min pärast')
  const title='Videokohus · kohtunik Haamer',first=f.open.slice(0,3).map(([k])=>crimes[k].toLowerCase()).join(', ')
  ui.choose(title,'Teid süüdistatakse: '+first+'. Kas tunnistate end süüdi? Palun lülitage mikrofon sisse.',[
    ['Tunnistan üles · €'+f.plea,()=>send({court:{plea:true}})],
    ['Eitan kõike · võimalus '+pct(f.chance[0]),()=>send({court:{}})],
    ['Võtan advokaadi · €'+R.LAWYER+' · võimalus '+pct(f.chance[1]),()=>send({court:{lawyer:true}})],
    ['Tulen teine kord',()=>{}]],{here:true,tale:true})
}
const said={trahv:o=>'Trahv €'+o.n+' makstud. Väiksemad asjad on korras',tunnistas:o=>'Kohtunik hindas ausust. Maksid €'+o.n,'õigeks':()=>'Õigeks mõistetud! Toimik läks hunti','süüdi':o=>'Süüdi. Maksid €'+o.n+', osa asju jäi kirja'}
const no={raha:o=>'Raha ei jätku, vaja €'+o.n,ootab:()=>'Kohtunik puhkab veel',otsitav:()=>'Enne peab otsimine läbi saama',pole:()=>'Midagi ei ole maksta'}
function heard(f){
  const had=net.recordWas;net.recordWas=f.rank
  if(f.did)toast(f.did.ok?said[f.did.did]?.(f.did):no[f.did.why]?.(f.did)||'Ei õnnestunud')
  else if(had&&had!==f.rank&&f.rank==='ohtlik')toast('Politsei peab sind nüüd ohtlikuks')
  onFile.redraw?.()
}

// ---- Giving oneself up: hands high, weapon down. Nobody shoots any more, and the arrest costs half (police-play.js).
const NEAR=26,MOST=25
let since=0,from=null
export const gave=()=>since>0
export function giveUp(){
  if(since||G.pinned||!(w.wanted>0)||p.ride||p.seat||down())return
  since=G.elapsed;from={x:p.x,z:p.z};G.gaveUp=true;p.aim=false;p.act={k:'up',t:net.now()};net.update()
  toast('Käed üleval. Seisa paigal, kuni nad kohale jõuavad')
}
function lower(){if(!since)return;since=0;G.gaveUp=false;if(p.act?.k==='up'){p.act=null;net.update()}}
export const over=lower
onFrame(399.5,()=>{ // before the police (400)
  if(!since)return seldom
  if(!(w.wanted>0)||w.game||down()||p.ride||p.seat)return lower()
  if(Math.hypot(p.x-from.x,p.z-from.z)>1.2||p.aim||G.elapsed-since>MOST){lower();toast('Lasid käed alla. Tagaajamine jätkub')}
})
onPrompt(243.17,()=>{
  if(!(w.wanted>0)||since||G.pinned||w.game||w.sight!=='seen'||p.ride||p.seat||down()||p.room!=='city')return false
  if(!G.officers.some(o=>distance(o.position)<NEAR))return false
  return ask('E','Anna alla · trahv on poole väiksem',giveUp)
})

// ---- A chase begins: a dangerous one is met with guns.
let was=0,at=0
onFrame(407.5,()=>{
  const n=w.wanted
  if(n>0&&!(was>0)){
    const k=Object.keys(crimes).find(k=>crimes[k]===w.crime)
    if(!w.armed&&R.armedFor(rank(),p,k)){w.armed=true;toast('Politsei tunneb sind. Relvad on väljas')}
  }
  was=n
  if(G.elapsed>=at){at=G.elapsed+5;const l=file()?.areas,t=l?.length&&town.current?.(p.x,p.z);watched=t?.areas&&l.includes(R.areaOf(labelsAt(t.areas,p.x,p.z)))?R.WATCH:1}
  return seldom
})
onSetup(()=>{net.onRecord=heard;onFile.parts=parts;onFile.ask=()=>send({view:true})})
testApi({record:{get file(){return file()},giveUp,gave,hearing,carName,current}})
