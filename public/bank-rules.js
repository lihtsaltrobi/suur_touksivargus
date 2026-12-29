// B902: banks, the account and the wealth leaderboard. Pure rules shared by the
// browser, the server and the tests. Money is whole euros; a fee only removes
// money, so a deposit or a withdrawal can never raise cash + account.
import {project} from './projection.js'
import {banks as names} from './parody-names.js'

// Fictional banks with terms to compare. fee: % of a deposit; out: flat € + % of a
// withdrawal (paid from the account on top); rate: % interest per real hour on the
// first `cap` euros; limit: most cash in one withdrawal; move: % of the balance
// the bank keeps when the account moves to another bank; lend: % interest per real hour on a loan (B1596).
const at=(lon,lat)=>{const [x,z]=project([lon,lat]);return {x,z}}
export const banks=[
  {id:'kalev',name:names.kalev,where:'Vabaduse väljak',color:'#2f6fd0',fee:0,out:[5,0],rate:.5,limit:5000,move:3,lend:1,...at(24.7437,59.4338)},
  {id:'toomas',name:names.toomas,where:'Raekoja plats',color:'#b0412e',fee:1,out:[0,0],rate:.25,limit:1e9,move:1,lend:.5,...at(24.7452,59.4373)},
  {id:'veski',name:names.veski,where:'Telliskivi',color:'#2a9a6a',fee:2,out:[0,1],rate:2,limit:1000,move:5,lend:3,...at(24.7283,59.4399)},
]
export const cap=10000,most=1e9,lag=24 // interest stops counting after a day away
export const bankOf=id=>banks.find(b=>b.id===id)
export const atmName=id=>'Sularahaautomaat · '+bankOf(id).name // B1909: on the map and in the searches
const whole=v=>Number.isSafeInteger(v)&&v>=0&&v<=most
export const fresh=()=>({bank:'',balance:0,frac:0,at:0,cheat:false,terms:[],log:[],loan:null,credit:{good:0,late:0,last:''},week:[]})
// B1592: term deposits and the statement. A term locks euros of the balance for 1, 6 or 24 real hours at a
// multiple of the bank's rate. An ended one comes back to the balance with its interest by itself (mature(), at every
// look at the account: accrue); until 28.12.2026 one had to fetch it in the phone, and rob waited for his. The statement keeps
// the last entries: {t: when, k: what, n: euros (+ in, - out)}.
export const terms=[{hours:1,times:1.5},{hours:6,times:2},{hours:24,times:3}],mostTerms=3,logSize=20
const kinds=['in','out','fee','interest','term','back','move','loan','repay','debt','bourse','dividend','card','casino'] // B2027: the Börs from and to the account; B2039: a card payment; B2070: the casino's cashier
const validTerm=t=>t&&whole(t.n)&&t.n>0&&Number.isFinite(t.rate)&&t.rate>=0&&t.rate<=10&&Number.isFinite(t.from)&&Number.isFinite(t.to)&&t.to>t.from
const validLog=e=>e&&Number.isFinite(e.t)&&kinds.includes(e.k)&&Number.isSafeInteger(e.n)
export function note(a,k,n,t){
  if(!n)return
  a.log||=[]
  const last=a.log[a.log.length-1]
  // Interest comes every look; one line an hour is enough.
  if(k==='interest'&&last?.k==='interest'&&t-last.t<3600e3){last.n+=n;return}
  a.log.push({t,k,n});if(a.log.length>logSize)a.log.splice(0,a.log.length-logSize)
}
// What a term pays back at its end: the euros and the interest for its whole length.
export const termPay=t=>t.n+Math.floor(t.n*t.rate/100*(t.to-t.from)/3600e3)
export function lock(a,n,hours,now){
  const b=bankOf(a.bank),k=terms.find(o=>o.hours===hours)
  if(!b)return fail('Vali enne pank')
  if(!k)return fail('Vali tähtaeg')
  if(!Number.isSafeInteger(n)||n<=0)return fail('Sisesta summa')
  if(n>a.balance)return fail('Kontol on €'+a.balance)
  if(n>cap)return fail('Hoius kuni €'+cap)
  if((a.terms||=[]).length>=mostTerms)return fail('Korraga kuni '+mostTerms+' hoiust')
  if(a.loan)return fail('Laenu ajal uut hoiust teha ei saa') // B1596: no borrowing to lock up at a better rate
  const t={n,rate:b.rate*k.times,from:now,to:now+hours*3600e3}
  a.balance-=n;a.terms.push(t);note(a,'term',-n,now)
  return {ok:true,text:'Hoius €'+n+' · '+hours+' h · tagasi €'+termPay(t)}
}
// Every ended term back to the balance with its interest, in the statement at the time it ended. Returns the euros.
export function mature(a,now){
  let got=0
  for(const t of (a.terms||[]).filter(t=>t.to<=now).sort((u,v)=>u.to-v.to)){const n=termPay(t);got+=n;a.balance=Math.min(most,a.balance+n);note(a,'back',n,t.to)}
  if(got)a.terms=a.terms.filter(t=>t.to>now)
  return got
}
// What came back from terms after `since`, by the statement: the euros and the time of the last.
export const ended=(a,since)=>(a.log||[]).filter(e=>e.k==='back'&&e.t>since).reduce((o,e)=>({got:o.got+e.n,last:Math.max(o.last,e.t)}),{got:0,last:0})
export function collect(a,now){
  const got=mature(a,now)
  if(!got)return fail('Ükski hoius pole veel lõppenud')
  return {ok:true,text:'Hoiused kontole · €'+got}
}
export function unlock(a,i,now){
  // One running term back now, without interest.
  const t=(a.terms||[])[i]
  if(!t)return fail('Sellist hoiust pole')
  if(t.to<=now)return collect(a,now)
  a.terms.splice(i,1);a.balance=Math.min(most,a.balance+t.n);note(a,'back',t.n,now)
  return {ok:true,text:'Hoius katkestatud · €'+t.n+' tagasi ilma intressita'}
}
// An account read back from localStorage: anything out of range starts over.
export function revive(o){
  if(!o||typeof o!=='object'||!whole(o.balance))return fresh()
  return {bank:bankOf(o.bank)?o.bank:'',balance:o.balance,frac:o.frac>=0&&o.frac<1?o.frac:0,at:Number.isFinite(o.at)?o.at:0,cheat:o.cheat===true,
    terms:Array.isArray(o.terms)?o.terms.filter(validTerm).slice(0,mostTerms):[],log:Array.isArray(o.log)?o.log.filter(validLog).slice(-logSize):[],
    loan:validLoan(o.loan)?{...o.loan}:null,credit:validCredit(o.credit)?{...o.credit}:{good:0,late:0,last:''},
    week:Array.isArray(o.week)?o.week.filter(e=>e&&Number.isSafeInteger(e.d)&&whole(e.n)).slice(-7).map(e=>({d:e.d,n:e.n})):[]}
}
// B1909: guest: the machine belongs to another bank than the account. Your own bank's terms count there as well, and the
// machine's bank takes a flat €2 on top of each time cash goes in or comes out. The server works it out from where the
// player stands (server/atms.mjs); like every fee it only takes money away.
export const guestFee=2
export const depositFee=(b,n,guest=false)=>n>0?Math.ceil(n*b.fee/100)+(guest?guestFee:0):0
export const withdrawFee=(b,n,guest=false)=>n>0?b.out[0]+Math.ceil(n*b.out[1]/100)+(guest?guestFee:0):0
// The most cash one withdrawal can give: fee included, within the bank's limit.
export function withdrawable(a,guest=false){
  const b=bankOf(a.bank)
  if(!b)return 0
  let n=Math.min(b.limit,a.balance)
  while(n>0&&n+withdrawFee(b,n,guest)>a.balance)n=Math.min(n-1,a.balance-withdrawFee(b,n,guest))
  return Math.max(0,n)
}
const fail=text=>({ok:false,text})
// cash is stats.money. Both change together or not at all. Cash from a money
// cheat marks the account, so the "kood" marker follows the money into the bank.
export function deposit(a,stats,n,cheat=false,guest=false){
  const b=bankOf(a.bank)
  if(!b)return fail('Vali enne pank')
  if(!Number.isSafeInteger(n)||n<=0)return fail('Sisesta summa')
  if(n>stats.money)return fail('Sul on ainult €'+stats.money)
  const fee=depositFee(b,n,guest)
  if(n<=fee)return fail('Summa ei kata tasu')
  stats.money-=n;a.balance+=n-fee;if(cheat)a.cheat=true
  note(a,'in',n-fee,Date.now())
  return {ok:true,fee,text:'Kontole €'+(n-fee)+(fee?' · tasu €'+fee:'')}
}
export function withdraw(a,stats,n,guest=false){
  const b=bankOf(a.bank)
  if(!b)return fail('Vali enne pank')
  if(!Number.isSafeInteger(n)||n<=0)return fail('Sisesta summa')
  if(n>b.limit)return fail(b.name+' annab korraga kuni €'+b.limit)
  const fee=withdrawFee(b,n,guest)
  if(n+fee>a.balance)return fail('Kontol pole €'+(n+fee)+(fee?' (koos tasuga)':''))
  a.balance-=n+fee;stats.money+=n
  note(a,'out',-(n+fee),Date.now())
  if(!a.balance)a.cheat=false
  return {ok:true,fee,text:'Välja €'+n+(fee?' · tasu €'+fee:'')}
}
// Moving to another bank: the old one keeps its share. The first choice is free.
export const moveFee=(a)=>bankOf(a.bank)?Math.ceil(a.balance*bankOf(a.bank).move/100):0
export function choose(a,id){
  const b=bankOf(id)
  if(!b||a.bank===id)return fail('Juba '+(b?.name||'?'))
  if(a.loan)return fail('Enne maksa laen tagasi')
  const fee=moveFee(a)
  a.balance-=fee;a.bank=id
  note(a,'move',-fee,Date.now())
  return {ok:true,fee,text:'Pank: '+b.name+(fee?' · üleviimise tasu €'+fee:'')}
}
// Interest for the real time since the last look, on the first `cap` euros only.
// The fraction carries over, so frequent looks earn the same as rare ones. Ended terms come in after it.
export function accrue(a,now){const n=interest(a,now);mature(a,now);return n}
function interest(a,now){
  const b=bankOf(a.bank)
  if(!b||!(a.at>0)||now<=a.at){a.at=now;return 0}
  const hours=Math.min(lag,(now-a.at)/3600e3)
  const gain=Math.min(a.balance,cap)*b.rate/100*hours+a.frac,n=Math.floor(gain)
  a.frac=gain-n;a.balance=Math.min(most,a.balance+n);a.at=now
  note(a,'interest',n,now)
  return n
}
// What travels to the server's leaderboard (validated there with validWealth).
export const wealthOf=(a,stats,cheat)=>({cash:Math.min(most,Math.max(0,Math.floor(stats.money)||0)),bank:a.balance,at:a.bank,cheat:!!(cheat||a.cheat)})
export function validWealth(o){
  if(!o||typeof o!=='object'||!whole(o.cash)||!whole(o.bank))return undefined
  return {cash:o.cash,bank:o.bank,at:bankOf(o.at)?o.at:'',cheat:o.cheat===true}
}
// Richest first; equal wealth by name so every client sees the same order.
export const ranking=(rows,n=10)=>[...rows].sort((u,v)=>v.cash+v.bank-(u.cash+u.bank)||(u.name<v.name?-1:u.name>v.name?1:0)).slice(0,n)
export const euro=n=>'€'+String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')

