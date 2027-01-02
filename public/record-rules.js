// B2124: the police file of a player, one set of rules for the server (server/record.mjs) and the page (record.js). What one has done is
// not kept twice: it is the crimes of the reputation's book (fame-rules.js), which fade there. The file adds what the police remember
// beside them: a picture taken at an arrest, the car, the clothes and the parts of the country one is seen in again and again.
import {level as habit} from './fame-rules.js'
import {crimes,violent} from './chase.js'
import {masked} from './known-rules.js'

const DAY=864e5
// The police forget sooner than people do: in the file a deed fades FAST times as quickly as in the book.
export const FAST=4
const level=(book,k,now)=>{const e=book[k];return e?habit(book,k,e[1]+Math.max(0,now-e[1])*FAST):0}
// w: how heavy a full habit of it lies in the file; fine: the euros a full habit costs; hurt: it is violence, which only a court clears.
const row=(w,fine,hurt=false)=>({w,fine,hurt})
export const cases={
  shooting:row(1,420,true),assault:row(.8,320,true),explosion:row(1.3,600,true),arson:row(1.2,560,true),robbery:row(1.4,620,true),
  resist:row(.8,300,true),ram:row(1,380,true),hijack:row(2,900,true),bus:row(1.2,520),pedestrian:row(.9,360),theft:row(1,340),burglary:row(1.1,380),
  shoplifting:row(.8,220),smuggling:row(.8,260),cropTheft:row(.4,120),vandalism:row(.4,140),crash:row(.2,80),speeding:row(.2,90),redLight:row(.15,70)
}
export const kinds=Object.keys(cases)
export const traffic=new Set(['speeding','redLight','crash']) // no reason to come with a drawn gun
// The ranks, by weight. One deed of anybody new stays under `known`, but for a robbery or a hijacking.
export const ranks={puhas:{name:'Puhas leht',text:'Politseil pole sinuga asja.'},tuttav:{name:'Tuttav nägu',text:'Politsei teab sind, aga muretseb vähe.'},
  varas:{name:'Vana kala',text:'Patrull tunneb sind. Relva sinu vastu ei haarata.'},ohtlik:{name:'Ohtlik',text:'Politsei tuleb sulle järele kohe relvaga.'}}
export const KNOWN=.12,OLDHAND=.4,DANGER=.6
const weigh=(book,now,hurt)=>kinds.reduce((n,k)=>n+(cases[k].hurt===hurt?cases[k].w*level(book,k,now):0),0)
export function rankOf(book,now){
  const bad=weigh(book,now,true),rest=weigh(book,now,false)
  return bad>=DANGER?'ohtlik':bad+rest<KNOWN?'puhas':rest>=OLDHAND||bad+rest>=OLDHAND+.1?'varas':'tuttav'
}
// The open cases, the heaviest first: [crime, share 0..1, violence].
export const open=(book,now)=>kinds.map(k=>[k,level(book,k,now),cases[k].hurt]).filter(e=>e[1]>=.01).sort((a,b)=>b[1]*cases[b[0]].w-a[1]*cases[a[0]].w)
// How many whole days until time alone has cleared the file; 0 for a clean one.
export function daysLeft(book,now,most=120){for(let d=0;d<=most;d++)if(rankOf(book,now+d*DAY)==='puhas')return d;return most}

// ---- The file beside the book: {photo, cars, clothes, areas, day}. A sign counts when it is there again and again; half is forgotten in FADE.
export const FADE=10*DAY,LISTED=1.7,kept=4
export const none=()=>({photo:0,cars:{},clothes:{},areas:{},court:0})
export const count=(e,now)=>e?e[0]*.5**(Math.max(0,now-e[1])/FADE):0
export function note(list,v,now){
  if(!v)return list
  const out={...list,[v]:[Math.round((count(list[v],now)+1)*100)/100,now]}
  return Object.fromEntries(Object.entries(out).filter(([,e])=>count(e,now)>.2).sort((a,b)=>count(b[1],now)-count(a[1],now)).slice(0,kept))
}
export const areaOf=labels=>labels?.[2]||labels?.[1]||labels?.[0]||'' // of areas.js labelsAt: the district, the town or the county
export const listed=(list,v,now)=>!!v&&count(list?.[v],now)>=LISTED
export const usual=(list,now)=>Object.keys(list||{}).filter(v=>listed(list,v,now))
// A crime seen at one who looks like now (known-rules.js looks) in the area. Of one in a mask only the crime itself is known.
export function filed(file,q,now,area,at){
  if(masked(q))return file
  return {...file,cars:note(file.cars,now.car,at),clothes:note(file.clothes,now.clothes,at),areas:note(file.areas,area,at)}
}
// What the police know at once when a chase begins, from the file alone: the face from the picture, the car and the clothes on the list.
export function recalls(file,rank,q,now,at){
  const out=[]
  if(file.photo&&rank!=='puhas'&&!masked(q))out.push('face')
  if(listed(file.cars,now.car,at))out.push('car','plate')
  if(listed(file.clothes,now.clothes,at))out.push('clothes')
  return out
}
// Whether they come armed for this one: a dangerous one they know, unless it was only the traffic.
export const armedFor=(rank,q,crime)=>rank==='ohtlik'&&!masked(q)&&!traffic.has(crime)
// Where one is seen again and again more eyes are open (police-play.js notice).
export const WATCH=1.25

// ---- Ways out. fines: everything but violence, at once. court: all of it.
const euros=n=>Math.max(10,Math.round(n/5)*5)
const cost=(book,now,hurt)=>kinds.reduce((n,k)=>n+(hurt===null||cases[k].hurt===hurt?cases[k].fine*level(book,k,now):0),0)
export const fineOf=(book,now)=>{const n=cost(book,now,false);return n<1?0:euros(n)}
export const pleaOf=(book,now)=>{const n=cost(book,now,null)*.9;return n<1?0:euros(n)}
export const lostOf=(book,now)=>Math.round(pleaOf(book,now)*1.4/5)*5
export const LAWYER=120,COURT_GAP=20*60e3 // a hearing at most every twenty minutes
// The chance to walk free when one denies it all: a good name helps, a lawyer more, a picture in the file hardly.
export const chance=(book,file,law,lawyer,now)=>Math.round(100*Math.max(.05,Math.min(.85,.3+(law||0)/250+(lawyer?.3:0)-(rankOf(book,now)==='ohtlik'?.15:0)-(file.photo?.05:0))))/100
export const left={fine:.05,plea:.12,won:.05,lost:.3} // the share of each habit that stays in the book

// ---- Giving oneself up is cheaper than shooting: half the bail, the ammunition stays, and the deeds of this chase weigh half.
export const GAVE=.5
export const names=k=>crimes[k]
