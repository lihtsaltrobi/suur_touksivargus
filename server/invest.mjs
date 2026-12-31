// B1569: the Börs (public/invest-rules.js) kept per identity in the graffiti database file, like the purse.
// Holdings of the firms' shares (public/firms.js; B2035: their prices are server/market.mjs) and of the coins, and the coins themselves with their supply and pool. Money moves only
// through the purse (server/money.mjs), whose connection and transaction this store shares: a trade, its euros and
// the dividend paid with it are one write, or none of it happens. Dividends are earnings and go through money.earn,
// under its hourly caps; a dump pays from the coin's pool, which only buyers and the NPC crypto bros of a pump have filled.
// B2027: a buy, a coin's making and its adverts are paid from the bank account or the pocket, as the player says. Every
// sale and dividend goes to the account; only who has none gets it in the pocket. An account cannot be closed, only moved
// to another bank, so one player's Börs never turns the account's money into cash.
// B2037: every trade of shares and dividend is written in the player's book (invest-book.mjs) in the same transaction, moves the firm's
// price a little (market.nudge), and is made at dealPrice (invest-rules.js). Orders that wait, alerts: invest-orders.mjs.
import {migrate} from './migrate.mjs'
import {bookStore,validRange} from './invest-book.mjs'
import {orderStore} from './invest-orders.mjs'
import {marketStore,systemRandom,lag} from './market.mjs'
import {moreStore} from './invest-more.mjs'
import {firms,every,firmOf,firstOnes,falls} from '../public/firms.js'
import {trade,exact,dealPrice,coin,coinPrice,buyCost,sellPay,coinsFor,validName,validSym,dumpAt,newest,quoteFor} from '../public/invest-rules.js'

