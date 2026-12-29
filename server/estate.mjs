// B1559: Maakler Mõnus's homes (public/plugins/maakler/rules.js) are owned here per player identity (p.uid),
// with each home's furniture, in the graffiti database file like the purse, so the nightly backup takes them along.
// A purchase is the server's own debit (money.adjust): refused, nothing is written; if the deed could not be
// written, the money goes back. Before B1559 deeds and furniture were in the browser's localStorage per name:
// adopt() takes such a list once per identity, at most migrateMost euros of homes, as money.mjs does with cash.
import {DatabaseSync} from 'node:sqlite'
import {migrate,hasColumn} from './migrate.mjs'
import {listings,byId,validId,buy as rule,starter,roomOf,validHomeLayout} from '../public/plugins/maakler/rules.js'
import {readLayout as readHome,wire,posted} from '../public/plugins/home/layout.js'
import {isStyle,packageOf} from '../public/plugins/home/styles.js'
import {countPaid,backed,mostPieces} from '../public/plugins/home/price-rules.js'
import {placeOf} from './pieces.mjs'
import {migrateMost} from './money.mjs'
import {offer,alive,priceNow,most} from '../public/broker-rules.js'

const taken=Error('the home is the player’s already')
const byIdCount=listings.length
const order=Object.fromEntries(listings.map((l,i)=>[l.id,i]))

