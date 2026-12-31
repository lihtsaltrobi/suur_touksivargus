// B1615: the phone's Bolt Food and Wolt. Pick an eatery of the map nearby, a dish of its made-up menu
// (delivery-rules.js), pay from the purse (the server takes the money before the kitchen starts, purse.pay), and a
// courier of the brand (couriers.js) rides it to you along the streets: its pin with the time left is on the minimap
// and the map. It follows you if you move on; while you are indoors, in a bus or somewhere else it cannot ride to, it
// waits a while on the street. The parcel goes into your hand like food from a counter (snack.js): F eats it.
// An order can be cancelled: the whole sum back while the kitchen cooks, half the dish once the courier is on its way.
import {about} from './goal-rules.js'
import {brands,brandIds,hex} from './delivery-brands.js'
import {eateries,menuOf,order as makeOrder,etaOf,etaText,refundOf,waitMost,handover,speed,keyOf,dishes} from './delivery-rules.js'
import {ride,nearest} from './couriers-rules.js'
import {inside} from './shapes.js'
import {borrow,giveBack,show,waits,streets,lies} from './couriers.js'
import {effect} from './shop-rules.js'
import {give} from './snack.js'
import {today} from './daypart.js'
import {purse} from './purse.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {el,mount,button as make,label,card,facts,note,row,list as rows,empty} from './phone-ui.js'
import {G,p,w,net,town,stats,phoneApp,onSetup,onFrame,onUi,testApi,seldom} from './game.js'

const kitchens={pizza:'pitsa',burger:'burgerid',sushi:'sushi',kebab:'kebab',asian:'Aasia köök',home:'kodune toit',cafe:'kohvik',pub:'pubitoit'}
const metres=d=>d<20?Math.round(d)+' m':d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1).replace('.',',')+' km'

