// B2066: the phone's "Sõidukid" (B2079; "Autod" before): one's own cars, and having them brought to the street (server/msg/autod.mjs); B2343: cars are
// bought in the salon (plugins/salong), B2344: helicopters at their yard (heli-yard.js) and B2345: boats and yachts at their quay (boat-quay.js); here are only
// their prices and the way there. Only the submarines, which have no shop yet, are bought here. The car is an ordinary ride in the city with an 'own-' id (autod-rules.js); the server keeps who owns it.
import {catalogue,crafts,craftBy,kindOf,goods,sellFor,mostCrafts,colors,css,most,delivery,recovery,isOwn,atGate,garages,upgradeCost,square,homeBays,homeGateAt,exitAt} from './autod-rules.js'
import {byCard,payLabel} from './pay-rules.js'
import {costText,costName,dayCost,euro as cents} from './costs-rules.js' // B2254
import {garage as shared,friends,invitesNow} from './garage-state.js'
import {toast} from './hud.js'
import {el,mount,button,card,heading,note,chip,row,list,empty,swatches,segmented,facts,redraw,sheet,actions,text,keyed} from './phone-ui.js'
import {onSetup,onFrame,onPrompt,ask as prompt,net,phoneApp,p,stats,G,w,plugins,distance} from './game.js'
import {distanceText} from './distance-rules.js'
import {place,nowhere} from './own-craft.js' // B2069
import {goAboard,invite,shut as closeShip,invited,asks,answer} from './yacht-play.js' // B2079
import {farText} from './own-place-rules.js'
import {unseat} from './rides.js'
import {enter,exit} from './rooms.js'
import {homes} from './luxury-rules.js' // B2074
import {byId} from './plugins/maakler/rules.js'
import {sales,wareOf} from './salon-rules.js' // B2343
import {choose,pickCraft} from './salon-state.js'

