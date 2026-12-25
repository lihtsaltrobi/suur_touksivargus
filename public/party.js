// B2011: the party ("brigaad", party-rules.js, kept by server/party.mjs) and its phone app: who is in it, invitations, the
// missions one can begin, the mission that is on, the perks to carry. Not the players' gang (crew.js). The missions stand in
// the order of the story, never by what they pay.
import {P,colourOf} from './party-rules.js'
import {M} from './mission-rules.js'
import {shown} from './missions.js'
import {perks,things,roles,most} from './perk-rules.js'
import {now,told,team,def,running,inside,join,leave,start,joinText} from './mission.js'
import {mine,toggle} from './perks.js'
import {el,mount,button,actions,card,heading,text,note,avatar,row,list} from './phone-ui.js'
import {toast} from './hud.js'
import {mates} from './map-view.js'
import {distanceText} from './distance-rules.js'
import * as sound from './sound.js'
import {onSetup,onUi,testApi,w,net,phoneApp,distance} from './game.js'

export let view=null
let box=null,tile=null,asks=[],drawn='',sure=0
const asked=new Map(),said=[],say=t=>{said.push(t);if(said.length>20)said.shift();toast(t)}
export const send=o=>net.online?net.send({party:o}):toast('Pole ühendust')
const open=()=>phoneApp?.open&&phoneApp.app==='brigaad'
const byConn=id=>view?.members.find(q=>q.id===id)
// On the map a mate has the colour of their place in the party, before that of a gang.
const before=mates.of
mates.of=q=>{const o=view&&byConn(q.id);return o?colourOf(o.m):before(q)}

function got(m){
  if('view' in m){view=m.view;team(view?.m||0,view?.members||[])}
  if(m.asks){asks=m.asks;if(!open())phoneApp?.mark('brigaad',asks.length)}
  if(m.asked){sound.ping();say(m.asked.by+' kutsub sind brigaadi. Vasta telefonis, äpp Brigaad.')}
  if(m.error)say(m.error)
  if(m.text)say(m.text)
  draw(true)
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
function mission(){
  const v=now.view
  if(running()){
    const d=def(),on=v.who.filter(q=>q.in).length
    return [heading('Missioon'),card(el('b','ph-big',d.title),text(d.steps[v.step].text),note('Samm '+(v.step+1)+'/'+d.steps.length+' · kohal '+on),
      actions(inside()?button('Lahku missioonilt',leave,'sm'):button(joinText,join,'go')))]
  }
  const l=shown(now.debug)
  return l.length?[heading('Missioonid'),list(...l.map(d=>{
    const done=mine.book.done[d.id],kept=mine.book.kept[d.id],here=now.debug||distance(d.start)<=M.start
    return row({lead:done?'check':'story',title:d.title,sub:d.line+' · u '+d.minutes+' min'+(done?' · '+(done.ahead?'ette tehtud':'tehtud'):kept?' · pooleli':''),value:here&&!v?button(kept?'Jätka':'Alusta',()=>start(d.id),'go sm'):button('Tee',()=>way(d.title,d.start),'sm','route')})
  }))]:[]
}
function skills(){
  const b=mine.book
  if(!b.perks.length&&!b.things.length)return []
  return [heading('Oskused',b.worn.length+'/'+most),list(...b.perks.filter(id=>perks[id]).map(id=>{const on=b.worn.includes(id);return row({lead:on?'check':'star',title:perks[id].name,sub:roles[perks[id].role]+' · '+perks[id].text,value:button(on?'Jäta koju':'Võta kaasa',()=>toggle(id),'sm')})}),
    ...b.things.filter(id=>things[id]).map(id=>row({lead:'star',title:things[id].name,sub:things[id].text}))),
    note('Korraga mahub kaasa '+most+'. Mängijate vahel need ei loe.')]
}
function draw(force){
  if(!box||!open())return
  const key=JSON.stringify([others().map(q=>[q.id,q.name,far(q)]),shown(now.debug).map(d=>distance(d.start)<=M.start)])
  if(!force&&key===drawn)return
  drawn=key
  const y=box.scrollTop
  box.replaceChildren(...asks.flatMap(a=>[card(el('b','ph-big',a.by+' kutsub sind brigaadi'),actions(button('Tulen',()=>send({yes:a.id}),'go'),button('Ei tule',()=>send({no:a.id}))))]),...mission(),...people(),...skills())
  box.scrollTop=y
}
onSetup(()=>{
  ({box,tile}=mount('brigaad','Brigaad'));tile.hidden=true
  phoneApp.addApp('brigaad',{title:'Brigaad',el:box,show:on=>{if(on){phoneApp.mark('brigaad',0);draw(true)}}})
  net.onParty=got;for(const m of net.partyEarly||[])got(m);net.partyEarly=null
  told.push(()=>draw(true));mine.changed.push(()=>draw(true))
})
let next=0
onUi(620.6,()=>{const t=performance.now();if(t<next)return;next=t+1000
  tile.hidden=!shown(now.debug).length&&!view&&!asks.length // nothing to do together before the first mission is there
  draw(false)})
testApi({party:{get view(){return view},get asks(){return asks},send,said:()=>[...said],app:()=>box?.innerText||'',show(){if(!phoneApp.open)phoneApp.toggle?.();phoneApp.use('brigaad')}}})