// ---- B1596: a loan from your own bank, and Võlakotkas OÜ when it is late.
// The offer: nothing without a bank or with a loan running; a first loan, or the one after a late one, is the
// starter €200; after a loan repaid on time up to 2× the balance or 3× the last 7 days' earnings (whichever is more),
// at least €200 and at most €5000. Interest per real hour at the bank's `lend` rate on what is still owed (at most
// the sum borrowed), and all the interest together never more than the sum borrowed. Due in 6 real hours; 30 minutes
// before, the phone says so. Late: Võlakotkas OÜ adds its fee once (10 %, at least €20) and Inkasso-Ilmar comes. Each
// visit takes up to €300, the pocket's cash first, then the account, then running terms (their euros only): when he catches you, at most
// once every 2 minutes, and without catching, the server sends him in every 10 minutes anyway. Paid back in full,
// in the app or by him, the loan ends and counts as on time or late for the next offer.
export const lending={starter:200,most:5000,times:2,weekTimes:3,hours:6,warn:30*60e3,fee:10,minFee:20,visit:300,catchGap:2*60e3,selfGap:10*60e3}
const day=t=>Math.floor(t/864e5)
const validLoan=l=>!!l&&typeof l==='object'&&whole(l.n)&&l.n>0&&whole(l.owed)&&l.frac>=0&&l.frac<1&&Number.isFinite(l.rate)&&l.rate>=0&&l.rate<=10&&
  [l.from,l.due,l.at,l.visit].every(Number.isFinite)&&l.due>l.from&&typeof l.late==='boolean'&&[l.fee,l.int,l.paid,l.taken].every(whole)
