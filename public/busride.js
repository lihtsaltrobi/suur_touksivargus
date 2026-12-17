// B975: a bus, trolleybus or tram ride lasts until the passenger leaves: E at a stop steps out,
// E between stops leaves at the next one, T picks a stop from the rest of the line and the ride
// ends there by itself. The end of the line always drops them. Rules in busride-rules.js.
import {stopNames,at,upcoming,ahead,left,leave} from './busride-rules.js'
import {distance as lineDistance} from './city.js'
import {G,onKey,onPrompt,onUi,onSetup,ask,testApi,p,town,distance} from './game.js'
import {toast} from './hud.js'
import {releaseMouse} from './input.js'

let hud=null,list=null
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
  const why=town.transit.live.includes(v)?leave(v):'end'
  if(!why)return ''
  const here=names(v)[at(v)]
  v.off=false;v.dest=null
  if(list.open)list.close()
  return why==='end'?'Liini lõpp'+(here?' · '+here:''):'Väljusid · '+here
}
function board(v){
  G.passenger=v;v.rider=true;v.boarded=v.next;v.off=false;v.dest=null
  choose(v)
}
// The rest of the line as buttons; digits 1–9 pick the first nine.
function choose(v){
  const stops=ahead(v),all=names(v)
  if(!stops.length)return toast('Liini lõpp')
  releaseMouse()
  list.querySelector('h2').textContent=v.r.ref+' → '+v.r.to
  const box=list.querySelector('div');box.textContent=''
  stops.forEach((i,n)=>{
    const b=document.createElement('button')
    b.innerHTML=(n<9?'<kbd>'+(n+1)+'</kbd>':'')+'<span></span><small>'+plural(left(v,i))+'</small>'
    b.querySelector('span').textContent=all[i]
    if(i===v.dest)b.className='on'
    b.onclick=()=>{list.close();if(G.passenger===v){v.dest=i;v.off=false;toast('Sihtpeatus · '+all[i])}}
    box.append(b)
  })
  list.showModal()
}
onSetup(()=>{
  hud=document.createElement('div');hud.id='busride';hud.hidden=true;hud.lang='et'
  hud.innerHTML='<b></b><span></span><span></span><button type="button"><kbd>T</kbd>Sihtpeatus</button>'
  hud.querySelector('button').onclick=e=>{e.currentTarget.blur();if(G.passenger)choose(G.passenger)}
  list=document.createElement('dialog');list.id='busstops';list.lang='et'
  list.innerHTML='<h2></h2><p>Vali, kus maha minna · E väljub igas peatuses</p><div></div><button type="button" class="close">Sõidan edasi</button>'
  list.querySelector('.close').onclick=()=>list.close()
  // ui.modal swallows keys while a dialog is open, so the digits are read here.
  list.addEventListener('keydown',e=>{
    const n=+e.key
    if(n>=1&&n<=9){e.preventDefault();e.stopPropagation();list.querySelectorAll('div button')[n-1]?.click()}
  })
  document.body.append(hud,list)
})
onKey(45,e=>{if(e.code==='KeyT'&&G.passenger){choose(G.passenger);return true}})
onPrompt(50,()=>{
  const v=G.passenger
  if(!v)return
  const all=names(v)
  if(at(v)>=0)return ask('E',all[at(v)]+' · Välju',()=>{v.off=true})
  if(v.next>=v.r.stops.length)return ask('E','Liini lõpp ees',()=>{})
  return ask('E',v.off?'Väljud: '+all[v.next]+' · E jääd peale':'Välju järgmises · '+all[v.next],()=>{v.off=!v.off})
})
onPrompt(60,()=>{
  const bus=!p.carry&&town.transit.live.find(v=>v.wait>1&&distance(v)<7.5&&Math.abs(v.y-p.y)<1.5)
  if(bus)return ask('E','Board '+bus.k.title+' '+bus.r.ref+' → '+bus.r.to,()=>board(bus))
})
// Line → terminus, the next stop and how many to the chosen one.
onUi(462,()=>{
  const v=G.passenger
  if(!v){if(!hud.hidden)hud.hidden=true;return}
  const all=names(v),i=upcoming(v),[line,next,dest]=hud.querySelectorAll('b,span')
  const texts=[v.k.name+' '+v.r.ref+' → '+v.r.to,
    (at(v)>=0?'Peatus: ':'Järgmine: ')+(all[i]||v.r.to),
    v.dest!=null?'Sihtpeatus '+all[v.dest]+' · '+(left(v,v.dest)?plural(left(v,v.dest)):'siin'):v.off?'Väljud järgmises':'Sihtpeatus valimata']
  ;[line,next,dest].forEach((el,n)=>{if(el.textContent!==texts[n])el.textContent=texts[n]})
  hud.hidden=false
})
testApi({busride:{
  board,choose,names,
  get ride(){const v=G.passenger;return v&&{next:v.next,wait:v.wait,at:at(v),dest:v.dest,off:!!v.off,left:left(v,v.dest),stops:v.r.stops.length,boarded:v.boarded}},
  hud:()=>hud.hidden?'':hud.textContent,
  // Skips the slow parts: the bus jumps to 4 m before its next stop, or its wait ends soon.
  hop(){
    const v=G.passenger
    if(!v)return
    if(v.wait>0)v.wait=Math.min(v.wait,.4)
    else{const s=v.r.stops[v.next]??v.r.length;v.d=Math.max(v.d,s-4);v.speed=Math.min(v.speed,4)}
  }
}})
