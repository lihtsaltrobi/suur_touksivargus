// B967: departure boards at bus, trolleybus and tram stops. The nearest stop shows the lines that
// call there and when their next vehicles arrive, from the shared timetable the vehicles really
// drive (B979, transit.js), in minutes of the city clock. E by the pole opens the full list.
import {T} from './art.js'
import {board as departures} from './transit.js'
import {dayMs,clockText} from './clock.js'
import {span,realTime,operator} from './coach-rules.js'
import {G,p,w,town,outside,distance,onFrame,onPrompt,onUi,ask,testApi,seldom} from './game.js'
import {releaseMouse} from './input.js'
import {stops,second} from './rail-stops.js'
import {toWorld,topAt,nearAt,farAt} from './platform-rules.js'
import {trainsFrom} from './station-rules.js'
import {isTrain} from './trainride-rules.js'

// B1404: a coach goes by its operator's icon and name (coach-rules.js).
const icon=l=>l.mode===8?operator(l).icon:{1:'🚌',2:'🚎',4:'🚋'}[l.mode],kind=l=>l.mode===8?operator(l).company:{1:'Buss',2:'Troll',4:'Tramm'}[l.mode]
// Real seconds to whole city minutes (a city day is 45 real minutes).
export const cityMin=s=>Math.max(0,Math.round(s*1000*1440/dayMs))
const when=s=>{const m=cityMin(s);return m<1?'kohe':m+' min'}
// B1039: the coach keeps real time like the real trip. B1085: so its rows count down in real minutes
// (the board's clock is the city clock) and the list adds the real time from the server clock.
// B2160: and so do the trains.
const eta=(l,s)=>l.mode===8||isTrain(l.mode)?s<60?'kohe':span(s):when(s)
const wall=s=>realTime(town.transit.clock()+s)
// B2160: a railway platform has the board too, on a post of its own by the spot where E opens the station's window.
const posts=new WeakMap()
function postOn(d){
  let s=posts.get(d)
  if(s===undefined){
    const stop=stops.find(s=>s.name===d.id)||second.find(s=>s.name===d.id),u=Math.max(d.u0+1,-2.4),a=nearAt(d,u),b=farAt(d,u),[x,z]=toWorld(d,u,b-a<3.2?(a+b)/2:Math.min(1.4,(a+b)/2+1.2))
    posts.set(d,s=stop?{x,z,y:topAt(d,u)+.35,a:d.a,name:stop.label,rail:true}:null)
  }
  return s
}
function nearestStop(reach,rail=true){
  let best=null,near=reach
  for(const t of town.tiles.values()){
    for(const s of t.platforms||[]){const d=distance(s);if(d<near){near=d;best=s}}
    if(rail)for(const q of t.decks||[]){const s=postOn(q),d=s?distance(s):Infinity;if(d<near){near=d;best=s}}
  }
  return best
}
// The trains of a station as lines of the board: each line's own way once, with its next times.
function trainLines(s){
  const now=town.transit.clock(),by=new Map()
  for(const q of trainsFrom(town.transit.network.routes,s.name,now,12)){if(!by.has(q.r))by.set(q.r,{mode:q.r.mode,ref:q.r.ref,to:q.r.to,etas:[]});by.get(q.r).etas.push(Math.max(0,q.at-now))}
  return [...by.values()]
}
const lines=s=>town.transit.clock?s.rail?trainLines(s):departures(town.transit.network.routes,s.x,s.z,town.transit.clock()):[]

