// B1922: this page's copy of the notes about the people everybody near by sees (shared-people-rules.js, where they stand
// and why nothing is sent for that). care.js, shady.js, gangs.js, motorcade.js and kapajev.js ask here who is busy with
// somebody and tell what this player does to them. Beside a server that knows nothing of it, or without one, the page
// keeps the notes itself, for its own player alone.
import {book,keysNear,happened,parse,endOf,bornOf,middle,ASK,BEAT,hows,taken} from './shared-people-rules.js'
import {knockDown} from './folk.js'
import {awayFrom} from './falls.js'
import {toast} from './hud.js'
import {places} from './helper-rules.js'
import {G,p,w,net,town,camera,onFrame,onSetup,testApi} from './game.js'

let notes=new Map(),own=book()
const state={mode:'',ready:false,asked:-1e9,x:0,z:0,id:0,tick:0,beat:0,again:0,sent:0,got:0}
const waiting=new Map() // by key: {ok,no,at} of somebody asked for
const holds=new Map() // by key: () => {x,z,m,c}, where the one this player is busy with is now
const alone=()=>{own=book();for(const r of notes.values())own.put(structuredClone(r));state.mode='solo';state.ready=true}
const now=()=>net.now(),me=()=>state.mode==='on'?net.id:net.id||-1
const player=()=>({id:me(),uid:net.uid||'',x:p.x,z:p.z,room:p.room})

export const noteOf=k=>notes.get(k)
export const mine=k=>{const r=notes.get(k);return !!r&&r.by===me()&&!r.gone}
// Somebody else is busy with them.
export const busy=k=>{const r=notes.get(k);return r?.by&&r.by!==me()&&!r.gone?r.by:0}
export const known=kind=>[...notes.values()].filter(r=>r.k[0]===kind)
export const keysHere=(kind,r)=>{
  const list=state.ready?keysNear(kind,p.x,p.z,r,now()):[]
  return kind==='c'?list.filter(cameUnseen):list
}
// B2258: nobody turns up beside a player who waits. Of each place about: since when this player has been near it, and
// who is known to stand there. Somebody new is there when one arrives, or once somebody else helps them, or when they came
// behind the back of a player who has gone on some way meanwhile.
const watch=new Map(),WATCH=130
function watchPlaces(){
  const on=p.room==='city'
  for(const q of places){
    const near=on&&Math.abs(q.x-p.x)<WATCH&&Math.abs(q.z-p.z)<WATCH,e=watch.get(q.i)
    if(near&&!e)watch.set(q.i,{at:now(),cx:q.cx,cz:q.cz,k:'',n:0,x:p.x,z:p.z})
    else if(!near&&e)watch.delete(q.i)
  }
}
function cameUnseen(k){
  const {cx,cz,n}=parse(k);let e=null
  for(const q of watch.values())if(q.cx===cx&&q.cz===cz)e=q
  if(!e||e.k===k||notes.has(k)||bornOf('c',cx,cz,n)<=e.at){if(e)e.k=k;return true}
  if(e.n!==n){e.n=n;e.x=p.x;e.z=p.z} // they have just come: where this player was then
  if(!camera)return false
  const q=middle('c',cx,cz),dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz),m=camera.matrixWorld.elements
  if(Math.hypot(p.x-e.x,p.z-e.z)<40||d<60||(-m[8]*dx-m[10]*dz)/d>-.2)return false
  e.k=k;return true
}
export const lateFor=k=>{const {kind,cx,cz,n}=parse(k);return now()-endOf(kind,cx,cz,n)}
export const helper=k=>w.name(busy(k))
export const tellTaken=(k,who)=>toast(taken(who,helper(k)))
// Another player as drawn on this page, or this one.
export const whereIs=id=>id===me()?p:w.drawn?.(id)||w.others.find(q=>q.id===id)||null

