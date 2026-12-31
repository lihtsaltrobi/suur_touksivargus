// B2255: a month on the market of goods (docs/market.md) with 1, 5 and 30 players, on the real store (server/goods.mjs) with a database in memory:
//   node dev/goods-sim.mjs [--days 30] [--seeds 3] [--json]
// Every player gathers one good for about an hour a day and has one business that uses one; which, goes round. They look in four times a day: bring
// what their own business needs, buy what others offer, leave a wish for the rest, offer what they have over. What nobody has taken in a day and a
// half goes to the city. careful: keeps only what somebody may want (two days of it, less what stands on offer already) and sells the rest of the catch at once as today; keeps all: the
// switch is on all the time and what is over goes to the city. Against it stands today's game: the catch sold at once, the business supplied by the city alone.
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import * as M from '../public/market-goods-rules.js'
import {moneyStore} from '../server/money.mjs'
import {goodsStore} from '../server/goods.mjs'
import {fresh as cafe} from '../public/cafe-rules.js'
import {partCost,faultKeys} from '../public/repair-rules.js'

const H=3600e3,DAY=24*H,start=Date.UTC(2027,0,3,4)
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
// Units a day. gather: an hour of it (fish of €1–8 every minute or so; a bed or two of Lapitalu; two cars with Kapajev; a sorted round); use: what
// the business takes by its own rules: the café's usual list, three cars with a used part, a hull of scrap a week.
const plan=cafe(start).plan,part=faultKeys.filter(k=>k!=='varv').map(k=>Math.floor(partCost({},k,'vana')/M.worth('osa'))),mean=l=>l.reduce((a,b)=>a+b,0)/l.length
export const gather={kala:90,aed:15,osa:40,raud:60},use={kala:plan.voi,aed:plan.supp/2,osa:Math.round(3*mean(part)),raud:80}
const G=M.goodKeys

