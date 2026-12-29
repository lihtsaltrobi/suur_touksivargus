// B2213: small things every kind of a player's business counts with (cafe-rules.js, bar-rules.js, business-staff.js), pure.
import {rates,H,DAY} from './business-rates.js'

// Two whole numbers to one that looks drawn by lot and is the same everywhere.
export const mix=(a,b)=>{let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x3c6ef372,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return (h^h>>>15)>>>0}
const tallinn=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit'}),known=new Map()
// The day in Tallinn, 'yyyy-mm-dd'; kept for each hour, as formatting is slow and a year is simulated in the tests.
export function dayOf(now){
  const h=Math.floor(now/H);let d=known.get(h)
  if(!d){if(known.size>200)known.clear();known.set(h,d=tallinn.format(now))}
  return d
}
// Days since 1970 as a number, and which day of the week: 0 Sunday.
export const dayNumber=day=>Math.round(Date.parse(day+'T00:00Z')/DAY)
export const weekday=n=>((n+4)%7+7)%7
export const weekend=n=>weekday(n)===0||weekday(n)===6
export const tomorrow=now=>dayNumber(dayOf(now))+1
// What the till pays, down to the debt it may have; note(kind, cents, count) is the line in the book.
export function charge(b,kind,cents,note,n=1){
  const c=Math.max(0,Math.min(cents,b.till+rates.floor));if(!c)return 0
  b.till-=c;note(kind,-c,n);return c
}
export const add=(q,k,n=1)=>{q[k]=(q[k]||0)+n}
export const list=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' ja '+l.at(-1)
// Money that went into the firm or out of it is no loss and no gain of a day.
export const signKind=k=>k==='put'||k==='take'||k==='kit'||k==='hire'||k==='more'
export const dayProfit=lines=>lines.filter(l=>!signKind(l.kind)).reduce((s,l)=>s+l.cents,0)