function hold(r){
  notes.set(r.k,r)
  const q=waiting.get(r.k)
  if(q&&(r.by||r.gone)){waiting.delete(r.k);if(r.by===me()&&!r.gone){holds.set(r.k,q.where);q.ok(r)}else q.no?.(r)}
}
function tell(op){
  if(state.mode==='on'){state.sent++;return net.send({people:op})}
  if(state.mode!=='solo')return // between two connections: whoever asked asks again
  const r=own.do(op,player(),now())
  if(r)hold(r)
}
const round=v=>Math.round(v*100)/100
const place=q=>({x:round(q.x),z:round(q.z)})
// Asks for somebody: ok(note) when they are this player's, no() when another was first or nobody answers. where(): as in
// holds, told every few seconds, so that the others and a late page have them in the right place.
export function take(k,at,{ok,no,where,...more}){
  if(waiting.has(k))return
  waiting.set(k,{ok,no,where,at:G.elapsed});tell({k,o:'t',...place(at),...more})
}
export const update=k=>{const f=holds.get(k);if(f&&mine(k)){const {x,z,...o}=f();tell({k,o:'u',...place({x,z}),...o})}}
export function letGo(k,at,more){if(mine(k))tell({k,o:'f',...place(at),...more});holds.delete(k)}
export function finish(k,at,more){if(mine(k))tell({k,o:'d',...place(at),...more});holds.delete(k)}
// Something happened. This page has it at once (the server's word follows), so nobody waits for their own shot.
export function report(k,at,e,t=now()){
  const op={k,o:'e',...place(at),e,t:Math.round(t)}
  if(state.mode==='on'){
    const had=notes.get(k),guess=book()
    if(had)guess.put(structuredClone(had))
    const r=guess.do(op,player(),now());if(r)notes.set(k,r)
  }
  tell(op)
}
// The fall of somebody all pages have (folk.js): `hit` for folk()'s options, tells it to the others; lay() is their side.
export const hitBy=(k,actor,body=actor,first=[])=>(kind,from)=>{
  const since=Math.round(now()),way=awayFrom(from,body.position)
  const deg=Math.round(((way??0)%6.2832)*100)
  if(knockDown(actor,{how:kind,way:deg/100,since,loud:true}))report(k,body.position,['h',...first,Math.max(0,hows.indexOf(kind)),deg],since)
}
export function lay(k,actor,stays=25){
  const e=happened(notes.get(k),'h')
  if(e&&now()-e[1]<stays*1000)knockDown(actor,{how:hows[e[3]],way:e[4]/100,since:e[1]})
}
// All that a tile is drawn from has come and is built: only then does a page work out who stands where in it, so that
// every page does it from the same streets and houses.
const steady=new WeakMap()
export function tileAt(x,z){
  const t=town.current(x,z)
  if(!t?.built||t.dirty||!t.layers||t.layers.some(l=>l!=='photo'&&!t.arrived.has(l))){if(t)steady.delete(t);return null}
  const since=steady.get(t)
  if(since===undefined){steady.set(t,G.elapsed);return null}
  return G.elapsed-since>1.5?t:null
}

onSetup(()=>{net.onPeople=m=>{
  state.got++
  if(m.list){
    state.mode='on';state.ready=true
    const list=m.list.filter(r=>!holds.has(r.k)||r.by===net.id) // those asked for again (below) have their own answer coming
    const fresh=new Map(list.map(r=>[r.k,r]))
    for(const [k,r] of notes)if(!fresh.has(k)&&(r.gone||r.ev?.length||r.by&&r.by===net.id))fresh.set(k,r) // what this page has seen end stays ended
    notes=fresh
    for(const r of list)hold(r)
  }else if(m.none){ // the server knows nothing of them and will not have it: neither has this page
    const q=waiting.get(m.k);waiting.delete(m.k);notes.delete(m.k);holds.delete(m.k);q?.no?.()
  }else if(m.k)hold(m)
}})
onFrame(98,()=>{
  const at=G.elapsed
  if(!net.online){
    if(state.id&&state.mode==='on'){state.mode='';state.id=0;state.asked=at} // the connection is gone; a new one gets a while
    if(!state.mode&&at-state.asked>8)alone()
  }else if(state.id!==net.id){
    // A new connection is a new player to the server: it asks for those it was busy with again.
    const had=[...holds.keys()].map(k=>notes.get(k)).filter(r=>r&&!r.gone)
    state.id=net.id;state.mode='';state.asked=at;state.x=p.x;state.z=p.z;net.send({people:{o:'near'}})
    for(const r of had){const f=holds.get(r.k),{x,z,...o}=f();net.send({people:{k:r.k,o:'t',...place({x,z}),...r.g&&{g:r.g},...o}});r.by=net.id}
  }else if(!state.mode){if(at-state.asked>5)alone()} // an older server says nothing
  else if(state.mode==='on'&&p.room==='city'&&at-state.asked>1&&Math.hypot(p.x-state.x,p.z-state.z)>ASK){
    // After a jump (a respawn, a flight) the server may still have the old place: once more a little later.
    state.again=Math.hypot(p.x-state.x,p.z-state.z)>2*ASK?at+3:0
    state.asked=at;state.x=p.x;state.z=p.z;net.send({people:{o:'near'}})
  }else if(state.mode==='on'&&state.again&&at>state.again){state.again=0;net.send({people:{o:'near'}})}
  if(at<state.tick)return
  state.tick=at+.5;watchPlaces()
  if(state.mode==='solo')for(const r of own.tick(now(),()=>true))hold(r)
  if(at>=state.beat){state.beat=at+BEAT/1000;for(const k of holds.keys())if(mine(k))update(k);else holds.delete(k)}
  for(const [k,q] of waiting)if(at-q.at>3){waiting.delete(k);q.no?.(notes.get(k))}
  for(const [k,r] of notes)if(now()-Math.max(r.at,r.gone||0)>1200e3&&!mine(k))notes.delete(k)
})
testApi({people:{state,watch,get notes(){return [...notes.values()]},note:noteOf,mine,busy,keysHere,take,letGo,report,update}})