let box,view=null,tab='mine',busy=false
// B2092: the submarines and which of them is chosen. offer: this page's name for the next purchase, so a button
// pressed twice buys once (server/autod.mjs buy).
const subs=crafts.filter(c=>c.sub),pick={type:subs[0].type,color:subs[0].paints[0]}
const naming=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12)
let from='' // B2344: which shop the last purchase was asked from (garage-state.js shops)
let offer=naming(),moving=null,selling=null,lost=null,coming=null
const ask=o=>{busy=true;net.send({autod:o})}
// The view comes on joining too, so the gate's prompt knows the garage before the app is opened. B2187: and after every new connection:
// a server that has started again puts one's things back into the city when it is asked.
let joined=null
onSetup(()=>setInterval(()=>{if(net.online&&net.uid&&net.id!==joined){joined=net.id;ask({view:true})}},1500))
const euro=n=>'€'+Math.round(n).toLocaleString('et-EE')
const open=()=>!!box&&!box.hidden
// Where the car is brought: five metres ahead of the player, facing the way they look.
function spot(){
  const a=p.a||0
  return {x:p.x+Math.sin(a)*5,z:p.z+Math.cos(a)*5,a}
}
// B2073: the garage room (plugins/garaaz) reads the same view and drives a car out through here.
// B2343: the salon buys through here too, with the same name for a purchase and the same way of paying.
const places=()=>[...view?.bays?[{id:square,title:'Vabaduse väljaku garaaž',size:view.bays}]:[],...garagedAt().map(id=>({id,title:byId[id].title,size:homeBays(id)}))].map(g=>({...g,used:usedAt(g.id)}))
const cardFor=price=>byCard()&&(stats.card?.left()||0)>=price||undefined
Object.assign(shared,{places,buy:q=>{from=kindOf(q.type);ask({buy:{...q,to:q.to||undefined,tyre:q.tyre||undefined,key:offer,card:cardFor(q.price)}})},view:()=>view,ask:()=>ask({view:true}),drive:id=>ask({drive:id}),visit:tag=>net.send({autod:{visit:tag||true}})})
// B2144: who this page has asked into its garage, by connection id (as yacht-play.js).
const asked=new Map()
const room=()=>plugins.find(g=>g.id==='garaaz')
// Into the garage from the gate: the car has left the city on the server; the player is now on foot in the garage room.
// B2074: or in the garage of the home whose gate it was.
function stored(home){
  unseat()
  const g=home?plugins.find(q=>q.id==='maakler'):room()
  if(home){g?.pick(home);g?.arriveBy('garage')}
  if(g)enter(g)
}
const garagedAt=()=>Object.keys(homes).filter(id=>homeBays(id)&&w.estateOwned?.(id))
const usedAt=id=>(view?.cars||[]).filter(c=>id===square?c.bay!=null:c.place===id).length
// Out of the garage: back on the street at the gate and into the driving seat, as the E prompt beside a parked car does.
function driven(id,home){
  const exitSpot=exitAt(home)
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
  return card(heading('Garaaž',have?have+' kohta':'pole'),...garagedAt().map(id=>row({lead:'autod',title:byId[id].title,sub:'Kodu garaaž',value:usedAt(id)+' / '+homeBays(id)})),
    note(have?'Sinu garaaž on Vabaduse väljaku garaažimajas. Sõida oma autoga väravasse ja tee, mida kollane vihje pakub: auto pargitakse sinu boksi.':'Garaažimaja on Vabaduse väljakul. Garaažis seisvat autot ei saa keegi varastada.'),
    ...have?[friendsCard()]:[],
    ...offers.map(g=>button((have?'Suurenda '+g.bays+' kohani · ':g.bays+' kohta · ')+euro(upgradeCost(have,g.bays)),()=>ask({garage:g.bays,card:byCard()&&(stats.card?.left()||0)>=upgradeCost(have,g.bays)||undefined}),'go')))
}
function friendsCard(){
  const near=net.players.filter(q=>q.id!==net.id&&q.name).sort((a,b)=>distance(a)-distance(b)).slice(0,6)
  return list(note(near.length?'Kutsu sõber garaaži vaatama: ta näeb sinu autosid. Välja sõita saad ainult sina, sõber istub kõrvale.':'Kedagi teist pole praegu mängus, keda garaaži kutsuda.'),
    ...near.map(q=>row({lead:'friends',title:q.name,sub:q.room==='city'?distanceText(distance(q)):'siseruumis',
      value:button(asked.get(q.id)>Date.now()?'Kutsutud':'Kutsu',()=>{asked.set(q.id,Date.now()+30*60000);ask({invite:q.id});draw()},'sm')})))
}
onPrompt(41,()=>{
  if(!p.ride||w.game||!isOwn(G.rideId)||Math.abs(p.speed||0)>2)return false
  const home=homeGateAt(p,garagedAt(),6)
  if(home)return prompt('U','Pargi koju garaaži · '+usedAt(home)+' / '+homeBays(home)+' · E välju',()=>ask({store:G.rideId}))
  if(!atGate(p,6))return false
  return prompt('U',(view?.bays?'Pargi garaaži':'Garaaž · osta see „Sõidukid“ äpist')+' · E välju',()=>ask({store:G.rideId}))
})
// B2074: before the garage of one's own home its door rolls up as one drives near, and the server tells those who are near.
let gateAsk=0,gateLook=0
onFrame(41.2,()=>{
  if(!p.ride||w.game||G.elapsed<gateLook)return
  gateLook=G.elapsed+.3;if(!isOwn(G.rideId)||G.elapsed-gateAsk<3)return
  const home=homeGateAt(p,garagedAt(),16);if(!home)return
  gateAsk=G.elapsed;w.luxury?.openGarage(home);net.send({autod:{gate:home}})
})
// B2069: a helicopter or a boat comes to the nearest place there is for it (own-craft.js); without one the app says where to go.
function bring(c){
  lost=null
  if(p.room!=='city'||w.game||p.ride||G.heli||G.boat)return toast('Tule enne sõidukist välja ja mine õue')
  const q=place(c.type,p,c.id)
  if(!q){lost={id:c.id,...nowhere(c.type)};return draw()}
  coming={name:craftBy[c.type].make,d:q.d,way:q.way,kind:craftBy[c.type].kind};ask({call:{id:c.id,x:q.x,y:q.y,z:q.z,a:q.a,on:q.on}})
}
const show=(name,q)=>{w.trip?.load?.();w.trip?.choose({kind:'place',name,x:q.x,z:q.z});toast('Tee on kaardil · '+name);phoneApp.close?.(false)}
// B2074: which garage the car stands in is one's own choice, from anywhere.
const move=c=>(view?.bays||garagedAt().length)&&!c.wreck&&keyed(button('Vali garaaž',()=>{moving=c.id;draw()},'plain'),'move'+c.id)
function where(){
  const c=(view?.cars||[]).find(c=>c.id===moving);if(!c)return []
  const shut=()=>{moving=null;draw()},all=places()
  return sheet('Kus auto seisab?',shut,list(...all.map(g=>{
    const n=usedAt(g.id),here=g.id===square?c.bay!=null:c.place===g.id,full=n>=g.size
    return row({lead:'autod',title:g.title,sub:n+' / '+g.size+' kohta',value:here?chip('Siin','good'):full?chip('Täis','bad'):keyed(button('Vii siia',()=>{moving=null;ask({move:{id:c.id,to:g.id}});draw()},'sm'),'to'+g.id)})
  })),note('Auto viiakse sinna tasuta. Garaažist seda keegi ei varasta.'))
}
const sell=c=>keyed(button('Müü',()=>{selling=c.id;draw()},'plain'),'sell'+c.id)
function own(c){
  const k=craftBy[c.type],where=c.wreck?chip(k.kind==='heli'?'Romu':'Põhjas','bad'):c.used?chip('Kasutusel'):c.out?chip('Linnas'):chip('Ootel')
  return [row({lead:k.kind==='yacht'?'boat':k.kind,title:k.make,sub:(c.fee?(c.wreck?'Tagasi toomine ja remont ':'Toomine ja remont ')+euro(c.fee):'Toomine tasuta')+' · ostetud '+euro(c.price),value:where}),
    ...lost?.id===c.id?[note(lost.text,'bad'),actions(button('Näita teed',()=>show(lost.to.name,lost.to),'go'))]:[],
    actions(keyed(button(c.out&&!c.wreck?'Too siia':k.kind==='heli'?'Too kopter':k.kind==='yacht'?'Too jaht':'Too paat',()=>bring(c),lost?.id===c.id||k.kind==='yacht'&&c.out?'':'go'),'call'+c.id),
      c.out&&!c.wreck&&!c.used&&button('Näita kaardil',()=>show('Sinu '+k.make,c)),sell(c)),...k.kind==='yacht'&&c.out?guests(c):[]]
}
function mine(){
  const cars=view?.cars||[],others=view?.crafts||[]
  const flock=['yacht','heli','boat'].map(kind=>[kind,others.filter(c=>c.kind===kind&&craftBy[c.type])]).filter(([,l])=>l.length)
    .map(([kind,l])=>card(heading({yacht:'Jaht',heli:'Kopterid',boat:'Paadid'}[kind],String(l.length)),...l.flatMap(own)))
  if(!cars.length)return [flock.length?null:empty('autod','Sul pole veel oma sõidukit','Auto ostad autosalongist, kopteri kopteriõuelt, paadi ja jahi paadikailt: hinnad ja tee näitavad „Autod“, „Kopterid“, „Paadid“ ja „Jahid“ ülal. Mis sa ostad, on sinu: Kapajev ja Jasper seda ei osta.'),...flock,garage()]
  return [heading('Autod',cars.length+' / '+most),list(...cars.map(c=>{
    const k=catalogue.find(x=>x.type===c.type)
    const where=c.bay!=null?chip('Garaažis · koht '+(c.bay+1),'good'):c.place&&byId[c.place]?chip('Kodus garaažis','good'):c.wreck?chip('Romu','bad'):c.out?chip('Linnas'):chip('Ootel')
    return row({lead:'autod',title:k?.name||c.type,sub:(c.wreck?'Pukseerimine ja remont '+euro(c.fee):c.fee?'Toomine '+euro(c.fee):'Toomine tasuta')+' · ostetud '+euro(c.price),value:where,
      under:actions(keyed(button(c.out&&!c.wreck?'Too siia':'Too auto',()=>ask({call:{id:c.id,...spot()}}),'go'),'call'+c.id),move(c),sell(c))})
  })),...flock,garage(),note('Auto tuuakse tasuta sinu ette, kopter lähimale lagedale platsile ja paat lähima kalda äärde. Kui see seisab mujal, viiakse see sealt ära. Romu remonditakse tasu eest.')]
}
// B2079: aboard one's own yacht, and whom one asks there.
function guests(c){
  const near=net.players.filter(q=>q.id!==net.id&&q.name).sort((a,b)=>distance(a)-distance(b)).slice(0,6)
  return [actions(keyed(button('Mine pardale',()=>{goAboard(c.id);phoneApp.close?.(false)},'go'),'go'+c.id),button('Võta kutsed tagasi',()=>closeShip(c.id),'plain')),
    note('Pardale pääsevad sina ja need, kelle kutsud. Kui oled ise pardal, võivad tulla kõik.'),
    ...near.length?[list(...near.map(q=>row({lead:'friends',title:q.name,sub:q.room==='city'?distanceText(distance(q)):'siseruumis',value:button(invited(q.id)?'Kutsutud':'Kutsu',()=>{invite(c.id,q.id);draw()},'sm')})))]:[]]
}
const calls=()=>asks.map(a=>card(heading(a.by+' kutsub sind jahile'),actions(button('Tulen',()=>{answer(a,true);draw();phoneApp.close?.(false)},'go'),button('Ei tule',()=>{answer(a,false);draw()}))))
// B2069: before a sale: what one gets, in words.
function sure(){
  const c=[...view?.cars||[],...view?.crafts||[]].find(c=>c.id===selling);if(!c)return []
  const shut=()=>{selling=null;draw()},wreck=!!c.wreck
  return sheet('Müüd ära?',shut,text((goods(c.type)?.name||c.type)+' läheb poodi tagasi ja sina saad poole ostuhinnast'+(wreck?', millest läheb maha remont':'')+'.'),
    facts(['Ostsid hinnaga',euro(c.price)],['Saad',euro(sellFor(c,wreck))]),actions(keyed(button('Müü · '+euro(sellFor(c,wreck)),()=>{selling=null;ask({sell:c.id});draw()},'bad'),'sure')))
}
// B2343: cars: what they cost and the way to the salon, the nearest first; B2344: helicopters and their yard the same. One that is pressed stands there
// for whoever gets there.
const wanted={}
const telling={car:['Salongis on see juba pöördlaual.','Autosid müüakse kohapeal: istu sisse, vali värv ja rehvid, tee proovisõit ja sõida omaga minema.'],
  heli:['Räägi õuel müüjaga või astu selle hinnasildi juurde.','Koptereid müüakse kohapeal: istu sisse, vali värv, tee tasuta proovilend ja lenda omaga minema.'],
  boat:['Räägi kail müüjaga või astu selle hinnasildi juurde.','Paate müüakse kohapeal: astu pardale, vali värv, tee tasuta proovisõit ja sõida omaga minema.'],
  yacht:['Räägi kail müüjaga või astu selle hinnasildi juurde.','Jahti müüakse kohapeal: käi see otsast lõpuni läbi, vali värv ja sõida omaga minema.']}