const validCredit=c=>!!c&&typeof c==='object'&&whole(c.good)&&whole(c.late)&&['','good','late'].includes(c.last)
// Earnings: whole euros per day, the last 7 days kept (server/money.mjs adds what the caps let through).
export function earned(a,n,now){
  if(!whole(n)||!n)return
  const d=day(now),w=(a.week||=[]).filter(e=>e.d>d-7),e=w.find(e=>e.d===d)
  if(e)e.n=Math.min(most,e.n+n);else w.push({d,n})
  a.week=w
}
export const weekEarned=(a,now)=>(a.week||[]).filter(e=>e.d>day(now)-7).reduce((n,e)=>n+e.n,0)
export function offer(a,now){
  if(!bankOf(a.bank)||a.loan)return 0
  const c=a.credit||{}
  if(!(c.good+c.late)||c.last==='late')return lending.starter
  return Math.min(lending.most,Math.max(lending.starter,lending.times*a.balance,lending.weekTimes*weekEarned(a,now)))
}
// Interest up to now, and the fee once at the due time.
export function owe(a,now){
  const l=a.loan
  if(!l)return 0
  if(now>l.at){
    const gain=Math.min(l.n,l.owed)*l.rate/100*(now-l.at)/3600e3+l.frac,room=l.n-l.int
    let k=Math.floor(gain)
    if(k>=room){k=room;l.frac=0}else l.frac=gain-k
    l.owed+=k;l.int+=k;l.at=now
  }
  if(now>=l.due&&!l.late){l.late=true;l.fee=Math.max(lending.minFee,Math.ceil(l.n*lending.fee/100));l.owed+=l.fee}
  return l.owed
}
export const overdue=(a,now)=>!!a.loan&&now>=a.loan.due
export function borrow(a,n,now){
  const b=bankOf(a.bank)
  if(!b)return fail('Vali enne pank')
  if(a.loan)return fail('Sul on juba laen · maksa see enne tagasi')
  const top=offer(a,now)
  if(!Number.isSafeInteger(n)||n<=0)return fail('Sisesta summa')
  if(n>top)return fail('Pank pakub kuni €'+top)
  a.loan={n,owed:n,frac:0,rate:b.lend,from:now,due:now+lending.hours*3600e3,at:now,visit:0,late:false,fee:0,int:0,paid:0,taken:0}
  a.balance=Math.min(most,a.balance+n);note(a,'loan',n,now)
  return {ok:true,text:'Laen €'+n+' kontole · '+b.lend+'% tunnis · tähtaeg '+lending.hours+' h'}
}
function settle(a,now){
  const late=a.loan.late,c=a.credit||={good:0,late:0,last:''}
  if(late)c.late++;else c.good++
  c.last=late?'late':'good';a.loan=null
}
// From the balance: n euros, or 'all' for the whole debt.
export function repay(a,n,now){
  const l=a.loan
  if(!l)return fail('Sul pole laenu')
  owe(a,now)
  if(n==='all')n=l.owed
  if(!Number.isSafeInteger(n)||n<=0)return fail('Sisesta summa')
  n=Math.min(n,l.owed)
  if(n>a.balance)return fail('Kontol on €'+a.balance+' · võlg €'+l.owed)
  a.balance-=n;l.owed-=n;l.paid+=n;note(a,'repay',-n,now)
  if(l.owed>0)return {ok:true,text:'Laenu tagasi €'+n+' · võlg veel €'+l.owed}
  const late=l.late;settle(a,now)
  return {ok:true,done:true,late,text:late?'Laen makstud · Võlakotkas OÜ: „Meeldiv koostööd teha.“':'Laen makstud õigel ajal · aitäh!'}
}
// A collector's visit (how: 'caught' when he reached you, 'self' when the server sends him). stats.money is the cash.
// Returns null when he does not come now, else what he took.
export function dun(a,stats,now,how){
  const l=a.loan
  if(!l)return null
  owe(a,now)
  if(now<l.due)return null
  if(how==='caught'?now-l.visit<lending.catchGap:now-Math.max(l.visit,l.due)<lending.selfGap)return null
  l.visit=now
  const from=l.from
  let want=Math.min(l.owed,lending.visit)
  const cash=Math.max(0,Math.min(want,stats.money));stats.money-=cash;want-=cash
  let account=Math.max(0,Math.min(want,a.balance));a.balance-=account;want-=account
  // Running terms broken for their euros, without interest.
  for(const t of a.terms||[]){if(want<=0)break;const k=Math.min(want,t.n);t.n-=k;want-=k;account+=k}
  a.terms=(a.terms||[]).filter(t=>t.n>0)
  const got=cash+account
  l.owed-=got;l.taken+=got
  if(account)note(a,'debt',-account,now)
  const done=l.owed<=0,owed=l.owed
  if(done)settle(a,now)
  return {cash,account,owed,done,car:!got,from}
}