export function run({players=5,days=30,seed=1,careful=true}={}){
  const rand=dice(seed*1597334677),log=console.log;console.log=()=>{};const money=moneyStore(':memory:',{},true),market=goodsStore(money);console.log=log
  // 1: a fisherman with a café. More: goods and businesses go round, so that not everybody uses what they gather.
  const all=Array.from({length:players},(_,i)=>({id:'p'+i,g:G[i%4],u:players===1?'kala':G[(i+1+Math.floor(i/4))%4],stock:0,left:{},put:0}))
  for(const q of all){money.open(q.id,'tab-'+q.id+'-00001',start);money.adjust(q.id,99750,start)}
  let nr=0,range=[1,-1];const act=(q,k,o,t)=>market.act(q.id,k,o,'sim-'+String(++nr).padStart(8,'0'),t),sum={quick:0,plain:0,save:0,among:0,city:0,used:0,lack:0}
  const euros=q=>{const s=money.state(q.id,start),v=market.view(q.id,start),b=v.box;return s.cash*100+b.city+b.sold+b.back+v.orders.reduce((n,o)=>n+(o.side==='buy'?o.qty*o.cents:0),0)}
  const was=new Map(all.map(q=>[q,euros(q)]))
  for(let d=0;d<days;d++)for(const h of [8,12,17,21]){
    const t=start+d*DAY+h*H;market.tick(t)
    for(const q of [...all].sort(()=>rand()-.5)){
      const v=()=>market.view(q.id,t).goods
      if(h===17){const n=Math.round(gather[q.g]*(.6+.8*rand())),days_=all.filter(r=>r.u===q.g).length*use[q.g]*2,has=v()[q.g].have+market.view(q.id,t).orders.filter(o=>o.side==='sell').reduce((n,o)=>n+o.qty,0)+v()[q.g].offers.reduce((n,r)=>n+r[1],0)
        const kept=careful?Math.min(n,Math.max(0,Math.ceil(days_-has))):n;market.give(q.id,q.g,kept);sum.quick+=n*M.goods[q.g].quick;q.saved=(q.saved||0)+(n-kept)*M.goods[q.g].quick}
      // The business takes from its owner's store in the morning; what is missing it buys from the city by itself, at the worth of the unit.
      if(h===8){const n=Math.min(use[q.u],v()[q.u].have),need=use[q.u];if(n)market.used(q.id,q.u,n);sum.used+=n;sum.lack+=need-n;q.saved=(q.saved||0)+n*M.worth(q.u);sum.plain+=need*M.worth(q.u);continue}
      const want=Math.max(0,Math.ceil(use[q.u]*1.5)-v()[q.u].have-market.view(q.id,t).orders.filter(o=>o.side==='buy').reduce((n,o)=>n+o.qty,0))
      if(want){const rows=v()[q.u].offers,n=Math.min(want,rows.reduce((s,r)=>s+r[1],0));if(n){const r=act(q,'buy',{g:q.u,n,most:1e9},t);if(r.ok)sum.among+=n}
        if(want>n&&h===21)act(q,'wish',{g:q.u,n:want-n,cents:M.levels(q.u)[1]},t)}
      const keep=q.u===q.g?Math.ceil(use[q.g]*1.5):0,over=v()[q.g].have-keep
      if(over>0&&h!==12){
        const bids=v()[q.g].wishes.reduce((s,r)=>s+r[1],0),n=Math.min(over,bids);if(n&&act(q,'sell',{g:q.g,n,least:0},t).ok)sum.among+=n
        const rest=over-n;if(rest>0){const old=market.view(q.id,t).orders.filter(o=>o.side==='sell'&&t-(o.until-M.R.lasts)>1.5*DAY);for(const o of old){act(q,'cancel',{n:o.n},t);act(q,'sell',{g:q.g,n:o.qty,least:0},t);sum.city+=o.qty}
          // No more on offer than others use in two days: the rest goes to the city at once.
          const users=all.filter(r=>r!==q&&r.u===q.g).length,up=market.view(q.id,t).orders.filter(o=>o.side==='sell').reduce((n,o)=>n+o.qty,0),m=Math.max(0,Math.min(rest,users*use[q.g]*2-up));if(m>0)act(q,'offer',{g:q.g,n:m,cents:M.levels(q.g)[rand()<.5?0:1]},t);if(rest>m){act(q,'sell',{g:q.g,n:rest-m,least:0},t);sum.city+=rest-m}}
      }
      for(const g of G){const p=v()[g].v;range=[Math.min(range[0],p),Math.max(range[1],p)]}
    }
  }
  const t=start+days*DAY;let got=0;for(const q of all)got+=euros(q)-was.get(q)+(q.saved||0)
  const left=all.reduce((n,q)=>n+market.worth(q.id,t)*100-0,0),aside=all.reduce((n,q)=>{const v=market.view(q.id,t);return n+v.box.city+v.box.sold+v.box.back+v.orders.reduce((n,o)=>n+(o.side==='buy'?o.qty*o.cents:0),0)},0)
  const per=c=>Math.round(c/100/days/players*10)/10,s=market.sums();money.close()
  // before: what the same hours bring today; after: money, what the businesses saved and what is still in the store at the city's price.
  return {players,before:per(sum.quick),after:per(got+left-aside),among:Math.round(sum.among/(sum.among+sum.city||1)*100),own:Math.round(sum.used/(sum.used+sum.lack)*100),fee:per(s.fee||0),city:per(s.cityOut||0),low:Math.round(range[0]*100)/100,high:Math.round(range[1]*100)/100}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {values:o}=parseArgs({options:{days:{type:'string',default:'30'},seeds:{type:'string',default:'3'},json:{type:'boolean'}}})
  if(!o.json)console.log('| Players | How | Today, € a day each | With the market | Change | Sold to players | Businesses supplied by players | Fees | City pays | City\'s price push |\n|---|---|---|---|---|---|---|---|---|---|')
  for(const careful of [true,false])for(const players of [1,5,30]){
    const l=Array.from({length:+o.seeds},(_,i)=>run({players,days:+o.days,seed:i+1,careful})),m=k=>Math.round(mean(l.map(q=>q[k]))*10)/10
    if(o.json)console.log(JSON.stringify(l));else console.log('| '+[players,careful?'careful':'keeps all',m('before'),m('after'),(m('after')>=m('before')?'+':'')+Math.round((m('after')/m('before')-1)*100)+' %',Math.round(m('among'))+' %',Math.round(m('own'))+' %',m('fee'),m('city'),Math.min(...l.map(q=>q.low))+' … '+Math.max(...l.map(q=>q.high))].join(' | ')+' |')
  }
}
