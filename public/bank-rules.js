// B902: banks, the account and the wealth leaderboard. Pure rules shared by the
// browser, the server and the tests. Money is whole euros; a fee only removes
// money, so a deposit or a withdrawal can never raise cash + account.
import {project} from './projection.js'
import {banks as names} from './parody-names.js'
import {placeOf,parts,none,fill,add,perDay,less,validUse,riskSums,riskOf,riskHours,riskLeast} from './interest-rules.js'

// Fictional banks with terms to compare. fee: % of a deposit; out: flat € + % of a
// withdrawal (paid from the account on top); limit: most cash in one withdrawal; move: % of the balance
// the bank keeps when the account moves to another bank; lend: % interest per real hour on a loan (B1596).
const at=(lon,lat)=>{const [x,z]=project([lon,lat]);return {x,z}}
export const banks=[
  {id:'kalev',name:names.kalev,where:'Vabaduse väljak',color:'#2f6fd0',fee:0,out:[5,0],limit:5000,move:3,lend:1,...at(24.7437,59.4338)},
  {id:'toomas',name:names.toomas,where:'Raekoja plats',color:'#b0412e',fee:1,out:[0,0],limit:1e9,move:1,lend:.5,...at(24.7452,59.4373)},
  {id:'veski',name:names.veski,where:'Telliskivi',color:'#2a9a6a',fee:2,out:[0,1],limit:1000,move:5,lend:3,...at(24.7283,59.4399)},
]
export const most=1e9,lag=24 // interest stops counting after a day away
// B2247: the interest is interest-rules.js's from the moment account.from on (the server's, the same for everybody: server/money.mjs
// notice). Until then, and for deposits made until then, the terms from before hold: % an hour on the first `cap` euros, and
// `times` as much in a deposit. This table can go when no deposit from before is running.
export const before={cap:10000,rate:{kalev:.5,toomas:.25,veski:2},times:{1:1.5,6:2,24:3}}
export const isNew=(a,now)=>now>=(a.from??0)
export const bankOf=id=>banks.find(b=>b.id===id)
export const atmName=id=>'Sularahaautomaat · '+bankOf(id).name // B1909: on the map and in the searches
const whole=v=>Number.isSafeInteger(v)&&v>=0&&v<=most
export const fresh=()=>({bank:'',balance:0,frac:0,at:0,cheat:false,terms:[],log:[],loan:null,credit:{good:0,late:0,last:''},week:[]})
// B1592: term deposits and the statement. A term locks euros of the balance for 1, 6 or 24 real hours at an interest
// fixed when it is made. An ended one comes back to the balance with its interest by itself (mature(), at every
// look at the account: accrue); until 28.12.2026 one had to fetch it in the phone, and rob waited for his. The statement keeps
// the last entries: {t: when, k: what, n: euros (+ in, - out)}.
export const terms=[{hours:1},{hours:6},{hours:24}],mostTerms=3,logSize=20
const kinds=['in','out','fee','interest','term','back','move','loan','repay','debt','bourse','dividend','card','casino','risk','won','lost','deal','bill'] // B2254: bill, what owning things costs; B2317: a deal's money out and back; B2027: the Börs from and to the account; B2039: a card payment; B2070: the casino's cashier; B2247: a risk deposit made, and back with a gain or a loss
const validTerm=t=>t&&whole(t.n)&&t.n>0&&Number.isFinite(t.rate)&&t.rate>=0&&t.rate<=10&&Number.isFinite(t.from)&&Number.isFinite(t.to)&&t.to>t.from&&
  (t.use===undefined||validUse(t.use)&&(t.risk?validRisk(t):Number.isFinite(t.gain)&&t.gain>=0&&t.gain<=t.n*.05+1))
