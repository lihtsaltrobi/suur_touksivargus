// B2111: the honest road of the waste firm's story on the page (rules: waste-clean-rules.js; server: waste-story.mjs deed()): the tab „Jaam“ of the
// firm's page with the city's sorting plant, whose machines the owner puts in order, its boiler, the other towns, what Virve has written down,
// and whoever stands at the door. On the family's road only her last word comes here. The missions are missions/hange.js …, their calls
// waste-clean-calls.js.
import {C,cities,machines,loads,sells,energyWord,towns,hows,visits,riskWords,jobs,ends} from './waste-clean-rules.js'
import {again} from './waste-clean-calls.js'
import {story,free,guide,ours} from './waste-story.js'
import {missionOf} from './missions.js'
import {firm} from './waste-firm.js'
import {redraw,way} from './business.js'
import {sites} from './waste-story-places.js'
import {spell} from './business-rules.js'
import {el,card,heading,text,note,row,list,button,actions,facts,segmented,figure} from './phone-ui.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {net,ui,phoneApp,onUi,testApi} from './game.js'

const now=()=>net.now(),aus=()=>story.view?.aus
let waiting=null,line=null,to='soe',knock=0,told='',place='',sure=''
function send(op,o={}){
  if(!net.online)return toast('Pole ühendust')
  if(waiting)return
  waiting={o:{op,key:'c'+Math.random().toString(36).slice(2,10)+Date.now().toString(36),...o},at:now()+4000,tries:0};net.send({jlugu:{aus:waiting.o}});redraw(true)
}
story.heard.push(o=>{
  if(o.did&&o.did.key===waiting?.o.key){waiting=null;if(o.did.error)toast(o.did.error);else{sound.ping();if(o.did.said)toast(o.did.said)}}
  if(o.stir==='back'&&aus()?.tale){sound.ping();toast(aus().tale);phoneApp?.mark('firma',1)}
  const e=aus()?.event,id=e?e.id+e.at:''
  if(id&&id!==told){told=id;knock=performance.now()+(o.stir?1500:14e3);phoneApp?.mark('firma',1)}
  redraw(true)
})
// What somebody warns of is said before it is done, and asked once more.
const ways=(e,then)=>e.ways.map(q=>[q.text,()=>q.warn?setTimeout(()=>warned(q),50):then(q.id)])
const meet=way=>send('meet',{way})
function warned(q){ours();ui.choose('Hoiatus',q.warn,[['Tee ikka',()=>meet(q.id)],['Mõtlen veel',()=>setTimeout(door,50)]],{here:true})}
function door(){
  const e=aus()?.event,v=visits[e?.id];if(!v)return
  sound.ping();ui.choose(v.title,v.text,ways(e,meet),{here:true,sudden:true})
}
onUi(620.997,()=>{
  if(waiting&&now()>waiting.at&&net.online){if(++waiting.tries>3){waiting=null;toast('Server ei vasta');redraw(true)}else{waiting.at=now()+4000;net.send({jlugu:{aus:waiting.o}})}}
  if(knock&&performance.now()>knock&&free()){knock=0;door()}
})