// ---- The order and its courier.
// {…order(), slot: the courier's figure, mode: 'far' | 'road' | 'last', x, z, heading, track, d: metres along it, tx, tz: what
// it was planned to, since: seconds since, waited, handed, seen: the player's last place in the city, kerb, arrived}
let current=null
const pin={x:0,z:0,color:0,icon:'🛵',label:'',food:true}
const reachable=()=>p.room==='city'&&!w.game&&!G.indoor&&!G.passenger&&!(p.seat&&!p.ride)&&!p.swimming&&!G.heli&&!G.boat&&!(p.dead>0)
const playerSpeed=()=>Math.abs(p.speed||0)
const lineOf=s=>/^(Tule|Mine|Peatu)/.test(s)?s:'Oota tellitud toitu · '+s[0].toLowerCase()+s.slice(1)
function status(o,now){
  if(!o)return ''
  if(o.phase==='prep'){const s=Math.max(0,Math.ceil((o.ready-now)/1000));return 'Köök valmistab · kuller sõidab välja '+(s>5?'~'+s+' s pärast':'kohe')}
  if(o.handed)return 'Kuller on kohal!'
  const t=reachable()?p:o.seen,d=Math.hypot(o.x-t.x,o.z-t.z)
  if(!reachable())return o.arrived?'Tule välja, kuller ootab ukse taga · veel '+Math.max(0,Math.ceil(waitMost-o.waited))+' s':'Kuller on teel ukse taha · '+metres(d)
  if(o.kerb&&o.mode==='last')return 'Mine kullerile lähemale, ta ootab tänava ääres · '+metres(d)
  if(p.ride&&playerSpeed()>handover.still&&d<200)return 'Peatu, et kuller jõuaks järele · '+metres(d)
  return 'Kuller on teel · '+metres(d)+' · '+etaText(etaOf(o,now,d,o.mode!=='far'))
}
function drop(){
  const i=mapMarks.indexOf(pin)
  if(i>=0)mapMarks.splice(i,1)
}
function finish(){
  if(current?.slot)giveBack(current.slot,current.x,current.z)
  current=null;drop();redraw()
}
// Cancelled by the player (why 'cancel') or given up by the courier ('timeout'): what comes back goes to the purse.
function cancel(why='cancel'){
  const o=current
  if(!o||o.handed)return
  const back=refundOf(o,why)
  if(back>0)purse.change(back,'food-refund')
  toast(why==='timeout'?brands[o.brand].food+': kuller ei saanud sind kätte · €'+back+' tagasi':'Tellimus tühistatud'+(back?' · €'+back+' tagasi':''))
  finish()
}
async function place(brand,shop,dish){
  if(current)return say(brand,'Sul on juba üks tellimus teel')
  if(!reachable())return say(brand,'Kuller toob toidu ainult linna tänavale')
  const o=makeOrder(brand,shop,dish,p.x,p.z,net.now())
  if(!o)return say(brand,'Seda toitu ei saa praegu tellida')
  if(stats.money<o.total)return say(brand,'Raha ei jätku · vaja €'+o.total)
  const r=await purse.pay(o.total,'food-order')
  if(!r.ok)return say(brand,r.text||'Makse ei õnnestunud')
  if(current)return
  current={...o,slot:null,mode:'far',x:shop.x,z:shop.z,track:null,d:0,tx:0,tz:0,since:0,waited:0,handed:0,seen:{x:p.x,z:p.z},kerb:false,check:0,arrived:false}
  toast(brands[brand].food+' · '+o.name+' · €'+o.total+' · kuller tuleb')
  sound.ping()
  view[brand]='track';redraw()
}
// Where the courier rides to: the player, or while the player is somewhere it cannot ride to (indoors, on a bus, in
// another room) the last place it saw the player in the city, as at the door.
const target=o=>reachable()?p:o.seen
// Re-plans the ride along the streets from where the courier is to the target, when both are near enough the streets.
function route(o,t){
  const g=streets()
  if(!g)return false
  const r=ride(g,[o.x,o.z],[t.x,t.z],900)
  if(!r)return false
  o.track=r;o.d=0;o.tx=t.x;o.tz=t.z;o.mode='road';o.since=0
  return true
}
// Whether the straight way from the street to the player is free of houses (the walls round the player, rides.js).
function free(x,z,u,v){
  const n=Math.ceil(Math.hypot(u-x,v-z))
  for(let i=1;i<n;i++){const a=x+(u-x)*i/n,b=z+(v-z)*i/n;if(G.walls.some(q=>inside(q,a,b,.35)))return false}
  return true
}
const at={}
function step(dt){
  const o=current
  if(!o)return seldom
  const now=net.now(),b=brands[o.brand],time=now/1000
  if(lies(o.slot))return // B1920: on the ground with the bicycle; the food comes a little later
  if(reachable())o.seen={x:p.x,z:p.z}
  const t=target(o),d=Math.hypot(o.x-t.x,o.z-t.z)
  pin.color=hex(b.color);pin.label=b.food+' · '+(o.phase==='prep'?'köök':etaText(etaOf(o,now,d,o.mode!=='far')))
  pin.icon=o.phase==='prep'?'🍳':'🛵'
  if(!mapMarks.includes(pin))mapMarks.push(pin)
  if(o.phase==='prep'){
    pin.x=o.place.x;pin.z=o.place.z
    if(now<o.ready)return
    o.phase='ride';o.slot=borrow(o.brand)
  }
  pin.x=o.x;pin.z=o.z
  if(o.handed){
    // A moment face to face, then the parcel changes hands.
    o.handed+=dt
    if(o.slot)show(o.slot,o.x,o.z,Math.atan2(p.x-o.x,p.z-o.z),0,time)
    if(o.handed>1.1){
      give(keyOf(o.dish));sound.ping()
      toast('🛵 '+b.food+': '+o.name+' on kohal · F söö · head isu!')
      finish()
    }
    return
  }
  // At the door of a player it cannot reach it waits, then gives up and the money comes back.
  o.arrived=o.mode==='last'&&(d<handover.reach*1.5||o.kerb)
  if(!reachable()&&o.arrived){
    o.waited+=dt
    if(o.slot)show(o.slot,o.x,o.z,o.heading??0,0,time)
    if(o.waited>waitMost)cancel('timeout')
    return
  }
  if(reachable())o.waited=0
  if(o.mode==='far'){
    // Off among the tiles still: straight on at the far speed, onto the streets once near.
    if(d<170){
      const g=streets(),s=g&&nearest(g,o.x,o.z,120)
      if(s){o.x=s.x;o.z=s.z;if(route(o,t))return}
    }
    if(d<25){o.mode='last';o.check=0}
    else{
      const go=Math.min(d,speed.far*dt)
      o.x+=(t.x-o.x)/(d||1)*go;o.z+=(t.z-o.z)/(d||1)*go
      if(o.slot)o.slot.g.visible=false
      return
    }
  }
  if(o.mode==='road'){
    o.since+=dt
    // The player moved on: a new way from here, now and then.
    if(o.since>2&&Math.hypot(t.x-o.tx,t.z-o.tz)>15&&route(o,t))return
    const q=o.track.at(o.d,at)
    if(!waits(q.x,q.z,q.heading,false))o.d+=speed.near*dt
    o.track.at(o.d,at);o.x=at.x;o.z=at.z;o.heading=at.heading
    if(o.slot)show(o.slot,o.x,o.z,at.heading,speed.near,time)
    if(o.d<o.track.length-.05&&Math.hypot(o.x-t.x,o.z-t.z)>handover.reach+1)return
    o.mode='last';o.check=0
  }
  // The last metres off the street to the player, slowly, if no house stands between; else it waits at the kerb.
  if(d>40){o.mode='far';return}
  o.check-=dt
  if(o.check<=0){o.check=.5;o.kerb=!free(o.x,o.z,t.x,t.z)}
  const heading=d>.3?Math.atan2(t.x-o.x,t.z-o.z):o.heading??0
  if(d<handover.reach||o.kerb){
    if(!o.kerb&&reachable()&&playerSpeed()<handover.still)o.handed=.001
    if(o.slot)show(o.slot,o.x,o.z,o.kerb?o.heading??heading:heading,0,time)
    return
  }
  const go=Math.min(d-handover.reach*.8,2.6*dt)
  o.x+=Math.sin(heading)*go;o.z+=Math.cos(heading)*go;o.heading=heading
  if(o.slot)show(o.slot,o.x,o.z,heading,2.6,time)
}

