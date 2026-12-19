// B865: the "Omatehtud siider" mission. Pure step logic for the state kept per player name:
// a colleague at the Industry62 office asks for cider, apples from the Toompark garden go
// into a jug in the flat's kitchen, the jug ferments in game time (also offline), the cider
// is bottled and handed over at the office for money and a toast. Repeatable after a cooldown.
import {minute} from './garden-rules.js'
import {earn} from './earn.js'

export const apples=6,pay=45
export const brew=120 // game minutes in the jug (about 3¾ real minutes)
export const rest=60 // game minutes before the colleague asks again
// The colleague at her desk by the fridge, in the office frame (city.js local u,v); B1056: she sits and works.
export const colleague={name:'Kolleeg Kadri',u:-1,v:14.95}
export const fresh=()=>({on:false,jug:null,bottle:false,next:0,done:0})
const num=Number.isFinite
// Clean copy of a saved state. A jug can never be due later than one full brew from now,
// so a bad clock or edited save can't park it forever.
export function revive(o,now){
  const s=fresh()
  if(!o||typeof o!=='object')return s
  s.on=o.on===true
  s.bottle=s.on&&o.bottle===true
  if(s.on&&!s.bottle&&o.jug&&num(o.jug.done))s.jug={done:Math.min(o.jug.done,now+brew*minute)}
  if(num(o.next))s.next=Math.min(o.next,now+rest*minute)
  if(Number.isInteger(o.done)&&o.done>0)s.done=o.done
  return s
}
// The current step: idle (can be asked), wait (cooldown), apples, kitchen, brewing, bottle, deliver.
export function stepOf(s,have,now){
  if(!s.on)return now<s.next?'wait':'idle'
  if(s.bottle)return 'deliver'
  if(s.jug)return now<s.jug.done?'brewing':'bottle'
  return have>=apples?'kitchen':'apples'
}
export const left=(s,now)=>s.jug?Math.max(0,Math.ceil((s.jug.done-now)/minute)):0
export const progress=(s,now)=>s.jug?Math.max(0,Math.min(1,1-(s.jug.done-now)/(brew*minute))):0
// Where the next step happens: the garden, the flat (kitchen) or the office colleague.
export const where={apples:'garden',kitchen:'flat',brewing:'flat',bottle:'flat',deliver:'office'}
export function text(s,have,now){
  switch(stepOf(s,have,now)){
    case 'apples':return 'Siider 1/4 · korja õunu Toompargi aiast · '+Math.min(have,apples)+'/'+apples
    case 'kitchen':return 'Siider 2/4 · mine korteri kööki ja alusta käärimist'
    case 'brewing':return 'Siider 3/4 · käärib veel '+left(s,now)+' mänguminutit'
    case 'bottle':return 'Siider 3/4 · valmis! Villi see korteri köögis pudelisse'
    case 'deliver':return 'Siider 4/4 · vii pudel kontorisse, '+colleague.name+' ootab'
    default:return ''
  }
}
export function begin(s,now){
  if(s.on||now<s.next)return false
  s.on=true;s.jug=null;s.bottle=false;return true
}
// Starts the jug and returns the apples to take from the pantry, once.
export function ferment(s,have,now){
  if(stepOf(s,have,now)!=='kitchen')return 0
  s.jug={done:now+brew*minute};return apples
}
export function bottle(s,now){
  if(stepOf(s,0,now)!=='bottle')return false
  s.jug=null;s.bottle=true;return true
}
// Hands the bottle over: pays once, ends the mission and starts the cooldown.
export function handOver(s,stats,now){
  if(!s.on||!s.bottle)return 0
  s.on=false;s.bottle=false;s.jug=null;s.next=now+rest*minute;s.done++
  earn(stats,pay,'cider');return pay
}
export function quit(s){s.on=false;s.jug=null;s.bottle=false}
