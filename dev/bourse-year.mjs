// B2038: years of the Börs with several kinds of players, on the server's own code in memory: does any product bring money without end, or more
// than its risk is worth?   node dev/bourse-year.mjs [worlds=6] [days=365]     (under a minute with three processes; each world is a year with a chance of its own)
import {fork} from 'node:child_process'
import {moneyStore} from '../server/money.mjs'
import {investStore} from '../server/invest.mjs'
import {every,firmOf} from '../public/firms.js'
import {dealPrice} from '../public/invest-rules.js'
import {rates,fundId,voteLeast} from '../public/invest-more-rules.js'

const H=3600e3,D=24*H,start=20000,t0=Date.UTC(2027,0,4,9)
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const what={fond:'fond, kogu piir, ei liigu',kindel:'kindlad võlakirjad, kogu piir',keskmine:'keskmised võlakirjad, kogu piir',julge:'julged võlakirjad, kogu piir',ettevaatlik:'pool fondis, pool kindlates võlakirjades',
  edasi:'fond: ostab ja müüb iga päev kohe',trend:'fond: ostab pärast tõusu, müüb pärast langust',uus:'uus firma: soovib kõik, müüb esimesel tunnil',uuspikk:'uus firma: soovib kõik, hoiab aasta',
  koosolek:'ostab enne koosoleku lõppu, müüb pärast',haaletaja:'sama, viis kontot hääletavad koos (konto kohta)',vesi:'VANA: Kraanivesi, kogu piir, dividend iga päev'}
const gang=[1,2,3,4,5].map(n=>'kamp'+n)

async function world(seed,days){
  const money=moneyStore(':memory:'),b=investStore(money,{rand:dice(seed),now:t0}),m=b.market,x=b.more,who=[...Object.keys(what),...gang];let k=0
  for(const w of who){money.open(w,'tab-'+w+'-0001',t0);money.adjust(w,start-250,t0)}
  const key=()=>'key-'+String(++k).padStart(8,'0'),fund=(w,side,n,t)=>n>0&&x.fundTrade(w,side,n,x.prices()[fundId],'cash',key(),t),units=(w,t)=>b.view(w,t,true).more.fund.qty
  const buy=(w,id,n,t)=>b.buyShare(w,id,n,t,m.price(id),'cash'),sell=(w,id,t)=>{const n=b.view(w,t,true).firms.find(f=>f.id===id)?.qty||0;if(n)b.sellShare(w,id,n,t,m.price(id))}
  const lend=(w,kind,most,t)=>{const v=b.view(w,t,true).more.bonds,s=v.sale.find(s=>s.kind===kind),n=Math.min(most-v.held,Math.floor(money.state(w,t).cash/rates.bond.unit));if(s&&n>0)x.buyBond(w,s.n,n,'cash',key(),t)}
  fund('fond','buy',rates.fund.most,t0);fund('ettevaatlik','buy',rates.fund.most/2,t0);buy('vesi','KRAAN',1000,t0)
  let last=x.prices()[fundId],seen=0,lows={};const log=[]
  for(let h=1;h<=days*24;h++){
    const t=t0+h*H;m.tick(t);x.tick(t);b.fill(t)
    const v=b.view('uus',t,true).more
    // Every hour: a meeting in its last hour, and what has just come to the Börs.
    if(v.meeting&&v.meeting.close-t<=H&&seen!==v.meeting.n){
      seen=v.meeting.n;const id=v.meeting.firm,n=Math.min(firmOf(id).most,Math.floor(start*.9/(m.price(id)/100)))
      for(const w of ['koosolek',...gang]){buy(w,id,Math.min(n,Math.floor(money.state(w,t).cash*.95/(m.price(id)/100))),t);x.vote(w,seen,w==='koosolek'?'dividend':seen%2?'dividend':'grow',t)}
      log.push(id)
    }else if(!v.meeting&&log.length)for(const id of log.splice(0))for(const w of ['koosolek',...gang]){sell(w,id,t);b.claim(w,t)}
    if(v.ipo&&!v.ipo.mine)for(const w of ['uus','uuspikk'])x.ask(w,v.ipo.firm,firmOf(v.ipo.firm).ask,'cash',key(),t)
    for(const f of every.slice(12))if(m.has(f.id))sell('uus',f.id,t)
    if(h%24===0){
      for(const kind of ['kindel','keskmine','julge'])lend(kind,kind,rates.bond.most,t)
      lend('ettevaatlik','kindel',rates.bond.most/2,t);b.claim('vesi',t);b.claim('uuspikk',t)
      const c=x.prices()[fundId];fund('edasi','buy',100,t);fund('edasi','sell',100,t)
      if(c>last)fund('trend','buy',rates.fund.most-units('trend',t),t);else fund('trend','sell',units('trend',t),t)
      last=c;for(const w of who.slice(0,5)){const n=worth(w,t);lows[w]=Math.min(lows[w]??0,n-start)}
    }
  }
  function worth(w,t){const v=b.view(w,t,true),s=money.state(w,t);return s.cash+s.bank.balance+v.firms.reduce((n,f)=>n+f.qty*f.cents/100+f.dueCents/100,0)+v.more.fund.qty*v.more.fund.cents/100+v.more.bonds.held*rates.bond.unit+(v.more.ipo?.mine?.held||0)}
  const end=t0+days*D,out=Object.fromEntries(who.map(w=>[w,worth(w,end)-start]));out.haaletaja=gang.reduce((n,w)=>n+out[w],0)/gang.length;for(const w of gang)delete out[w]
  return {out,lows}
}
if(process.send)process.once('message',async([seed,days])=>{process.send(await world(seed,days));process.exit(0)})
else{
  const [worlds=6,days=365]=process.argv.slice(2).map(Number),began=Date.now(),got=[],todo=Array.from({length:worlds},(_,k)=>k+1)
  await Promise.all([0,1,2].map(async()=>{while(todo.length){const seed=todo.shift();got.push(await new Promise((ok,no)=>{const c=fork(import.meta.filename,{stdio:['ignore','ignore','inherit','ipc']});c.once('message',ok);c.once('exit',n=>n&&no(Error('world '+seed+' failed')));c.send([seed,days])}))}}))
  console.log(worlds+' maailma, '+days+' päeva, igaühel alguses €'+start+'. Kasum eurodes päevas: keskmine, halvim ja parim maailm.')
  const eur=n=>n.toFixed(1).padStart(8)
  for(const w in what){const l=got.map(g=>g.out[w]/days).sort((a,b)=>a-b),mean=l.reduce((a,b)=>a+b,0)/l.length;console.log(eur(mean)+eur(l[0])+eur(l.at(-1))+'  '+what[w]+(got[0].lows[w]===undefined?'':' · vahepeal kuni €'+Math.round(-Math.min(...got.map(g=>g.lows[w])))+' miinuses'))}
  console.log((Date.now()-began)/1000+' s')
}
