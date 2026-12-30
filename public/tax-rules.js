// B2135: Laksu- ja Molliamet, the tax: what a week's earnings owe, what may be taken, when a lie is found out. The page and the
// server (server/tax.mjs) both use these, so the phone's e-Laks shows the same sums the server takes.
//
// A tax week runs Monday to Sunday, Tallinn time. Its earnings are what came into the player's money with an `in` reason of the
// ledger (server/economy.mjs), less the few that are no earning (taxed below). When the week is over its bill opens: the
// declaration is filled in with the real sum, and the player hands it in as it is, or with a smaller sum (a lie), until the
// deadline. Then the bill is paid from the pocket or by card.

// Earnings a week, in brackets: [up to, the share of each euro in it]. A beginner who plays a few hours a week pays nothing.
export const brackets=[[1000,0],[5000,.1],[20000,.2],[Infinity,.3]]
// Not earnings: the start money, what an older release carried over, a test's, what the ledger could not name.
// B2247: nor a risk deposit's gain, because its losses are not taken off either.
export const untaxed=new Set(['start','carried','test','unseen','unsorted','risk-won'])
// After a week ends, its bill may be handed in and paid for this many days.
export const deadlineDays=7
// What a payment always leaves the player: the tax never takes the last money (the rest waits, it does not grow).
export const keep=200
// A declared sum below the real one is found out with this chance for the share hidden (all hidden: most), and then the
// hidden tax is owed and a fine of this share of it on top.
export const audit={most:.85,fine:.5}
// The officers on the street (part 2): a late bill's debtor is visited at most once in gap ms; from the moll-th visit on there
// are two of them and the laks becomes a moll. A late bill may be put off (ajatatud) once, by planDays.
export const visits={gap:120000,moll:3}
export const planDays=7

const DAY=864e5
const format=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit'})
export const dayOf=now=>format.format(now)
export const plus=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*DAY).toISOString().slice(0,10)
export const mondayOf=d=>plus(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7))
// The tax week (its Monday) of a moment, the one before it, and the last day a week's bill may be paid.
export const weekOf=now=>mondayOf(dayOf(now))
export const lastWeek=now=>plus(weekOf(now),-7)
export const dueDay=week=>plus(week,6+deadlineDays)
export const validWeek=w=>typeof w==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(w)&&mondayOf(w)===w

// The tax of a week's earnings, whole euros, rounded down.
export function taxOf(income){
  let n=0,from=0
  for(const [to,share] of brackets){
    if(income>from)n+=(Math.min(income,to)-from)*share
    from=to
  }
  return Math.floor(n+1e-9)
}
// What may be taken now of owed euros from one who has wealth (pocket and bank, less loans).
export const payable=(owed,wealth)=>Math.max(0,Math.min(owed,Math.floor(wealth)-keep))
// The chance that a declaration of declared euros, when the real sum is income, is checked and found out.
export function caughtChance(income,declared){
  if(!(income>0)||declared>=income)return 0
  return Math.min(audit.most,audit.most*(income-Math.max(0,declared))/income*1.2)
}
// What a lie costs when found out: the tax that was hidden and the fine on it.
export function penalty(income,declared){
  const hidden=taxOf(income)-taxOf(Math.max(0,declared))
  return {hidden,fine:Math.floor(hidden*audit.fine)}
}

// A bill's states: 'open' (may be handed in), 'filed' (handed in, owed is the sum to pay), 'paid', 'late' (the deadline went
// by unpaid: the Amet writes; laks comes with the next part, B2135), 'free' (nothing to pay, or the first week of a newcomer).
export const states=['open','filed','paid','late','free']

// Words for the phone (e-Laks) and the notices.
export const eur=n=>'€'+Math.round(n).toLocaleString('et-EE').replace(/ /g,' ')
export const weekName=w=>{const [y,m,d]=w.split('-').map(Number),e=plus(w,6).split('-').map(Number);return d+'.'+m+'.–'+e[2]+'.'+e[1]+'.'+(e[0]!==y?' '+e[0]:'')}
export const bracketText=()=>brackets.map(([to,s],i)=>{const from=i?brackets[i-1][0]:0;return (to===Infinity?'üle '+eur(from):eur(from)+'–'+eur(to))+': '+Math.round(s*100)+'%'})
export const letters={
  welcome:'Lugupeetud maksumaksja! Laksu- ja Molliamet tervitab teid väga viisakalt. Teie esimene nädal on maksuvaba. Edaspidi esitage iga nädala järel e-Laksis deklaratsioon ja tasuge maks. Täname, et olete aus.',
  open:'Lugupeetud maksumaksja! Teie eeltäidetud deklaratsioon ootab e-Laksis. Palun esitage ja tasuge see õigeks ajaks.',
  late:'Lugupeetud maksumaksja! Teie maks on tasumata. Palume selle esimesel võimalusel tasuda. Meie ametnikud on suured ja väga viisakad.',
  caught:'Lugupeetud maksumaksja! Kontrollisime teie deklaratsiooni ja leidsime, et tulu oli suurem. Lisandus varjatud maks ja trahv.'
}
