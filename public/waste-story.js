// B2109: the story of one's own waste firm on the page (docs/waste-story.md): the phone that rings, what the server keeps of it
// ({jlugu:{…}}, server/msg/waste-story.mjs), which of its missions is open, and the card in the firm's page: whom one knows and what they
// remember. The missions are missions/raskekast.js …; the rules waste-story-rules.js; the places and the people waste-story-street.js.
import {order,openOf,memory,mood,names,sentence,after} from './waste-story-rules.js'
import {mayAgain} from './waste-family-rules.js' // B2110
import {calls as familyCalls} from './waste-family-calls.js'
import {mayAgain as cleanAgain} from './waste-clean-rules.js' // B2111
import {calls as cleanCalls} from './waste-clean-calls.js'
import {missionOf,own} from './missions.js'
import {running} from './mission.js'
import {way} from './business.js'
import {firm} from './waste-firm.js'
import {el,card,heading,text,note,row,list,button,actions} from './phone-ui.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {G,w,p,net,ui,phoneApp,down,onSetup,onUi,testApi} from './game.js'

// heard: what else wants to know of a message; family: the card of the mafia road (B2110, waste-family.js); clean: of the honest one (B2111, waste-clean.js)
export const story={view:null,heard:[],family:()=>[],clean:()=>[]}
own.open=id=>!!story.view&&(story.view.open===id||!!story.view.pere&&mayAgain(story.view.pere,id,story.view.done,net.now())||story.view.end==='aus'&&cleanAgain(story.view.aus,id,story.view.done,net.now()))
own.done=id=>!!story.view?.done.includes(id)
// Who calls before which mission, and what they say when one answers. T: the worker's name.
export const calls={
  raskekast:{who:null,text:'„Tule õuele. Kast number üheksa on natuke raske. Ja see tiksub.“'},
  kotlet:{who:'Kenno',text:'„Onu kutsub lõunale. Söökla taha. Ära süüa enne. Ja ära küsi, miks ma sosistan.“'},
  juubel:{who:'Leida',text:'„Mina olen Leida, Kenno ema. Saan täna seitsekümmend. Tule sööma, kartulisalatit on palju.“'},
  kviitung:{who:null,text:'„Kontoris heliseb kolm telefoni korraga. Üks on Vanahärra, üks on Sääsk ja üks nutab. Tule ruttu.“'},
  talgud:{who:null,text:'„Metsas on talgud. Terve linn otsib prügi. Vanahärra tuli ka. Oma labidaga.“'},
  ...familyCalls,...cleanCalls
}
const worker=()=>story.view?.worker?.name||'Töötaja'
export const free=()=>p.room==='city'&&!w.game&&!down()&&!ui.modal&&!G.heli&&!G.boat&&!G.passenger&&!running()&&!w.menu&&!phoneApp?.open
let ringing=0,rung=''
export {start as guide}
function start(id){const d=missionOf(id);if(d){way(d.title,d.start);toast('Kaardil: '+d.start.label)}}
export function answer(){
  const id=story.view?.open,c=calls[id];if(!c)return
  phoneApp?.mark('firma',0);if(!story.view.call?.heard&&net.online)net.send({jlugu:{heard:true}})
  ui.choose(c.who||worker(),c.text,[['Tulen',()=>start(id)],['Kohe ei saa',()=>toast('Lugu ootab · telefon, Äri')]],{here:true})
}
function ring(){
  const id=story.view?.open;if(!id)return
  rung=id;sound.ping();setTimeout(()=>sound.ping(),700)
  ui.choose('Telefon heliseb',(calls[id].who||worker())+' helistab.',[['Vasta',()=>setTimeout(answer,50)],['Hiljem',()=>phoneApp?.mark('firma',1)]],{here:true,sudden:true})
}
function got(o){
  if('view' in o){const was=story.view?.said?.join();story.view=o.view;if(o.view?.said?.length&&was!==o.view.said.join()&&!first)for(const [i,t] of o.view.said.entries())setTimeout(()=>toast(t),4000+i*3500)}
  first=false
  for(const fn of story.heard)fn(o)
  if(story.view?.open&&story.view.call&&!story.view.call.heard){phoneApp?.mark('firma',1);if(rung!==story.view.open)ringing=performance.now()+(o.ring?1500:12e3)}
}
let first=true
onUi(620.99,()=>{if(ringing&&performance.now()>ringing&&free()){ringing=0;ring()}})
// ---- The card in the firm's page.
export function page(){
  const s=story.view;if(!s)return []
  const out=[],id=s.open,d=id&&missionOf(id),c=id&&calls[id]
  if(d)out.push(card(el('b','ph-big',d.title),text(s.call?.heard?c.text:(c.who||worker())+' helistas.'),actions(s.call?.heard?button('Näita teed',()=>start(id),'go','route'):button('Helista tagasi',()=>{phoneApp.close();setTimeout(answer,350)},'go'))))
  if(s.done.length){
    const rows=Object.keys(names).map(who=>[who,memory(s.chose,who)]).filter(q=>q[1].length)
    out.push(heading('Kes mida mäletab'),list(...rows.map(([who,l])=>row({title:names[who],sub:l.join(' ')}))),card(...mood(s.chose).map(t=>text(t))))
  }
  if(s.end==='pere')out.push(...story.family())
  out.push(...story.clean())
  if(s.end&&!(s.pere?.rank>0)&&!s.aus?.city&&!s.chose.ots)out.unshift(card(el('b','ph-big',s.end==='pere'?'Labidas':'Tass'),text('„'+sentence(s.chose,s.end)+'“'),note(after[s.end])))
  else if(s.done.length&&!id&&s.done.length<order.length)out.push(note('Praegu on vaikne. Keegi helistab varsti.'))
  return out
}
firm.story=page
onSetup(()=>{net.onWasteStory=got;if(net.wasteStoryEarly)got(net.wasteStoryEarly);net.wasteStoryEarly=null})
testApi({wasteStory:{get view(){return story.view},answer,ring,calls,page,set:o=>net.send({jlugu:{test:o}})}})
