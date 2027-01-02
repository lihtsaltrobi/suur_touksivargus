// B975: a bus, trolleybus or tram ride lasts until the passenger leaves.
// E opens the ride choices (actions.js), T picks a stop from the rest of the line and the ride
// ends there by itself. The end of the line always drops them. Rules in busride-rules.js.
import {stopNames,at,upcoming,ahead,left,leave,hurryTo,stopExit} from './busride-rules.js'
import {distance as lineDistance} from './city.js'
import {price} from './policy.js'
import {funds,pay,paid} from './pay-rules.js'
import {G,onKey,onPrompt,onUi,onSetup,onFrame,ask,testApi,p,w,net,town,stats,ui,distance,floor,seldom,touch} from './game.js'
import {ticket,check,checkedIn,inspect,inspectors} from './mupo-rules.js'
import {fare,classes,conductors} from './train-fare-rules.js'
import {isTrain} from './trainride-rules.js'
import {goalOn} from './rail-wait-rules.js'
import {trip,start,running,point,departuresAt,headway} from './transit.js'
import * as transit from './transit.js'
import {tripAt} from './transit-late.js' // B2238
import {toast} from './hud.js'
import {viewNow} from './view-clock.js'
import {releaseMouse} from './pointer.js'
import {task,over} from './screen.js'
import {windowFrame,entry,note,actions,action} from './window-ui.js'
import {pad} from './rumble.js'
const onto={bus:'Mine bussi',trolleybus:'Mine trolli',tram:'Mine trammi'} // B2454