// pieces (B2075, server/pieces.mjs): the paid furniture; without it none can stand in a home.
export function estateStore(path=':memory:',money,pieces=null){
  const shared=pieces?.path===path?pieces.db:null,db=shared||new DatabaseSync(path) // one connection with the purse and the furniture: one transaction (B2076)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'estate',[`
    CREATE TABLE IF NOT EXISTS estate(who TEXT NOT NULL, home TEXT NOT NULL, layout TEXT, price INTEGER NOT NULL, bought INTEGER NOT NULL, updated INTEGER, PRIMARY KEY(who,home));
    CREATE TABLE IF NOT EXISTS estate_moved(who TEXT PRIMARY KEY, n INTEGER NOT NULL, at INTEGER NOT NULL)`,
    'CREATE TABLE IF NOT EXISTS estate_offers(who TEXT NOT NULL, home TEXT NOT NULL, luck REAL NOT NULL, used INTEGER NOT NULL, price INTEGER NOT NULL, deal INTEGER NOT NULL, until INTEGER NOT NULL, PRIMARY KEY(who,home))',
    db=>{if(!hasColumn(db,'estate','more'))db.exec('ALTER TABLE estate ADD COLUMN more TEXT')}]) // B2072: the haggling; B2068: more, see plugins/home/layout.js wire // B1621: step 1 is the schema from before the ledger
  const rows=db.prepare('SELECT home,layout,more FROM estate WHERE who=?')
  const insert=db.prepare('INSERT OR IGNORE INTO estate(who,home,layout,price,bought,updated) VALUES (?,?,NULL,?,?,?)')
  const write=db.prepare('UPDATE estate SET layout=?,updated=? WHERE who=? AND home=?'),whole=db.prepare('UPDATE estate SET layout=?,more=?,updated=? WHERE who=? AND home=?')
  const moved=db.prepare('SELECT n FROM estate_moved WHERE who=?')
  const move=db.prepare('INSERT OR IGNORE INTO estate_moved(who,n,at) VALUES (?,?,?)')
  const talks=db.prepare('SELECT home,luck,used,price,deal,until FROM estate_offers WHERE who=?'),talk=db.prepare('SELECT luck,used,price,deal,until FROM estate_offers WHERE who=? AND home=?')
  const keep=db.prepare('INSERT INTO estate_offers(who,home,luck,used,price,deal,until) VALUES (?,?,?,?,?,?,?) ON CONFLICT(who,home) DO UPDATE SET used=excluded.used,price=excluded.price,deal=excluded.deal,until=excluded.until')
  const deeds=db.prepare('SELECT home,price,bought FROM estate WHERE who=? ORDER BY bought,rowid'),gone=db.prepare('DELETE FROM estate WHERE who=? AND home=?') // B2089
  const row=r=>r?{...r,deal:!!r.deal}:null
  const homes=who=>rows.all(who).filter(r=>validId(r.home)).sort((a,b)=>order[a.home]-order[b.home])
  const owned=who=>homes(who).map(r=>r.home)
  // A home's furniture as it was saved, else the class's starter furniture. B2068: what has no place in the room any more is
  // in aside (layout.js readLayout), and what older releases do not know is in a column of its own, which they leave alone.
  const layoutOf=(r,who)=>{
    try{return r.layout&&readHome(backed({...JSON.parse(r.layout),more:r.more?JSON.parse(r.more):null},pieces?.placed(placeOf(who,r.home))||{}),roomOf(byId[r.home]))||starter(byId[r.home])}catch{return starter(byId[r.home])}
  }
  return {
    close:()=>{if(!shared)db.close()},
    owned,
    // B2089: letting homes out and selling them (server/rent.mjs): the deeds, the oldest first, a home's furniture, and the end of a deed.
    db,deeds:who=>deeds.all(who).filter(r=>validId(r.home)),
    layout(who,id){const r=rows.all(who).find(r=>r.home===id);return r?layoutOf(r,who):null},
    drop:(who,id)=>gone.run(who,id).changes>0,
    // What the client shows and furnishes: the ids in listing order and each home's furniture.
    view(who){
      const list=homes(who)
      return {owned:list.map(r=>r.home),layouts:Object.fromEntries(list.map(r=>[r.home,posted(layoutOf(r,who))]))}
    },
    // Returns {error} or {id, money: the purse state}.
    // B2039: card, paid from the bank account (with a line in its statement) instead of the pocket.
    // B2076: furnish: {style, total}: the home with the furniture of a style (plugins/home/styles.js, made here by the same rules as
    // the page showed it) or 'tuhi', empty; total: the price of both the player saw. All of it is one transaction, or nothing happens.
    buy(who,id,now,card=false,furnish=null){
      if(!who)return {error:'Oota, ühendus alles käib'}
      const st0=money.state(who,now),place=card?'bank':'cash'
      if(card&&!st0?.bank?.bank)return {error:'Kaardiga maksmiseks on vaja pangakontot'}
      const mine=owned(who),cash=(card?st0?.bank?.balance:st0?.cash)??0
      const r=rule(mine,id,cash,who,priceNow(byId[id]||{},row(talk.get(who,String(id))),now))
      if(r.error)return {error:card?r.error.replace('Raha ei jätku','Kontol ei jätku raha'):r.error}
      // B2074: a luxury home is sold with its architect's furniture, or empty.
      if(byId[id].house&&(!furnish||furnish.style===''))return this.furnished(who,id,r.cost,now,card,{style:'',total:furnish?furnish.total:r.cost})
      if(furnish)return this.furnished(who,id,r.cost,now,card,furnish)
      const st=money.adjust(who,-r.cost,now,place,'card','home-buy')
      if(!st)return {error:(card?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja €'+r.cost}
      if(!insert.run(who,id,r.cost,now,now).changes){
        money.adjust(who,r.cost,now,place,'card','home-buy')
        return {error:'See kodu on juba sinu'}
      }
      return {id,money:money.state(who,now)}
    },
    furnished(who,id,cost,now,card,{style,total}){
      const l=byId[id],empty=style==='tuhi',own=!!l.house
      if(!pieces||own&&!empty&&style!==''||!own&&!empty&&!isStyle(style))return {error:'Sellist stiili ei ole'}
      const pack=empty?{layout:{...starter(l),items:[]},price:0}:own?{layout:starter(l),price:0}:packageOf(roomOf(l),style,id),want=countPaid(pack.layout),n=Object.values(want).reduce((a,b)=>a+b,0),sum=cost+pack.price,had=pieces.count(who)
      if(total!==sum)return {error:'Hind on muutunud · nüüd '+sum+' €'}
      if(n&&had+n>mostPieces)return {error:'Sul on juba '+had+' ostetud eset ja sellega mahub '+mostPieces+' · osta kodu ilma stiilita või müü enne mõni ese'}
      const {more,...base}=wire(pack.layout)
      try{
        const st=pieces.pay(who,sum,now,card,()=>{
          if(!insert.run(who,id,cost,now,now).changes)throw taken
          whole.run(JSON.stringify(base),more&&JSON.stringify(more),now,who,id)
          pieces.grant(who,want,'kodu-'+id+'-'+now,now,card,placeOf(who,id),own)
        },'home-buy')
        return st.error?st:{id,money:st.money,pieces:n}
      }catch(e){if(e===taken)return {error:'See kodu on juba sinu'};throw e}
    },
    // B2072: an offer for a home that is not the identity's yet: {kind, price, left, until, used} (broker-rules.js). The luck is
    // drawn with the first offer and never again.
    offer(who,id,n,now){
      const r=offer(byId[id],row(talk.get(who,id)),n,now,Math.random()),q=r.row
      keep.run(who,id,q.luck,q.used,q.price,q.deal?1:0,q.until)
      return {kind:r.kind,price:q.price,left:Math.max(0,most-q.used),until:q.until,used:q.used}
    },
    deals(who,now){
      const out={}
      for(const r of talks.all(who)){const l=validId(r.home)&&byId[r.home],q=l&&alive(l,row(r),now);if(q?.deal)out[r.home]={price:priceNow(l,q,now),until:q.until}}
      return out
    },
    // Returns {error} or {layout} (the clean copy).
    save(who,id,layout,now){
      if(!validId(id)||!owned(who).includes(id))return {error:'See kodu pole sinu'}
      const clean=validHomeLayout(layout,id)
      if(!clean)return {error:'Mööbel ei mahu'}
      const place=placeOf(who,id),want=countPaid(clean),lack=layout.more===undefined?[]:pieces?.claim(who,place,want)??Object.keys(want)
      if(lack.length)return {error:'ese ei ole enam sinu laos',lack}
      const {more,...base}=wire(clean)
      // B2068: a page from before it says nothing of more: that stays as it is.
      if(layout.more===undefined)write.run(JSON.stringify(base),now,who,id)
      else whole.run(JSON.stringify(base),more&&JSON.stringify(more),now,who,id)
      const kept=layoutOf(rows.all(who).find(r=>r.home===id),who),freed=pieces?.release(who,place,countPaid(kept))||0
      return {layout:kept,moved:freed>0||Object.keys(want).length>0}
    },
    // The deeds this browser kept before B1559, once per identity; layouts: their furniture by id. Returns the ids taken.
    adopt(who,ids,layouts,now){
      if(!who||!Array.isArray(ids)||!ids.length||ids.length>byIdCount||moved.get(who))return []
      let sum=0
      const took=[]
      for(const id of new Set(ids.filter(validId))){
        if(byId[id].house||sum+byId[id].price>migrateMost)continue
        sum+=byId[id].price
        if(insert.run(who,id,0,now,now).changes){
          took.push(id)
          const clean=layouts&&typeof layouts==='object'&&validHomeLayout(layouts[id],id)
          if(clean)write.run(JSON.stringify(clean),now,who,id)
        }
      }
      move.run(who,took.length,now)
      return took
    }
  }
}
