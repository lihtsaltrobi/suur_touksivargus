// B2013: the stories of this player: which missions are open, what can be done with each, who is asked along. B2418: they live in the big
// map (map-panel.js, the tab „Missioonid“, and the card of a start, trip.js), not in the phone. story-rows.js has the rows, this gathers
// what they need from the modules that know it and does what their buttons say. The places are those of the map (mission-starts.js).
// story.js adds „Kuldne Tõuks“ under it (more).
import {shown,missionOf} from './missions.js'
import {M} from './mission-rules.js'
import {openTo} from './story-acts.js'
import {starts,follow} from './mission-starts.js'
import {startOf} from './mission-list.js'
import {rowsOf,storyOf,placeIn,nextOnes,freshOnes} from './story-rows.js'
import {now,def,running,inside,join,joinText,leave,send,me,nameOf,told} from './mission.js'
import {mine} from './perks.js'
import {party,send as ask} from './party.js'
import {tab,changed,shut} from './map-panel.js'
import {distanceText} from './distance-rules.js'
import {p,w,distance} from './game.js'

export {inside}
// Functions that give sections of their own under the missions: story.js.
export const more=[],opened=[] // and what to do when the panel opens
// Asked by the small map too, twice a second for each of them: worked out once a second, and at once after a change.
const SEEN='touks-lood-nahtud',seen=new Set()
try{const l=JSON.parse(localStorage.getItem(SEEN));if(Array.isArray(l))for(const id of l)seen.add(id)}catch{}
let memo=null,ready=false
const isDone=id=>!!mine.book.done[id]
function known(){
  const t=performance.now();if(memo&&t-memo.t<1000)return memo
  const list=shown(now.debug);return memo={t,list,next:nextOnes(list,mine.book,now.debug),fresh:freshOnes(list,mine.book,now.debug,seen),of:new Map()}
}
const ofStory=d=>{const m=known();let s=m.of.get(d.id);if(!s)m.of.set(d.id,s=storyOf(d,m.list,isDone));return s}

// ---- What can be done with a mission from here: for its card on the map.
const city=()=>p.room==='city',near=d=>now.debug||city()&&distance(d.start)<=M.start,leads=()=>!party.view||party.view.lead===party.view.m
const begin=o=>{send(o);shut()}
function acts(d){
  if(running())return now.view.id===d.id&&!inside()?[[joinText,()=>{join();shut()}]]:[]
  const done=mine.book.done[d.id];if(!near(d)||!leads()||done&&d.owner&&!now.debug)return []
  return mine.book.kept[d.id]===undefined?[[done?'Uuesti':'Alusta',()=>begin({start:d.id})]]:[['Jätka',()=>begin({start:d.id})],['Algusest',()=>begin({start:d.id,fresh:true})]]
}
function why(d){
  if(running())return now.view.id===d.id?'':'Enne tuleb lõpetada missioon, mis käib.'
  if(!leads())return 'Alustab brigaadi vanem: '+(party.view.members.find(q=>q.m===party.view.lead)?.name||'kaaslane')+'.'
  if(!near(d))return 'Alustada saab kohapeal: '+d.start.label+'.'
  return mine.book.kept[d.id]===undefined?'':'Algusest alustades läheb senine koht kaduma.'
}
const state=d=>running()&&now.view.id===d.id?'Käib praegu':mine.book.done[d.id]?.ahead?'Ette tehtud':!isDone(d.id)&&mine.book.kept[d.id]!==undefined?'Pooleli':''
for(const d of shown(true))follow(startOf(d.id),{open:()=>openTo(d,mine.book,now.debug),done:()=>isDone(d.id),next:()=>known().next.has(d.id),story:()=>ofStory(d),
  of:()=>placeIn(ofStory(d)),again:()=>!d.owner||now.debug,acts:()=>acts(d),why:()=>why(d),state:()=>state(d)})

// ---- The tab in the map's panel.
const far=o=>city()?distanceText(distance(o)):''
const doing={
  yes:id=>ask({yes:id}),no:id=>ask({no:id}),party:()=>party.open(),join:()=>{join();shut()},leave,
  goal(){const at=now.view?.go?.[0];if(at)w.trip?.lead({kind:'place',name:def().title,x:at[0],z:at[1]})}
}
const env=()=>{const m=known();return {list:m.list,next:m.next,fresh:m.fresh,book:mine.book,debug:now.debug,view:now.view,inside:inside(),running:running(),party:party.view,asks:party.asks,spots:starts(),far,metres:distance,name:n=>n===me()?'sina':nameOf(n)}}
tab({id:'missions',name:'Missioonid',sign:'✦',first:true,
  sections:()=>[...rowsOf(env()),...more.flatMap(f=>f())],
  opened(){for(const f of opened)f()},
  act:(what,arg)=>doing[what]?.(arg),
  // The line on the shut panel, and what its mark says: how many ask, or that something is new.
  line(){const m=known(),v=now.view,a=party.asks[0];return a?a.by+' kutsub':running()?def().title+' · samm '+(v.step+1)+'/'+def().steps.length:ready&&m.fresh.size?'Uus: '+missionOf([...m.fresh][0]).title:''},
  asks:()=>party.asks.length,news:()=>ready&&!running()?[...known().fresh]:[],
  // Seen once the map was shut after them.
  seen(){const l=[...known().fresh];if(!ready||!l.length)return;for(const id of l)seen.add(id);memo=null;try{localStorage.setItem(SEEN,JSON.stringify([...seen]))}catch{}},
  pulse:()=>[now.view?.run,now.view?.step,now.view?.part,now.view?.result,now.view?.who.map(q=>q.m+(q.in?'+':'-')),inside(),now.debug,party.asks.map(a=>a.id),party.view?.members.map(q=>q.m+q.name),city()].join()+starts().map(s=>s.mission+(s.found?'+':'')+(s.done?'!':'')+Math.round(distance(s)/20)).join()})
const fresh=()=>{memo=null;changed()}
told.push(fresh);party.changed.push(fresh);mine.changed.push(()=>{ready=true;fresh()})
