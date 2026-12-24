// B1908: what this player has done lately, for their own words in the morning ring (standup-rules.js choices): a kind for
// each deed (game.js deed), earning (earn.js) and gym visit, the latest first, kept in this browser for a day.
import {onEarned} from './earn.js'
import {gymRecord} from './hair.js'
import {crimes} from './chase.js'
import {p,w,onSetup,testApi} from './game.js'

const key='standupDone',most=8,keep=864e5
const byDeed={crash:'crash',wreck:'crash',arrest:'arrest',officer:'fight',npc:'fight',floored:'fight',down:'down',fare:'taxi',hitch:'good',careful:'good',errand:'good',taara:'good',kevadtuli:'good',desk:'desk'}
const byPay={fishing:'fish',parcel:'parcel',taxi:'taxi',glider:'fly',favour:'good',care:'good'}
for(const k of ['work','chores','cider','kapajev','vosu','varbola','vargamae','farm','thief','codriver','kutse'])byPay[k]='job'
for(const k of ['arena','blocks','ctf','diamond','duel','horse','jaakeegel','lembitu','race','tunnel','varvitehas'])byPay[k]='game'
export const kindOf=(kind,crime)=>kind==='crime'?crime===crimes.theft?'theft':crime===crimes.assault?'fight':'chase':byDeed[kind]
export const kindOfPay=why=>byPay[why]
// The list with kind k done at `now`, the latest first, each kind once.
export const noted=(list,k,now)=>[{k,at:now},...list.filter(q=>q.k!==k&&now-q.at<keep)].slice(0,most)
let list=[],gym=null
try{const l=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(l))list=l.filter(q=>typeof q?.k==='string'&&Number.isFinite(q.at)).slice(0,most)}catch{}
export function did(k){
  if(!k)return
  list=noted(list,k,Date.now())
  try{localStorage.setItem(key,JSON.stringify(list))}catch{}
}
export function done(){
  const n=gymRecord(p.name||'').n;if(gym&&gym.name===p.name&&n>gym.n)did('gym');gym={name:p.name,n}
  const now=Date.now();return list.filter(q=>now-q.at<keep).map(q=>q.k)
}
onSetup(()=>{
  w.events.addEventListener('deed',e=>did(kindOf(e.detail.kind,e.detail.crime)))
  onEarned((n,why)=>did(kindOfPay(why)))
  done();testApi({standupOwn:{did,done}})
})
