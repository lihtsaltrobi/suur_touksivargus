// B915: player statistics and reputation, pure so node tests can import it.
// A book is what one player name has done: counts this session and in all,
// knockouts given and taken per opponent, the reputation score and its log.
import {crimes} from './chase.js'
import {words} from './kaarsild-rules.js'
import {reviveFar,ways,MOST} from './travel-rules.js'

export const fame={low:-100,high:100,log:5,window:5*60000,repeat:3,merge:10000,penalty:-10}
// The label for a score, highest first: [lowest score, name, colour].
export const ranks=[[50,'Kangelane','#72f6ad'],[15,'Hea naaber','#9fe8ff'],[-14,'Kodanik','#ffffff'],[-49,'Huligaan','#ffca28'],[-Infinity,'Kurjategija','#ff5268']]
export const rank=score=>ranks.find(([min])=>score>=min)
// What each deed counts as and how it moves the reputation.
export const deeds={
  npc:{count:'npc'},
  officer:{count:'police',rep:-3,why:'lõid politseiniku pikali'},
  floored:{count:'given',rep:-5,why:'lõid pikali: '},
  down:{count:'taken'},
  crash:{count:'crashes',rep:-1,why:'avarii'},
  wreck:{count:'wrecks',rep:-3,why:'lõhkusid sõiduki'},
  arrest:{count:'arrests',rep:-4,why:'vahistati'},
  fare:{count:'jobs',rep:3,why:'taksosõit'},
  hitch:{count:'jobs',rep:4,why:'võtsid hääletaja peale'},
  job:{count:'jobs',rep:2,why:'kullerpakk kohal'},
  desk:{count:'jobs',rep:2,why:'programmeerimistöö'},
  errand:{count:'jobs',rep:3,why:'poeskäik kontorile'},
  careful:{count:'careful',rep:2,why:'viisakas tõuksisõit'},
  kevadtuli:{count:'kevadtuled',rep:3,why:'aitasid kevadtuld teha'}, // B883: once the server has settled the fire
  kaarsild:{count:'kaarsild',once:true,rep:3,why:'käisid üle Kaarsilla kaare',first:words.first}, // B1782: the reputation and the word only the first time
  taara:{count:'taara',rep:10,why:'andsid Pudeli-Ennule taarat'}, // B1590: only once the server has counted it
  clip:{count:'clips',rep:1,why:'sinu klipp meeldis teistele'}, // B1798: once the server has counted the likes
}
const crimeRep={[crimes.shooting]:[-2,'tulistasid linnas'],[crimes.pedestrian]:[-4,'sõitsid inimesele otsa'],[crimes.theft]:[-3,'varastasid sõiduki'],
  [crimes.explosion]:[-4,'plahvatus'],[crimes.arson]:[-5,'süütamine'],[crimes.assault]:[-1,'ründasid'],[crimes.shoplifting]:[-3,'poevargus'],[crimes.speeding]:[-1,'kihutasid'],
  [crimes.cropTheft]:[-3,'varastasid naabri peenralt'], // B1565: Lapitalu's potato thief
  [crimes.hijack]:[-5,'viisid reisilennuki ära'], // B2152
  [crimes.bus]:[-4,'viisid liinibussi ära'], // B2443
  [crimes.burglary]:[-3,'murdsid korterisse']} // B871: an NPC flat's lock picked
export const counted=['npc','police','given','taken','crashes','wrecks','arrests','jobs','careful','taara','kevadtuled','kaarsild']
export const fresh=()=>({score:0,log:[],all:{},session:{},beat:{},lost:{},times:{},far:{},now:{}})
const clamp=n=>Math.max(fame.low,Math.min(fame.high,Math.round(n)))
// A saved book, checked field by field; the session part starts again.
export function revive(o){
  const b=fresh()
  if(!o||typeof o!=='object')return b
  b.score=Number.isFinite(o.score)?clamp(o.score):0
  b.log=Array.isArray(o.log)?o.log.filter(e=>Number.isFinite(e?.d)&&typeof e.why==='string').slice(0,fame.log):[]
  for(const k of counted)if(Number.isSafeInteger(o.all?.[k]))b.all[k]=o.all[k]
  for(const side of ['beat','lost'])for(const [name,n] of Object.entries(o[side]||{}))if(Array.isArray(n)&&Number.isSafeInteger(n[1]))b[side][name]=[0,n[1]]
  b.far=reviveFar(o.far)
  return b
}
export const saved=b=>({score:b.score,log:b.log,all:b.all,beat:b.beat,lost:b.lost,...Object.keys(b.far).length&&{far:b.far}})
// B2222: adds {way: metres} to the way gone in all (far) and since the page was opened (now, travel-rules.js). The part of
// a metre stays in what is given. Returns whether anything was added.
export function travel(b,gone){
  let any=false
  for(const [key] of ways){
    const m=Math.floor(gone[key]||0)
    if(!(m>0))continue
    b.far[key]=Math.min(MOST,(b.far[key]||0)+m);b.now[key]=(b.now[key]||0)+m;gone[key]-=m;any=true
  }
  return any
}
// Changes the score with a reason. The same reason again within a few seconds
// joins the newest line ("−3 · ründasid ×3"), so a fist fight is one line.
export function change(b,d,why,now){
  if(!d)return
  b.score=clamp(b.score+d)
  const top=b.log[0]
  if(top&&top.why===why&&now-top.at<fame.merge){top.d+=d;top.n=(top.n||1)+1;top.at=now}
  else b.log.unshift({d,why,at:now})
  b.log.length=Math.min(b.log.length,fame.log)
}
// Knockouts by (or of) one opponent within the window, this one included.
function recent(b,key,now){
  const list=(b.times[key]||[]).filter(t=>now-t<fame.window)
  list.push(now);b.times[key]=list
  return list.length
}
// Records one deed. o: {name} of the opponent, {crime}. Returns what happened:
// {d, why, repeat}, where repeat is set on the same opponent's third knockout.
export function record(b,kind,o={},now=Date.now()){
  if(kind==='crime'){
    const [d,why]=crimeRep[o.crime]||[0,'']
    change(b,d,why,now);return {d,why}
  }
  const deed=deeds[kind]
  if(!deed)return {d:0}
  const k=deed.count
  b.session[k]=(b.session[k]||0)+1;b.all[k]=(b.all[k]||0)+1
  if(deed.once)return b.all[k]>1?{d:0,why:''}:(change(b,deed.rep||0,deed.why,now),{d:deed.rep||0,why:deed.why,first:deed.first})
  const name=typeof o.name==='string'?o.name.slice(0,16):''
  let repeat=false
  if(name&&(kind==='floored'||kind==='down')){
    const side=kind==='floored'?'beat':'lost',n=b[side][name]||[0,0]
    b[side][name]=[n[0]+1,n[1]+1]
    repeat=recent(b,side+':'+name,now)>=fame.repeat
  }
  const why=deed.why?deed.why+(kind==='floored'?name:''):''
  change(b,deed.rep||0,why,now)
  // The attacker who keeps knocking the same player down loses more.
  if(repeat&&kind==='floored')change(b,fame.penalty,'korduv rünnak: '+name,now)
  return {d:(deed.rep||0)+(repeat&&kind==='floored'?fame.penalty:0),why,repeat}
}
// The score a snapshot may carry; anything else is dropped (server/state.mjs).
export const validRep=v=>Number.isInteger(v)&&v>=fame.low&&v<=fame.high?v:undefined
export const signed=d=>(d>0?'+':d<0?'−':'±')+Math.abs(d)