// The plant itself (waste-plant.js) shows and sets the same order.
export const plant={
  view:aus,city:()=>!!aus()?.city,running:()=>!!aus()?.order,line:()=>{const p=aus();return p&&'line' in p?p.order?p.order.line:line??p.line:null},
  swap(i,j){const p=aus();if(!p?.line||p.order)return;line??=[...p.line];[line[i],line[j]]=[line[j],line[i]];redraw(true)},
  start:to=>send('run',{line:[...line??aus().line],to})
}
// ---- The tab.
const go=(t,fn,kind='go',ic)=>{const b=button(t,fn,kind,ic);b.disabled=!!waiting;return b}
// Pressed once it says what the warning is, pressed again it is done.
const risky=(id,t,warn,fn)=>go(sure===id?'Tee ikka · '+t:t,()=>{if(sure===id){sure='';fn()}else{sure=id;toast(warn);redraw(true)}},'')
const visitor=()=>{const e=aus()?.event,v=visits[e?.id];return v?[card(el('b','ph-big',v.title),text(v.text),...e.ways.flatMap(q=>q.warn?[risky('meet'+q.id,q.text,q.warn,()=>meet(q.id)),note(q.warn)]:[go(q.text,()=>meet(q.id),'')]))]:[]}
function belt(p){
  line??=[...p.line]
  const load=loads[p.load],left=p.next-now()
  if(p.order){const o=loads[p.order.load];return card(el('b','ph-big',o.name),text(p.order.line?p.order.line.map(k=>machines[k].name).join(' → '):'Kõik katlasse'),note('Lint jookseb veel '+spell(Math.max(6e4,p.order.until-now()))+'.'))}
  if(left>0)return card(text(p.tale||'Tänane koorem on läbi.'),note('Uus koorem '+spell(left)+' pärast.'))
  const swap=(i,j)=>{plant.swap(i,j);sound.blip()}
  return card(el('b','ph-big',load.name),text(load.line),
    list(...line.map((k,i)=>row({title:(i+1)+'. '+machines[k].name,sub:machines[k].line,value:i?'↑':'',...i&&{fn:()=>swap(i,i-1)}}))),
    note('Vajuta masinale ja see liigub ettepoole. Koorem läheb läbi ülevalt alla.'),
    p.sells&&segmented(Object.keys(sells).map(id=>({id,text:sells[id].name})),to,id=>{to=id;redraw(true)},{label:'Kuhu soe läheb'}),
    p.sells&&note(sells[to].line+' · täna '+energyWord(p.sells[to])),
    actions(go('Lint käima',()=>send('run',{line:[...line],to:p.boiler?to:''}))),
    p.boiler&&risky('burn','Kõik sorteerimata katlasse','Virve: „Korsten on kõrge. Seda näeb igaüks.“',()=>send('run',{line:null,to})))
}
export function page(){
  const s=story.view,p=aus();if(!p)return []
  const out=[...visitor()],done=s.chose.ots,n=p.risks.length
  if(done&&ends[done])out.push(card(el('b','ph-big',ends[done].name),text(ends[done].line)))
  if(p.city){
    out.push(card(figure('Linna leping',cities[p.city].name[0].toUpperCase()+cities[p.city].name.slice(1),p.wait>0?'Virve ütleb, et enne viimast õhtut peab jaam veel '+(p.wait===1?'ühe koorma':p.wait+' koormat')+' läbi laskma.':'')))
    out.push(heading('Sorteerimisjaam'),belt(p),actions(button('Näita teed jaama',()=>{way(sites.jaam.name,sites.jaam);toast('Kaardil: '+sites.jaam.name)},'','route')))
    if(p.faults?.length&&!p.order)out.push(note('Eelmisel korral: '+p.faults.join(' ')))
    if(!p.boiler)out.push(card(text('Mida sorteerida ei saa, selle saaks ära põletada. Soe läheks majadesse või elektriks. Siis saab osta ka elektriautosid.'),actions(go('Osta katel · €'+C.boiler,()=>send('buy',{what:'katel'}),''))))
    if(s.done.includes('plaan')){
      const free=Object.keys(towns).filter(id=>!p.towns[id])
      out.push(heading('Teised linnad'))
      const own=Object.entries(p.towns);if(own.length)out.push(list(...own.map(([id,how])=>row({title:towns[id],sub:{osta:'Sinu firma ja kohalik kass',koos:'Pooleks kohalikega',alla:'Kohalik vedaja andis alla'}[how],value:'€'+hows[how].brings}))))
      if(free.length){if(!free.includes(place))place=free[0];out.push(card(segmented(free.map(id=>({id,text:towns[id]})),place,id=>{place=id;redraw(true)},{label:'Linn'}),
        ...Object.entries(hows).map(([id,h])=>h.warn?risky('town'+id,h.name+' · €'+h.cost,h.warn,()=>send('town',{id:place,how:id})):go(h.name+' · €'+h.cost,()=>send('town',{id:place,how:id}),'')),
        note('Iga linn toob koorma juurde, kui lint käib.')))}
    }
  }
  const l=Object.keys(jobs).filter(id=>s.done.includes(id)&&p.again)
  if(l.length)out.push(heading('Tööd uuesti'),list(...l.map(id=>{const left=(p.again[id]||0)-now();return row({title:missionOf(id).title,sub:left>0?'Uuesti '+spell(left)+' pärast':again[id],value:left>0?'':'€'+jobs[id].pay/2,...left<=0&&{fn:()=>guide(id)}})})))
  out.push(heading('Virve vihik'),card(text(riskWords[Math.min(n,4)]),n>0&&list(...p.risks.map(t=>row({title:t})))))
  out.push(actions(button('Tagasi firma juurde',()=>firm.show('now'),'')))
  return out.filter(Boolean)
}
firm.clean=page
// The line about it on the first page of the firm, on both roads.
story.clean=()=>{
  const s=story.view,p=aus();if(!p)return []
  if(!p.city&&!p.event&&!s.chose.ots)return []
  const e=p.event,d=ends[s.chose.ots],ready=p.city&&!p.order&&p.next<=now()
  return [card(el('b','ph-big',d?d.name:p.city?'Sorteerimisjaam':visits[e.id].title),text(e?visits[e.id].title+'.':d&&!ready?d.line:ready?'Täna ootab: '+loads[p.load].name.toLowerCase()+'.':p.order?'Lint jookseb.':p.city?p.tale||'Lint puhkab.':''),
    ...p.city||e?[actions(button(e?'Vasta':'Mine jaama',()=>firm.show('jaam'),e||ready?'go':''))]:[])]
}
testApi({wasteClean:{page,send,door,get waiting(){return waiting},set line(l){line=l},get line(){return line}}})