const validRisk=t=>!!riskOf(t.risk)&&Number.isFinite(t.win)&&t.win>=0&&Number.isFinite(t.lose)&&t.lose>=0&&t.lose<=t.n
const validLog=e=>e&&Number.isFinite(e.t)&&kinds.includes(e.k)&&Number.isSafeInteger(e.n)
export function note(a,k,n,t){
  if(!n)return
  a.log||=[]
  const last=a.log[a.log.length-1]
  // Interest comes every look; one line an hour is enough; B2254: and one a day of the bills.
  if(last?.k===k&&(k==='interest'&&t-last.t<3600e3||k==='bill'&&t-last.t<864e5)){last.n+=n;return}
  a.log.push({t,k,n});if(a.log.length>logSize)a.log.splice(0,a.log.length-logSize)
}
// B2247: a term's fields: n, from, to, rate (% an hour: what a release from before reads and pays), use (which steps of the table it
// fills), gain (its interest in euros with fractions). A risk deposit is a term too, with rate 0: risk (which one), win and lose
// (euros with fractions), and in the server's record alone bad, whether it is lost: drawn when it is made, sent to nobody.
// What a term pays back at its end: the euros and the interest for its whole length. The cents go to the account's fraction.
export const termGain=t=>t.gain??Math.floor(t.n*t.rate/100*(t.to-t.from)/3600e3)
export const termPay=t=>t.n+Math.floor(termGain(t)+1e-9)
// The steps that the running terms fill; one from before fills them as if it were made now.
export const filled=a=>(a.terms||[]).reduce((s,t)=>add(s,t.use||fill(s,t.n)),none())
// What a new deposit of n euros would bring for these hours: {use, gain}.
export function promise(a,n,hours){const use=fill(filled(a),n);return {use,gain:perDay(use)*parts[a.bank]*placeOf(hours).part*hours/24}}
// What the account's balance brings a day as things are now, without the deposits.
export const balanceDay=(a,now)=>!bankOf(a.bank)?0:isNew(a,now)?perDay(fill(filled(a),a.balance))*parts[a.bank]*placeOf(0).part:Math.min(a.balance,before.cap)*before.rate[a.bank]/100*24
function refused(a,n){
  if(!bankOf(a.bank))return fail('Vali enne pank')
  if(!Number.isSafeInteger(n)||n<=0)return fail('Sisesta summa')
  if(n>a.balance)return fail('Kontol on €'+a.balance)
  if((a.terms||=[]).length>=mostTerms)return fail('Korraga kuni '+mostTerms+' hoiust')
  if(a.loan)return fail('Laenu ajal uut hoiust teha ei saa') // B1596: no borrowing to lock up at a better rate
}
export function lock(a,n,hours,now){
  if(bankOf(a.bank)&&!terms.some(o=>o.hours===hours))return fail('Vali tähtaeg')
  const no=refused(a,n)
  if(no)return no
  const t={n,rate:0,from:now,to:now+hours*3600e3}
  if(isNew(a,now)){
    Object.assign(t,promise(a,n,hours));t.rate=t.gain/n/hours*100
  }else{
    if(n>before.cap)return fail('Hoius kuni €'+before.cap)
    t.rate=before.rate[a.bank]*before.times[hours]
  }
  a.balance-=n;a.terms.push(t);note(a,'term',-n,now)
  return {ok:true,text:'Hoius €'+n+' · '+hours+' h · tagasi '+exact(n+termGain(t))}
}
// B2247: a risk deposit. What it would bring and cost: {win, lose, mean, use}, euros with fractions. draw(): a number from 0 up to 1
// from the server; the page runs the same rule without it to see whether the deposit is allowed.
export function riskOffer(a,n,id){const use=fill(filled(a),n);return {use,...riskSums(use,n,a.bank,riskOf(id))}}
export function lockRisk(a,n,id,now,draw){
  const r=riskOf(id)
  if(!isNew(a,now))return fail('Riskihoius tuleb koos uute tingimustega')
  if(bankOf(a.bank)&&!r)return fail('Vali riskihoius')
  const no=refused(a,n)
  if(no)return no
  if(n<riskLeast)return fail('Riskihoius on vähemalt €'+riskLeast)
  const {use,win,lose}=riskOffer(a,n,id),t={n,rate:0,from:now,to:now+riskHours*3600e3,use,risk:id,win,lose}
  if(draw)t.bad=draw()<r.bad/100
  a.balance-=n;a.terms.push(t);note(a,'risk',-n,now)
  return {ok:true,text:'Riskihoius €'+n+' · tulemus '+riskHours+' h pärast'}
}
// What the page may see of an account's terms: not how a risk deposit ends.
export const shownTerms=a=>(a.terms||[]).map(t=>{if(t.bad===undefined)return t;const {bad,...rest}=t;return rest})
const waits=t=>!!t.risk&&t.bad===undefined // the page does not know the end: the server's answer brings it
// An ended term back to the balance, in the statement at the time it ended. sums: what risk deposits won and lost is added there.
function giveBack(a,t,sums){
  a.terms.splice(a.terms.indexOf(t),1)
  const exact=t.risk?t.bad?-t.lose:t.win:termGain(t),due=exact+(a.frac||0)+1e-9,k=Math.floor(due),n=Math.max(0,t.n+k)
  a.frac=Math.min(.999999,Math.max(0,due-k));a.balance=Math.min(most,a.balance+n)
  note(a,t.risk?t.bad?'lost':'won':'back',n,t.to)
  if(t.risk)sums[n<t.n?'lost':'won']+=n-t.n
  return n
}
const due=(a,now)=>(a.terms||[]).filter(t=>t.to<=now&&!waits(t)).sort((u,v)=>u.to-v.to)
// Every ended term back. Returns the euros.
export const mature=(a,now,sums={won:0,lost:0})=>due(a,now).reduce((got,t)=>got+giveBack(a,t,sums),0)
// What came back from terms after `since`, by the statement: the euros and the time of the last. k: 'back', or a risk deposit's 'won' or 'lost'.
export const ended=(a,since,k='back')=>(a.log||[]).filter(e=>e.k===k&&e.t>since).reduce((o,e)=>({got:o.got+e.n,last:Math.max(o.last,e.t)}),{got:0,last:0})
export function collect(a,now){
  const got=mature(a,now)
  if(!got)return fail('Ükski hoius pole veel lõppenud')
  return {ok:true,text:'Hoiused kontole · €'+got}
}
export function unlock(a,i,now){
  // One running term back now, without interest.
  const t=(a.terms||[])[i]
  if(!t)return fail('Sellist hoiust pole')
  if(t.risk)return fail('Riskihoius lõpeb omal ajal · enne raha tagasi ei saa')
  if(t.to<=now)return collect(a,now)
  a.terms.splice(i,1);a.balance=Math.min(most,a.balance+t.n);note(a,'back',t.n,now)
  return {ok:true,text:'Hoius katkestatud · €'+t.n+' tagasi ilma intressita'}
}
// An account read back from localStorage: anything out of range starts over.
export function revive(o){
  if(!o||typeof o!=='object'||!whole(o.balance))return fresh()
  return {...Number.isFinite(o.from)&&{from:o.from},bank:bankOf(o.bank)?o.bank:'',balance:o.balance,frac:o.frac>=0&&o.frac<1?o.frac:0,at:Number.isFinite(o.at)?o.at:0,cheat:o.cheat===true,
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
// B2247: with the new terms the running deposits move along, so they count too.
export const moveFee=(a,now=Date.now())=>bankOf(a.bank)?Math.ceil((a.balance+(isNew(a,now)?(a.terms||[]).reduce((n,t)=>n+t.n,0):0))*bankOf(a.bank).move/100):0
export function choose(a,id,now=Date.now()){
  const b=bankOf(id)
  if(!b||a.bank===id)return fail('Juba '+(b?.name||'?'))
  if(a.loan)return fail('Enne maksa laen tagasi')
  const fee=moveFee(a,now)
  if(fee>a.balance)return fail('Üleviimise tasu on €'+fee+' · kontol on €'+a.balance)
  a.balance-=fee;a.bank=id
  note(a,'move',-fee,now)
  return {ok:true,fee,text:'Pank: '+b.name+(fee?' · üleviimise tasu €'+fee:'')}
}
// Interest for the real time since the last look, for a day of it at most, on what lies on the account beside the running terms.
// The fraction carries over, so frequent looks earn the same as rare ones. A term that ended meanwhile comes in at its end.
export function accrue(a,now,sums){
  let n=0
  if(bankOf(a.bank)&&a.at>0&&now>a.at){
    const end=Math.min(now,a.at+lag*3600e3)
    for(const t of due(a,end)){n+=interest(a,a.at,t.to);giveBack(a,t,sums||={won:0,lost:0})}
    n+=interest(a,a.at,end)
  }
  a.at=now;note(a,'interest',n,now);mature(a,now,sums)
  return n
}
// From the time t0 to t1, both sides of the moment the new terms begin.
function interest(a,t0,t1){
  if(!(t1>t0))return 0
  const turn=Math.min(t1,Math.max(t0,a.from??0))
  let gain=a.frac
  if(turn>t0)gain+=Math.min(a.balance,before.cap)*before.rate[a.bank]/100*(turn-t0)/3600e3
  if(t1>turn)gain+=balanceDay(a,t1)*(t1-turn)/864e5
  const n=Math.floor(gain)
  a.frac=gain-n;a.balance=Math.min(most,a.balance+n);a.at=t1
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
// B2247: with cents, when it has any: €12,50.
export const exact=v=>{const c=Math.round(v*100);return (c<0?'−':'')+euro(Math.floor(Math.abs(c)/100))+(c%100?','+String(Math.abs(c)%100).padStart(2,'0'):'')}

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
// by: how far the bank trusts one (B2119, fame-effects.js loanBy); never under the starter.
export function offer(a,now,by=1){
  if(!bankOf(a.bank)||a.loan)return 0
  const c=a.credit||{}
  if(!(c.good+c.late)||c.last==='late')return lending.starter
  return Math.min(lending.most,Math.max(lending.starter,Math.floor(by*Math.max(lending.times*a.balance,lending.weekTimes*weekEarned(a,now)))))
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
export function borrow(a,n,now,by=1){
  const b=bankOf(a.bank)
  if(!b)return fail('Vali enne pank')
  if(a.loan)return fail('Sul on juba laen · maksa see enne tagasi')
  const top=offer(a,now,by)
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
// k euros out of a running term: what it brings shrinks in the same proportion.
function shrink(t,k){
  const part=(t.n-k)/t.n
  for(const f of ['gain','win','lose'])if(t[f]!==undefined)t[f]*=part
  if(t.use)t.use=less(t.use,k)
  t.n-=k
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
  for(const t of a.terms||[]){if(want<=0)break;const k=Math.min(want,t.n);shrink(t,k);want-=k;account+=k}
  a.terms=(a.terms||[]).filter(t=>t.n>0)
  const got=cash+account
  l.owed-=got;l.taken+=got
  if(account)note(a,'debt',-account,now)
  const done=l.owed<=0,owed=l.owed
  if(done)settle(a,now)
  return {cash,account,owed,done,car:!got,from}
}
