// B2457: the phone's „Mida proovida“: what there is to do beside the paid work, and a tick on what one has tried. This module only listens
// (the hint that was done, a message sent, a room, a deed, an earning, a page of the phone) and keeps the ticks; the list (almanac-list.js)
// and the page (try-app.js) come when the page is first opened, and a minute into the game for a player who has opened it before.
import {mount} from './phone-ui.js'
import {fresh,revive,sentAs,marks,stands,before} from './tried-rules.js'
import {revive as book} from './stats-rules.js'
import {onEarned} from './earn.js'
import * as named from './name-store.js'
import {local} from './city.js'
import {G,hinted,onSetup,onFrame,onUi,testApi,p,w,net,stats,copter,plugins,phoneApp,inTime} from './game.js'

const store='proovitud',most=500
const heard=new Set() // until the list is here
let state=fresh(),owner,box=null,page=null,things=null,asked=false,drawAt=0
function load(){
  const name=p.name||''
  if(owner===name&&!named.stale(store))return
  owner=name;state=named.load(store,name,revive,fresh)
}
const save=()=>named.save(store,owner,state)
function tick(found){
  load()
  const add=found.map(t=>t.id).filter(id=>!state.done.includes(id));if(!add.length)return
  state={...state,done:[...state.done,...add]};save();if(shown())page?.draw()
}
const open=t=>!state.done.includes(t.id)
function hear(text){
  if(heard.has(text))return
  if(heard.size<most)heard.add(text)
  if(things){const l=things.filter(t=>open(t)&&marks(t,text));if(l.length)tick(l)}
}
// Where an entry is: its own places, or its room's door. Kept, since most come from tables that stay.
const places=new Map()
export function placesOf(t){
  if(!places.has(t.id)){const m=t.plugin&&plugins.find(g=>g.id===t.plugin)?.manifest;places.set(t.id,m?.at?[{...local(...m.at),label:m.name}]:[].concat(t.at||[]))}
  return places.get(t.id)
}
export const here=()=>p.room==='city'?p:w.back||p
export const done=()=>{load();return new Set(state.done)}
function look(){
  if(p.room!=='city')hear('room '+p.room)
  if(phoneApp?.open)hear('app '+phoneApp.app)
  if(!things)return
  load()
  const at={p,G,stats,copter},city=p.room==='city',l=things.filter(t=>open(t)&&stands(t,at,city?placesOf(t):[],city))
  if(l.length)tick(l)
}
async function fetchAll(){
  if(asked)return
  asked=true
  try{
    const [list,app]=await Promise.all([import('./almanac-list.js'),import('./try-app.js')])
    things=list.things;page=app.page(box,list)
    load();const past=named.load('tulemused',p.name||'',book,()=>null)
    tick(things.filter(t=>before(t,past)||[...heard].some(h=>marks(t,h))));look()
    if(shown())page.draw()
  }catch(e){asked=false;console.warn('The almanac did not load',e)}
}
const shown=()=>!!phoneApp?.open&&phoneApp.app==='proovi'
onSetup(()=>{
  hinted.done=label=>hear('press '+String(label||'').slice(0,60))
  net.heard=m=>{if(!m.pos)for(const s of sentAs(m))hear(s)}
  w.events.addEventListener('deed',e=>hear('deed '+e.detail.kind))
  ;({box}=mount('proovi','Mida proovida'))
  phoneApp.addApp('proovi',{title:'Mida proovida',el:box,page:()=>page?.title()||'Mida proovida',back:()=>page?.back()||false,show(on){
    if(!on)return page?.home()
    load();phoneApp.mark('proovi',0)
    if(!state.open){state={...state,open:true};save()}
    if(page)page.draw();else fetchAll()
  }})
  load();if(!state.open)phoneApp.mark('proovi',1) // a dot on its tile until it is first opened
})
onEarned((n,why)=>{if(why)hear('paid '+why)})
onFrame(519.5,()=>{look();if(!things&&G.elapsed>60){load();if(state.open)fetchAll()}return inTime(2)})
onUi(311.5,()=>{if(page&&G.elapsed>=drawAt&&shown()){drawAt=G.elapsed+1;page.draw(true)}})
testApi({proovi:{fetch:fetchAll,hear,look,placesOf,get state(){load();return state},get things(){return things},get heard(){return [...heard]},get at(){return page?.at}}})
