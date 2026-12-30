// B2037: orders that wait for a price, price alerts and the watch list of the Börs (server/invest.mjs), kept in the purse's file, so
// they work while the player is away and after a restart.
//   invest_order   an open order (invest-rules.js kinds). A buy's euros have left the account or the pocket when it is made and
//                  stand here (held, place): nothing else can spend, rob or fine them. A sale's shares stay in the holding, earn their
//                  dividend and cannot be sold twice. The row goes in the same transaction as the trade or as the money
//                  comes back, so an order is filled or cancelled once, whatever happens between.
//   invest_watch, invest_alert; invest_note: what happened while nobody looked, until the page has shown it
// An order is filled whole, at the price of that moment with the gap and its own move in it (dealPrice), never past its limit. A stop has no
// limit: the firm's price without the players' own trades (market.base) sets it off, so nobody can sell others' stops
// off by selling.
import {migrate} from './migrate.mjs'
import {beside} from './beside.mjs'
import {firmOf} from '../public/firms.js'
import {trade,exact,dealPrice,kinds,validCents,mostOrders,mostAlerts} from '../public/invest-rules.js'

export const notesKept=20,fillsAtOnce=300
const name=id=>firmOf(id).name.replace(/ AS$/,'')
const whole=n=>Number.isSafeInteger(n)&&n>0

