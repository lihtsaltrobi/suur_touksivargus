// B871: the page's side of the home doors (homelock-rules.js, server/msg/homelock.mjs). Keeps this identity's locks,
// tells the server when the owner goes into a home of its own, toggles the lock from inside and takes a visitor into an
// owner's open home (a look only: plugins/home guest mode). The server decides every step; this tab keeps its answers.
import {isLocked,korter,validHome,titleOf,tagKind} from './homelock-rules.js'
import {enter,exit,deeds} from './rooms.js'
import {toast} from './hud.js'
import {progress} from './progress.js'
import {arcadeMachine} from './office-desk.js'
import {guests} from './garage-state.js' // B2074
import {onSetup,onUi,testApi,G,p,w,net,plugins,phoneApp} from './game.js'

let locks={},got=null,asked=0,here=null,visiting=null,korterOpen=false
// Others that read the same {door} answers (burglary.js).
export const doorHears=[]
// Asks for the locks once a connection, and again if unanswered.
function load(){
  if(!net?.online||got===net.id||Date.now()<asked)return
  asked=Date.now()+5000
  net.send({door:{view:true}})
}
export const locked=id=>isLocked(locks,id)
export const locksNow=()=>({...locks})
// The tag of the home this tab is in (p.home of the others there), or null.
export const homeTag=()=>here
export const guest=()=>visiting
// The owner went into its own home: the server sets the public tag the others in it share.
export function entered(id){
  here=null;visiting=null
  if(id===korter)korterOpen=true // the flat opened (or was made) for this browser
  if(validHome(id)&&net?.online)net.send({door:{enter:id}})
}
// The broker lets this tab into a home for sale (showing.js).
export function viewing(id,tag){here=tag;visiting={id,show:true}}
export function left(){here=null;visiting=null}
export function setLock(id,lock){
  if(!net?.online)return toast('Ühendus puudub · uks jääb, nagu on')
  net.send({door:{lock:{id,locked:lock}}})
}
// Korter 62 is the one home whose deed this page learns from progress (B1622) rather than the estate list.
export function ownsKorter(){
  const key='apartment:'+(p.name||'').trim().toLowerCase()
  try{if(progress.get('apartment',p.name)===true)return true}catch{}
  return korterOpen||deeds.has(key)
}
// The owners at home behind an open door of this home (id), whom a visitor may ask in.
export const hostsOf=id=>(net?.players||[]).filter(q=>q.id!==net.id&&q.open===true&&tagKind(q.home)===id)
export function visit(q){
  if(!net?.online)return toast('Ühendus puudub')
  if(w.game||p.ride||p.seat||p.carry)return toast('Tule enne sõidukilt maha')
  net.send({door:{visit:q.id}})
}
function receive(m){
  for(const f of doorHears)f(m)
  if(m.locks&&typeof m.locks==='object'){locks=m.locks;got=net.id}
  if(m.home&&m.tag){here=m.tag;visiting=null}
  if(m.visit){
    const v=m.visit,game=plugins.find(g=>g.id===(v.id===korter?'home':'maakler'))
    if(!game||w.game)return
    guests.cars=v.cars||null;here=v.tag;visiting={id:v.id,host:v.host,hostId:v.hostId,show:!!v.show}
    if(v.id===korter)game.guest?.({host:v.host,layout:v.layout})
    else game.pickGuest?.({id:v.id,host:v.host,layout:v.layout,show:v.show&&{ends:v.show,host:v.hostId}})
    enter(game)
    toast(v.show?'Vaatate koos: '+(v.host||'sõber')+' · '+titleOf(v.id):'Oled külas · '+(v.host||'omanik')+' · '+titleOf(v.id))
  }
  if(m.out&&visiting){
    toast(visiting.show?'Vaatamine sai läbi':m.out==='locked'?'Omanik lukustas ukse · pead lahkuma':'Omanik lahkus · pead lahkuma')
    visiting=null;here=null
    if(w.game)exit()
  }
  // B2068: the owner has moved something: the room is as it is now, for a visitor and for the owner's other pages.
  if(m.furniture&&w.game&&here){const g=w.game.current?w.game.current():w.game;g?.furnished?.(m.furniture)}
  if(m.cars&&visiting)guests.cars=m.cars // B2074
  if(m.guest)toast((m.guest.name||'Keegi')+' tuli sulle külla')
  if(m.error)toast(m.error)
}
// B2077: a body that sits or lies stays at that height; wish: how strongly the player wants to walk.
const held=y=>{p.y=y;p.moving=false;G.vy=0;G.grounded=true},wish=()=>Math.hypot(G.goX||0,G.goZ||0)
// The home room (plugins/home) reaches these through w, so that file still loads in node.
onSetup(()=>{net.onDoor=receive;w.homelock={locked,setLock,entered,left,homeTag,arcade:arcadeMachine,held,wish,vilks:()=>phoneApp?.open&&phoneApp.app==='vilks'}})
onUi(61,load)
testApi({homelock:{get locks(){return {...locks}},locked,setLock,entered,hostsOf,visit,get here(){return here},get guest(){return visiting},receive}})
