// B1565: countryside life at Lapitalu (farm-rules.js B1561, farm-animals-rules.js B1562). Per plot set, all judged by
// the server (server/farm.mjs):
// - Wild boars (metssead): some nights a small herd comes to a set's potato beds at 22:00 and at 02:00 roots up every
//   growing or ripe potato bed it finds: half of what is left of its crop is gone. An electric fence (Elektrikarjus)
//   bought for the set keeps them away; a scarecrow (Hernehirmutis) makes them come less often. Anyone may chase them
//   off before 05:00 with E by the beds or by shooting near them: they run into the forest, nobody hurts them.
// - A fox (rebane) in the henhouse: some nights at 03:00 it takes the next morning's eggs of a set's hens, unless the
//   barn door was closed that evening (E at the trough: "Aja lauta" or "Sulge lauda uks"). It never harms a hen.
// - Potato thieves: another player may take half of a ripe bed's crop (E "Varasta kartulid"), once per crop. It is a
//   crime like shoplifting for the thief's standing; the holder hears of it; the loot counts as the thief's farm produce.
// - PÕRIA, a made-up support agency: an absurd form; once filled in, money comes "kunagi": 1 to 5 game days later,
//   through the purse's earnings and their caps. One application per set and game week.
// - Talgud: two or more players working at Lapitalu within two minutes get a bonus on harvests and hay bales.
// Pure rules, so node tests and the server can import them.
import {crops,fieldBeds,beds,stageOf,ripe,yieldOf,fieldX} from './farm-rules.js'
import {dayOf,clockOf,yieldOf as eggsOf} from './farm-animals-rules.js'

// ---- The night of game day d (06:00 to 06:00), in minutes since 06:00: the night's plan is made at 20:00, the boars
// come at 22:00, root at 02:00 and leave at 05:00; the fox comes at 03:00.
export const night={plan:840,come:960,raid:1200,fox:1260,leave:1380}
export const sinceMorning=t=>(clockOf(t)-360+1440)%1440
export const boar={chance:.3,scare:.4,bite:.5,most:.75,herd:3}
export const fox={chance:.25}
// What a set can buy against the boars, paid from the purse at the set's post.
export const guards={
  aed:{name:'Elektrikarjus',price:45,text:'Metssead ei tule üle karjuse'},
  hirmutis:{name:'Hernehirmutis',price:12,text:'Metssead tulevad harvem'},
}

// ---- A set's events state, kept with the set: guard (bought), door (the game day the barn door was last closed),
// plan (this night: {day, boar, fox, chased: who chased the boars off, hit: beds rooted (-1 none), took: eggs taken
// (-1 none)}), poria (the application) and notes (what the holder has not read yet).
export const freshEv=()=>({guard:{aed:false,hirmutis:false},door:-1,plan:null,poria:null,notes:[]})
const num=Number.isFinite,int=Number.isInteger
export const notesMost=6
export function reviveEv(o){
  const e=freshEv()
  if(!o||typeof o!=='object')return e
  for(const k of Object.keys(guards))e.guard[k]=o.guard?.[k]===true
  if(int(o.door))e.door=o.door
  const p=o.plan
  if(p&&typeof p==='object'&&int(p.day))e.plan={day:p.day,boar:p.boar===true,fox:p.fox===true,chased:typeof p.chased==='string'?p.chased.slice(0,24):'',
    hit:int(p.hit)?p.hit:0,took:int(p.took)?p.took:0}
  const a=o.poria
  if(a&&typeof a==='object'&&int(a.week)&&int(a.due)&&int(a.sum)&&a.sum>0&&typeof a.who==='string'&&a.who&&typeof a.no==='string')
    e.poria={week:a.week,day:int(a.day)?a.day:a.due,due:a.due,sum:a.sum,who:a.who.slice(0,80),no:a.no.slice(0,24),paid:a.paid===true}
  if(Array.isArray(o.notes))e.notes=o.notes.filter(n=>typeof n==='string'&&n).map(n=>n.slice(0,200)).slice(-notesMost)
  return e
}
export function note(ev,text){ev.notes.push(String(text).slice(0,200));if(ev.notes.length>notesMost)ev.notes.splice(0,ev.notes.length-notesMost)}

