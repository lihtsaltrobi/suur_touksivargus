// B1564: selling Lapitalu's produce (public/farm-trade-rules.js), kept in the graffiti database file like the purse and
// the plot sets. Per identity the farm produce it may sell (credited by the farm's harvest and the animals' yield,
// server/msg/farm.mjs) and its farm stall's listing; for the market the units sold lately per item (the supply).
// Every sale is judged here: the item is in the seller's count, the money moves through the purse (money.earn for the
// market, under the market's day cap and the purse's own earning caps; money.transfer from buyer to stall holder), and
// only then the count, the stall and the supply change. Node runs one message at a time, so nothing comes in between.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {isItem,reviveHave,add,takeOut,reviveStall,put as putRow,off,validCount,decay,quote,fit,dayCap,gameDay,priceList,
  policyOf,unitPrice} from '../public/farm-trade-rules.js'

// B2255: n of k out of who's farm produce for the market of goods (server/goods.mjs), in that store's own transaction on the same file.
export function produceOf(db,who){try{return reviveHave(JSON.parse(db.prepare('SELECT have FROM farm_goods WHERE who=?').get(who)?.have||'{}'))}catch{return {}}}
export function takeProduce(db,who,k,n,now){
  const h=produceOf(db,who) // nothing when the farm keeps its count in another file
  if(!takeOut(h,k,n))return false
  db.prepare('UPDATE farm_goods SET have=?,at=? WHERE who=?').run(JSON.stringify(h),now,who);return true
}
export function tradeStore(path=':memory:',money=null){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'farm-trade',[`
    CREATE TABLE IF NOT EXISTS farm_goods(who TEXT PRIMARY KEY, have TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS farm_stalls(who TEXT PRIMARY KEY, rows TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS farm_supply(item TEXT PRIMARY KEY, n REAL NOT NULL, at INTEGER NOT NULL)`]) // B1621: step 1 is the schema from before the ledger
  const getHave=db.prepare('SELECT have FROM farm_goods WHERE who=?')
  const putHave=db.prepare('INSERT INTO farm_goods(who,have,at) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET have=excluded.have,at=excluded.at')
  const getStall=db.prepare('SELECT rows FROM farm_stalls WHERE who=?')
  const putStall=db.prepare('INSERT INTO farm_stalls(who,rows,at) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET rows=excluded.rows,at=excluded.at')
  const getSupply=db.prepare('SELECT n,at FROM farm_supply WHERE item=?')
  const putSupply=db.prepare('INSERT INTO farm_supply(item,n,at) VALUES (?,?,?) ON CONFLICT(item) DO UPDATE SET n=excluded.n,at=excluded.at')
  const tx=fn=>{
    db.exec('BEGIN IMMEDIATE')
    try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}
  }
  const json=(s,d)=>{try{return JSON.parse(s)}catch{return d}}
  const haveOf=who=>reviveHave(json(getHave.get(who)?.have,{}))
  const stallOf=who=>who?reviveStall(json(getStall.get(who)?.rows,[])):[]
  const soldAt=(k,now)=>decay(getSupply.get(k),now)
  const days=new Map() // identity -> {day, paid}: the market's euros paid this game day (memory, like the sniper's)
  const paidToday=(who,now)=>{const r=days.get(who);return r&&r.day===gameDay(now)?r.paid:0}
  // ctx: {season, party} (the season in Tallinn, the election winner); holders: the identity holding each plot set.
  function prices(now,ctx){return priceList(ctx.season,ctx.party,k=>soldAt(k,now))}
  return {
    close:()=>db.close(),
    // The farm gave who n of k (a harvest, the animals' yield).
    credit(who,k,n,now){
      if(!who||!isItem(k))return false
      return tx(()=>{const h=haveOf(who);if(!add(h,k,n))return false;putHave.run(who,JSON.stringify(h),now);return true})
    },
    have:haveOf,
    prices,
    stalls:holders=>holders.map(stallOf),
    view(who,now,ctx,holders){
      return {prices:prices(now,ctx),season:ctx.season,policy:{party:ctx.party||null,...policyOf(ctx.party)},have:haveOf(who),
        left:Math.max(0,dayCap-paidToday(who,now)),stalls:holders.map(stallOf)}
    },
    // Sells n of k at the market. Fewer when the day's cap allows only fewer; none: an error.
    sell(who,k,n,now,ctx){
      if(!isItem(k)||!validCount(n))return {error:'?'}
      const h=haveOf(who)
      if((h[k]||0)<n)return {error:'Sul pole nii palju talukaupa'}
      const sold=soldAt(k,now),left=Math.max(0,dayCap-paidToday(who,now)),m=fit(k,n,ctx.season,ctx.party,sold,left)
      if(m<1)return {error:left<1?'Turg ostab sinult täna juba küll · €'+dayCap+' päevas':'Nii vähest turg ei osta'}
      const q=quote(k,m,ctx.season,ctx.party,sold)
      if(q.euros<1)return {error:'Nii vähest turg ei osta'}
      const st=money?.earn(who,q.euros,now,'farm')
      if(!st)return {error:'Täna oled juba küllalt teeninud · proovi hiljem'}
      const r=days.get(who),day=gameDay(now)
      days.set(who,{day,paid:(r?.day===day?r.paid:0)+q.euros})
      if(days.size>1e4)for(const [key,v] of days)if(v.day!==day)days.delete(key)
      tx(()=>{
        const h=haveOf(who);takeOut(h,k,m);putHave.run(who,JSON.stringify(h),now)
        putSupply.run(k,soldAt(k,now)+m,now)
      })
      return {sold:{k,n:m,paid:q.euros,before:unitPrice(k,ctx.season,ctx.party,sold),after:q.after},money:st}
    },
    // The stall holder puts n of k from their count on their stall at price euros each.
    put(who,k,n,price,now){
      return tx(()=>{
        const h=haveOf(who)
        if(!isItem(k)||!validCount(n))return {error:'?'}
        if((h[k]||0)<n)return {error:'Sul pole nii palju talukaupa'}
        const rows=stallOf(who),e=putRow(rows,k,n,price)
        if(e)return {error:e}
        takeOut(h,k,n)
        putHave.run(who,JSON.stringify(h),now);putStall.run(who,JSON.stringify(rows),now)
        return {ok:true,rows}
      })
    },
    // The holder takes the whole row of k back into their count.
    back(who,k,now){
      return tx(()=>{
        const rows=stallOf(who),r=rows.find(q=>q.k===k)
        if(!r)return {error:'Seda letil pole'}
        const n=r.n;off(rows,k,n)
        const h=haveOf(who);add(h,k,n)
        putHave.run(who,JSON.stringify(h),now);putStall.run(who,JSON.stringify(rows),now)
        return {back:{k,n},rows}
      })
    },
    // who buys n of k from owner's stall at the listed price: the money first (one transaction, both purses), then
    // the stall and the buyer's count.
    buy(who,owner,k,n,now){
      if(!owner)return {error:'Sel letil pole kedagi'}
      if(who===owner)return {error:'See on sinu enda lett'}
      if(!isItem(k)||!validCount(n))return {error:'?'}
      const row=stallOf(owner).find(q=>q.k===k)
      if(!row||row.n<n)return {error:'Seda letil enam pole'}
      const d=row.price*n,r=money?.transfer(who,owner,d,now,'farm-stall')
      if(!r||r.error)return {error:r?.error==='short'?'Raha ei jätku':r?.error==='earn'?'Müüja ei saa täna rohkem raha vastu võtta':'?'}
      tx(()=>{
        const rows=stallOf(owner);off(rows,k,n);putStall.run(owner,JSON.stringify(rows),now)
        const h=haveOf(who);add(h,k,n);putHave.run(who,JSON.stringify(h),now)
      })
      return {bought:{k,n,paid:d,price:row.price},from:r.from,to:r.to}
    },
    soldAt, // tests
    paidToday
  }
}
