// B1569: the Börs (public/invest-rules.js) kept per identity in the graffiti database file, like the purse.
// Holdings of the firms' shares (public/firms.js; B2035: their prices are server/market.mjs) and of the coins, and the coins themselves with their supply and pool. Money moves only
// through the purse (server/money.mjs), whose connection and transaction this store shares: a trade, its euros and
// the dividend paid with it are one write, or none of it happens. Dividends are earnings and go through money.earn,
// under its hourly caps; a dump pays from the coin's pool, which only buyers and the NPC crypto bros of a pump have filled.
// B2027: a buy, a coin's making and its adverts are paid from the bank account or the pocket, as the player says. Every
// sale and dividend goes to the account; only who has none gets it in the pocket. An account cannot be closed, only moved
// to another bank, so one player's Börs never turns the account's money into cash.
import {migrate} from './migrate.mjs'
import {marketStore,systemRandom,lag} from './market.mjs'
import {firms,firmOf} from '../public/firms.js'
import {trade,exact,coin,coinPrice,buyCost,sellPay,coinsFor,validName,validSym,dumpAt,newest} from '../public/invest-rules.js'

export function investStore(money,{rand=systemRandom,now:opened=Date.now()}={}){
  const db=money.db,tx=money.batch
  migrate(db,'invest',[`
    CREATE TABLE IF NOT EXISTS invest_hold(who TEXT NOT NULL, asset TEXT NOT NULL, qty INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,asset));
    CREATE TABLE IF NOT EXISTS invest_coin(sym TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL, by TEXT NOT NULL, supply INTEGER NOT NULL,
      pool INTEGER NOT NULL, hype INTEGER NOT NULL, hypeUntil INTEGER NOT NULL, made INTEGER NOT NULL, dumped INTEGER)`, // B1621: step 1 is the schema from before the ledger
    // B2030: the share's dividend earned but not paid yet, in euros with fractions (under €1, or held back by the hourly cap)
    db=>{if(!db.prepare('PRAGMA table_info(invest_hold)').all().some(c=>c.name==='owe'))db.exec('ALTER TABLE invest_hold ADD COLUMN owe REAL NOT NULL DEFAULT 0')},
    // B2035: what a share had earned (market.mjs acc) when the holding's clock was last set; good while mark is the row's at
    db=>{const has=db.prepare('PRAGMA table_info(invest_hold)').all().map(c=>c.name);if(!has.includes('acc'))db.exec('ALTER TABLE invest_hold ADD COLUMN acc REAL');if(!has.includes('mark'))db.exec('ALTER TABLE invest_hold ADD COLUMN mark INTEGER')}])
  const market=marketStore(db,tx,{rand,now:opened})
  const hold=db.prepare('SELECT qty,at,owe,acc,mark FROM invest_hold WHERE who=? AND asset=?')
  const holds=db.prepare('SELECT asset,qty,at FROM invest_hold WHERE who=? AND qty>0')
  const put=db.prepare('INSERT INTO invest_hold(who,asset,qty,at) VALUES (?,?,?,?) ON CONFLICT(who,asset) DO UPDATE SET qty=excluded.qty,at=excluded.at')
  const putShare=db.prepare('INSERT INTO invest_hold(who,asset,qty,at,owe,acc,mark) VALUES (?,?,?,?,?,?,?) ON CONFLICT(who,asset) DO UPDATE SET qty=excluded.qty,at=excluded.at,owe=excluded.owe,acc=excluded.acc,mark=excluded.mark')
  const getCoin=db.prepare('SELECT * FROM invest_coin WHERE sym=?')
  const coins=db.prepare('SELECT * FROM invest_coin ORDER BY made DESC LIMIT '+newest)
  const ownCoin=db.prepare('SELECT sym FROM invest_coin WHERE owner=? AND dumped IS NULL')
  const addCoin=db.prepare('INSERT INTO invest_coin(sym,name,owner,by,supply,pool,hype,hypeUntil,made) VALUES (?,?,?,?,?,0,0,0,?)')
  const setCoin=db.prepare('UPDATE invest_coin SET supply=?,pool=?,hype=?,hypeUntil=?,dumped=? WHERE sym=?')
  const qtyOf=(who,asset)=>hold.get(who,asset)?.qty||0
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
  // What the app shows one identity: the share, its holdings with the dividend so far, the coins.
  function view(who,now){
    const mine=holds.all(who).filter(h=>!firmOf(h.asset)),list=coins.all()
    for(const h of mine)if(!list.some(c=>c.sym===h.asset)){const c=getCoin.get(h.asset);if(c)list.push(c)} // B2028: an older coin one holds can be sold too
    const own=market.list(now).map(m=>{const h=hold.get(who,m.id),due=owed(m.id,h,now);return {...m,qty:h?.qty||0,at:h?.at||now,due:Math.floor(due),dueCents:Math.floor(due*100)}})
    const k=own[0]
    return {now,firms:own,news:market.news(),
      share:{id:k.id,name:firms[0].name,motto:firms[0].motto,cents:k.cents,qty:k.qty,due:k.due,dueCents:k.dueCents,at:k.at}, // what a page from before B2035 reads
      earn:money.limits(who,now), // B2028
      coins:list.map(coinView),hold:Object.fromEntries(mine.map(h=>[h.asset,h.qty])),own:ownCoin.get(who)?.sym||''}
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
    const n=due>0?money.room(who,due,now,'dividend'):0,st=n>0?money.earn(who,n,now,'dividend',to):null // B2028: a part when the cap has room for a part
    const paid=st?n:0
    if(h||qty)putShare.run(who,id,qty,now,Math.max(0,total-paid),market.acc(id,now),now)
    return {paid,state:st,held:due-paid,to}
  }
  // Pay out the dividends of every firm so far and restart their clocks.
  function claim(who,now){
    return deal(who,now,st=>{
      const r={paid:0,state:null,held:0,to:home(st)}
      for(const f of firms){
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
    if(!f)return {error:'Seda firmat börsil ei ole'}
    if(!whole(n))return {error:'Mitu aktsiat?'}
    if(cents===undefined)return reload
    return market.quoted(id,cents,now)===null?stale:{f}
  }
  function buyShare(who,id,n,now,cents,from){
    const k=placeOf(from),{f,error}=quote(id,n,cents,now)
    if(error)return {error}
    if(!k)return reload
    const {cost,fee}=trade(cents,n)
    return deal(who,now,st=>{
      const h=hold.get(who,id),have=h?.qty||0,due=Math.floor(owed(id,h,now)),to=home(st)
      if(have+n>f.most)return {error:'Kuni '+f.most+' aktsiat inimese kohta'}
      const mine=has(st,k)
      if(mine<0||mine+(to===k&&due>0?money.room(who,due,now,'dividend'):0)<cost)return short(st,k,cost)
      const d=settle(who,id,have+n,now,to)
      return {state:sure(money.adjust(who,-cost,now,k)),text:'Ostsid '+n+' '+id+' · €'+cost+' '+out[k]+' (tasu '+exact(fee)+')'+said(d)}
    })
  }
  function sellShare(who,id,n,now,cents){
    const {error}=quote(id,n,cents,now)
    if(error)return {error}
    const {gain,fee}=trade(cents,n)
    return deal(who,now,st=>{
      const have=qtyOf(who,id),to=home(st)
      if(n>have)return {error:'Sul on '+have+' aktsiat'}
      const d=settle(who,id,have-n,now,to)
      return {state:sure(money.adjust(who,gain,now,to)),text:'Müüsid '+n+' '+id+' · €'+gain+' '+into[to]+' (tasu '+exact(fee)+')'+said(d)}
    })
  }
  function make(who,by,name,sym,now,from){
    const k=placeOf(from)
    if(!k)return reload
    if(!validName(name)||!validSym(sym))return {error:'Nimi 3–20 tähte, sümbol 3–5 suurtähte'}
    return deal(who,now,st=>{
      if(firmOf(sym)||getCoin.get(sym))return {error:'Sümbol '+sym+' on juba võetud'}
      if(ownCoin.get(who))return {error:'Sul on juba oma münt · dumpi see enne uut'}
      if(has(st,k)<coin.make)return short(st,k,coin.make)
      const state=sure(money.adjust(who,-coin.make,now,k))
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
      const state=sure(money.adjust(who,-cost,now,k))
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
      const state=pay>0?sure(money.adjust(who,pay,now,to)):st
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
      const state=sure(money.adjust(who,-euros,now,k))
      setCoin.run(c.supply,c.pool,Math.round(euros*coin.pump.share),now+coin.pump.minutes*60000,null,c.sym)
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
  return {view,claim,buyShare,sellShare,make,buyCoin,sellCoin,pump,tick,coinList,market}
}
