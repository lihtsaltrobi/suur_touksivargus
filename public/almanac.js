// B2457: everything there is to do in the game in one shape: the paid work and games (job-list.js), the missions
// (mission-list.js, missions.js) and what there is to try beside them (almanac-list.js). The phone's "Mida proovida"
// (try-app.js) and docs/almanahh.md (tools/almanac.mjs) read it from here. Pure.
import {B,mark} from './pad-buttons.js'
import {streetMark} from './pad-street-rules.js'
import {rooms,roomMark} from './pad-rules.js'
import {layout,keyCode} from './touch-rules.js'
import {jobs,payOf} from './job-registry.js'
import './job-list.js'
import {startOf} from './mission-list.js'
import {missions as starts} from './mission-starts.js'
import {missions as played} from './missions.js'
import {groups as tries,things} from './almanac-list.js'

// ---- Keys as the device has them, from the tables the game itself plays by: the controller's (pad-street-rules.js) and the
// buttons a phone shows (touch-rules.js). A key stands in the steps as {E}, {seat:K} or, in a room with keys of its own, {skate:Q}; {hit} strikes.
const key=/\{(?:([a-z]+):)?([^}]+)\}/g
const hinted={foot:'EKTU',drive:'EU'} // what the yellow hint asks for there, so X or the yellow button does it
const shown={ // what a player has or does in each state, for the buttons it brings
  foot:{mode:'foot',fists:true,armed:true,drone:true,grenades:1,snack:true},drive:{mode:'drive'},seat:{mode:'seat',skip:true,passenger:true},horse:{mode:'foot'},
  ski:{mode:'ski'},boat:{mode:'boat'},sub:{mode:'sub'},plane:{mode:'craft'},heli:{mode:'craft'},jet:{mode:'craft'}
}
const byHand={W:'pulk ette',S:'pulk taha',Shift:'pulk lõpuni ette',0:'relvanupp',1:'relvanupp',4:'relvanupp',Z:'Löö, hoia all'}
const shownButton=(code,mode)=>{const {main,chips,more}=layout(shown[mode]||shown.foot);return [...main,...chips,...more].find(b=>b.key===code)?.label.replace(/\u00ad| \d+$/g,'')}
export function keyOf(k,mode='foot',device='keys',xbox=true){
  if(Object.hasOwn(rooms,mode))return device==='pad'?roomMark(mode,k,xbox)||keyOf(k,'foot',device,xbox):k.length>1?keyOf(k,'foot',device):k
  if(k==='hit')return device==='pad'?mark(B.r2,xbox):device==='touch'?'suur nupp':'hiir'
  const hint=k==='E'||!!hinted[mode]?.includes(k)
  if(device==='pad')return hint?mark(B.square,xbox):streetMark(mode,k,{xbox})||(k==='E'?mark(B.square,xbox):mark(B.l1,xbox)+'-ratas')
  if(device==='touch')return hint?'kollane nupp':shownButton(keyCode(k),mode)||byHand[k]||'⋯'
  return k
}
// A step as [text or {key}…], so that a page can draw the keys as caps; or as one line.
export function parts(text,mode,device,xbox){
  const out=[];let at=0
  for(const m of text.matchAll(key)){if(m.index>at)out.push(text.slice(at,m.index));out.push({key:keyOf(m[2],m[1]||mode,device,xbox)});at=m.index+m[0].length}
  if(at<text.length)out.push(text.slice(at))
  return out
}
export const said=(text,mode,device,xbox)=>parts(text,mode,device,xbox).map(q=>q.key??q).join('')
// The keys the steps name, [mode, key] once each.
export const keys=()=>[...new Set(things.flatMap(t=>t.steps.flatMap(s=>[...s.matchAll(key)].map(m=>(m[1]||t.mode||'foot')+' '+m[2]))))].map(q=>q.split(' '))

// ---- One shape: {id, kind, group, title, line, steps, at, plugin, needs, pay, mode}. kind: 'main' | 'side' (missions), 'job' | 'game' (paid), 'try'.
export const groups=[['pohi','Põhimissioonid','story'],['korval','Kõrvalmissioonid ja lood','story'],['tood','Tasulised tööd','coin'],['mangud','Mängud raha eest','star'],...tries]
const job=j=>({id:j.id,kind:j.kind,group:{job:'tood',game:'mangud',main:'pohi',side:'korval'}[j.kind],title:j.title,line:j.line,steps:j.steps,at:typeof j.at==='function'?null:j.at,plugin:j.plugin,needs:j.needs,pay:payOf(j)})
const words=s=>typeof s.text==='string'?s.text:''
const mission=m=>({id:startOf(m.id),kind:m.side?'side':'main',group:m.side?'korval':'pohi',title:m.title,line:m.line,steps:m.steps.map(words).filter(Boolean),
  at:{x:m.start.x,z:m.start.z,label:m.start.label},needs:m.needs&&'enne tehtud: '+m.needs.map(id=>played[id].title).join(', '),pay:starts().find(s=>s.id===startOf(m.id))?.gets,minutes:m.minutes,people:m.people||[1,6]})
export const all=()=>[...Object.values(played).filter(m=>!m.debug).map(mission),...jobs().map(job),
  ...things.map(({id,group,title,line,steps,at=null,plugin,needs,mode})=>({id,kind:'try',group,title,line,steps,at,plugin,needs,mode}))]