function prices(sale){
  const goods=tab==='car'?catalogue:crafts.filter(c=>wareOf(c.type)===tab),near=[...sale.sites].sort((a,b)=>distance(a)-distance(b)),k=goods.find(c=>c.type===wanted[tab])
  const want=c=>{wanted[tab]=c.type;if(tab==='car')choose({type:c.type});else pickCraft(sale.sites[0].kind,c.type);draw()}
  return [card(heading(k?k.name:sale.name,k&&euro(k.price)),note(k?k.line+' '+telling[tab][0]:telling[tab][1]),k&&note(costText(kindOf(k.type),k.price)),
    ...near.map((s,i)=>keyed(button('Juhata kohale · '+s.town+' · '+distanceText(distance(s)),()=>show(sale.name,s.way||s),i?'':'go'),'tee'+s.id))),
    list(...goods.map(c=>row({lead:tab==='car'?'autod':tab==='yacht'?'boat':tab,title:c.name,sub:c.line,value:c.type===wanted[tab]?chip(euro(c.price),'good'):euro(c.price),fn:()=>want(c)})))]
}
// B2092: the submarines: they have no place of their own to be bought at.
function submarines(){
  const k=subs.find(c=>c.type===pick.type)
  const swatch=swatches(k.paints.map(c=>({id:c,name:css(c),look:css(c)})),pick.color,c=>{pick.color=c;draw()})
  // One row a thing, the chosen one marked: long made-up names fit on a row, not on a tile.
  const choose=list(...subs.map(c=>row({lead:'boat',title:c.name,sub:c.line,value:c.type===pick.type?chip(euro(c.price),'good'):euro(c.price),fn:()=>{pick.type=c.type;pick.color=c.paints[0];offer=naming();draw()}})))
  return [card(heading('Allveelaevad'),note('Allveelaevu kail ei ole: neid saad osta siit.'),choose),
    card(heading(k.name,euro(k.price)),note(k.line),heading('Värv'),swatch,
      facts(['Makseviis',payLabel()],['Toomine',delivery?euro(delivery):'tasuta'],['Romu tagasi',euro(recovery(k))],[costName('boat'),cents(dayCost('boat',k.price))+' mängupäevas'],['Müües saad tagasi',euro(sellFor(k))],['Koptereid, paate ja jahte',(view?.crafts?.length||0)+' / '+mostCrafts]),
      keyed(button('Osta · '+euro(k.price),()=>ask({buy:{type:k.type,color:pick.color,price:k.price,key:offer,card:cardFor(k.price)}}),'go'),'buy'))]
}
function draw(){
  if(!box||!open())return
  if(!view){redraw(box,empty('autod','Laen sõidukeid…'));return}
  redraw(box,segmented([{id:'mine',text:'Minu'},{id:'car',text:'Autod'},{id:'heli',text:'Kopterid'},{id:'boat',text:'Paadid'},{id:'yacht',text:'Jahid'}],tab,t=>{tab=t;lost=selling=moving=null;draw()},{label:'Vaade'}),...calls(),...(tab==='mine'?mine():[...prices(sales[tab]),...tab==='boat'?submarines():[]]),...sure(),...where())
}
function got(m){
  // B2144: an invite into a friend's garage, and the garage the garage room shows.
  if(m.invitedBy){const i=m.invitedBy;friends.invites=[...invitesNow().filter(x=>x.tag!==i.tag),{tag:i.tag,name:i.name,until:Date.now()+i.until}];toast(i.name+' kutsus sind oma garaaži · Vabaduse väljaku garaažimaja, uksest sisse');return}
  if('visiting' in m){friends.visiting=m.visiting;friends.tag=m.visiting?.tag||m.tag||null;if(m.error&&m.tag)toast(m.error);return} // without a tag: the server did not know the room yet, the room asks again
  busy=false
  view=m
  if(m.inviteSent)toast(m.inviteSent+' on kutsutud sinu garaaži · kutse kehtib 30 minutit')
  if(m.error){toast(m.error);shared.shops[from]?.refused()}
  offer=naming()
  if(m.bought&&m.site)shared.shops[from]?.bought(m) // B2343: in the salon, B2344: at a yard
  else if(m.bought){const c=m.crafts?.find(c=>c.id===m.bought);toast((c?craftBy[c.type]?.make:'Auto')+' on sinu · too see „Minu“ alt');tab='mine'}
  if(m.sold)toast('Müüdud · said '+euro(m.got))
  if(m.called&&m.crafts?.some(c=>c.id===m.called)&&coming)toast(coming.name+(coming.kind==='heli'?' ootab ':coming.kind==='yacht'?' on lahel ankrus ':' on kalda ääres ')+farText(coming.d)+' '+coming.way+' · kaardil '+(coming.kind==='heli'?'H':'⛵')+(m.fee?' · '+euro(m.fee):''))
  else if(m.called)toast('Auto on kohal'+(m.fee?' · '+euro(m.fee):''))
  if(m.garage)toast('Garaaž · '+m.garage+' kohta · Vabaduse väljakul')
  if(m.moved)toast(m.to===square?'Auto on Vabaduse väljaku garaažis':'Auto on garaažis · '+byId[m.to]?.title)
  if(m.stored)stored(m.home)
  if(m.driven)driven(m.driven,m.home)
  draw()
}
onSetup(()=>{
  ({box}=mount('autod','Sõidukid'))
  phoneApp.addApp('autod',{title:'Sõidukid',el:box,show:on=>{if(on){draw();ask({view:true})}}})
  net.onAutod=got;asks.changed=draw
})
