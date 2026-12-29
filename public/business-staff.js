// B2087: the people who work in a business: who comes to ask for work, what they are good and bad at, their wage, hours and mood, and
// when they go. Pure, for every kind of business: a kind says what its jobs are and calls turn() from its own time (business-rules.js).
// b.people: [{n, wage, less, mood, warn, told, paid, off, count, day, all, work, praised, given}], days as 'yyyy-mm-dd'; n is all there
// is to say who somebody is: name, face, strength, weakness and wage follow from it and the firm's seed, the same on every page.
// Nobody costs anything on a day without work: the wage of a day falls due with its first job, always from the till.
import {rates,H,DAY} from './business-rates.js'
import {names,surnames,good,bad} from './business-lines.js'

const mix=(a,b)=>{let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x3c6ef372,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return (h^h>>>15)>>>0}
const goods=Object.keys(good),bads=Object.keys(bad)
const extra={quick:10,night:8,neat:5,hands:5,late:-6,forgets:-8,clumsy:-8,rain:-5,grump:-6}
const cache=new Map()
export function personOf(seed,n){
  const key=seed+':'+n;let q=cache.get(key);if(q)return q
  const h=mix(seed,n),of=(k,m)=>mix(h,k)%m,turn=mix(seed,Math.floor(n/3)),model=of(1,2),slot=n%3
  // The three of one time differ in what they are good at.
  const g=goods[(turn+slot)%goods.length],w=bads[of(3,bads.length)]
  const [first,last]=[names[model][of(4,10)],surnames[of(5,surnames.length)]]
  q={n,model,first,name:first+' '+last,good:g,bad:w,wage:Math.round((rates.wage+(extra[g]+extra[w])*100*rates.wage/6600)/100)*100,
    profile:{model,skin:of(6,4),hair:model?of(7,8):[0,0,5,0,4][of(7,5)],hairColor:[0,1,2,3,4,5,6][of(8,7)],gear:[0,0,4,0][of(9,4)],bag:3,jewel:0,fit:[[10,0,7,1][of(10,4)],[1,3,5,8,9][of(11,5)],of(12,2),[1,2,3][of(13,3)],2,2]}}
  if(cache.size>300)cache.clear();cache.set(key,q);return q
}
export const who=(b,q)=>personOf(b.seed,q.n)
// Three who look for work; new ones every other day. gone: those who worked here before.
export const candidates=(b,now)=>{const r=Math.floor(now/(2*DAY))%1e5;return [0,1,2].map(i=>personOf(b.seed,r*3+i)).filter(q=>!b.people.some(p=>p.n===q.n)&&!b.gone.includes(q.n))}
const refuses=(b,q)=>mix(b.seed+7,q.n)%100<rates.refuse
export const offerOf=(q,less)=>less?Math.round(q.wage*rates.less/100)*100:q.wage
const hours=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hour:'2-digit',hourCycle:'h23'}),known=new Map()
export function hourOf(t){const h=Math.floor(t/H);let n=known.get(h);if(n===undefined){if(known.size>200)known.clear();known.set(h,n=+hours.format(t))}return n}
export function onDuty(b,q,t,day){
  const p=who(b,q),h=hourOf(t)
  return !b.rest&&q.off!==day&&(p.good==='night'||h>=(p.bad==='late'?rates.late:rates.from)&&h<rates.to)
}
// B2091: a yard has room for more people, whose day has fewer and longer jobs.
// Each kind but the rental has its own of these in its part of the rates.
const own=b=>b.kind==='yard'||b.kind==='cafe'?rates[b.kind]:rates
export const placesOf=b=>own(b).people
export const comfyOf=b=>Math.round((b.kit.includes('corner')?rates.corner.comfy:rates.comfy)*own(b).comfy/rates.comfy)
export const restOf=(b,q)=>(q.less?rates.moodLess:rates.mood)+(b.kit.includes('corner')?rates.corner.mood:0)
export function moods(q,n){q.mood=Math.max(0,Math.min(100,q.mood+n));if(q.mood<rates.warn)q.warn=1;else if(q.mood>=rates.calm){q.warn=0;q.told=0}}
// The first job of a day: the wage. charge(kind,cents) gives what the till could pay.
export function begin(b,q,day,charge){
  if(q.day!==day){q.day=day;q.count=0}
  if(q.paid===day)return
  q.paid=day;if(charge('wage',q.wage)<q.wage){q.short=day;moods(q,-rates.moodUnpaid)}
}
// ms of work in this stretch of time, by mood, tiredness and rain.
export function pull(b,q,dt,rain){
  const p=who(b,q);let v=(.75+q.mood/200)/(p.good!=='quick'?1:own(b)===rates?rates.quick:1/own(b).quick)
  if(p.bad==='rain')v*=1-rain*(1-rates.wet)
  if(q.count>=comfyOf(b))v/=2
  return dt*v
}
export function didOne(b,q,note,charge){
  q.count++;q.all++;note('work',0,1)
  if(q.count<=comfyOf(b))return
  if(charge('wage',rates.over)<rates.over)q.short=q.day
  moods(q,-rates.moodTired*(who(b,q).bad==='grump'?rates.grump:1))
}
// The mood as time goes, and who has had enough: they said so first (told: when the owner heard), and it did not get better.
export function feel(b,dt,now){
  for(let i=b.people.length-1;i>=0;i--){
    const q=b.people[i];moods(q,(restOf(b,q)-q.mood)*(1-Math.exp(-dt/(rates.moodDays*DAY))))
    if(q.warn&&q.told&&now>=q.told+rates.notice){b.people.splice(i,1);b.gone=[...b.gone,q.n].slice(-12);b.left={n:q.n,at:now};b.fame=Math.max(0,b.fame+rates.fameLeft)}
  }
}
export const moodWord=n=>n>=75?'rõõmus':n>=50?'rahul':n>=rates.warn?'väsinud':'vihane'
const none=()=>{},no=error=>({error}),find=(b,n)=>b.people.find(q=>q.n===n)
// What the owner does. Same shape as the acts of a kind; where the owner has to stand is the server's to look at.
export const acts={
  hire(b,{n,less},now,luck,note=none){
    const q=candidates(b,now).find(q=>q.n===n)
    if(b.rest)return no('Praegu on kinni · ava uuesti')
    if(!q)return no('See inimene leidis juba teise töö')
    if(b.people.length>=placesOf(b))return no('Siin on tööd '+placesOf(b)+' inimesele')
    if(b.till<rates.hire)return no('Kassas ei jätku raha tööriieteks')
    if(less===true&&refuses(b,q)){b.gone=[...b.gone,n].slice(-12);return {ok:true,no:q.first}}
    b.till-=rates.hire;note('hire',-rates.hire,1)
    b.people.push({n,wage:offerOf(q,less===true),less:less===true,mood:less===true?50:65,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0,at:now})
    return {ok:true}
  },
  fire(b,{n}){
    const q=find(b,n);if(!q)return no('Seda inimest siin ei ole')
    b.people.splice(b.people.indexOf(q),1);b.gone=[...b.gone,n].slice(-12);if(b.chance?.n===n)b.chance=null
    return {ok:true}
  },
  free(b,{n}){
    const q=find(b,n);if(!q)return no('Seda inimest siin ei ole')
    if(q.off===b.day)return {ok:true}
    if(q.paid===b.day)return no('Täna on juba tööd tehtud')
    q.off=b.day;moods(q,rates.free);return {ok:true}
  },
  bonus(b,{n},now,luck,note=none){
    const q=find(b,n);if(!q)return no('Seda inimest siin ei ole')
    if(q.given===b.day)return no('Täna on preemia juba makstud')
    if(b.till<rates.bonus)return no('Kassas ei jätku raha')
    b.till-=rates.bonus;note('bonus',-rates.bonus,1);q.given=b.day;moods(q,rates.bonusMood);return {ok:true}
  },
  praise(b,{n}){
    const q=find(b,n);if(!q)return no('Seda inimest siin ei ole')
    if(q.praised===b.day)return {ok:true}
    q.praised=b.day;moods(q,rates.praise);return {ok:true}
  }
}
