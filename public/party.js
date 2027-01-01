// B2011: the party ("brigaad", party-rules.js, kept by server/party.mjs) and its page in the phone: who is in it, whom to
// invite, the perks to carry. Not the players' gang (crew.js). B2418: the missions and the
// invitations are in the map's panel (story-book.js), which opens this page too, and its back arrow then goes to the map again.
import {P,colourOf} from './party-rules.js'
import {perks,things,roles,most} from './perk-rules.js'
import {told,team} from './mission.js'
import {mine,toggle} from './perks.js'
import {el,mount,button,actions,card,heading,text,note,avatar,row,list} from './phone-ui.js'
import {toast} from './hud.js'
import {mates} from './map-view.js'
import {show,shut} from './map-panel.js'
import {distanceText} from './distance-rules.js'
import * as sound from './sound.js'
import {onSetup,onUi,testApi,w,net,phoneApp,distance} from './game.js'

export let view=null
// For the map's panel: the party, the invitations, what is called when either changes, and this page opened from there.
export const party={get view(){return view},get asks(){return asks},changed:[],open(){shut();if(!phoneApp.open)phoneApp.toggle();phoneApp.use('brigaad');fromMap=true}}
let fromMap=false
let box=null,asks=[],drawn='',sure=0
const asked=new Map(),said=[],say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}
export const send=o=>net.online?net.send({party:o}):toast('Pole ühendust')
const open=()=>phoneApp?.open&&phoneApp.app==='brigaad'
const byConn=id=>view?.members.find(q=>q.id===id)
// On the map a mate has the colour of their place in the party, before that of a gang.
const before=mates.of
mates.of=q=>{const o=view&&byConn(q.id);return o?colourOf(o.m):before(q)}

function got(m){
  if('view' in m){view=m.view;team(view?.m||0,view?.members||[])}
  if(m.asks)asks=m.asks
  if(m.asked){sound.ping();say(m.asked.by+' kutsub sind brigaadi. Vasta kaardil (M)')}
  if(m.error)say(m.error)
  if(m.text)say(m.text)
  draw(true);for(const fn of party.changed)fn()
}

const others=()=>net.players.filter(q=>q.id!==net.id&&q.name)
const far=q=>q.venue||q.room!=='city'?'siseruumis':distanceText(distance(q))
const way=(name,o)=>w.trip?.choose({kind:'place',name,x:o.x,z:o.z})
function people(){
  const v=view,lead=v&&v.lead===v.m,l=v?.members||[]
  const near=l.length>=P.most?[]:others().filter(q=>!byConn(q.id)).map(q=>({q,d:q.venue||q.room!=='city'?1e9:distance(q)})).sort((a,b)=>a.d-b.d).slice(0,8)
  return [
    ...(l.length>1?[heading('Koos',l.length+'/'+P.most),list(...l.map(q=>{
      const o=q.id&&net.players.find(o=>o.id===q.id),me=q.m===v.m
      return row({lead:avatar(q.name,colourOf(q.m)),title:q.name,sub:[q.m===v.lead&&'vanem',me?'sina':o?far(o):'ühendus kadus, koht on alles'].filter(Boolean).join(' · '),
        value:me?null:o&&o.room==='city'&&!o.venue&&!lead?button('Tee',()=>way(q.name,o),'sm','route'):lead?button('Arva välja',()=>send({kick:q.m}),'sm'):null})
    })),actions(button(sure>Date.now()?'Vajuta uuesti':'Lahku brigaadist',()=>{if(sure>Date.now()){sure=0;send({leave:true})}else{sure=Date.now()+4000;draw(true)}},'bad sm'))]:
    [card(text('Brigaad on kuni '+P.most+' mängijat, kes teevad missioone koos. See kestab ühe õhtu ega maksa midagi. Üksi saab ka.'))]),
    ...(l.length>=P.most?[]:[heading('Kutsu'),near.length?list(...near.map(({q})=>row({lead:avatar(q.name),title:q.name,sub:far(q),value:button(asked.get(q.id)>Date.now()?'Kutsutud':'Kutsu',()=>{asked.set(q.id,Date.now()+P.again);send({invite:q.id});draw(true)},'sm')}))):note('Kedagi teist pole praegu mängus.')])
  ]
}
export const invitations=()=>asks.map(a=>card(el('b','ph-big',a.by+' kutsub sind brigaadi'),actions(button('Tulen',()=>send({yes:a.id}),'go'),button('Ei tule',()=>send({no:a.id})))))
function skills(){
  const b=mine.book
  if(!b.perks.length&&!b.things.length)return []
  return [heading('Oskused',b.worn.length+'/'+most),list(...b.perks.filter(id=>perks[id]).map(id=>{const on=b.worn.includes(id);return row({lead:on?'check':'star',title:perks[id].name,sub:roles[perks[id].role]+' · '+perks[id].text,value:button(on?'Jäta koju':'Võta kaasa',()=>toggle(id),'sm')})}),
    ...b.things.filter(id=>things[id]).map(id=>row({lead:'star',title:things[id].name,sub:things[id].text}))),
    note('Korraga mahub kaasa '+most+'. Mängijate vahel need ei loe.')]
}
function draw(force){
  if(!box||!phoneApp.open||phoneApp.app!=='brigaad')return
  const key=JSON.stringify([others().map(q=>[q.id,q.name,far(q)])])
  if(!force&&key===drawn)return
  drawn=key
  const y=box.scrollTop
  box.replaceChildren(...invitations(),...people(),...skills())
  box.scrollTop=y
}
onSetup(()=>{
  box=mount('brigaad','Brigaad').box
  phoneApp.addApp('brigaad',{title:'Brigaad',el:box,show:on=>{fromMap=false;if(on)draw(true)},back(){if(!fromMap)return false;phoneApp.close(false);show('missions');return true}})
  net.onParty=got;for(const m of net.partyEarly||[])got(m);net.partyEarly=null
  told.push(()=>draw(true));mine.changed.push(()=>draw(true))
})
let next=0
onUi(620.6,()=>{const t=performance.now();if(t<next)return;next=t+1000
  draw(false)})
testApi({party:{get view(){return view},get asks(){return asks},send,said:()=>[...said],app:()=>box?.innerText||'',show(app){app==='brigaad'?party.open():show('missions')},hide(){shut();if(phoneApp.open)phoneApp.toggle()}}})
