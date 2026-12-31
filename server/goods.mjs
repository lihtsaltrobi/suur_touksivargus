// B2255: the market of goods (public/market-goods-rules.js, docs/market.md): what a player has of each good, the offers and wishes that wait,
// the city's price and the market's box, in the graffiti database file beside the purse, whose connection and transaction this store shares.
// What is offered is put aside in the order, a wish has its money put aside; a fill moves the goods, the money, the order and both players'
// news in one write, or none of it happens. An act carries the page's own mark (key), so one that comes twice counts once.
//   place  an order belongs to the player's own store and purse ('mina') or to one of their firms, whose till pays and whose stock is filled
//          (business.mjs does()). When that firm is closed or full, goods go to the player's own store and money to the box.
//   box    whole cents that wait to become euros of the purse: city (sold to the city, an earning), sold (to players), back (change, given back).
//          What the caps hold back waits there and is paid later.
//   sums   what came in and went out for good (goods made, used by the city, fees), so that the tests can count everything to the unit.
// Smuggled goods (turg.mjs) are kept apart: another table, other reasons, no way from the one to the other.
import {migrate} from './migrate.mjs'
import * as M from '../public/market-goods-rules.js'
import {heapOf} from '../public/waste-firm-rules.js'
import {produce} from '../public/farm-trade-rules.js'
import {takeProduce,produceOf} from './farm-trade.mjs'

const {goods,goodKeys,isGood,R,firms:places,mine}=M
const DAY=864e5,keyOk=k=>typeof k==='string'&&/^[\w-]{8,40}$/.test(k),whole=(n,most=R.most)=>Number.isSafeInteger(n)&&n>0&&n<=most
const stop=error=>Object.assign(Error(error),{said:error}),wait='Oota, ühendus alles käib'
const notesKept=20

