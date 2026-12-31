// B2110: the mafia road of the waste firm's story on the page (rules: waste-family-rules.js; server: waste-story.mjs act()): the tab „Pere“ of the
// firm's page with the jar, the black book, what one has found out and whom one sends; and whoever stands at the door. The missions are
// missions/istung1.js …, their calls waste-family-calls.js.
import {F,jobs,orders,ranks,heatWords,visits,suspects,testLine,jobNames,keeper,lastWords,familyEnd} from './waste-family-rules.js'
import {again} from './waste-family-calls.js'
import {story,free,guide} from './waste-story.js'
import {missionOf} from './missions.js'
import {firm} from './waste-firm.js'
import {redraw} from './business.js'
import {spell} from './business-rules.js'
import {el,card,heading,text,note,row,list,button,actions,figure,facts,euros,inline,segmented} from './phone-ui.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {net,ui,phoneApp,onUi,testApi} from './game.js'

const now=()=>net.now(),pere=()=>story.view?.pere,worker=()=>story.view?.worker?.name||'Töötaja'
const nameOf=who=>who==='tootaja'?worker():suspects[who].name
let waiting=null,who='kenno',sum=null,knock=0,told=''
function send(op,o={}){
  if(!net.online)return toast('Pole ühendust')
  if(waiting)return
  waiting={o:{op,key:'p'+Math.random().toString(36).slice(2,10)+Date.now().toString(36),...o},at:now()+4000,tries:0};net.send({jlugu:{pere:waiting.o}});redraw(true)
}
// What the server says besides the state: an answer to what was asked, or that something has happened.
story.heard.push(o=>{
  if(o.did&&o.did.key===waiting?.o.key){const op=waiting.o.op;waiting=null;if(o.did.error)toast(o.did.error);else{sound.ping();if(op==='wash'&&sum)sum.input.value='';if(o.did.said)toast(o.did.said)}}
  if(o.stir==='back'){sound.ping();toast(pere()?.tale||'');phoneApp?.mark('firma',1)}
  const e=pere()?.event,id=e?e.id+e.at:''
  if(id&&id!==told){told=id;knock=performance.now()+(o.stir?1500:14e3);phoneApp?.mark('firma',1)}
  redraw(true)
})
function door(){
  const e=pere()?.event,v=visits[e?.id];if(!v)return
  sound.ping();ui.choose(v.title,v.text,e.ways.map(q=>[q.text,()=>send('meet',{way:q.id})]),{here:true,sudden:true})
}
onUi(620.994,()=>{
  if(waiting&&now()>waiting.at&&net.online){if(++waiting.tries>3){waiting=null;toast('Server ei vasta');redraw(true)}else{waiting.at=now()+4000;net.send({jlugu:{pere:waiting.o}})}}
  if(knock&&performance.now()>knock&&free()){knock=0;door()}
})

// ---- The tab.
const go=(t,fn,kind='go',ic)=>{const b=button(t,fn,kind,ic);b.disabled=!!waiting;return b}
export function page(){
  const s=story.view,p=pere();if(!p)return []
  const out=[],e=p.event,v=visits[e?.id],end=familyEnd({...s,pere:p}),c=s.chose
  if(v)out.push(card(el('b','ph-big',v.title),text(v.text),...e.ways.map(q=>go(q.text,()=>send('meet',{way:q.id}),''))))
  out.push(card(el('b','ph-big',end?lastWords[end.lopp].split('.')[0]:ranks[p.rank]||'Uus nägu lauas'),end&&text(lastWords[end.lopp].split('. ').slice(1).join('. ')),text(heatWords[p.warm])))
  if(!p.rank)return [...out,note('Kõik algab tagumisest lauast.'),back()]
  // The jar and the book.
  const jar=card(figure('Hapukapsapurk','€'+p.black,p.rank<2?'Selle raha eest ei saa veel midagi. Paistab silma.':'Oma rahaks saab see ainult läbi firma raamatu.'))
  if(p.rank>1){
    sum??=euros('Summa','');const much=()=>Math.floor(+sum.input.value)||0,k=keeper(c)
    jar.append(inline(sum.box,go('Kirjuta erivedudesse',()=>much()?send('wash',{n:much()}):toast('Kirjuta summa'))),
      actions(go('Nii palju, kui raamat kannatab · €'+Math.min(p.left,p.black),()=>Math.min(p.left,p.black)>=10?send('wash',{n:Math.min(p.left,p.black)}):toast(p.black<10?'Purk on tühi':'Tänaseks aitab. Raamat on täis'),'')),
      facts(['Raamat kannatab täna veel','€'+p.left],['Raamatut peab',k.name+', võtab '+Math.round(k.cut*100)+'%']),
      note('Rohkem võib ka kirjutada, aga siis hakkab Sääsk lugema ja vaikimine maksab lisaks.'))
  }
  out.push(jar)
  // The boss's people.
  if(p.rank>2){
    if(!p.hands.includes(who))who=p.hands[0]
    const far=p.next-now()
    out.push(heading('Käsk'),p.order?card(text(nameOf(p.order.who)+' on väljas: '+orders[p.order.job].name.toLowerCase()+'.'),note('Tagasi umbes '+spell(Math.max(6e4,p.order.until-now()))+' pärast.'))
      :far>0?note('Täna on kõik juba väljas käinud. Uus käsk '+spell(far)+' pärast.')
      :card(segmented(p.hands.map(id=>({id,text:nameOf(id)})),who,id=>{who=id;redraw(true)},{label:'Keda saadad'}),...Object.entries(orders).map(([id,o])=>go(o.name+' · umbes €'+o.black,()=>send('send',{job:id,who}),''))),
      p.tale&&note(p.tale),p.wait>0&&note('Leida ütleb, et enne viimast istungit on vaja veel '+(p.wait===1?'ühte tööd':p.wait+' tööd')+': käsk, vana töö uuesti või oma rajoon jõugu käes.'))
  }
  // A job once more.
  const l=Object.keys(jobs).filter(id=>s.done.includes(id))
  if(l.length)out.push(heading('Tööd uuesti'),list(...l.map(id=>{const m=missionOf(id),left=(p.again[id]||0)-now();return row({title:m.title,sub:left>0?'Uuesti '+spell(left)+' pärast':again[id],value:left>0?'':'€'+Math.round(jobs[id].black*F.repeat),...left<=0&&{fn:()=>guide(id)}})})))
  if(p.tests.length||p.rank<3&&!p.named)out.push(heading('Mida ma tean'),p.tests.length?list(...p.tests.map(t=>row({title:jobNames[t.job]||t.job,sub:testLine(t,worker())}))):note('Keegi räägib Sääsele. Ütle igaühele isemoodi ja kuula, mis tagasi tuleb.'))
  out.push(back())
  return out.filter(Boolean)
}
const back=()=>actions(button('Tagasi firma juurde',()=>firm.show('now'),''))
firm.family=page
// The line about it on the first page of the firm.
story.family=()=>{const p=pere();return p?[card(el('b','ph-big',p.rank?'Perekond · '+ranks[p.rank].toLowerCase():'Perekond'),text(p.event?visits[p.event.id].title+'.':heatWords[p.warm]),actions(button(p.event?'Vasta':'Vaata purki',()=>firm.show('pere'),p.event?'go':'')))]:[]}
testApi({wasteFamily:{page,send,door,get waiting(){return waiting}}})