export function investStore(money,{rand=systemRandom,now:opened=Date.now()}={}){
  const db=money.db,tx=money.batch
  migrate(db,'invest',[`
    CREATE TABLE IF NOT EXISTS invest_hold(who TEXT NOT NULL, asset TEXT NOT NULL, qty INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,asset));
    CREATE TABLE IF NOT EXISTS invest_coin(sym TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL, by TEXT NOT NULL, supply INTEGER NOT NULL,
      pool INTEGER NOT NULL, hype INTEGER NOT NULL, hypeUntil INTEGER NOT NULL, made INTEGER NOT NULL, dumped INTEGER)`, // B1621: step 1 is the schema from before the ledger
    // B2030: the share's dividend earned but not paid yet, in euros with fractions (under €1, or held back by the hourly cap)
    db=>{if(!db.prepare('PRAGMA table_info(invest_hold)').all().some(c=>c.name==='owe'))db.exec('ALTER TABLE invest_hold ADD COLUMN owe REAL NOT NULL DEFAULT 0')},
    // B2035: what a share had earned (market.mjs acc) when the holding's clock was last set; good while mark is the row's at
    db=>{const has=db.prepare('PRAGMA table_info(invest_hold)').all().map(c=>c.name);if(!has.includes('acc'))db.exec('ALTER TABLE invest_hold ADD COLUMN acc REAL');if(!has.includes('mark'))db.exec('ALTER TABLE invest_hold ADD COLUMN mark INTEGER')},
    // B2248: the shares each player held when lower dividends were told: so many may still be sold without the fee
    `CREATE TABLE invest_free(who TEXT NOT NULL, asset TEXT NOT NULL, qty INTEGER NOT NULL, PRIMARY KEY(who,asset)) WITHOUT ROWID`])
  const market=marketStore(db,tx,{rand,now:opened,from:money.notice.from}),book=bookStore(db,tx,market,{now:opened})
  const hold=db.prepare('SELECT qty,at,owe,acc,mark FROM invest_hold WHERE who=? AND asset=?')
  const holds=db.prepare('SELECT asset,qty,at FROM invest_hold WHERE who=? AND qty>0')
  const put=db.prepare('INSERT INTO invest_hold(who,asset,qty,at) VALUES (?,?,?,?) ON CONFLICT(who,asset) DO UPDATE SET qty=excluded.qty,at=excluded.at')
  const assets=db.prepare('SELECT asset FROM invest_hold WHERE who=?') // B2227: with those sold, whose dividend may still wait
  const putShare=db.prepare('INSERT INTO invest_hold(who,asset,qty,at,owe,acc,mark) VALUES (?,?,?,?,?,?,?) ON CONFLICT(who,asset) DO UPDATE SET qty=excluded.qty,at=excluded.at,owe=excluded.owe,acc=excluded.acc,mark=excluded.mark')
  const getCoin=db.prepare('SELECT * FROM invest_coin WHERE sym=?')
  const coins=db.prepare('SELECT * FROM invest_coin ORDER BY made DESC LIMIT '+newest)
  const ownCoin=db.prepare('SELECT sym FROM invest_coin WHERE owner=? AND dumped IS NULL')
  const addCoin=db.prepare('INSERT INTO invest_coin(sym,name,owner,by,supply,pool,hype,hypeUntil,made) VALUES (?,?,?,?,?,0,0,0,?)')
  const setCoin=db.prepare('UPDATE invest_coin SET supply=?,pool=?,hype=?,hypeUntil=?,dumped=? WHERE sym=?')
  const qtyOf=(who,asset)=>hold.get(who,asset)?.qty||0
  // B2248: until the new dividends begin, the shares of a firm that will pay less are sold without the fee, but only as many as were held when it
  // was told: every sale takes from that number and no buy adds to it. The one who sells has the time a price holds (quoteFor) to press.
  const freeLeft=db.prepare('SELECT qty FROM invest_free WHERE who=? AND asset=?'),freeLess=db.prepare('UPDATE invest_free SET qty=max(0,qty-?) WHERE who=? AND asset=?')
  const freeOf=(who,id,now,grace=quoteFor)=>now<money.notice.from+grace&&falls(firmOf(id))?Math.min(freeLeft.get(who,id)?.qty||0,qtyOf(who,id)):0
  // A sale of n shares: {gain,fee,free}; the free ones are used up. Inside the trade's transaction.
  function sale(who,id,price,n,now){
    const free=Math.min(n,freeOf(who,id,now));freeLess.run(n,who,id)
    return {...trade(price,n,free),free}
  }
  const coinView=c=>({sym:c.sym,name:c.name,by:c.by,price:coinPrice(c.supply),supply:c.supply,pool:c.pool,pumping:c.hypeUntil>Date.now(),dumped:!!c.dumped})
  const whole=n=>Number.isSafeInteger(n)&&n>0

  // B2030: the share's dividend so far in euros with fractions: what was left unpaid plus what the holding earned since.
  // For at most a day since the last payment, at the prices of that time.
  function owed(id,h,now){
    if(!h)return 0
    if(!(h.qty>0)||!(now>h.at)||!firmOf(id).rate)return h.owe||0
    const from=Math.max(h.at,now-lag),was=from===h.at&&h.mark===h.at&&h.acc!=null?h.acc:market.accAt(id,from)
    return (h.owe||0)+h.qty*Math.max(0,market.acc(id,now)-was)
  }
  // What the app shows one identity: the share, its holdings with the dividend so far, the coins. more: the page knows what came with B2038 (a page
  // from before knows the first twelve firms only). name: the player's, for the board.
  function view(who,now,more=false,name=''){
    const mine=holds.all(who).filter(h=>!firmOf(h.asset)),list=coins.all()
    for(const h of mine)if(!list.some(c=>c.sym===h.asset)){const c=getCoin.get(h.asset);if(c)list.push(c)} // B2028: an older coin one holds can be sold too
    const books=book.of(who,now),watched=orders.watched(who),open=orders.of(who)
    const sum=(id,buying)=>open.reduce((n,o)=>n+(o.asset===id&&(o.kind==='buy')===buying?o.qty:0),0)
    // held: shares kept for sales that wait, coming: shares of buys that wait, watch, book: the player's sums in cents (B2037)
    const own=market.list(now).map(m=>{const h=hold.get(who,m.id),due=owed(m.id,h,now);return {...m,qty:h?.qty||0,at:h?.at||now,due:Math.floor(due),dueCents:Math.floor(due*100),
      held:sum(m.id,false),coming:sum(m.id,true),watch:watched.includes(m.id),free:freeOf(who,m.id,now,0),book:books[m.id]||null}})
    const k=own[0],known=id=>more||firstOnes.has(id)
    return {now,firms:own.filter(m=>known(m.id)),news:market.news().filter(n=>known(n.id)),orders:open.filter(o=>known(o.asset)),...more&&{more:extra.view(who,now,name)},alerts:orders.alerts(who),notes:orders.notes(who),
      share:{id:k.id,name:firms[0].name,motto:firms[0].motto,cents:k.cents,qty:k.qty,due:k.due,dueCents:k.dueCents,at:k.at}, // what a page from before B2035 reads
      earn:money.limits(who,now), // B2028
      coins:list.map(coinView),hold:Object.fromEntries(mine.map(h=>[h.asset,h.qty])),own:ownCoin.get(who)?.sym||''}
  }
  // B2227: what everything would bring if it were sold now, whole euros: the shares at the seller's price less the fee, with their dividends,
  // the euros put aside for buys that wait, the coins out of their pools, and what is in invest-more.mjs. Changes nothing.
  function worth(who,now){
    let sum=extra.worth(who)
    for(const {asset:id} of assets.all(who)){
      const h=hold.get(who,id),f=firmOf(id)
      if(!f){const c=h.qty>0&&getCoin.get(id);if(c)sum+=sellPay(c.supply,h.qty,c.pool);continue}
      if(!market.has(id))continue
      sum+=Math.floor(owed(id,h,now))+(h.qty>0?trade(dealPrice(f,'sell',market.price(id),h.qty),h.qty,freeOf(who,id,now,0)).gain:0)
    }
    for(const o of orders.of(who))sum+=o.held
    return sum
  }
  // B2027: the places money is paid from ('bank' or 'cash'; an older page says none and knows only cash) and goes to.
  const placeOf=v=>v===undefined?'cash':v==='bank'||v==='cash'?v:null
  const home=st=>st?.bank.bank?'bank':'cash'
  const out={bank:'pangakontolt',cash:'sularahas'},into={bank:'pangakontole',cash:'rahakotti'}
  const has=(st,place)=>place==='bank'?st.bank.bank?st.bank.balance:-1:st.cash
  const short=(st,place,cost)=>({error:place==='cash'?'Raha ei jätku · vaja €'+cost+' sularahas':st.bank.bank?'Pangakontol on €'+st.bank.balance+' · vaja €'+cost:'Sul pole pangakontot · maksa sularahas'})
  // One transaction with everything in it. A purse that refuses after all takes back what was written.
  const refused=Error('invest: the purse refused')
  const deal=(who,now,fn)=>{
    try{return tx(()=>{const st=money.state(who,now);return st?fn(st):{error:'Raha ei jätku'}})}
    catch(e){if(e===refused)return {error:'Raha ei jätku'};throw e}
  }
  const sure=st=>{if(!st)throw refused;return st}
  // Pay the whole euros of the firm's dividend so far that the hourly cap lets through and restart its clock at now with the
  // rest kept (B2030: the cents, and all of it when the cap is full). The holding becomes qty (a trade changes it).
  function settle(who,id,qty,now,to){
    const h=hold.get(who,id),total=owed(id,h,now),due=Math.floor(total)
    book.known(who,id,h?.qty||0,now)
    const n=due>0?money.room(who,due,now,'dividend'):0,st=n>0?money.earn(who,n,now,'dividend',to):null // B2028: a part when the cap has room for a part
    const paid=st?n:0
    if(paid)book.dividend(who,id,paid,now)
    if(h||qty)putShare.run(who,id,qty,now,Math.max(0,total-paid),market.acc(id,now),now)
    return {paid,state:st,held:due-paid,to}
  }
  // Pay out the dividends of every firm so far and restart their clocks.
  function claim(who,now){
    return deal(who,now,st=>{
      const r={paid:0,state:null,held:0,to:home(st)}
      for(const f of every){
        const h=hold.get(who,f.id)
        if(Math.floor(owed(f.id,h,now))<=0)continue
        const d=settle(who,f.id,h.qty,now,r.to)
        r.paid+=d.paid;r.held+=d.held;r.state=d.state||r.state
      }
      if(!r.paid&&!r.held)return {paid:0}
      if(!r.paid)return {error:'Dividend ootab · selle tunni teenimise piir on täis'}
      return {paid:r.paid,state:r.state,text:'💧 Dividend'+said(r).slice(' · dividend'.length)}
    })
  }
  const stale={error:'Hind on vahepeal muutunud · vaata uut summat'},reload={error:'Laadi leht uuesti · börs on uuenenud'}
  // The trade's note says what the dividend did, which the trade paid out first (B2030).
  const said=r=>(r.paid?' · dividend €'+r.paid+' '+into[r.to]:'')+(r.held?(r.paid?' · €'+r.held:' · dividend')+' ootab (teenimise piir)':'')
  // cents: the price the app showed (B2035); a page from before says none and is asked to load again. from: the place that pays
  // (B2027). A dividend that goes to that place may help to pay. A buy that is refused changes nothing.
  function quote(id,n,cents,now){
    const f=firmOf(id)
    if(!f||!market.has(id))return {error:'Seda firmat börsil ei ole'}
    if(!whole(n))return {error:'Mitu aktsiat?'}
    if(cents===undefined)return reload
    return market.quoted(id,cents,now)===null?stale:{f}
  }
  function buyShare(who,id,n,now,cents,from){
    const k=placeOf(from),{f,error}=quote(id,n,cents,now)
    if(error)return {error}
    if(!k)return reload
    const price=dealPrice(f,'buy',cents,n),{cost,fee}=trade(price,n)
    return deal(who,now,st=>{
      const h=hold.get(who,id),have=h?.qty||0,due=Math.floor(owed(id,h,now)),to=home(st),wait=orders.coming(who,id)
      if(have+wait+n>f.most)return {error:'Kuni '+f.most+' aktsiat inimese kohta'+(wait?', ootel ostud kaasa arvatud':'')}
      const mine=has(st,k)
      if(mine<0||mine+(to===k&&due>0?money.room(who,due,now,'dividend'):0)<cost)return short(st,k,cost)
      const d=settle(who,id,have+n,now,to)
      book.trade(who,id,'buy',n,price,cost,'market',now);market.nudge(id,n,now)
      return {state:sure(money.adjust(who,-cost,now,k,'bourse','shares')),text:'Ostsid '+n+' '+id+' · €'+cost+' '+out[k]+' (tasu '+exact(fee)+')'+said(d)}
    })
  }
  function sellShare(who,id,n,now,cents){
    const {f,error}=quote(id,n,cents,now)
    if(error)return {error}
    const price=dealPrice(f,'sell',cents,n)
    return deal(who,now,st=>{
      const have=qtyOf(who,id),to=home(st),wait=orders.reserved(who,id)
      if(n>have-wait)return {error:'Sul on '+have+' aktsiat'+(wait?', neist '+wait+' ootel müügis':'')}
      const {gain,fee,free}=sale(who,id,price,n,now),d=settle(who,id,have-n,now,to)
      book.trade(who,id,'sell',n,price,gain,'market'+(free?':'+free:''),now);market.nudge(id,-n,now)
      return {state:sure(money.adjust(who,gain,now,to,'bourse','shares')),text:'Müüsid '+n+' '+id+' · €'+gain+' '+into[to]+(fee?' (tasu '+exact(fee)+')':' (tasuta)')+said(d)}
    })
  }
  const orders=orderStore(db,{tx,money,market,book,deal,refused,settle,placeOf,home,has,short,out,into,said,qtyOf,sale})
  // B2038: the fund, bonds, new firms, meetings and the board.
  const extra=moreStore(db,{tx,money,market,book,deal,refused,placeOf,home,has,short,out,into,qtyOf,rand,tell:orders.tell,back:orders.back,
    putShare:(who,id,n,now)=>putShare.run(who,id,n,now,0,market.acc(id,now),now)},{now:opened})
  // B2248: once, by the first server that knows of it: what everybody held when the lower dividends were told, without what was bought since,
  // and a word about it to each of them.
  tx(()=>{
    const {told,from}=money.notice
    if(opened>=from||!db.prepare("INSERT OR IGNORE INTO money_notice(id,told,start) VALUES ('shares',?,?)").run(opened,from).changes)return
    const since=db.prepare("SELECT coalesce(sum(CASE side WHEN 'buy' THEN -qty ELSE qty END),0) n FROM invest_trade_all WHERE who=? AND asset=? AND at>? AND side IN ('buy','sell')")
    const keep=db.prepare('INSERT INTO invest_free(who,asset,qty) VALUES (?,?,?)'),who=new Set()
    for(const h of db.prepare('SELECT who,asset,qty FROM invest_hold WHERE qty>0').all()){
      const f=firmOf(h.asset),n=f&&falls(f)?Math.min(h.qty,h.qty+since.get(h.who,h.asset,told).n):0
      if(n>0){keep.run(h.who,h.asset,n);who.add(h.who)}
    }
    const until=new Date(from).toLocaleString('et-EE',{timeZone:'Europe/Tallinn',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
    for(const w of who)orders.tell(w,'','Mõne sinu firma dividend langeb. Kuni '+until+' saad selle aktsiad müüa ilma tasuta.',opened)
  })
  // After the prices have moved: the orders and alerts whose price has come (invest-orders.mjs run), and what extra.tick did to players.
  const fill=now=>[...orders.run(now,market.listed().map(f=>f.id)),...extra.told()]
  // The portfolio's page: the value's graph over a range (days, 0: all) and the latest trades.
  const portfolio=(who,range,now,more)=>validRange(range)?{range,graph:book.graph(who,range,now),...trades(who,undefined,more)}:null
  const trades=(who,before,more)=>{const l=book.trades(who,before);return more?l:{...l,list:l.list.filter(t=>firstOnes.has(t.asset))}}
  function make(who,by,name,sym,now,from){
    const k=placeOf(from)
    if(!k)return reload
    if(!validName(name)||!validSym(sym))return {error:'Nimi 3–20 tähte, sümbol 3–5 suurtähte'}
    return deal(who,now,st=>{
      if(firmOf(sym)||getCoin.get(sym))return {error:'Sümbol '+sym+' on juba võetud'}
      if(ownCoin.get(who))return {error:'Sul on juba oma münt · dumpi see enne uut'}
      if(has(st,k)<coin.make)return short(st,k,coin.make)
      const state=sure(money.adjust(who,-coin.make,now,k,'bourse','coin-make'))
      addCoin.run(sym,name.trim(),who,String(by||'Keegi').slice(0,24),coin.premine,now);put.run(who,sym,coin.premine,now)
      return {state,text:'🪙 '+sym+' on loodud · €'+coin.make+' '+out[k]+' · sul on '+coin.premine.toLocaleString('et-EE')+' münti'}
    })
  }
  function buyCoin(who,sym,euros,now,from){
    const k=placeOf(from)
    if(!k)return reload
    if(!whole(euros))return {error:'Mitme euro eest?'}
    return deal(who,now,st=>{
      const c=getCoin.get(sym)
      if(!c||c.dumped)return {error:'Seda münti enam ei ole'}
      const n=coinsFor(c.supply,euros)
      if(n<1)return {error:'Selle eest ei saa ühtegi münti'}
      const cost=buyCost(c.supply,n)
      if(has(st,k)<cost)return short(st,k,cost)
      const state=sure(money.adjust(who,-cost,now,k,'bourse','coin'))
      setCoin.run(c.supply+n,c.pool+cost,c.hype,c.hypeUntil,null,sym);put.run(who,sym,qtyOf(who,sym)+n,now)
      return {state,text:'Ostsid '+n.toLocaleString('et-EE')+' '+sym+' · €'+cost+' '+out[k]}
    })
  }
  function sellCoin(who,sym,n,now){
    return deal(who,now,st=>{
      const c=getCoin.get(sym),have=qtyOf(who,sym),to=home(st)
      if(!c)return {error:'Seda münti enam ei ole'}
      if(!whole(n)||n>have)return {error:'Sul on '+have+' '+sym}
      const pay=sellPay(c.supply,n,c.pool),dump=c.owner===who&&n>=dumpAt
      setCoin.run(Math.max(0,c.supply-n),c.pool-pay,c.hype,dump?0:c.hypeUntil,dump?now:c.dumped,sym);put.run(who,sym,have-n,now)
      const state=pay>0?sure(money.adjust(who,pay,now,to,'bourse','coin')):st
      return {state,text:'Müüsid '+n.toLocaleString('et-EE')+' '+sym+' · €'+pay+' '+into[to],dump:dump?{sym,name:c.name,by:c.by,pay}:null}
    })
  }
  // A pump: Telegram adverts bought by the creator bring NPC crypto bros, who buy `share` times the spend
  // in small lots over the next minutes (tick).
  function pump(who,euros,now,from){
    const k=placeOf(from)
    if(!k)return reload
    return deal(who,now,st=>{
      const c=getCoin.get(ownCoin.get(who)?.sym||'')
      if(!c)return {error:'Sul pole oma münti'}
      if(!Number.isSafeInteger(euros)||euros<coin.pump.min||euros>coin.pump.max)return {error:'Reklaam €'+coin.pump.min+'–'+coin.pump.max}
      if(c.hypeUntil>now)return {error:'Reklaam juba jookseb'}
      if(has(st,k)<euros)return short(st,k,euros)
      const state=sure(money.adjust(who,-euros,now,k,'bourse','coin-ad'))
      setCoin.run(c.supply,c.pool,Math.floor(euros*coin.pump.share),now+coin.pump.minutes*60000,null,c.sym)
      return {state,text:'📣 Telegrami reklaam jookseb '+coin.pump.minutes+' min · €'+euros+' '+out[k]}
    })
  }
  // Every half minute: the bros of each running pump buy a lot. Returns the coins whose price moved.
  function tick(now){
    const moved=[]
    for(const c of coins.all()){
      if(c.dumped||c.hypeUntil<=now||c.hype<=0)continue
      const left=Math.max(1,Math.ceil((c.hypeUntil-now)/30000)),spend=Math.min(c.hype,Math.max(1,Math.round(c.hype/left*(.5+rand()))))
      const n=coinsFor(c.supply,spend)
      if(n<1)continue
      const cost=buyCost(c.supply,n)
      // The bros' coins are bought and kept: they count in the supply (the price rises) and their euros fill the pool.
      setCoin.run(c.supply+n,c.pool+cost,Math.max(0,c.hype-cost),c.hypeUntil,null,c.sym)
      moved.push(c.sym)
    }
    return moved
  }
  const coinList=()=>coins.all().map(coinView)
  return {view,worth,claim,buyShare,sellShare,make,buyCoin,sellCoin,pump,tick,coinList,market,orders,book,fill,portfolio,trades,more:extra}
}