// ---- Boars. The beds they root: potato field beds from 'kasvab' on, not rooted to the most yet.
export function rootable(s,t){
  const out=[]
  for(let k=0;k<fieldBeds;k++){const q=s.beds[k];if(q?.k==='kartul'&&stageOf(q,t)>=2&&(q.cut||0)<boar.most)out.push(k)}
  return out
}
// The chance of a boar night for a set: none behind the fence or without potatoes to root.
export function boarChance(s,ev,t){
  if(ev.guard.aed||!rootable(s,t).length)return 0
  return boar.chance*(ev.guard.hirmutis?boar.scare:1)
}
export const hens=s=>(s.animals||[]).filter(a=>a.k==='kana')
// Rolls the night of day d for set s. force: {boar, fox} from a test server.
export function roll(s,ev,d,t,rand=Math.random,force={}){
  const bc=boarChance(s,ev,t),b=force.boar?!ev.guard.aed&&rootable(s,t).length>0:bc>0&&rand()<bc
  const f=hens(s).length>0&&(force.fox||rand()<fox.chance)
  return {day:d,boar:b,fox:f,chased:'',hit:0,took:0}
}
// The boars are at the field now: planned tonight, not chased off, no fence, between 22:00 and 05:00.
export function boarsAt(ev,t){
  const p=ev?.plan,m=sinceMorning(t)
  return !!p&&p.day===dayOf(t)&&p.boar&&!p.chased&&!ev.guard.aed&&m>=night.come&&m<night.leave
}
// They root: each rootable bed loses bite of what is left (at most most of it). Returns the beds rooted.
export function root(s,t){
  const hit=rootable(s,t)
  for(const k of hit){const q=s.beds[k];q.cut=Math.min(boar.most,Math.round(((q.cut||0)+(1-(q.cut||0))*boar.bite)*100)/100)}
  return hit
}
// Chasing them off: E by the beds or a shot near them, by anyone. Returns true when they ran.
export function chase(ev,t,name){
  if(!boarsAt(ev,t))return false
  ev.plan.chased=String(name||'Keegi').slice(0,24);return true
}
// Where the boars of set i root, in Lapitalu's local frame: the middle of its field beds.
export const fieldMiddle=i=>({x:fieldX(i),z:0})
export const chaseReach=6,serverChaseReach=10,shotReach=25

// ---- The fox: the hens' next eggs, unless the door was closed this evening. Returns the eggs taken (0: none to take).
export function foxVisit(s,ev,d){
  if(ev.door===d)return -1
  let n=0
  for(const a of hens(s)){n+=eggsOf(a);a.got=d+1;a.meals=0}
  return n
}
// Closing the barn door in the evening (the hens are safe tonight). True when it was open.
export function closeDoor(ev,t,evening){
  if(!evening||ev.door===dayOf(t))return false
  ev.door=dayOf(t);return true
}
export const doorShut=(ev,t)=>ev?.door===dayOf(t)

// ---- The night step for one held set at time t: makes the plan, roots, sends the fox. A night slept through (the
// clock moved, the server was down) is settled once, the next morning. Returns what happened: [{kind, n}] with kind
// 'plan', 'boars' (n beds), 'fox' (n eggs), 'door' (the fox found the door shut).
export function step(s,ev,t,rand=Math.random,force={}){
  const out=[],d=dayOf(t),m=sinceMorning(t)
  const due=m>=night.plan?d:d-1
  if(!ev.plan&&m<night.plan){ev.plan={day:due,boar:false,fox:false,chased:'',hit:-1,took:-1};return out} // a new set: from tonight on
  if(!ev.plan||ev.plan.day<due){ev.plan=roll(s,ev,due,t,rand,force);out.push({kind:'plan'})}
  const p=ev.plan
  if(p.day!==due)return out
  const past=p.day<d
  if(!p.hit&&(past||m>=night.raid)){
    if(p.boar&&!p.chased&&!ev.guard.aed){const hit=root(s,t);p.hit=hit.length||-1;if(hit.length)out.push({kind:'boars',n:hit.length})}
    else p.hit=-1
  }
  if(!p.took&&(past||m>=night.fox)){
    if(p.fox&&hens(s).length){const n=foxVisit(s,ev,p.day);p.took=n||-1;out.push(n<0?{kind:'door'}:{kind:'fox',n})}
    else p.took=-1
  }
  return out
}