// One board, moved to whichever stop is nearest, so drawing costs the same however many stops load.
const c=document.createElement('canvas');c.width=512;c.height=256
const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
let board=null,leg=null,at=null,drawn=-1e9
function build(){
  board=new T.Group()
  const frame=new T.Mesh(new T.BoxGeometry(1.42,.72,.07),new T.MeshStandardMaterial({color:0x2b333b,flatShading:true}))
  frame.userData.own=true;board.add(frame)
  const face=new T.MeshBasicMaterial({map})
  for(const a of [0,Math.PI]){
    const m=new T.Mesh(new T.PlaneGeometry(1.32,.66),face)
    m.userData.own=true;m.rotation.y=a;m.position.z=a?-.04:.04;board.add(m)
  }
  leg=new T.Mesh(new T.BoxGeometry(.07,1.75,.07),frame.material);leg.position.y=-1.2;leg.userData.own=true;board.add(leg)
}
let painted=''
function paint(s,list){
  const rows=list.slice(0,4),clock=s.rail?realTime(town.transit.clock()):clockText((G.clock??G.minutes)),times=rows.map(l=>l.etas.length?eta(l,l.etas[0]):'—')
  // B1732: the picture goes to the graphics card again only when something on it is new.
  const text=JSON.stringify([s.name,clock,rows.map((l,i)=>[l.ref,l.to,times[i]])])
  if(text===painted)return
  painted=text
  const x=c.getContext('2d')
  x.fillStyle='#0d1116';x.fillRect(0,0,512,256)
  x.textBaseline='middle';x.font='800 30px DM, Arial';x.fillStyle='#ffb21e';x.textAlign='left'
  x.fillText(s.name,16,30,330);x.textAlign='right';x.fillText(clock,496,30)
  x.fillStyle='#ffb21e55';x.fillRect(16,54,480,2)
  if(!rows.length){x.textAlign='center';x.font='700 28px DM, Arial';x.fillText('Liine pole',256,150)}
  for(const [i,l] of rows.entries()){
    const y=88+i*46
    x.font='900 30px DM, Arial';x.textAlign='left';x.fillStyle='#ffd36b';x.fillText(l.ref,16,y,70)
    x.font='700 28px DM, Arial';x.fillStyle='#ffb21e';x.fillText(l.to,96,y,280)
    x.textAlign='right';x.fillText(times[i],496,y,110)
  }
  map.needsUpdate=true
}
// Never let the board stop the game's frame (B967): a failure hides it and is logged once.
let failed=false
const safe=fn=>(...a)=>{if(failed)return false;try{return fn(...a)}catch(e){failed=true;if(board)board.visible=false;console.error('stop-times',e);return false}}
onFrame(520,safe(()=>{
  if(p.room!=='city'||!town?.transit){if(board)board.visible=false;return}
  const s=nearestStop(45)
  if(!s){if(board)board.visible=false;at=null;return seldom}
  if(!board)build()
  if(board.parent!==outside)outside.add(board)
  if(s!==at){
    at=s;board.position.set(s.x,s.y+1.72,s.z);board.rotation.y=s.a
    // Beside the pole, under the name board, facing along the kerb like the name board.
    board.translateZ(.2);drawn=-1e9
  }
  leg.visible=!!s.rail
  board.visible=!s.pole?.was // B1384: it hangs on the stop post
  const now=performance.now()
  if(now-drawn>=1000){drawn=now;paint(s,lines(s))}
}),{turn:true})

// The full list, E by the stop.
const dialog=()=>document.getElementById('panel')
const esc=t=>String(t).replace(/[&<>"']/g,ch=>'&#'+ch.charCodeAt(0)+';')
let open=null
const CSS=`#peatus{display:grid;gap:8px}#peatus .r{display:grid;grid-template-columns:auto 1fr auto;gap:2px 12px;align-items:center;padding:8px 10px;border-radius:12px;background:#ffffff10}
#peatus b.l{font-size:20px;min-width:52px}#peatus .t{text-align:right;font-weight:800;color:#ffca28}#peatus small{opacity:.75}#peatus .none{color:#9fb3c8;font-weight:600}#panel:has(#peatus){width:min(520px,96vw)}`
function draw(){
  const s=open,list=lines(s),now=(G.clock??G.minutes)
  let html='<h2>'+esc(s.name)+'</h2><style>'+CSS+'</style><div id=peatus lang=et><small>Kell '+clockText(now)+' · ajad on linnakella minutites, ühise sõiduplaani järgi</small>'
  html+=list.map(l=>'<div class=r><b class=l>'+icon(l)+' '+esc(l.ref)+'</b><span>'+kind(l)+' → '+esc(l.to)+'</span><span class=t>'+
    (l.etas.length?l.etas.slice(0,3).map(e=>l.mode===8?eta(l,e)+' <small>(päris kell '+wall(e)+' · '+(l.fare?'€'+l.fare:'tasuta')+')</small>':when(e)+' <small>('+clockText((now+cityMin(e))%1440)+')</small>').join('<br>'):'<span class=none>pole teel</span>')+'</span></div>').join('')
  if(!list.length)html+='<small>Sellest peatusest ei käi ükski liin läbi.</small>'
  dialog().querySelector('section').innerHTML=html+'</div>'
}
function show(s){
  open=s
  const d=dialog()
  document.getElementById('atlas')?.close()
  if(d.open)d.close()
  draw();d.showModal();releaseMouse()
}
onUi(456,safe(()=>{
  const d=dialog()
  if(!open)return
  if(!d?.open||!d.querySelector('#peatus')){open=null;return}
  draw()
}))
// After boarding (60), so a bus waiting at the stop is still boarded with E.
onPrompt(232,safe(()=>{
  if(p.room!=='city'||w.game||p.ride||p.seat||p.carry)return false
  const s=nearestStop(3.5,false) // B2160: the station's window has them (prompts.js)
  return !!s&&ask('E','Bussiajad · '+s.name,()=>show(s))
}))
testApi({stopTimes:{nearest:()=>nearestStop(45),lines,show}})