let hud=null,list=null,fade=null,offered=[]
// The street under a stop the data left unnamed.
function street(x,z){
  let best=40,name=''
  for(const w of town.current(x,z)?.ways||[])if(w.name){const d=lineDistance(w.line,x,z);if(d<best){best=d;name=w.name}}
  return name
}
export const names=v=>stopNames(v.r,town.transit.network.stops,street)
const plural=n=>n===1?'1 peatus':n+' peatust'
// carry() in rides.js asks this each frame; the toast says why the ride ended.
export function alight(v){
  if(v.r.special&&v.state!=='end')return '' // B2014: mission-tram.js says when
  const why=town.transit.live.includes(v)?leave(v):'end'
  if(!why)return ''
  const here=names(v)[at(v)]
  v.off=false;v.dest=null
  if(list.open)list.close()
  return why==='end'?'Liini lõpp'+(here?' · '+here:''):'Väljusid · '+here
}
// B2443: somebody takes the bus (bus-take.js): its riders are on the pavement at q, by no stop of theirs.
export function putOut(v,q,text){
  if(G.passenger!==v)return
  G.passenger=null;G.ticket=null;v.rider=false;v.dest=null;v.off=false
  if(list?.open)list.close()
  Object.assign(p,{x:q.x,z:q.z});p.y=floor(p.x,p.z)+.13;G.grounded=true;G.air=0;G.push=null;net.update();toast(text)
}
export function board(v){
  // B1039: a coach takes a ticket (r.fare euros) at the door.
  if(v.r.fare){
    const how=pay(stats,v.r.fare,'ticket') // B2039: a card at the door too
    if(!how)return toast('Pilet maksab €'+v.r.fare)
    toast('Pilet · '+v.k.name+' → '+v.r.to+' · €'+v.r.fare+paid(how))
  }
  G.passenger=v;v.rider=true;v.boarded=v.next;v.off=false;v.dest=goalOn(v.r,v.next,G.trainAim);v.checked=v.next // B2161: the station one waited for
  // B868: a city line asks for a ticket at the door; riding without one is a gamble with the inspectors.
  // B913: none for a member of the gang that holds Lasnamäe.
  // B1889: the ski bus is free: no ticket to buy or to check.
  G.ticket=v.r.free?null:!!v.r.fare;G.trainClass=0
  if(!v.r.fare&&!v.r.free&&!isTrain(v.kind)&&!price('bus',ticket)){G.ticket=true;toast('Lasnamäe on teie käes, sõit on tasuta')}
  if(v.r.fare||v.r.free||G.ticket)return choose(v)
  releaseMouse()
  // B1502: a train ticket by the distance to the end of the line, 2nd or 1st class (train-fare-rules.js).
  if(isTrain(v.kind)){
    const metres=Math.max(0,v.r.length-(v.r.stops[v.next-1]??0))
    return ui.choose('Pilet · Vikerrong '+v.r.ref+' → '+v.r.to,'Elroni pilet liini lõpuni. 1. klassis istud laua taga, 2. klassis on rong täis. Kontrolörid käivad vahel peal.',[
      ...classes.map(([cls,name])=>{const price=fare(metres,cls);return [name+' · €'+price,()=>{
        if(G.passenger!==v)return
        const how=pay(stats,price,'ticket')
        if(!how){toast('Piletiks ei jätku raha');return choose(v)}
        G.ticket=true;G.trainClass=cls;toast('Pilet ostetud · '+name+' · €'+price+paid(how));choose(v)
      },funds(stats)<price]}),
      ['Sõida piletita',()=>{if(G.passenger===v){G.ticket=false;G.trainClass=2;choose(v)}}],
    ],{here:true})
  }
  ui.choose('Pilet · '+v.k.name+' '+v.r.ref,'Ühe sõidu pilet maksab €'+ticket+'. Kontrolörid käivad vahel peal.',[
    ['Osta pilet · €'+ticket,()=>{if(G.passenger!==v)return;const how=pay(stats,ticket,'ticket');if(!how){toast('Piletiks ei jätku raha');return choose(v)}G.ticket=true;toast('Pilet ostetud · €'+ticket+paid(how));choose(v)}],
    ['Sõida piletita',()=>{if(G.passenger===v){G.ticket=false;choose(v)}}],
  ],{here:true})
}
// B868: inspectors on board. Each stop the vehicle reaches after yours gives one chance (mupo-rules.js check); a fine is paid
// once, after it the ride counts as paid. Peaceful mode is never checked.
function control(v,chance){
  if(p.chill||G.ticket==null||Math.random()>=chance)return
  const r=inspect(G.ticket,stats.money,isTrain(v.kind)?conductors:inspectors(p.x,p.z))
  if(r.fine){stats.money-=r.fine;net.update()}
  G.ticket=true;toast(r.text)
}
onFrame(109,()=>{
  const v=G.passenger
  if(!v)return seldom
  if(w.game||v.r.fare)return
  if(v.next>v.checked){if(v.next>v.boarded)control(v,check);v.checked=v.next}
})
// B999: like the train, skip the ride: only this passenger moves to the chosen stop after a short
// fade and steps out there. The vehicle keeps the shared timetable, so it and other riders go on.
// Without a chosen stop the list opens and the pick fast-forwards.
export function hurry(v){
  if(G.passenger!==v||fade.classList.contains('on'))return
  const i=hurryTo(v)
  if(i==null)return choose(v,true)
  if(at(v)===i){v.off=true;return}
  const name=names(v)[i]
  dark(()=>{
    if(G.passenger!==v||w.game)return
    if(!v.r.fare)control(v,checkedIn(i-v.next))
    G.passenger=null;G.ticket=null;v.rider=false;v.dest=null;v.off=false
    if(list.open)list.close()
    town.transit.lead=0
    putDown(v.r,i,v.k.rail?v.k.sections*(v.k.length+.4):v.k.length,v.k.side)
    toast('Kiirkerisid · '+name)
  })
}
// B2161: what the skipped ride and the skipped wait (rail-wait.js) share: the picture goes dark for `go`. False: it is already.
export function dark(go){
  if(fade.classList.contains('on'))return false
  fade.classList.add('on')
  setTimeout(()=>{try{go()}finally{fade.classList.remove('on')}},320)
  return true
}
// Puts the player down where one steps out of line r at its stop i, turned by `turn` from the way it goes.
export function putDown(r,i,length,side,turn=0){
  const {x,z,a}=stopExit(r,i,length,side)
  w.warp(x,z,a+turn)
  town.update(p.x,p.z,viewNow()/1000)
  p.y=floor(p.x,p.z)+.13
  G.grounded=true;G.wall=null;G.air=0;G.push=null;G.action=null
  net.update()
}
// The rest of the line as buttons; digits 1–9 pick the first nine. fast: the pick also fast-forwards.
function choose(v,fast=false){
  const stops=ahead(v),all=names(v)
  if(!stops.length)return toast('Liini lõpp')
  releaseMouse()
  list.win.title((fast?'Kiirkeri · ':'')+v.r.ref+' → '+v.r.to)
  const numbers=!touch?.on&&!pad.on
  offered=stops.map((i,n)=>entry((numbers&&n<9?n+1+' · ':'')+all[i],(i===v.dest?'Valitud · ':'')+plural(left(v,i)),
    ()=>{list.win.shut();if(G.passenger===v){v.dest=i;v.off=false;if(fast)hurry(v);else toast('Sihtpeatus · '+all[i])}},{whole:true}))
  list.win.open();offered[stops.indexOf(v.dest)]?.control.focus()
}
// B979: vehicles run on the ping-synced server clock, so every browser agrees where they are.
// skew is only for test.busride.hop, which jumps this browser's schedule ahead.
let skew=0
onSetup(()=>{
  // trains: the clock of this page's trains, which run ahead after a skipped wait (B2161).
  town.transit.clock=(trains=false)=>net.clock()/1000+skew+(trains?town.transit.lead:0)
  hud=document.createElement('div');hud.id='busride';hud.hidden=true;hud.lang='et'
  hud.innerHTML='<b></b><span></span><span></span>'
  fade=document.createElement('div');fade.id='busfade'
  list=windowFrame({id:'busstops',title:'',draw:()=>[note('Vali, kus maha minna.'),...offered,actions(action('Sõidan edasi',()=>list.win.shut()))]})
  // The keys 1 to 9 pick the first nine, as their lines say.
  list.addEventListener('keydown',e=>{const n=+e.key;if(n>=1&&n<=9&&offered[n-1]){e.preventDefault();e.stopPropagation();offered[n-1].control.click()}})
  task(hud,'ride');over(fade)
})
onKey(45,e=>{
  if(G.passenger?.r.special)return // B2014: no other stop on a mission's own tram
  if(e.code==='KeyT'&&G.passenger){choose(G.passenger);return true}
  if(e.code==='KeyK'&&G.passenger){hurry(G.passenger);return true}
})
onPrompt(50,()=>{
  const v=G.passenger
  if(!v||v.r.special)return
  const all=names(v)
  if(at(v)>=0)return ask('E',all[at(v)]+' · Välju',()=>{v.off=true})
  if(v.next>=v.r.stops.length)return ask('E','Liini lõpp ees',()=>{})
  return ask('E',v.off?'Väljud: '+all[v.next]+' · E jääd peale':'Välju järgmises · '+all[v.next],()=>{v.off=!v.off})
})
// B1821: beside any section of a bus with a joint or a tram, not only the first; a train's cars are entered as before.
const beside=v=>(v.k.rail?[v]:v.boxes.slice(0,v.k.sections)).some(b=>distance(b)<7.5)
onPrompt(60,()=>{
  const bus=!p.carry&&town.transit.live.find(v=>v.wait>1&&!v.r.special&&beside(v)&&Math.abs(v.y-p.y)<1.5)
  if(bus)return ask('E',onto[bus.k.title]+' '+bus.r.ref+' → '+bus.r.to+(bus.r.fare?' · €'+bus.r.fare:bus.r.free?' · tasuta':''),()=>board(bus))
})
// B1085: a reload (above all the update button after a deploy) keeps the passenger on the same
// departure: resume.js saves seated() and main.js hands it back to reseat(). The vehicle is placed
// from the shared timetable, so it is found again once the routes are in, if it is still running.
export const seated=()=>{const v=G.passenger;return v&&!w.game?{id:v.id,dest:v.dest??null,boarded:v.boarded,off:!!v.off,ticket:!!G.ticket,...town.transit.lead?{lead:town.transit.lead}:{}}:null}
let back=null
export function reseat(b){back={...b,until:performance.now()+15000};finds()}
// After town.update (100) has the fleet on the shared clock, before the passenger is carried (movement).
const finds=onFrame(108,()=>{
  if(!back)return seldom
  if(w.game)return
  if(!town.transit.network.routes.length&&performance.now()<back.until)return
  if(back.lead)town.transit.lead=back.lead // B2161: after a skipped wait its train is out on this page only
  const b=back,v=town.transit.network.routes.length&&town.transit.ride(b.id);back=null
  if(!v||v.state==='end')return toast('Sõit lõppes vahepeal · jätkad jalgsi')
  G.passenger=v;v.rider=true;v.boarded=b.boarded;v.dest=b.dest!=null&&b.dest<v.r.stops.length?b.dest:null;v.off=b.off;v.checked=v.next;G.ticket=v.r.free?null:!!v.r.fare||b.ticket===true
  toast('Sõit jätkub · '+v.k.name+' '+v.r.ref+' → '+v.r.to)
})
// The snapshot names the vehicle (line:departure) so others draw the rider inside it (sync.js).
onFrame(225,()=>{p.bus=G.passenger&&!w.game?G.passenger.id:undefined;if(!G.passenger)return seldom})
// Line → terminus, the next stop and how many to the chosen one.
onUi(462,()=>{
  const v=G.passenger
  if(!v||v.r.special){if(!hud.hidden)hud.hidden=true;return}
  const all=names(v),i=upcoming(v),[line,next,dest]=hud.querySelectorAll('b,span')
  const texts=[v.k.name+' '+v.r.ref+' → '+v.r.to,
    (at(v)>=0?'Peatus: ':'Järgmine: ')+(all[i]||v.r.to),
    v.dest!=null?'Väljud: '+all[v.dest]+' · '+(left(v,v.dest)?plural(left(v,v.dest)):'siin'):v.off?'Väljud järgmises':'Vali peatus, kus väljud']
  ;[line,next,dest].forEach((el,n)=>{if(el.textContent!==texts[n])el.textContent=texts[n]})
  hud.hidden=false
})
testApi({transit,busride:{
  board,choose,names,hurry,
  seated,reseat,
  get ride(){const v=G.passenger;return v&&{id:v.id,next:v.next,wait:v.wait,at:at(v),dest:v.dest,off:!!v.off,left:left(v,v.dest),stops:v.r.stops.length,boarded:v.boarded}},
  hud:()=>hud.hidden?'':hud.textContent,
  // Test only: this browser's schedule offset, so two browsers can be moved on alike.
  get skew(){return skew},set skew(s){skew=s},
  // Skips the slow parts by moving this browser's timetable on: the vehicle reaches its next stop
  // in about a second, or its wait ends soon. Others no longer agree until reload (test only).
  hop(){
    const v=G.passenger
    if(!v)return
    const t=town.transit.clock(isTrain(v.kind))-start(v.r,v.dep)
    if(v.wait>0)skew+=Math.max(0,v.wait-.4)
    else{let u=t;while(u<t+headway&&trip(v.r,u)?.state==='drive')u+=.25;skew+=Math.max(0,u-t-1.2)}
  },
  // A vehicle anywhere standing at a stop with at least min seconds left, for checks.
  waiting(min=6){
    const now=town.transit.clock()
    for(const r of town.transit.network.routes)for(const k of running(r,now)){
      const s=tripAt(r,k,now)
      if(s?.wait>min&&s.next<r.stops.length){const q=point(r,s.d);return {id:r.index+':'+k,x:q.x,z:q.z,wait:s.wait}}
    }
  },
  departures:(x,z,n)=>departuresAt(town.transit.network.routes,x,z,town.transit.clock(),n)
}})
