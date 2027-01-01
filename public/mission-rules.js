// B2011: what every mission has in common. Pure: for the server that runs them (server/mission.mjs), the page (mission.js)
// and the tests. A mission is one file in missions/ (docs/missions.md), listed in missions.js:
//   id, title, line, start {x,z,label}, minutes, people [from,to], pay (euros, the first time), perk?, thing?, needs? [ids], debug?
//   steps: [{id, text, cp {x,z,a}, scene?, stand?, do: [part, …]}]; folk {id: …} (scene-rules.js, B2013)
//   act (1 to 5 of story-acts.js) or side (whose side mission it is), for the map's „Missioonid“
//   owner?: a mission of the starter's own story: they alone decide, it is kept for them alone; friend: euros for who helps (B2109)
//   bring? of a step: whoever is on foot is at its checkpoint at once, as at another hour (B2109)
//   hour? of a mission or a step: 0-24, the hour its players see (B2014, mission-hour.js)
//   cars? of a step: [{id, type, x, z, a, color}]: they stand there for the mission (B2014, server/mission-cars.mjs)
//   tram? of a step: the line (special-tram.js) it is played aboard, riders? [{who, x, z, a, sit}] in it; parked?: one that stands there (B2014)
//   with? [companion, …] of the mission, a step or a part (the nearest one counts), solid? (B2012)
// A step is what is done again when everybody is down, and where a stopped mission goes on. Its parts are done one after
// another; each is of a kind of mission-steps.js. when(chose) leaves a part or a step out by what was chosen before.
import {kinds} from './mission-steps.js'
import {wearable} from './perk-rules.js'
import {capOf} from './earn-rules.js'
import {sceneFaults} from './scene-rules.js'
import {personOf} from './mission-people.js'
import {isSpecial} from './special-tram.js' // B2014
import {weathers} from './weather-station-rules.js' // B2111
export const M={
  start:12,near:60,       // metres from the start where a mission is begun, and within which the party comes along
  reach:300,              // metres from the way (checkpoint to goal) within which one takes part
  slack:2.5,              // more metres on the server, for lag
  fast:70,room:30,        // no vehicle goes faster (m/s): a jump further than that, with room for lag, counts as time on the road
  down:20e3,help:3e3,arm:2.6, // one lies this long, a mate needs this long to help up, from this near
  lie:2500,               // everybody down: this long until the step begins again
  hp:{help:50,back:80},
  hop:120e3,              // between two "Mine brigaadi juurde"
  safe:25,                // metres from a checkpoint to the nearest opponent for somebody to be brought there
  back:400,               // who was brought and has done nothing goes back when this far from the mission
  home:40,                // a lost step brings back who is on foot and further than this from its checkpoint (B2014)
  gone:10*60e3,long:3*3600e3, // nobody near for this long, or longer than this in all: the mission stops
  show:14e3,              // the result stays on the screen
  half:.5,share:.5,repeats:3, // see payFor
  day:20*3600e3
}
export const words={
  start:'Missioon algab oma kohas',on:'Missioon juba käib',none:'Seda ei saa praegu teha',lead:'Missiooni alustab brigaadi vanem',needs:'Enne tuleb teha eelmine missioon',
  far:'Mine lähemale',foot:'Seda saab teha jalgsi ja vabade kätega',calm:'Rahulikus režiimis ei saa lüüa. Vajuta P.',taken:'Keegi juba teeb seda',step:'See on juba tehtud',
  fight:'Kontrollpunkti juures käib kaklus. Proovi hetke pärast.',hop:'Sinna sai alles mindud. Proovi veidi hiljem.',police:'Politsei on kannul. Raputa ta enne maha.',here:'Oled juba kohal',
  empty:'Võta enne kaubiku juurest täis aku',slip:'Libises käest. Ta sõidab veel',shy:'Temaga just räägiti. Oota veidi', // B2014
  owner:'Selle otsustab firma omanik',story:'Seda sulle veel ei pakuta', // B2109
  busy:'Enne tule majast või sõidukist välja',down:'Oled maas',wait:'Oota hetk'
}
// The checkpoint of step i: its own, or the last one before it.
export function cpOf(def,i){for(let k=Math.min(i,def.steps.length-1);k>=0;k--)if(def.steps[k].cp)return def.steps[k].cp;return {x:def.start.x,z:def.start.z,a:def.start.a||0}}
// How many of n: [for one player, for each one more].
export const amount=(n,players)=>Array.isArray(n)?n[0]+Math.floor(n[1]*(Math.max(1,players)-1)):n||1
// The next part from (i,k) on that is not left out: [i,k], or null when the mission is over.
export function nextPart(def,i,k,chose){
  for(;i<def.steps.length;i++,k=0){
    const s=def.steps[i]
    if(s.when&&!s.when(chose))continue
    for(;k<s.do.length;k++)if(!s.do[k].when||s.do[k].when(chose))return [i,k]
  }
  return null
}
// B2012: who comes along at part k of step i: [{who, at?: {x,z,a}: where they wait instead}]; and everybody the mission ever
// has, in a fixed order: their numbers (mind-rules.js FIRST) go by it.
const listed=l=>(l||[]).map(q=>typeof q==='string'?{who:q}:q)
export const withOf=(def,i,k)=>listed(def.steps[i]?.do[k]?.with??def.steps[i]?.with??def.with)
const bands=new WeakMap() // asked for in every picture
export function bandOf(def){
  let l=bands.get(def)
  if(!l)bands.set(def,l=[...new Set([def.with,...def.steps.flatMap(s=>[s.with,...(s.do||[]).map(d=>d.with)])].flatMap(l=>listed(l).map(q=>q.who)))])
  return l
}
// Metres from q to the way a..b.
// B2111: how far from the straight way one still takes part; a part whose streets go a long way round says more (reach).
export const reachOf=d=>d?.reach||M.reach
export function offWay(q,a,b){
  const u=b.x-a.x,v=b.z-a.z,f=Math.max(0,Math.min(1,((q.x-a.x)*u+(q.z-a.z)*v)/(u*u+v*v||1)))
  return Math.hypot(q.x-a.x-f*u,q.z-a.z-f*v)
}
// Euros to one player. seen of `of`: the steps they were there for; done: how often they did the mission before; today: how
// often it paid them a repeat today. Whole the first time for who saw at least half of it. After that half of it, a few
// times a day, then nothing. Who saw less gets a repeat's pay for their part, and the mission is not done for them.
export function payFor({pay,seen,of,done,today}){
  const part=of?Math.min(1,seen/of):0,whole=part>=M.half
  if(!seen)return {euros:0,done:false,first:false}
  if(whole&&!done)return {euros:pay,done:true,first:true}
  const again=today<M.repeats?Math.round(pay*M.share*(whole?1:part)):0
  return {euros:again,done:whole,first:false}
}
// B2249: the same in words: for the map before, and for the end screen after a run (had: mission-book.mjs).
export const againPay=def=>Math.round(def.pay*M.share)
export const payWords=def=>def.owner?'omanikule €'+def.pay+', abilisele €'+def.friend:'esimesel korral igaühele €'+def.pay+', edaspidi €'+againPay(def)
export function nextWords(def,had){
  if(!had.first)return 'esimese korra €'+def.pay+' ootab veel'
  const left=M.repeats-had.today
  return left>0?'järgmine kord €'+againPay(def)+' · täna veel '+left+(left===1?' kord':' korda'):'täna rohkem raha ei saa · homme jälle €'+againPay(def)
}
// What is wrong with a definition: a list of words, empty when it can be played (tests/mission.test.mjs asks for every one).
export function faults(def){
  const out=[],no=t=>out.push((def?.id||'?')+': '+t),at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z)
  if(!/^[a-z][a-z0-9]{1,15}$/.test(def?.id||''))no('id')
  for(const k of ['title','line'])if(!def[k])no(k)
  if(!at(def.start)||!def.start.label)no('start')
  if(!(def.pay>=0&&def.pay<=capOf('mission').each))no('pay')
  if(def.owner&&!(def.friend>=0&&def.friend<=def.pay))no('friend')
  if(def.perk&&!wearable(def.perk))no('perk '+def.perk)
  if(!def.steps?.length)return no('steps'),out
  for(const t of sceneFaults(def,cpOf))no(t)
  if(!def.debug&&!def.side===!(def.act>=1&&def.act<=5))no('act or side')
  const cast=bandOf(def)
  for(const who of cast)if(!personOf(who))no('with '+who)
  for(const l of [def.with,...def.steps.flatMap(s=>[s.with,...(s.do||[]).map(d=>d.with)])])for(const q of listed(l))if(q.at&&!at(q.at))no('with '+q.who+' at')
  for(const k of ['solid','bare'])if(def[k]&&!def[k].every(b=>Array.isArray(b)&&b.length>=4&&b.every(Number.isFinite)))no(k)
  const ids=new Set()
  def.steps.forEach((s,i)=>{
    const cp=cpOf(def,i)
    if(!s.id||ids.has(s.id))no('step '+i+' id')
    ids.add(s.id)
    if(!s.text||!s.do?.length)no('step '+s.id+' text or do')
    if(s.cp&&!at(s.cp))no('step '+s.id+' cp')
    for(const d of s.do||[])if(d.reach!==undefined&&!(d.reach>=M.reach&&d.reach<=1500))no('step '+s.id+' reach')
    if((s.hour??def.hour)!==undefined&&!((s.hour??def.hour)>=0&&(s.hour??def.hour)<24))no('step '+s.id+' hour')
    if((s.sky??def.sky)!==undefined&&!Object.hasOwn(weathers,s.sky??def.sky))no('step '+s.id+' sky')
    for(const c of s.cars||[])if(!/^[a-z]{1,8}$/.test(c.id||'')||!c.type||!at(c)||!Number.isFinite(c.a))no('step '+s.id+' car '+c.id)
    for(const k of ['tram','parked'])if(s[k]!==undefined&&!isSpecial(s[k]))no('step '+s.id+' '+k)
    if((s.do||[]).some(d=>d.kind==='aisle')&&!s.tram)no('step '+s.id+' aisle without a tram')
    for(const [k,d] of (s.do||[]).entries()){
      const kind=Object.hasOwn(kinds,d.kind)?kinds[d.kind]:null
      if(!kind){no('step '+s.id+' kind '+d.kind);continue}
      if(!d.text)no('step '+s.id+' part '+k+' text')
      for(const why of kind.faults(d))no('step '+s.id+' part '+k+' '+why)
      for(const q of kind.danger?.(d)||[])if(Math.hypot(q.x-cp.x,q.z-cp.z)<M.safe)no('step '+s.id+' part '+k+' opponents '+Math.round(Math.hypot(q.x-cp.x,q.z-cp.z))+' m from the checkpoint')
      if(d.id){if(ids.has(d.id))no('id twice '+d.id);ids.add(d.id)}
    }
  })
  return out
}
