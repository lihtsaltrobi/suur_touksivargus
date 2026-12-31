// B2254: what owning things costs (public/costs-rules.js), in the purse's own database, so that a day's bill, what is left of it in cents and
// the wear of what could not be kept are one write, or none of it happens.
//   cost_who    how long one has played since the last bill (ms), the cents carried over and the last bills
//   cost_thing  how worn a thing of one's own is, 0-3 as a car's `wear` in the city: what its owner did to it or did not pay for
// Only time in the game counts, and only of who is there (server/msg/costs.mjs): away nothing grows. A bill takes what there is above the last
// money (tax-rules.js keep) and forgets the rest: nobody owes anything afterwards. Everything begins at one moment for everybody (money.costs,
// 7 days after the first server with it), also for what is bought before that.
// A let home costs its owner nothing here: who lives there pays. The tax of a firm's earnings and of a sale is e-Laks's (server/tax.mjs).
import {migrate} from './migrate.mjs'
import {dayMs,dayCost,mendCost,bill,worn,keep} from '../public/costs-rules.js'
import {goods,kindOf} from '../public/autod-rules.js'
import {byId} from '../public/plugins/maakler/rules.js'

export const shown=8 // so many of the last bills are kept
const LOOK=30e3      // the time played is written this often, so a crash forgets that much at most
export function costStore(money,{cars=null,homes=null,rents=null,from=money.costs.from}={}){
  const db=money.db,tx=fn=>db.isTransaction?fn():money.batch(fn)
  migrate(db,'costs',[`
    CREATE TABLE cost_who(who TEXT PRIMARY KEY, ms INTEGER NOT NULL, days INTEGER NOT NULL, home INTEGER NOT NULL, car INTEGER NOT NULL, log TEXT NOT NULL) WITHOUT ROWID;
    CREATE TABLE cost_thing(id TEXT PRIMARY KEY, who TEXT NOT NULL, wear REAL NOT NULL) WITHOUT ROWID`])
  const S={
    who:db.prepare('SELECT ms,days,home,car,log FROM cost_who WHERE who=?'),
    // Added and not set: a server that is about to stop and the one that takes over may both write.
    play:db.prepare("INSERT INTO cost_who(who,ms,days,home,car,log) VALUES (?,?,0,0,0,'[]') ON CONFLICT(who) DO UPDATE SET ms=ms+excluded.ms"),
    done:db.prepare('UPDATE cost_who SET ms=?,days=days+1,home=?,car=?,log=? WHERE who=?'),
    wear:db.prepare('SELECT wear FROM cost_thing WHERE id=?'),drop:db.prepare('DELETE FROM cost_thing WHERE id=?'),
    put:db.prepare('INSERT INTO cost_thing(id,who,wear) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET who=excluded.who,wear=excluded.wear')
  }
  const live=new Map() // who -> {ms: played and not written yet, base: what the file says, at: when it was written}
  const wearOf=id=>S.wear.get(id)?.wear||0
  const round=n=>Math.round(n*1000)/1000
  function things(who,now){
    const own=c=>{const kind=kindOf(c.type);return {id:c.id,type:c.type,kind,name:goods(c.type)?.name||c.type,price:goods(c.type)?.price||c.price,cents:dayCost(kind,goods(c.type)?.price||c.price),wear:wearOf(c.id)}}
    return [...(homes?.owned(who)||[]).map(id=>{const l=byId[id],let_=!!rents?.tenant(who,id,now);return {id,kind:'home',name:l.title,price:l.price,cents:let_?0:dayCost('home',l.price),wear:0,...let_&&{let:true}}}),
      ...(cars?.list(who)||[]).map(own),...(cars?.crafts(who)||[]).map(own)]
  }
  const have=(who,now)=>{const q=money.wealth(who,now);return q?Math.max(0,q.cash+q.bank-keep):0}
  // From the account first, as a standing payment, and the rest from the pocket.
  function take(who,n,now,why){
    if(!n)return
    const card=Math.min(n,money.wealth(who,now).bank),cash=n-card
    if(card&&!money.adjust(who,-card,now,'bank','bill',why)||cash&&!money.adjust(who,-cash,now,'cash','bourse',why))throw Error('costs: could not take '+n)
  }
  function write(who,q,now){if(!q.ms)return;S.play.run(who,Math.round(q.ms));q.base+=Math.round(q.ms);q.ms=0;q.at=now}
  function charge(who,now){
    const list=things(who,now)
    return tx(()=>{
      const r=S.who.get(who);if(!r||r.ms<dayMs)return null // the other server has done it
      const b=bill(list,have(who,now),r),log=JSON.parse(r.log)
      take(who,b.home,now,'home-bills');take(who,b.car,now,'car-care')
      for(const o of b.missed){const w=round(worn(o,o.wear));if(w>o.wear)S.put.run(o.id,who,w)}
      const missed=b.missed.filter(o=>o.kind==='home'||worn(o,0)>0).length
      if(b.home||b.car||missed)log.unshift({at:now,home:b.home,car:b.car,...missed&&{missed}})
      S.done.run(r.ms-dayMs,b.carry.home,b.carry.car,JSON.stringify(log.slice(0,shown)),who)
      return {home:b.home,car:b.car,missed,state:money.state(who,now)}
    })
  }
  return {
    from,told:money.costs.told,on:now=>now>=from,wearOf,
    // ms more in the game. Returns null, or the bill of a day that has just been full: {home, car, missed: how many could not be kept, state}.
    play(who,ms,now){
      if(!who||now<from||!(ms>0))return null
      let q=live.get(who);if(!q)live.set(who,q={ms:0,base:S.who.get(who)?.ms||0,at:now})
      q.ms+=Math.min(ms,LOOK)
      if(q.base+q.ms<dayMs){if(now-q.at>=LOOK)write(who,q,now);return null}
      write(who,q,now)
      const out=charge(who,now);q.base=S.who.get(who).ms;return out
    },
    leave(who,now){const q=live.get(who);if(!q)return;live.delete(who);write(who,q,now)},
    view(who,now){
      const list=things(who,now),r=S.who.get(who),ms=(r?.ms||0)+(live.get(who)?.ms||0),sum=home=>list.reduce((n,o)=>n+((o.kind==='home')===home?o.cents:0),0)
      return {from,told:money.costs.told,on:now>=from,day:{home:sum(true),car:sum(false)},left:Math.max(0,dayMs-ms),things:list.map(o=>({...o,...o.kind!=='home'&&{mend:mendCost(o.price,o.wear)}})),log:r?JSON.parse(r.log):[]}
    },
    // The owner has driven it into something: by is how much worse it is now.
    hurt(who,id,by,now){
      if(now<from||!(by>0))return false
      S.put.run(id,who,round(Math.min(3,wearOf(id)+by)));return true
    },
    clear:id=>{S.drop.run(id)}, // whole again, or sold
    // A repair for the price that was shown. o: {id, price} the thing as its store has it (whose it is has been asked). wear: how it looks in the city, when that
    // is worse. Returns {error} or {paid, money}.
    mend(who,o,seen,now,card=false,wear=0){
      return tx(()=>{
        const cost=mendCost(o.price,Math.max(wear,wearOf(o.id)))
        if(!cost)return {error:'Siin ei ole midagi parandada'}
        if(seen!==cost)return {error:'Hind on nüüd €'+cost+' · vaata üle'}
        const st=money.adjust(who,-cost,now,card?'bank':'cash','card','car-repair')
        if(!st)return {error:(card?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+cost}
        S.drop.run(o.id);return {paid:cost,money:st}
      })
    },
    // A test server: so much of the day has been played already.
    hurry(who,ms){S.play.run(who,Math.round(ms));const q=live.get(who);if(q)q.base+=Math.round(ms)},
    save(now=0){for(const [who,q] of live)write(who,q,now)},
    close(){this.save()}
  }
}