export function goodsStore(money,{firms=null}={}){
  const db=money.db
  migrate(db,'goods',[`
    CREATE TABLE kaup_have(who TEXT NOT NULL, g TEXT NOT NULL, n INTEGER NOT NULL, part INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(who,g));
    CREATE TABLE kaup_keep(who TEXT NOT NULL, g TEXT NOT NULL, PRIMARY KEY(who,g));
    CREATE TABLE kaup_order(n INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, place TEXT NOT NULL, side TEXT NOT NULL, g TEXT NOT NULL, qty INTEGER NOT NULL, was INTEGER NOT NULL, cents INTEGER NOT NULL, at INTEGER NOT NULL, until INTEGER NOT NULL);
    CREATE INDEX kaup_order_by ON kaup_order(g,side,cents,n);
    CREATE TABLE kaup_box(who TEXT PRIMARY KEY, city INTEGER NOT NULL, sold INTEGER NOT NULL, back INTEGER NOT NULL);
    CREATE TABLE kaup_note(n INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX kaup_note_who ON kaup_note(who,n);
    CREATE TABLE kaup_done(who TEXT NOT NULL, key TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,key));
    CREATE TABLE kaup_push(g TEXT PRIMARY KEY, v REAL NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE kaup_sum(k TEXT PRIMARY KEY, n INTEGER NOT NULL)`])
  const S={
    have:db.prepare('SELECT g,n,part FROM kaup_have WHERE who=?'),one:db.prepare('SELECT n,part FROM kaup_have WHERE who=? AND g=?'),
    put:db.prepare('INSERT INTO kaup_have(who,g,n,part) VALUES (?,?,?,?) ON CONFLICT(who,g) DO UPDATE SET n=excluded.n,part=excluded.part'),
    keeps:db.prepare('SELECT g FROM kaup_keep WHERE who=?'),keep:db.prepare('INSERT OR IGNORE INTO kaup_keep(who,g) VALUES (?,?)'),unkeep:db.prepare('DELETE FROM kaup_keep WHERE who=? AND g=?'),
    offers:db.prepare("SELECT * FROM kaup_order WHERE g=? AND side='sell' AND who<>? AND until>? ORDER BY cents,n LIMIT 60"),wishes:db.prepare("SELECT * FROM kaup_order WHERE g=? AND side='buy' AND who<>? AND until>? ORDER BY cents DESC,n LIMIT 60"),
    order:db.prepare('SELECT * FROM kaup_order WHERE n=? AND who=?'),of:db.prepare('SELECT * FROM kaup_order WHERE who=? ORDER BY n DESC'),late:db.prepare('SELECT * FROM kaup_order WHERE until<=? LIMIT 200'),
    add:db.prepare('INSERT INTO kaup_order(who,place,side,g,qty,was,cents,at,until) VALUES (?,?,?,?,?,?,?,?,?)'),less:db.prepare('UPDATE kaup_order SET qty=? WHERE n=?'),drop:db.prepare('DELETE FROM kaup_order WHERE n=?'),
    box:db.prepare('SELECT city,sold,back FROM kaup_box WHERE who=?'),putBox:db.prepare('INSERT INTO kaup_box(who,city,sold,back) VALUES (?,?,?,?) ON CONFLICT(who) DO UPDATE SET city=excluded.city,sold=excluded.sold,back=excluded.back'),
    due:db.prepare('SELECT who FROM kaup_box WHERE city>=100 OR sold>=100 OR back>=100'),
    note:db.prepare('INSERT INTO kaup_note(who,at,data) VALUES (?,?,?)'),notes:db.prepare('SELECT n,at,data,seen FROM kaup_note WHERE who=? ORDER BY n DESC LIMIT '+notesKept),fresh:db.prepare('SELECT COUNT(*) n FROM kaup_note WHERE who=? AND seen=0'),
    seen:db.prepare('UPDATE kaup_note SET seen=1 WHERE who=? AND n<=?'),forget:db.prepare('DELETE FROM kaup_note WHERE who=? AND n<=(SELECT n FROM kaup_note WHERE who=? ORDER BY n DESC LIMIT 1 OFFSET '+notesKept+')'),
    done:db.prepare('SELECT 1 n FROM kaup_done WHERE who=? AND key=?'),mark:db.prepare('INSERT INTO kaup_done(who,key,at) VALUES (?,?,?)'),oldDone:db.prepare('DELETE FROM kaup_done WHERE at<?'),
    push:db.prepare('SELECT v,at FROM kaup_push WHERE g=?'),putPush:db.prepare('INSERT INTO kaup_push(g,v,at) VALUES (?,?,?) ON CONFLICT(g) DO UPDATE SET v=excluded.v,at=excluded.at'),
    sum:db.prepare('INSERT INTO kaup_sum(k,n) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET n=n+excluded.n'),sums:db.prepare('SELECT k,n FROM kaup_sum')
  }
  const sum=(k,n)=>{if(n)S.sum.run(k,n)}
  const have=(who,g)=>S.one.get(who,g)||{n:0,part:0}
  const give=(who,g,n)=>{if(n){const q=have(who,g);S.put.run(who,g,q.n+n,q.part)}}
  const boxOf=who=>S.box.get(who)||{city:0,sold:0,back:0}
  const into=(who,k,cents)=>{if(cents){const b={...boxOf(who)};b[k]+=cents;S.putBox.run(who,b.city,b.sold,b.back)}}
  const pushOf=(g,now)=>{const q=S.push.get(g);return q?M.fade(q.v,now-q.at):0}
  const firmAt=(who,at)=>at!==mine&&Object.hasOwn(places,at)&&firms?.[at]?.has(who)?firms[at]:null
  // A firm's own write. does() catches what is refused, and undoes nothing by itself inside this store's transaction, so a refusal ends the whole act.
  const inFirm=(f,who,fn,now)=>{const r=f?.does(who,fn,now);if(r?.error)throw stop(r.error);return !!r}
  const tell=(who,now,data)=>{S.note.run(who,now,JSON.stringify(data));S.forget.run(who,who)}

  // ---- Goods and money to and from a place. Those that give never fail: what a firm cannot take goes to its owner.
  function deliver(who,at,g,n,now){
    let left=n;const f=firmAt(who,at)
    if(n)inFirm(f,who,b=>{
      const heap=places[at].gives?.[g],k=heap?Math.max(0,Math.min(n,Math.floor(heapOf(b)-b.store[heap]))):Math.min(n,M.roomIn(b,at,g))
      if(k>0){if(heap)b.store[heap]+=k;else M.putIn(b,g,k);left-=k}
      return {ok:true}
    },now)
    give(who,g,left)
  }
  function payTo(who,at,g,cents,now,k,n=0){
    if(!cents)return
    if(!inFirm(firmAt(who,at),who,(b,note)=>{b.till+=cents;note(places[at].kind,cents,n);return {ok:true}},now))into(who,k,cents)
  }
  // Taken from a place, or the whole act is off.
  function takeGoods(who,at,g,n,now){
    if(at===mine){const q=have(who,g);if(q.n<n)throw stop('Sul ei ole nii palju');S.put.run(who,g,q.n-n,q.part);return}
    const heap=places[at]?.gives?.[g],f=heap&&firmAt(who,at);if(!f)throw stop('?')
    inFirm(f,who,b=>{if(Math.floor(b.store[heap])<n)return {error:'Hunnikus ei ole nii palju'};b.store[heap]-=n;return {ok:true}},now)
  }
  function charge(who,at,cents,now,n=0){
    if(at!==mine){
      const f=firmAt(who,at);if(!f)throw stop('Sul ei ole seda äri')
      inFirm(f,who,(b,note)=>{if(b.till<cents)return {error:'Kassas ei jätku raha · vaja '+M.say(cents)};b.till-=cents;note(places[at].kind,-cents,n);return {ok:true}},now);return
    }
    const b=boxOf(who),euros=Math.max(0,Math.ceil((cents-b.back)/100))
    if(euros&&!money.adjust(who,-euros,now,'cash','bourse','kaup-put')&&!money.adjust(who,-euros,now,'bank','card','kaup-put'))throw stop('Raha ei jätku · vaja '+M.say(cents))
    into(who,'back',euros*100-cents)
  }
  const roomAt=(who,at,g,now)=>{
    if(at===mine)return Math.max(0,M.ownMost(g)-have(who,g).n)
    const f=M.takes(at,g)&&firmAt(who,at);return f?M.roomIn(f.view(who,now),at,g):0
  }
  // An order meets others, best price first, at the price of the one that waited. each(o, n): what one of them comes to.
  function meet(rows,ok,n,each){let left=n;for(const o of rows){if(!left)break;if(!ok(o))break;const k=Math.min(left,o.qty);if(k===o.qty)S.drop.run(o.n);else S.less.run(o.qty-k,o.n);each(o,k);left-=k}return left}
  const others=new Set() // whom the act has touched beside the one who did it
  function bought(who,at,g,o,k,now){ // from the offer o
    const c=o.cents*k,f=M.fee(c);payTo(o.who,o.place,g,c-f,now,'sold',k);deliver(who,at,g,k,now);sum('fee',f);tell(o.who,now,{did:'muudud',g,n:k,cents:c-f,at:o.place,left:o.qty-k});others.add(o.who);return c
  }
  function sold(who,at,g,o,k,now){ // to the wish o, whose money is aside already
    const c=o.cents*k,f=M.fee(c);payTo(who,at,g,c-f,now,'sold',k);deliver(o.who,o.place,g,k,now);sum('fee',f);tell(o.who,now,{did:'saadud',g,n:k,cents:c,at:o.place,left:o.qty-k});others.add(o.who);return c-f
  }
  function undo(o,now){
    S.drop.run(o.n);if(o.side==='sell')deliver(o.who,o.place,o.g,o.qty,now);else payTo(o.who,o.place,o.g,o.qty*o.cents,now,'back')
  }
  // The box into the purse: whole euros, as far as the caps let.
  function pay(who,now){
    const b={...boxOf(who)},e=c=>Math.floor(c/100);let st=null,got=0
    const back=e(b.back),s=back?money.adjust(who,back,now,'cash','bourse','kaup-back'):null
    if(s){st=s;b.back-=back*100;got+=back}
    const part=(k,reason,pay_)=>{const n=e(b[k])?money.room(who,e(b[k]),now,reason):0,s=n>0?pay_(n):null;if(s){st=s;b[k]-=n*100;got+=n}}
    part('sold','kaubamuuk',n=>money.earn(who,n,now,'kaubamuuk'));part('city','kaup',n=>money.earn(who,n,now,'kaup'))
    if(st)S.putBox.run(who,b.city,b.sold,b.back)
    return {state:st,got}
  }

  const acts={
    // Now: from the cheapest offers, the rest from the city. most: the cents the page showed.
    buy(who,{g,n,at=mine,most},now){
      if(!isGood(g)||!whole(n))throw stop('?')
      if(at!==mine&&!M.takes(at,g))throw stop('?')
      const room=roomAt(who,at,g,now);if(room<n)throw stop(room?'Mahub veel '+M.count(g,room):'Rohkem ei mahu')
      const rows=S.offers.all(g,who,now),v=pushOf(g,now),q=M.quote(g,rows.map(o=>[o.cents,o.qty]),v,n,true)
      if(!(q.cents<=most))throw stop('Hind on muutunud · nüüd '+M.say(q.cents))
      charge(who,at,q.cents,now,n);const left=meet(rows,()=>true,n,(o,k)=>bought(who,at,g,o,k,now))
      if(left){deliver(who,at,g,left,now);S.putPush.run(g,q.v,now);sum('came:'+g,left);sum('cityIn',q.cityCents)}
      return {did:'ost',g,n,cents:q.cents,city:left,at}
    },
    // Now, out of one's own store: to the best wishes, the rest to the city. least: the cents the page showed.
    sell(who,{g,n,least},now){
      if(!isGood(g)||!whole(n))throw stop('?')
      const rows=S.wishes.all(g,who,now),v=pushOf(g,now),q=M.quote(g,rows.map(o=>[o.cents,o.qty]),v,n,false)
      if(!(q.cents>=least))throw stop('Hind on muutunud · nüüd '+M.say(q.cents))
      takeGoods(who,mine,g,n,now);const left=meet(rows,()=>true,n,(o,k)=>sold(who,mine,g,o,k,now))
      if(left){into(who,'city',q.cityCents);S.putPush.run(g,q.v,now);sum('gone:'+g,left);sum('cityOut',q.cityCents)}
      return {did:'muuk',g,n,cents:q.cents,city:left}
    },
    // An offer: what wishes pay as much are met at once, the rest waits.
    offer(who,{g,n,cents,at=mine},now){
      if(!isGood(g)||!whole(n))throw stop('?')
      if(!M.priceOk(g,cents))throw stop('Hind on '+M.say(M.lowest(g))+' kuni '+M.say(M.highest(g)))
      if(at!==mine&&!places[at]?.gives?.[g])throw stop('?')
      many(who);takeGoods(who,at,g,n,now);let got=0
      const left=meet(S.wishes.all(g,who,now),o=>o.cents>=cents,n,(o,k)=>{got+=sold(who,at,g,o,k,now)})
      if(left)S.add.run(who,at,'sell',g,left,n,cents,now,now+R.lasts)
      return {did:'pakkumine',g,n,left,cents:got,at}
    },
    // A wish: its money is put aside; offers as cheap are met at once, at their own price.
    wish(who,{g,n,cents,at=mine},now){
      if(!isGood(g)||!whole(n))throw stop('?')
      if(!M.priceOk(g,cents))throw stop('Hind on '+M.say(M.lowest(g))+' kuni '+M.say(M.highest(g)))
      if(at!==mine&&!M.takes(at,g))throw stop('?')
      const room=roomAt(who,at,g,now);if(room<n)throw stop(room?'Mahub veel '+M.count(g,room):'Rohkem ei mahu')
      many(who);const rows=S.offers.all(g,who,now).filter(o=>o.cents<=cents);let now_=0,left=n
      for(const o of rows){const k=Math.min(left,o.qty);now_+=k*o.cents;left-=k;if(!left)break}
      charge(who,at,now_+left*cents,now,n-left);meet(rows,()=>true,n-left,(o,k)=>bought(who,at,g,o,k,now))
      if(left)S.add.run(who,at,'buy',g,left,n,cents,now,now+R.lasts)
      return {did:'soov',g,n,left,cents:now_,at}
    },
    cancel(who,{n},now){const o=Number.isSafeInteger(n)&&S.order.get(n,who);if(!o)throw stop('Seda enam ei ole');undo(o,now);return {did:'tagasi',g:o.g,n:o.qty,side:o.side}},
    // One's own goods into one's own firm, or a firm's heap into another of them.
    carry(who,{g,n,at,from=mine},now){
      if(!isGood(g)||!whole(n)||!M.takes(at,g))throw stop('?')
      const room=roomAt(who,at,g,now);if(room<n)throw stop(room?'Mahub veel '+M.count(g,room):'Rohkem ei mahu')
      takeGoods(who,from,g,n,now);deliver(who,at,g,n,now);return {did:'viidud',g,n,at}
    },
    // Lapitalu's vegetables, out of the farm's own count (farm-trade.mjs), by what they are worth there.
    bring(who,{k,n},now){
      if(!M.garden.includes(k)||!whole(n,99))throw stop('?')
      const cents=Math.round(produce[k].base*100)*n;if(roomFor(who,'aed')<cents)throw stop('Rohkem ei mahu')
      if(!takeProduce(db,who,k,n,now))throw stop('Sul pole nii palju talukaupa')
      return {did:'toodud',g:'aed',n:worthIn(who,'aed',cents),took:{k,n}}
    },
    keep(who,{g,on}){if(g!=='kala'&&g!=='osa')throw stop('?');(on===true?S.keep:S.unkeep).run(who,g);return {did:'hoia',g,on:on===true}}
  }
  const many=who=>{if(S.of.all(who).length>=R.orders)throw stop('Korraga saab olla '+R.orders+' pakkumist ja soovi')}
  const roomFor=(who,g)=>(M.ownMost(g)-have(who,g).n)*goods[g].quick
  // Goods by what they would have paid at once; the odd cents wait for the next ones. Whole units.
  function worthIn(who,g,cents){
    const q=have(who,g),all=q.part+cents,n=Math.floor(all/goods[g].quick);S.put.run(who,g,q.n+n,all-n*goods[g].quick);sum('born:'+g,n);return n
  }
  firms?.onClose?.((who,id,b)=>{for(const g of goodKeys)if(M.takes(id,g))give(who,g,Math.floor(M.stockOf(b,g)))})

  return {
    // One act of the page. {ok, did…, state (the purse, when it changed), others: [whom it touched]} or {error}.
    act(who,k,o,key,now){
      if(!who||!keyOk(key))return {error:wait}
      if(S.done.get(who,key))return {again:true}
      if(!Object.hasOwn(acts,k)||!o||typeof o!=='object')return {error:'?'}
      others.clear()
      try{
        return money.batch(()=>{
          const before=money.state(who,now);if(!before)throw stop(wait)
          const out=acts[k](who,o,now);S.mark.run(who,key,now);pay(who,now)
          const touched=[...others].map(w=>({who:w,state:pay(w,now).state})),after=money.state(who,now)
          return {ok:true,...out,state:after,others:touched}
        })
      }catch(e){if(e.said)return {error:e.said};throw e}
    },
    keeps:(who,g)=>!!who&&S.keeps.all(who).some(q=>q.g===g),
    // A catch or a part kept instead of its pay of so many euros, under the caps of that pay (reason): how many units it made (0: it goes to the
    // next one), or null when it is not kept: then it is paid as before.
    take(who,g,euros,now,reason,key=''){
      if(!who||!Number.isSafeInteger(euros)||euros<=0||!this.keeps(who,g))return null
      if(key&&S.done.get(who,key))return 0
      if(roomFor(who,g)<euros*100||money.room(who,euros,now,reason)<euros)return null
      return money.batch(()=>{if(!money.allow(who,euros,now,reason))return null;if(key)S.mark.run(who,key,now);return worthIn(who,g,euros*100)})
    },
    view(who,now){
      const h=Object.fromEntries(S.have.all(who).map(q=>[q.g,q.n])),at={}
      for(const id of Object.keys(places)){
        const b=firms?.[id]?.has(who)&&firms[id].view(who,now);if(!b)continue
        const heap=places[id].gives;at[id]={name:b.name,till:b.till,...heap?{heap:Object.fromEntries(Object.entries(heap).map(([g,k])=>[g,Math.floor(b.store[k])]))}:{stock:{...b.ladu}}}
      }
      const row=o=>[o.cents,o.qty]
      return {farm:produceOf(db,who),goods:Object.fromEntries(goodKeys.map(g=>[g,{v:pushOf(g,now),have:h[g]||0,offers:S.offers.all(g,who,now).map(row),wishes:S.wishes.all(g,who,now).map(row)}])),
        orders:S.of.all(who).map(({n,place,side,g,qty,was,cents,until})=>({n,at:place,side,g,qty,was,cents,until})),keep:S.keeps.all(who).map(q=>q.g),box:boxOf(who),at,
        notes:S.notes.all(who).map(q=>({n:q.n,at:q.at,seen:!!q.seen,...JSON.parse(q.data)}))}
    },
    // For the page of somebody who comes: what it keeps, and how many news wait.
    brief:who=>({keep:S.keeps.all(who).map(q=>q.g),fresh:S.fresh.get(who).n}),
    seen(who,n){if(Number.isSafeInteger(n))S.seen.run(who,n)},
    // Orders whose time is over give back what they hold; boxes are paid. [{who, state}]
    tick(now){
      const late=S.late.all(now),due=S.due.all();if(!late.length&&!due.length)return []
      return money.batch(()=>{
        const all=new Map(due.map(q=>[q.who,null]))
        for(const o of late){undo(o,now);tell(o.who,now,{did:'aeg',side:o.side,g:o.g,n:o.qty,at:o.place});all.set(o.who,true)}
        const out=[];for(const [who,told] of all){const {state}=pay(who,now);if(state||told)out.push({who,state})}
        return out
      })
    },
    // B2227: what is aside, by what the city pays: the box, the money of wishes, the goods in the store and in offers; whole euros.
    worth(who,now){
      const b=boxOf(who),by=Object.fromEntries(S.have.all(who).map(q=>[q.g,q.n]));let cents=b.city+b.sold+b.back
      for(const o of S.of.all(who))if(o.side==='buy')cents+=o.qty*o.cents;else by[o.g]=(by[o.g]||0)+o.qty
      for(const g in by)if(isGood(g))cents+=M.withCity(g,pushOf(g,now),by[g],false).cents
      return Math.floor(cents/100)
    },
    prune(now){S.oldDone.run(now-3*DAY)},
    // Tests and the makers: what came and went for good, and everything that is there.
    sums:()=>Object.fromEntries(S.sums.all().map(q=>[q.k,q.n])),used(who,g,n){money.batch(()=>{takeGoods(who,mine,g,n,0);sum('used:'+g,n)})},give(who,g,n){money.batch(()=>{give(who,g,n);sum('born:'+g,n)})},
    all:()=>({orders:db.prepare('SELECT * FROM kaup_order').all(),have:db.prepare('SELECT * FROM kaup_have').all(),box:db.prepare('SELECT * FROM kaup_box').all()}),
    push:(g,v,now)=>S.putPush.run(g,v,now)
  }
}
