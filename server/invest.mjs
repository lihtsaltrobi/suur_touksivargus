// B1569: the Börs (public/invest-rules.js) kept per identity in the graffiti database file, like the purse.
// Holdings of the share and of the coins, and the coins themselves with their supply and pool. Money moves
// only through the purse (server/money.mjs): a buy is debited first and the holding follows, a sale drops the
// holding first and is credited after, so a failure never makes euros. Dividends are earnings and go through
// money.earn, under its hourly caps; a dump pays from the coin's pool, which only buyers and the NPC
// crypto bros of a pump have filled.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {share,priceCents,most,trade,quoted,exact,accrual,coin,coinPrice,buyCost,sellPay,coinsFor,validName,validSym} from '../public/invest-rules.js'

export function investStore(path=':memory:',money,rand=Math.random){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'invest',[`
    CREATE TABLE IF NOT EXISTS invest_hold(who TEXT NOT NULL, asset TEXT NOT NULL, qty INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,asset));
    CREATE TABLE IF NOT EXISTS invest_coin(sym TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL, by TEXT NOT NULL, supply INTEGER NOT NULL,
      pool INTEGER NOT NULL, hype INTEGER NOT NULL, hypeUntil INTEGER NOT NULL, made INTEGER NOT NULL, dumped INTEGER)`, // B1621: step 1 is the schema from before the ledger
    // B2030: the share's dividend earned but not paid yet, in euros with fractions (under €1, or held back by the hourly cap)
    db=>{if(!db.prepare('PRAGMA table_info(invest_hold)').all().some(c=>c.name==='owe'))db.exec('ALTER TABLE invest_hold ADD COLUMN owe REAL NOT NULL DEFAULT 0')}])
  const hold=db.prepare('SELECT qty,at,owe FROM invest_hold WHERE who=? AND asset=?')
  const holds=db.prepare('SELECT asset,qty,at FROM invest_hold WHERE who=? AND qty>0')
  const put=db.prepare('INSERT INTO invest_hold(who,asset,qty,at) VALUES (?,?,?,?) ON CONFLICT(who,asset) DO UPDATE SET qty=excluded.qty,at=excluded.at')
  const putShare=db.prepare('INSERT INTO invest_hold(who,asset,qty,at,owe) VALUES (?,?,?,?,?) ON CONFLICT(who,asset) DO UPDATE SET qty=excluded.qty,at=excluded.at,owe=excluded.owe')
  const getCoin=db.prepare('SELECT * FROM invest_coin WHERE sym=?')
  const coins=db.prepare('SELECT * FROM invest_coin ORDER BY made DESC LIMIT 30')
  const ownCoin=db.prepare('SELECT sym FROM invest_coin WHERE owner=? AND dumped IS NULL')
  const addCoin=db.prepare('INSERT INTO invest_coin(sym,name,owner,by,supply,pool,hype,hypeUntil,made) VALUES (?,?,?,?,?,0,0,0,?)')
  const setCoin=db.prepare('UPDATE invest_coin SET supply=?,pool=?,hype=?,hypeUntil=?,dumped=? WHERE sym=?')
  const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
  const qtyOf=(who,asset)=>hold.get(who,asset)?.qty||0
  const coinView=c=>({sym:c.sym,name:c.name,by:c.by,price:coinPrice(c.supply),supply:c.supply,pool:c.pool,pumping:c.hypeUntil>Date.now(),dumped:!!c.dumped})
  const whole=n=>Number.isSafeInteger(n)&&n>0

  // B2030: the share's dividend so far in euros with fractions: what was left unpaid plus what the holding earned since.
  const owed=(h,now)=>h?(h.owe||0)+accrual(h.qty,h.at,now):0
  // What the app shows one identity: the share, its holdings with the dividend so far, the coins.
  function view(who,now){
    const mine=holds.all(who),s=hold.get(who,share.id)
    return {now,share:{...share,cents:priceCents(now),qty:s?.qty||0,due:Math.floor(owed(s,now))},
      coins:coins.all().map(coinView),hold:Object.fromEntries(mine.filter(h=>h.asset!==share.id).map(h=>[h.asset,h.qty])),own:ownCoin.get(who)?.sym||''}
  }
  // Pay the whole euros of the dividend so far that the hourly cap lets through and restart its clock at now with the rest
  // kept (B2030: the cents, and all of it when the cap is full). The holding becomes qty (a trade changes it).
  function settle(who,qty,now){
    const h=hold.get(who,share.id),total=owed(h,now),due=Math.floor(total)
    const st=due>0?money.earn(who,due,now,'dividend'):null
    const paid=st?due:0
    if(h||qty)putShare.run(who,share.id,qty,now,Math.max(0,total-paid))
    return {paid,state:st,held:due>0&&!st}
  }
  // Pay out the share's dividend so far and restart its clock (also before a trade changes the quantity).
  function claim(who,now){
    const h=hold.get(who,share.id)
    if(Math.floor(owed(h,now))<=0)return {paid:0}
    const r=settle(who,h.qty,now)
    if(r.held)return {error:'Dividend ootab · selle tunni teenimise piir on täis'}
    return {paid:r.paid,state:r.state}
  }
  const stale={error:'Hind on vahepeal muutunud · vaata uut summat'}
  // The trade's note says what the dividend did, which the trade paid out first (B2030).
  const said=r=>r.paid?' · dividend €'+r.paid+' rahakotti':r.held?' · dividend ootab (teenimise piir)':''
  // at: the moment whose price the app showed (B2029), now when it does not say.
  function buyShare(who,n,now,at){
    if(!whole(n))return {error:'Mitu aktsiat?'}
    const t=quoted(at,now)
    if(t===null)return stale
    const have=qtyOf(who,share.id)
    if(have+n>most)return {error:'Kuni '+most+' aktsiat inimese kohta'}
    const {cost,fee}=trade(priceCents(t),n)
    const d=settle(who,have,now)
    const st=money.adjust(who,-cost,now)
    if(!st)return {error:'Raha ei jätku · vaja €'+cost}
    putShare.run(who,share.id,have+n,now,hold.get(who,share.id)?.owe||0)
    return {state:st,text:'Ostsid '+n+' '+share.id+' · €'+cost+' (tasu '+exact(fee)+')'+said(d)}
  }
  function sellShare(who,n,now,at){
    if(!whole(n))return {error:'Mitu aktsiat?'}
    const t=quoted(at,now)
    if(t===null)return stale
    const have=qtyOf(who,share.id)
    if(n>have)return {error:'Sul on '+have+' aktsiat'}
    const {gain,fee}=trade(priceCents(t),n)
    const d=settle(who,have-n,now)
    const st=money.adjust(who,gain,now)
    return {state:st,text:'Müüsid '+n+' '+share.id+' · €'+gain+' (tasu '+exact(fee)+')'+said(d)}
  }
  function make(who,by,name,sym,now){
    if(!validName(name)||!validSym(sym))return {error:'Nimi 3–20 tähte, sümbol 3–5 suurtähte'}
    if(sym===share.id||getCoin.get(sym))return {error:'Sümbol '+sym+' on juba võetud'}
    if(ownCoin.get(who))return {error:'Sul on juba oma münt · dumpi see enne uut'}
    const st=money.adjust(who,-coin.make,now)
    if(!st)return {error:'Mündi loomine maksab €'+coin.make}
    tx(()=>{addCoin.run(sym,name.trim(),who,String(by||'Keegi').slice(0,24),coin.premine,now);put.run(who,sym,coin.premine,now)})
    return {state:st,text:'🪙 '+sym+' on loodud · sul on '+coin.premine.toLocaleString('et-EE')+' münti'}
  }
  function buyCoin(who,sym,euros,now){
    const c=getCoin.get(sym)
    if(!c||c.dumped)return {error:'Seda münti enam ei ole'}
    if(!whole(euros))return {error:'Mitme euro eest?'}
    const n=coinsFor(c.supply,euros)
    if(n<1)return {error:'Selle eest ei saa ühtegi münti'}
    const cost=buyCost(c.supply,n)
    const st=money.adjust(who,-cost,now)
    if(!st)return {error:'Raha ei jätku'}
    tx(()=>{const d=getCoin.get(sym);setCoin.run(d.supply+n,d.pool+cost,d.hype,d.hypeUntil,null,sym);put.run(who,sym,qtyOf(who,sym)+n,now)})
    return {state:st,text:'Ostsid '+n.toLocaleString('et-EE')+' '+sym+' · €'+cost}
  }
  function sellCoin(who,sym,n,now){
    const c=getCoin.get(sym),have=qtyOf(who,sym)
    if(!c)return {error:'Seda münti enam ei ole'}
    if(!whole(n)||n>have)return {error:'Sul on '+have+' '+sym}
    let pay=0,dump=false
    tx(()=>{
      const d=getCoin.get(sym)
      pay=sellPay(d.supply,n,d.pool)
      dump=d.owner===who&&n>=coin.premine/2
      setCoin.run(Math.max(0,d.supply-n),d.pool-pay,d.hype,dump?0:d.hypeUntil,dump?now:d.dumped,sym)
      put.run(who,sym,have-n,now)
    })
    const st=pay>0?money.adjust(who,pay,now):money.state(who,now)
    return {state:st,text:'Müüsid '+n.toLocaleString('et-EE')+' '+sym+' · €'+pay,dump:dump?{sym,name:c.name,by:c.by,pay}:null}
  }
  // A pump: Telegram adverts bought by the creator bring NPC crypto bros, who buy `share` times the spend
  // in small lots over the next minutes (tick).
  function pump(who,euros,now){
    const sym=ownCoin.get(who)?.sym
    if(!sym)return {error:'Sul pole oma münti'}
    if(!Number.isSafeInteger(euros)||euros<coin.pump.min||euros>coin.pump.max)return {error:'Reklaam €'+coin.pump.min+'–'+coin.pump.max}
    const c=getCoin.get(sym)
    if(c.hypeUntil>now)return {error:'Reklaam juba jookseb'}
    const st=money.adjust(who,-euros,now)
    if(!st)return {error:'Raha ei jätku'}
    setCoin.run(c.supply,c.pool,Math.round(euros*coin.pump.share),now+coin.pump.minutes*60000,null,sym)
    return {state:st,text:'📣 Telegrami reklaam jookseb '+coin.pump.minutes+' min · krüptovennad tulevad'}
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
  return {view,claim,buyShare,sellShare,make,buyCoin,sellCoin,pump,tick,coinList,close:()=>db.close()}
}