// ---- Theft from another set's ripe bed: half its crop, once; the holder keeps the rest (at least one).
export const stealable=(q,t)=>ripe(q,t)&&!q.gone&&yieldOf(q,t)>=2
export function steal(s,k,t){
  const q=s.beds[k]
  if(k<0||k>=beds||!stealable(q,t))return null
  const n=Math.floor(yieldOf(q,t)/2)
  q.gone=n
  return {k:q.k,crop:crops[q.k].crop,n}
}
export const stealLabel=q=>'Varasta '+crops[q.k].crop

// ---- Talgud: the identities that worked at Lapitalu within the window, this one included.
export const talgud={window:120e3,crew:2,share:.25,hay:1,again:300e3}
export function work(log,who,name,now){
  for(let i=log.length-1;i>=0;i--)if(now-log[i].at>talgud.window||log[i].who===who)log.splice(i,1)
  log.push({who,name:String(name||'Talunik').slice(0,24),at:now})
  return log
}
export const crewOf=(log,now)=>log.filter(r=>now-r.at<=talgud.window)
export const extra=n=>Math.max(1,Math.round(n*talgud.share))

// ---- PÕRIA, Põllumajanduse Ülevaatuse, Registreerimise ja Imestamise Amet (made up). The form's questions.
export const poria={name:'PÕRIA',long:'Põllumajanduse Ülevaatuse, Registreerimise ja Imestamise Amet',min:25,max:75,daysMin:1,daysMax:5}
export const form=[
  {id:'kartulid',q:'Mitut oma kartulit tunnete nimepidi?',type:'number',min:0,max:999},
  {id:'lehm',q:'Kas teie lehm on viimase kuu jooksul välismaal käinud?',type:'choice',options:['Jah','Ei','Ta ei räägi sellest']},
  {id:'eesmark',q:'Toetuse eesmärk',type:'choice',options:['Hernehirmutise palk','Kana psühholoog','Traktori talverehvid','Muu (täpsustage kolmes eksemplaris)']},
  {id:'ilm',q:'Kirjeldage eilset ilma ühe sõnaga',type:'text',min:2,max:20},
  {id:'juhend',q:'Kinnitan, et lugesin läbi 412-leheküljelise juhendi',type:'check'},
  {id:'allkiri',q:'Allkiri (selgelt, aga mitte liiga selgelt)',type:'text',min:2,max:24},
]
// An error for the first wrong field, or '' when the form may go.
export function checkForm(a){
  if(!a||typeof a!=='object')return 'Taotlus on tühi. PÕRIA ei menetle vaikimist.'
  for(const f of form){
    const v=a[f.id]
    if(f.type==='number'&&!(int(v)&&v>=f.min&&v<=f.max))return '„'+f.q+'“: arv '+f.min+' kuni '+f.max+'. Ümardage kartulid.'
    if(f.type==='choice'&&!f.options.includes(v))return '„'+f.q+'“: valige üks vastus.'
    if(f.type==='text'&&!(typeof v==='string'&&[...v.trim()].length>=f.min&&[...v.trim()].length<=f.max))return '„'+f.q+'“: '+f.min+' kuni '+f.max+' tähte.'
    if(f.type==='check'&&v!==true)return 'Juhend tuleb läbi lugeda. Vähemalt kinnitada.'
  }
  if(/\d/.test(a.ilm))return 'Ilm ei ole number. Taotlus tagastatakse.'
  return ''
}
export const weekOf=d=>Math.floor(d/7)
// Files the application for set ev at time t: {error} or the application {no, sum, due, …}.
export function apply(ev,who,answers,t,rand=Math.random){
  const d=dayOf(t),wk=weekOf(d),old=ev.poria
  if(old&&!old.paid)return {error:'Eelmine taotlus ('+old.no+') on veel menetluses'}
  if(old&&old.week===wk)return {error:'Sel nädalal on taotlus juba esitatud · uus järgmisel nädalal'}
  const e=checkForm(answers)
  if(e)return {error:e}
  const sum=poria.min+Math.floor(rand()*(poria.max-poria.min+1)),days=poria.daysMin+Math.floor(rand()*(poria.daysMax-poria.daysMin+1))
  ev.poria={week:wk,day:d,due:d+days,sum,who,no:'PÕRIA-'+(1000+Math.floor(rand()*9000))+'/'+wk,paid:false}
  return ev.poria
}
// The application that is due for paying at t, or null.
export const due=(ev,t)=>ev?.poria&&!ev.poria.paid&&dayOf(t)>=ev.poria.due?ev.poria:null
export const kunagi='Raha laekub kunagi. Täpsemalt: kunagi.'