// i: what invest.mjs lends: tx, money, market, book, deal, refused, settle, placeOf, home, has, short, out, into, said, qtyOf.
export function orderStore(db,i){
  const {tx,money,market,book}=i
  migrate(db,'invest-orders',[`
    CREATE TABLE IF NOT EXISTS invest_order(n INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, asset TEXT NOT NULL, kind TEXT NOT NULL, qty INTEGER NOT NULL,
      cents INTEGER NOT NULL, place TEXT NOT NULL, held INTEGER NOT NULL, at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS invest_order_who ON invest_order(who);
    CREATE INDEX IF NOT EXISTS invest_order_price ON invest_order(asset,kind,cents);
    CREATE TABLE IF NOT EXISTS invest_watch(who TEXT NOT NULL, asset TEXT NOT NULL, PRIMARY KEY(who,asset)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS invest_alert(n INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, asset TEXT NOT NULL, way TEXT NOT NULL, cents INTEGER NOT NULL, at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS invest_alert_who ON invest_alert(who);
    CREATE INDEX IF NOT EXISTS invest_alert_price ON invest_alert(asset,way,cents);
    CREATE TABLE IF NOT EXISTS invest_note(n INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, at INTEGER NOT NULL, asset TEXT NOT NULL, text TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS invest_note_who ON invest_note(who,n)`,
    // B2038: the orders of the firms that came later (beside.mjs)
    `CREATE TABLE IF NOT EXISTS invest_order_more(n INTEGER PRIMARY KEY, who TEXT NOT NULL, asset TEXT NOT NULL, kind TEXT NOT NULL, qty INTEGER NOT NULL,
      cents INTEGER NOT NULL, place TEXT NOT NULL, held INTEGER NOT NULL, at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS invest_order_more_who ON invest_order_more(who);
    CREATE INDEX IF NOT EXISTS invest_order_more_price ON invest_order_more(asset,kind,cents)`])
  const open=beside(db,'invest_order',['who','asset','kind','qty','cents','place','held','at'])
  const q={
    mine:db.prepare('SELECT n,asset,kind,qty,cents,place,held,at FROM invest_order_all WHERE who=? ORDER BY n'),
    one:db.prepare('SELECT * FROM invest_order_all WHERE n=?'),all:db.prepare('SELECT * FROM invest_order_all ORDER BY n'),
    del:open.both('DELETE FROM $ WHERE n=?'),count:db.prepare('SELECT count(*) n FROM invest_order_all WHERE who=?'),
    sum:open.of("SELECT coalesce(sum(qty),0) n FROM $ WHERE who=? AND asset=? AND (kind='buy')=?"),
    due:open.of(`SELECT n FROM $ WHERE asset=?1 AND kind='buy' AND cents>?2 UNION ALL SELECT n FROM $ WHERE asset=?1 AND kind='sell' AND cents<?2
      UNION ALL SELECT n FROM $ WHERE asset=?1 AND kind='stop' AND cents>=?3 ORDER BY n`),
    watch:db.prepare('INSERT OR IGNORE INTO invest_watch(who,asset) VALUES (?,?)'),unwatch:db.prepare('DELETE FROM invest_watch WHERE who=? AND asset=?'),
    watched:db.prepare('SELECT asset FROM invest_watch WHERE who=?'),
    alerts:db.prepare('SELECT n,asset,way,cents FROM invest_alert WHERE who=? ORDER BY n'),
    alert:db.prepare('INSERT INTO invest_alert(who,asset,way,cents,at) VALUES (?,?,?,?,?)'),
    unalert:db.prepare('DELETE FROM invest_alert WHERE n=? AND who=?'),
    rung:db.prepare("SELECT n,who,way,cents FROM invest_alert WHERE asset=?1 AND way='up' AND cents<=?2 UNION ALL SELECT n,who,way,cents FROM invest_alert WHERE asset=?1 AND way='down' AND cents>=?2"),
    note:db.prepare('INSERT INTO invest_note(who,at,asset,text) VALUES (?,?,?,?)'),
    notes:db.prepare('SELECT n,at,asset,text FROM invest_note WHERE who=? ORDER BY n DESC LIMIT '+notesKept),
    seen:db.prepare('DELETE FROM invest_note WHERE who=? AND n<=?'),
    forget:db.prepare('DELETE FROM invest_note WHERE who=? AND n<=(SELECT n FROM invest_note WHERE who=? ORDER BY n DESC LIMIT 1 OFFSET '+notesKept+')')
  }
  const tell=(who,asset,text,t)=>{q.note.run(who,t,asset,text);q.forget.run(who,who)}
  // Euros back where they came from; an account that is no more gives them to the pocket.
  function back(who,euros,place,now,why='order'){
    if(!(euros>0))return money.state(who,now)
    const st=money.adjust(who,euros,now,place,'bourse',why)||money.adjust(who,euros,now,'cash','bourse',why)
    if(!st)throw i.refused
    return st
  }
  const coming=(who,id)=>q.sum(id).get(who,id,1).n,reserved=(who,id)=>q.sum(id).get(who,id,0).n
  function drop(o,now){ // inside a transaction
    if(!q.del.run(o.n).changes)return null
    return back(o.who,o.held,o.place,now)
  }
  // Fills the order if the price is there: {state,text}; null: it waits on. Inside a transaction.
  function fill(o,now){
    const f=firmOf(o.asset),c=market.price(o.asset),buying=o.kind==='buy',p=dealPrice(f,buying?'buy':'sell',c,o.qty)
    if(buying?p>o.cents:o.kind==='sell'?p<o.cents:market.base(o.asset)>o.cents)return null
    const have=i.qtyOf(o.who,o.asset),to=i.home(money.state(o.who,now)),how=o.kind==='stop'?'stop':'limit'
    if(buying?have+o.qty>f.most:have<o.qty){ // only after an older release traded beside the orders
      const state=drop(o,now)
      return state&&{state,text:name(o.asset)+': korraldus tühistati, '+(buying?'aktsiate piir on täis, raha tuli tagasi':'aktsiaid ei ole enam nii palju')}
    }
    if(!q.del.run(o.n).changes)return null
    const {cost,gain,free}=buying?trade(p,o.qty):i.sale(o.who,o.asset,p,o.qty,now),d=i.settle(o.who,o.asset,have+(buying?o.qty:-o.qty),now,to)
    book.trade(o.who,o.asset,buying?'buy':'sell',o.qty,p,buying?cost:gain,how+(free?':'+free:''),now)
    market.nudge(o.asset,buying?o.qty:-o.qty,now)
    const state=buying?back(o.who,o.held-cost,o.place,now):back(o.who,gain,to,now,'shares')
    return {state,text:(buying?'Ostsid ':'Müüsid ')+o.qty+' '+o.asset+' hinnaga '+exact(p)+' · €'+(buying?cost+' '+i.out[o.place]:gain+' '+i.into[to])+i.said(d)}
  }
  return {
    coming,reserved,tell,back, // tell, back: invest-more.mjs writes notes and gives money back too
    of:who=>q.mine.all(who).map(o=>({...o})),
    all:()=>q.all.all().map(o=>({...o})),
    // A new order. It is tried at once: a limit that the price already meets is a trade at the present price.
    place(who,id,kind,n,cents,now,from){
      const f=firmOf(id),k=kind==='buy'?i.placeOf(from):''
      if(!f||!market.has(id))return {error:'Seda firmat börsil ei ole'}
      if(!kinds.includes(kind)||k===null)return {error:'Laadi leht uuesti · börs on uuenenud'}
      if(!whole(n))return {error:'Mitu aktsiat?'}
      if(!validCents(cents))return {error:'Mis hinnaga?'}
      return i.deal(who,now,st=>{
        if(q.count.get(who).n>=mostOrders)return {error:'Korraga kuni '+mostOrders+' ootel korraldust'}
        let state=st,held=0
        if(kind==='buy'){
          if(i.qtyOf(who,id)+coming(who,id)+n>f.most)return {error:'Kuni '+f.most+' aktsiat inimese kohta, ootel ostud kaasa arvatud'}
          held=trade(cents,n).cost
          if(i.has(st,k)<held)return i.short(st,k,held)
          state=money.adjust(who,-held,now,k,'bourse','order');if(!state)throw i.refused
        }else{
          const free=i.qtyOf(who,id)-reserved(who,id)
          if(n>free)return {error:'Vabu aktsiaid on '+free}
          if(kind==='stop'&&market.base(id)<=cents)return {error:'Hind on juba '+exact(cents)+' või alla selle'}
        }
        const o=q.one.get(open.add(id,who,id,kind,n,cents,k,held,now))
        return fill(o,now)||{state,text:'Korraldus ootel · '+(kind==='buy'?'€'+held+' on kõrvale pandud':n+' aktsiat on kõrvale pandud')}
      })
    },
    cancel(who,n,now){
      return i.deal(who,now,()=>{
        const o=whole(n)&&q.one.get(n)
        if(!o||o.who!==who)return {error:'Korraldus on juba täidetud või tühistatud'}
        const state=drop(o,now)
        return {state,text:'Korraldus tühistatud · '+(o.kind==='buy'?'€'+o.held+' tagasi '+i.into[o.place]:o.qty+' aktsiat on jälle vabad')}
      })
    },
    // Every order whose price has come and every alert, after the prices have moved: [{who,state,text}], told in invest_note as
    // well. In one write; if one of them fails, each on its own, so that it holds nobody else's back.
    run(now,ids){
      const due=[],rung=[]
      for(const id of ids){
        const c=market.price(id)
        for(const {n} of q.due(id).all(id,c,market.base(id)))due.push(n)
        for(const a of q.rung.all(id,c))rung.push({...a,asset:id,now:c})
      }
      if(!due.length&&!rung.length)return []
      due.sort((a,b)=>a-b)
      const one=n=>{const o=q.one.get(n),r=o&&fill(o,now);if(r){tell(o.who,o.asset,r.text,now);return {who:o.who,...r}}}
      const ring=a=>{
        if(!q.unalert.run(a.n,a.who).changes)return
        const text=name(a.asset)+(a.way==='up'?' tõusis':' langes')+' hinnani '+exact(a.cents)+' · nüüd '+exact(a.now)
        tell(a.who,a.asset,text,now);return {who:a.who,text}
      }
      const some=(list,fn)=>{const out=[];for(const e of list){if(out.length>=fillsAtOnce)break;const r=fn(e);if(r)out.push(r)}return out}
      const safe=(list,fn)=>{
        if(!list.length)return []
        try{return tx(()=>some(list,fn))}catch(e){
          return some(list,x=>{try{return tx(()=>fn(x))}catch(e){if(e!==i.refused)console.error('invest order',e.message)}})
        }
      }
      return [...safe(rung,ring),...safe(due,one)]
    },
    watch(who,id,on){if(!firmOf(id)||!market.has(id))return {error:'Seda firmat börsil ei ole'};(on?q.watch:q.unwatch).run(who,id);return {}},
    watched:who=>q.watched.all(who).map(r=>r.asset),
    alert(who,id,cents,now){
      const c=market.price(id)
      if(!firmOf(id)||!c)return {error:'Seda firmat börsil ei ole'}
      if(!validCents(cents))return {error:'Mis hinnaga?'}
      if(c===cents)return {error:'Hind on juba '+exact(c)}
      return tx(()=>{
        if(q.alerts.all(who).length>=mostAlerts)return {error:'Korraga kuni '+mostAlerts+' hinnateadet'}
        q.alert.run(who,id,cents>c?'up':'down',cents,now)
        return {text:'Teade tuleb, kui '+name(id)+(cents>c?' tõuseb':' langeb')+' hinnani '+exact(cents)}
      })
    },
    unalert(who,n){if(whole(n))q.unalert.run(n,who);return {}},
    alerts:who=>q.alerts.all(who).map(r=>({...r})),
    notes:who=>q.notes.all(who).map(r=>({...r})),
    seen(who,n){if(whole(n))q.seen.run(who,n)},
    // Every open order cancelled and its money given back (dev/bourse-return.mjs, before an older release comes back for good).
    returnAll:now=>tx(()=>q.all.all().map(o=>{drop(o,now);return {who:o.who,n:o.n,held:o.held}}))
  }
}
