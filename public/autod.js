// B2066: the phone's "Autod": buy a car of one's own and have it brought to the street (server/msg/autod.mjs). The car is
// an ordinary ride in the city with an 'own-' id (autod-rules.js); the server keeps who owns it.
import {catalogue,colors,css,most,delivery,recovery,isOwn,atGate,exitSpot,garages,upgradeCost} from './autod-rules.js'
import {byCard,payLabel} from './pay-rules.js'
import {garage as shared} from './garage-state.js'
import {toast} from './hud.js'
import {el,mount,button,card,heading,note,chip,row,list,empty,swatches,segmented,facts,redraw} from './phone-ui.js'
import {onSetup,onPrompt,ask as prompt,net,phoneApp,p,stats,G,w,plugins} from './game.js'
import {unseat} from './rides.js'
import {enter,exit} from './rooms.js'

let box,view=null,tab='mine',pick={type:catalogue[0].type,color:colors[0]},busy=false
const ask=o=>{busy=true;net.send({autod:o})}
// The view comes on joining too, so the gate's prompt knows the garage before the app is opened.
onSetup(()=>setTimeout(()=>net.online&&ask({view:true}),4000))
const euro=n=>'€'+Math.round(n).toLocaleString('et-EE')
const open=()=>!!box&&!box.hidden
// Where the car is brought: five metres ahead of the player, facing the way they look.
function spot(){
  const a=p.a||0
  return {x:p.x+Math.sin(a)*5,z:p.z+Math.cos(a)*5,a}
}
// B2073: the garage room (plugins/garaaz) reads the same view and drives a car out through here.
Object.assign(shared,{view:()=>view,ask:()=>ask({view:true}),drive:id=>ask({drive:id})})
const room=()=>plugins.find(g=>g.id==='garaaz')
// Into the garage from the gate: the car has left the city on the server; the player is now on foot in the garage room.
function stored(){
  unseat()
  const g=room()
  if(g)enter(g)
}
// Out of the garage: back on the street at the gate and into the driving seat, as the E prompt beside a parked car does.
function driven(id){
  if(w.game)exit()
  const v=net.state['ride:'+id]
  Object.assign(p,{x:exitSpot.x,z:exitSpot.z,a:exitSpot.a})
  const go=v=>net.change({['ride:'+id]:{...v,owner:net.id}},()=>{
    p.ride=v.type;G.rideId=v.id;Object.assign(p,{x:v.x,z:v.z,a:v.a,wear:0,tyres:0,speed:0,color:v.color,turbo:false})
  },()=>toast('Auto jäi väravasse · istu sisse'))
  if(v)go(v);else setTimeout(()=>{const u=net.state['ride:'+id];if(u)go(u)},600)
}
function garage(){
  const have=view?.bays||0
  const offers=garages.filter(g=>g.bays>have)
  return card(heading('Garaaž',have?have+' kohta':'pole'),
    note(have?'Sinu garaaž on Vabaduse väljaku garaažimajas. Sõida oma autoga väravasse ja tee, mida kollane vihje pakub: auto pargitakse sinu boksi.':'Garaažimaja on Vabaduse väljakul. Garaažis seisvat autot ei saa keegi varastada.'),
    ...offers.map(g=>button((have?'Suurenda '+g.bays+' kohani · ':g.bays+' kohta · ')+euro(upgradeCost(have,g.bays)),()=>ask({garage:g.bays,card:byCard()&&(stats.card?.left()||0)>=upgradeCost(have,g.bays)||undefined}),'go')))
}
onPrompt(41,()=>{
  if(!p.ride||w.game||!isOwn(G.rideId)||!atGate(p,6)||Math.abs(p.speed||0)>2)return false
  return prompt('U',(view?.bays?'Pargi garaaži':'Garaaž · osta see „Autod“ äpist')+' · E välju',()=>ask({store:G.rideId}))
})
function mine(){
  const cars=view?.cars||[]
  if(!cars.length)return [empty('autod','Sul pole veel oma autot','Osta „Pood“ alt. Sinu auto on sinu: Kapajev ja Jasper seda ei osta.'),garage()]
  return [list(...cars.map(c=>{
    const k=catalogue.find(x=>x.type===c.type)
    const where=c.bay!=null?chip('Garaažis · koht '+(c.bay+1),'good'):c.wreck?chip('Romu','bad'):c.out?chip('Linnas'):chip('Ootel')
    return row({lead:'autod',title:k?.name||c.type,sub:(c.wreck?'Pukseerimine ja remont '+euro(c.fee):c.fee?'Toomine '+euro(c.fee):'Toomine tasuta')+' · ostetud '+euro(c.price),value:where,
      under:button(c.out&&!c.wreck?'Too siia':'Too auto',()=>ask({call:{id:c.id,...spot()}}),'go')})
  })),garage(),note('Auto tuuakse tasuta sinu ette. Kui see seisab mujal linnas, viiakse see sealt ära. Romu remonditakse ja pukseeritakse tasu eest.')]
}
function shop(){
  const k=catalogue.find(c=>c.type===pick.type)
  const swatch=swatches(colors.map(c=>({id:c,name:css(c),look:css(c)})),pick.color,c=>{pick.color=c;draw()})
  // One row a car, the chosen one marked: long made-up names fit on a row, not on a tile.
  const choose=list(...catalogue.map(c=>row({lead:'autod',title:c.name,sub:c.line,value:c.type===pick.type?chip(euro(c.price),'good'):euro(c.price),fn:()=>{pick.type=c.type;draw()}})))
  return [card(heading('Vali auto'),choose),
    card(heading(k.name,euro(k.price)),note(k.line),heading('Värv'),swatch,
      facts(['Makseviis',payLabel()],['Toomine',delivery?euro(delivery):'tasuta'],['Romu tagasi',euro(recovery(k))],['Autosid',(view?.cars?.length||0)+' / '+most]),
      button('Osta · '+euro(k.price),()=>ask({buy:{type:k.type,color:pick.color,card:byCard()&&(stats.card?.left()||0)>=k.price||undefined}}),'go'))]
}
function draw(){
  if(!box||!open())return
  if(!view){redraw(box,empty('autod','Laen autosid…'));return}
  redraw(box,segmented([{id:'mine',text:'Minu autod'},{id:'shop',text:'Pood'}],tab,t=>{tab=t;draw()},{label:'Vaade'}),...(tab==='mine'?mine():shop()))
}
function got(m){
  busy=false
  view=m
  if(m.error)toast(m.error)
  if(m.bought){toast('Auto on sinu · too see „Minu autod“ alt');tab='mine'}
  if(m.called)toast('Auto on kohal'+(m.fee?' · '+euro(m.fee):''))
  if(m.garage)toast('Garaaž · '+m.garage+' kohta · Vabaduse väljakul')
  if(m.stored)stored()
  if(m.driven)driven(m.driven)
  draw()
}
onSetup(()=>{
  ({box}=mount('autod','Autod'))
  phoneApp.addApp('autod',{title:'Autod',el:box,show:on=>{if(on){draw();ask({view:true})}}})
  net.onAutod=got
})
