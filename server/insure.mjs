// B886: the insured shops per identity (public/insure-rules.js), kept in the graffiti database file like the purse.
// An offer is judged here (the handler checks the player is inside that shop); the owner's answer comes from the
// shop, the identity and the city day. The tick counts the whole city days since the last look into what is owed to each holder
// (insure_owed, cents) and pays its whole euros (money.earn, with its caps; what they hold back waits there), offline
// holders too, and drops contracts that have run out. B2248: all of it in one transaction on the purse's own connection, so a day is
// counted once and paid once whatever stops in between.
// A day is paid on the terms from before (payWas) until the new ones begin (money.passive.from) and to the end a contract had then (old).
// stop: since when the owner does not pay; the server's own chance decides it, once a day, and only a visit ends it.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {insure,streetOf,dayOf,agrees,owns,due,payAll,payWas,said} from '../public/insure-rules.js'

export function insureStore(path=':memory:',money,shops=[],{rand=Math.random,from=money?.passive?.from||0}={}){
  const own=money?.db?null:new DatabaseSync(path),db=own||money.db,tx=money?.batch||(fn=>fn())
  own?.exec('PRAGMA busy_timeout=2000')
  migrate(db,'insure',[`
    CREATE TABLE IF NOT EXISTS insure(shop TEXT PRIMARY KEY, who TEXT NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL, paid INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS insure_log(who TEXT NOT NULL, at INTEGER NOT NULL, sum INTEGER NOT NULL, n INTEGER NOT NULL)`, // B1621: step 1 is the schema from before the ledger
    // B2248: old: the end of what was agreed before the new terms (null: a server from before wrote the row), seen: the last visit, stop: not paying since
    `ALTER TABLE insure ADD COLUMN old INTEGER;ALTER TABLE insure ADD COLUMN seen INTEGER;ALTER TABLE insure ADD COLUMN stop INTEGER NOT NULL DEFAULT 0;
    CREATE TABLE insure_owed(who TEXT PRIMARY KEY, cents INTEGER NOT NULL) WITHOUT ROWID`])
  const byId=new Map(),streets=new Map()
  for(const s of shops){
    const street=streetOf(s.address),k=String(s.id)
    if(!street)continue
    byId.set(k,{id:s.id,name:s.name,type:s.type,shop:s.shop,address:s.address,street,door:s.door||[s.x,s.z]})
    if(!streets.has(street))streets.set(street,[]);streets.get(street).push(k)
  }
  const one=db.prepare('SELECT * FROM insure WHERE shop=?'),every=db.prepare('SELECT * FROM insure ORDER BY who,shop'),mine=db.prepare('SELECT * FROM insure WHERE who=? ORDER BY shop')
  const put=db.prepare(`INSERT INTO insure(shop,who,since,until,paid,old,seen,stop) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(shop) DO UPDATE SET who=excluded.who,since=excluded.since,until=excluded.until,
    paid=excluded.paid,old=excluded.old,seen=excluded.seen,stop=excluded.stop`)
  const save=r=>put.run(r.shop,r.who,r.since,r.until,r.paid,r.old,r.seen,r.stop)
  const drop=db.prepare('DELETE FROM insure WHERE shop=?'),note=db.prepare('INSERT INTO insure_log(who,at,sum,n) VALUES (?,?,?,?)')
  const notes=db.prepare('SELECT at,sum,n FROM insure_log WHERE who=? ORDER BY at DESC LIMIT 8')
  const owedOf=db.prepare('SELECT cents FROM insure_owed WHERE who=?'),owes=db.prepare('SELECT who,cents FROM insure_owed WHERE cents>=100')
  const owe=db.prepare('INSERT INTO insure_owed(who,cents) VALUES (?,?) ON CONFLICT(who) DO UPDATE SET cents=cents+excluded.cents')
  const asked=new Map() // who|shop -> the city day the owner said no
  const live=(r,now)=>r&&r.until>now
  // Until when a contract is paid as before: the turn, and what had been agreed by then.
  const oldTo=r=>Math.max(from,r.old??(r.since<from?r.until:0))
  // How many of a street's shops this identity holds now.
  const held=(who,street,now)=>streets.get(street).filter(k=>{const r=one.get(k);return live(r,now)&&r.who===who}).length
  const owned=(who,street,now)=>owns(held(who,street,now),streets.get(street).length)
  // What each of these contracts of one player brings in the city day that ends at t, in cents: a Map by shop.
  function daily(who,rows,now){
    const ways=new Map(),own=s=>{if(!ways.has(s))ways.set(s,owned(who,s,now));return ways.get(s)}
    const list=rows.filter(r=>byId.has(r.shop)).map(r=>{const s=byId.get(r.shop);return {id:r.shop,shop:s.shop,owned:own(s.street)}}),next=payAll(list),was=new Map(list.map(o=>[o.id,payWas(o,o.owned)]))
    return (r,t)=>t<=oldTo(r)?was.get(r.shop):r.stop?0:next.get(r.shop)
  }
  const total=list=>[...payAll(list).values()].reduce((a,b)=>a+b,0)
  // What this shop would add to a day of who's, in cents, on the terms a contract made now has.
  function adds(who,s,now){
    const k=String(s.id)
    if(now<from)return payWas(s,false)
    const have=mine.all(who).filter(r=>live(r,now)&&byId.has(r.shop)&&r.shop!==k).map(r=>({id:r.shop,shop:byId.get(r.shop).shop,owned:false}))
    return total([...have,{id:k,shop:s.shop,owned:false}])-total(have)
  }
  function here(who,id,now){
    const s=byId.get(String(id))
    if(!s)return {id,street:null}
    const r=one.get(String(id)),holder=live(r,now)?r.who===who?'you':'other':null,mineNow=holder==='you'
    return {id:s.id,name:s.name,street:s.street,premium:mineNow?daily(who,mine.all(who).filter(q=>live(q,now)),now)(r,now)/100:adds(who,s,now)/100,holder,days:mineNow?Math.ceil((r.until-now)/insure.day):0,
      stop:mineNow&&r.stop>0,asked:asked.get(who+'|'+id)===dayOf(now)}
  }
  function view(who,now){
    const rows=mine.all(who).filter(r=>live(r,now)&&byId.has(r.shop)),pay=daily(who,rows,now),list=[]
    for(const r of rows){
      const s=byId.get(r.shop),o={id:s.id,name:s.name,type:s.type,address:s.address,street:s.street,premium:pay(r,now)/100,days:Math.ceil((r.until-now)/insure.day)}
      if(r.stop)Object.assign(o,{stop:r.stop,x:s.door[0],z:s.door[1]})
      list.push(o)
    }
    const ways=[...new Set(list.map(o=>o.street))].map(street=>({street,have:held(who,street,now),total:streets.get(street).length,owned:owned(who,street,now)}))
    return {mine:list,streets:ways,perDay:Math.round(list.reduce((a,o)=>a+o.premium*100,0))/100,log:notes.all(who).map(o=>({...o})),most:insure.most,turn:from}
  }
  return {
    here,view,turn:from,
    // Whether x,z is in the shop's room built behind its door in the city (B1529 interiors): within r of the door.
    near(id,x,z,r=20){const d=byId.get(String(id))?.door;return !!d&&Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x-d[0],z-d[1])<=r},
    placeOf(id){const d=byId.get(String(id))?.door;return d?{x:d[0],z:d[1]}:null}, // B1740: where the shop is
    // An offer to the owner of shop id by identity who; force: a test server's yes. In a shop of one's own it is the visit: the owner pays again
    // (the days in between are lost) and the contract runs on from now.
    offer(who,id,now,force=false){
      const k=String(id),s=byId.get(k)
      if(!who)return {error:said.far}
      if(!s)return {error:said.street}
      return tx(()=>{
        const r=one.get(k)
        if(live(r,now)||r&&due(r,now)>0){
          if(r.who!==who)return {error:said.taken}
          const stopped=r.stop>0,until=now+insure.len*insure.day
          if(stopped)r.paid+=due(r,now)
          save({...r,until,old:now<from?until:r.old??(r.since<from?r.until:0),seen:now,stop:0})
          return stopped?{result:'calmed',text:said.calmed}:{result:'renewed',text:said.renewed}
        }
        if(mine.all(who).filter(q=>live(q,now)).length>=insure.most)return {error:said.full}
        const day=dayOf(now),key=who+'|'+k
        if(asked.get(key)===day)return {error:said.asked}
        if(!force&&!agrees(k,who,day)){asked.set(key,day);return {result:'no',text:said.no}}
        const until=now+insure.len*insure.day
        save({shop:k,who,since:now,until,paid:0,old:now<from?until:0,seen:now,stop:0})
        return {result:'yes',text:said.yes}
      })
    },
    // Counts and pays what is due: [{who,sum,n,state,stops}] of those paid or told now. n: the shop days that paid; stops: the names of the
    // shops that have stopped paying.
    tick(now){
      return tx(()=>{
        const by=new Map(),out=[],told=new Map()
        for(const r of every.all()){if(!by.has(r.who))by.set(r.who,[]);by.get(r.who).push(r)}
        for(const [who,rows] of by){
          let cents=0,n=0,pay=null;const stops=[]
          for(const r of rows){
            const d=byId.has(r.shop)?due(r,now):0
            if(d>0){
              pay||=daily(who,rows,now)
              for(let i=0;i<d;i++){
                const t=r.since+(r.paid+1)*insure.day,c=pay(r,t);r.paid++
                if(c>0){cents+=c;n++}
                if(!r.stop&&t>oldTo(r)&&t<r.until&&t-(r.seen??r.since)>=insure.calm*insure.day&&rand()<insure.stop){r.stop=t;stops.push(byId.get(r.shop).name)}
              }
              save(r)
            }
            if(now>=r.until||!byId.has(r.shop))drop.run(r.shop)
          }
          if(cents)owe.run(who,cents)
          if(n||stops.length)told.set(who,{who,sum:0,n,state:null,stops})
        }
        for(const {who,cents} of owes.all()){
          const all=Math.floor(cents/100),sum=money?.room?money.room(who,all,now,'insurance'):all,state=sum>0?money?.earn(who,sum,now,'insurance'):null
          if(!state)continue
          owe.run(who,-sum*100)
          const o=told.get(who)||{who,n:0,stops:[]};Object.assign(o,{sum,state});told.set(who,o)
          note.run(who,now,sum,o.n)
        }
        for(const o of told.values())if(o.state||o.stops.length)out.push(o)
        return out
      })
    },
    owed:who=>owedOf.get(who)?.cents||0,
    // A test server moves this identity's contracts n city days into the past, as if that much time had gone by.
    age(who,n){for(const r of mine.all(who))save({...r,since:r.since-n*insure.day,until:r.until-n*insure.day,seen:r.seen==null?null:r.seen-n*insure.day,old:r.old&&r.old-n*insure.day})},
    close:()=>own?.close()
  }
}