// ---- The apps.
const boxes={},view={},chosen={},notes={}
const say=(brand,text)=>{notes[brand]=text;redraw()}
function places(brand){
  const all=[]
  for(const t of town.tiles.values())if(t.places?.length)all.push(...t.places)
  return eateries(all,p.x,p.z,brand,{minutes:(G.clock??G.minutes)??720,day:today()})
}
// The band in the brand's colour: its name as text (no logo) and what the view is.
const band=(brand,text)=>el('div','band',el('b','',brands[brand].food),el('small','',text))
function list(brand){
  const b=brands[brand],found=places(brand)
  if(!found.length)return [band(brand,'Söögikohad'),empty('shop','Lähedal pole ühtegi söögikohta','Siia '+b.food+' toitu ei too. Proovi kesklinnas.')]
  return [band(brand,'Söögikohad lähedal'),rows(...found.map(q=>row({title:q.name,cls:'place'+(q.open?'':' shut off'),
    sub:q.open?[kitchens[q.cuisine],metres(q.d),'tarne €'+q.fee].join(' · '):'Suletud · '+q.hours,value:q.open?'~'+q.eta+' min':null,
    fn:()=>{if(!q.open)return say(brand,q.name+' on praegu suletud');chosen[brand]={shop:q,dish:null};notes[brand]='';view[brand]='menu';redraw()}})))]
}
function menu(brand){
  const {shop,dish}=chosen[brand]||{}
  if(!shop){view[brand]='list';return list(brand)}
  const out=[make('Söögikohad',()=>{view[brand]='list';notes[brand]='';redraw()},'plain','back'),
    row({title:shop.name,sub:kitchens[shop.cuisine]+' · '+metres(shop.d)+' · tarne €'+shop.fee,value:'~'+shop.eta+' min'}),
    rows(...menuOf(shop).map(m=>{
      const r=row({title:m.name,sub:effect(m),value:'€'+m.price,cls:'dish',fn:()=>{chosen[brand].dish=m;notes[brand]='';redraw()}})
      r.setAttribute('aria-pressed',dish?.i===m.i);return r
    }))]
  if(dish){
    const total=dish.price+shop.fee
    out.push(card(facts([dish.name,'€'+dish.price],['Tarne','€'+shop.fee],['Kokku','€'+total]),make('Telli ja maksa €'+total,()=>place(brand,shop,dish),'go')))
  }else out.push(note('Vali toit'))
  return out
}
let line=null,cancelButton=null
const cancelText=o=>{const back=refundOf(o);return 'Tühista tellimus'+(back?' · €'+back+' tagasi':'')}
function track(brand){
  const o=current,b=brands[brand]
  if(!o){view[brand]='list';return list(brand)}
  if(o.brand!==brand)return [band(brand,'Tellimus'),empty('clock','Sul on tellimus teel '+brands[o.brand].food+' kaudu'),make('Ava '+brands[o.brand].food,()=>phoneApp.use('food-'+o.brand),'go')]
  line=el('p','ph-text',status(o,net.now()))
  line.setAttribute('aria-live','polite')
  cancelButton=make(cancelText(o),()=>cancel(),'bad')
  return [band(brand,'Sinu tellimus'),card(line,note('Kulleri asukoht on kaardil. Ta toob toidu sinna, kus sa oled.')),
    card(row({title:o.name,sub:o.place.name}),facts(['Toit','€'+o.price],['Tarne','€'+o.fee],['Makstud','€'+o.total]),cancelButton),
    note(b.name+' kuller sõidab jalgrattal või tõukerattaga, '+b.name+'i värvi kastiga seljas.')]
}
function redraw(){
  for(const brand of brandIds){
    const box=boxes[brand]
    if(!box||phoneApp.app!=='food-'+brand)continue
    if(current?.brand===brand)view[brand]='track'
    else if(view[brand]==='track')view[brand]='list'
    const body=view[brand]==='menu'?menu(brand):view[brand]==='track'?track(brand):list(brand)
    if(notes[brand])body.push(note(notes[brand],'warn'))
    box.replaceChildren(...body)
  }
}
onSetup(()=>{
  for(const brand of brandIds){
    const b=brands[brand],{tile,box}=mount('food-'+brand,b.food,'food-'+brand)
    box.classList.add('food');for(const e of [tile,box])e.style.setProperty('--brand',b.color)
    boxes[brand]=box;view[brand]='list'
    phoneApp.addApp('food-'+brand,{title:b.food,el:box,show:on=>{if(on){notes[brand]='';redraw()}}})
  }
})
onFrame(473,dt=>step(dt))
// The objective line when nothing else needs it, and the open app's status without rebuilding it (the focus stays).
onFrame(474,()=>{if(!current)return seldom;if(!w.game&&!G.objective)G.goal('food',lineOf(status(current,net.now())))})
onUi(313,()=>{
  if(!phoneApp.open||!current||phoneApp.app!=='food-'+current.brand)return
  if(line?.isConnected)line.textContent=status(current,net.now())
  if(cancelButton?.isConnected){label(cancelButton,cancelText(current));cancelButton.disabled=!!current.handed}
})
about('food',{lose(){const o=current,back=o?refundOf(o,'cancel'):0;return 'Tellimus tühistatakse · '+(back?'€'+back+' saad tagasi':'raha tagasi ei saa')+'.'},quit:()=>cancel(),can:()=>!!current&&!current.handed})
testApi({foodApp:{
  places:brand=>places(brand).map(q=>({name:q.name,d:Math.round(q.d),open:q.open,fee:q.fee})),
  // Orders the n-th open place's k-th dish, as the buttons do.
  order:async(brand,n=0,k=0)=>{const q=places(brand).filter(o=>o.open)[n];if(!q)return 'no place';const m=menuOf(q)[k];await place(brand,q,m);return current?{name:current.name,total:current.total}:notes[brand]},
  // The kitchen done at once (a picture of the courier on its way).
  hurry:()=>{if(current?.phase==='prep')current.ready=net.now()},
  cancel,
  get state(){const o=current;return o&&{brand:o.brand,phase:o.phase,mode:o.mode,x:+o.x.toFixed(1),z:+o.z.toFixed(1),d:Math.round(Math.hypot(o.x-p.x,o.z-p.z)),status:status(o,net.now()),handed:!!o.handed,kerb:!!o.kerb}},
  get dishes(){return dishes.length}
}})
