// B2037: what a player has traded on the Börs (server/invest.mjs) and what came of it. Shares only; all sums in whole cents.
//   invest_trade   every trade and dividend, the latest tradesKept of a player: side 'buy', 'sell' or 'dividend', the price of
//                  a share, sum (+ in, - out) and how: 'market', 'limit' or 'stop'
//   invest_book    the same added up for each firm: spent and got, the dividends, the shares now (qty) and what they cost (cost: an
//                  average, a sale takes its share of it), so the profit does not depend on how many trades are kept
// Trades before B2037 were not kept. Shares from then stand in the book at the price of the day the book met them (side
// 'start'), and old, oldCents and oldAt say how many they are, that price and that day: the page says that what was paid is not known.
// An older release (a rollback) trades without the book: known() sets it right before the next trade, and 'gone' is a sale it made.
import {migrate} from './migrate.mjs'
import {beside} from './beside.mjs'
import {every,firmOf} from '../public/firms.js'
import {sample} from './market.mjs'

export const tradesKept=1000,pageOf=20
const day=86400e3,spans={1:[day,72],7:[7*day,84],30:[30*day,90],0:[0,90]}
export const validRange=r=>Object.hasOwn(spans,r)

export function bookStore(db,tx,market,{now=Date.now()}={}){
  migrate(db,'invest-book',[`
    CREATE TABLE IF NOT EXISTS invest_trade(n INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, at INTEGER NOT NULL, asset TEXT NOT NULL, side TEXT NOT NULL,
      qty INTEGER NOT NULL, cents INTEGER NOT NULL, sum INTEGER NOT NULL, how TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS invest_trade_who ON invest_trade(who,n);
    CREATE TABLE IF NOT EXISTS invest_book(who TEXT NOT NULL, asset TEXT NOT NULL, qty INTEGER NOT NULL, cost INTEGER NOT NULL, spent INTEGER NOT NULL, got INTEGER NOT NULL,
      divi INTEGER NOT NULL, old INTEGER NOT NULL, oldCents INTEGER NOT NULL, oldAt INTEGER NOT NULL, PRIMARY KEY(who,asset)) WITHOUT ROWID`,
    // B2038: the trades of later firms, the fund ('TURUFOND') and bonds ('BOND-' and the firm); beside.mjs
    `CREATE TABLE IF NOT EXISTS invest_trade_more(n INTEGER PRIMARY KEY, who TEXT NOT NULL, at INTEGER NOT NULL, asset TEXT NOT NULL, side TEXT NOT NULL,
      qty INTEGER NOT NULL, cents INTEGER NOT NULL, sum INTEGER NOT NULL, how TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS invest_trade_more_who ON invest_trade_more(who,n)`])
  const lines=beside(db,'invest_trade',['who','at','asset','side','qty','cents','sum','how']);let watcher=()=>{}
  const q={
    one:db.prepare('SELECT * FROM invest_book WHERE who=? AND asset=?'),all:db.prepare('SELECT * FROM invest_book WHERE who=?'),
    put:db.prepare('INSERT OR REPLACE INTO invest_book(who,asset,qty,cost,spent,got,divi,old,oldCents,oldAt) VALUES (?,?,?,?,?,?,?,?,?,?)'),
    drop:lines.both('DELETE FROM $ WHERE who=? AND n<=(SELECT n FROM invest_trade_all WHERE who=? ORDER BY n DESC LIMIT 1 OFFSET '+tradesKept+')'),
    page:db.prepare('SELECT n,at,asset,side,qty,cents,sum,how FROM invest_trade_all WHERE who=? AND n<? ORDER BY n DESC LIMIT '+(pageOf+1)),
    moves:db.prepare("SELECT at,asset,side,qty FROM invest_trade_all WHERE who=? AND side!='dividend' ORDER BY n DESC"),
    first:db.prepare("SELECT min(at) at FROM invest_trade_all WHERE who=? AND asset!='TURUFOND' AND asset NOT LIKE 'BOND-%'"),
    apart:db.prepare('SELECT h.who,h.asset,h.qty FROM invest_hold h LEFT JOIN invest_book b ON b.who=h.who AND b.asset=h.asset WHERE h.qty!=coalesce(b.qty,0)'),
    mine:db.prepare('SELECT h.asset,h.qty FROM invest_hold h LEFT JOIN invest_book b ON b.who=h.who AND b.asset=h.asset WHERE h.who=? AND h.qty!=coalesce(b.qty,0)')
  }
  const fresh=(who,asset)=>({who,asset,qty:0,cost:0,spent:0,got:0,divi:0,old:0,oldCents:0,oldAt:0})
  const save=b=>q.put.run(b.who,b.asset,b.qty,b.cost,b.spent,b.got,b.divi,b.old,b.oldCents,b.oldAt)
  function write(who,asset,side,n,cents,sum,how,t){if(lines.add(asset,who,t,asset,side,n,cents,sum,how)%50===0)q.drop.run(who,who);watcher(who)}
  function line(b,side,n,cents,sum,how,t){save(b);write(b.who,b.asset,side,n,cents,sum,how,t)}
  // n shares leave the book with their part of the cost.
  function leave(b,n){const part=n>=b.qty?b.cost:Math.round(b.cost*n/b.qty);b.qty-=n;b.cost-=part;b.old=Math.max(0,b.old-n);return part}
  // The book's shares are to be the holding's, as they are before a trade.
  function known(who,asset,qty,t){
    const b=q.one.get(who,asset)||fresh(who,asset),n=qty-b.qty
    if(!n)return b
    if(n>0){
      const cents=market.price(asset),sum=cents*n
      b.oldCents=Math.round((b.oldCents*b.old+sum)/(b.old+n));b.old+=n;b.oldAt=t;b.qty+=n;b.cost+=sum;b.spent+=sum
      line(b,'start',n,cents,-sum,'',t)
    }else{const part=leave(b,-n);b.spent-=part;line(b,'gone',-n,0,part,'',t)}
    return b
  }
  const settleAll=t=>tx(()=>{for(const h of q.apart.all())if(firmOf(h.asset))known(h.who,h.asset,h.qty,t)})
  settleAll(now)
  return {
    known,write, // write: a line of the trades alone, for what has books of its own (invest-more.mjs)
    watch(fn){watcher=fn}, // B2038: told after each line, in its transaction
    // A trade of n shares at `cents` for whole euros, written in the trade's own transaction.
    trade(who,asset,side,n,cents,euros,how,t){
      const b=q.one.get(who,asset)||fresh(who,asset),sum=euros*100
      if(side==='buy'){b.qty+=n;b.cost+=sum;b.spent+=sum}else{leave(b,n);b.got+=sum}
      line(b,side,n,cents,side==='buy'?-sum:sum,how,t)
    },
    dividend(who,asset,euros,t){const b=q.one.get(who,asset)||fresh(who,asset);b.divi+=euros*100;line(b,'dividend',0,0,euros*100,'',t)},
    // The player's books by firm.
    of(who,t){
      const apart=q.mine.all(who).filter(h=>firmOf(h.asset))
      if(apart.length)tx(()=>{for(const h of apart)known(who,h.asset,h.qty,t)})
      return Object.fromEntries(q.all.all(who).map(({who,asset,...b})=>[asset,b]))
    },
    // pageOf trades before number n (the newest first), and whether there are more.
    trades(who,before=Number.MAX_SAFE_INTEGER){const l=q.page.all(who,before);return {list:l.slice(0,pageOf).map(r=>({...r})),more:l.length>pageOf}},
    // The value of the shares at even steps, from the shares held then and the prices of then. Starts where the trades kept start.
    graph(who,range,t){
      const [span,n]=spans[range],first=q.first.get(who).at
      if(first==null)return null
      const from=Math.max(first,span?t-span:0),step=(t-from)/n,out=Array(n+1).fill(0),moves=q.moves.all(who),have=q.all.all(who)
      if(!(step>0))return null
      for(const f of every){
        const mine=moves.filter(m=>m.asset===f.id)
        let qty=have.find(b=>b.asset===f.id)?.qty||0,k=0
        if(!market.has(f.id)||!qty&&!mine.some(m=>m.at>=from))continue
        const p=sample(market.since(f.id,from-2*day),from,step,n+1);p[n]=market.price(f.id)
        for(let i=n;i>=0;i--){
          while(k<mine.length&&mine[k].at>from+i*step&&i<n){const m=mine[k++];qty-=m.side==='buy'||m.side==='start'?m.qty:-m.qty}
          out[i]+=qty*p[i]
        }
      }
      return {from,values:out}
    }
  }
}
