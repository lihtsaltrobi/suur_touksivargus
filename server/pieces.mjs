// B2075: the furniture a player has bought (prices: public/plugins/home/prices.js), a row for each piece in the graffiti database file
// beside the purse: whose it is, what was paid and the home it stands in (place; null: in the store room). A layout
// (estate.mjs, apartment.mjs) says only where in the room; before one is kept, claim() ties a piece of the player's to the home for
// every paid thing in it, or refuses, and after it release() lets go of those that are no longer there. So one piece never stands in
// two homes, and nothing done with layouts (undo, two pages, a message twice, an older release) makes a piece or money.
// A release from before does not know the table and leaves it as it is.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {priceOf,saleOf,mostPieces} from '../public/plugins/home/price-rules.js'

export const validBuy=k=>typeof k==='string'&&/^[\w-]{8,40}$/.test(k)
export function piecesStore(path=':memory:',money){
  const shared=!!money?.db&&money.path===path,db=shared?money.db:new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'pieces',[`
    CREATE TABLE pieces(id INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, item TEXT NOT NULL, paid INTEGER NOT NULL, card INTEGER NOT NULL, at INTEGER NOT NULL, place TEXT, key TEXT NOT NULL, UNIQUE(who,key));
    CREATE INDEX pieces_who ON pieces(who);CREATE INDEX pieces_place ON pieces(place);
    CREATE TABLE pieces_sold(who TEXT NOT NULL, key TEXT NOT NULL, item TEXT NOT NULL, paid INTEGER NOT NULL, got INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,key))`])
  const free=db.prepare('SELECT id,item,paid,at FROM pieces WHERE who=? AND place IS NULL ORDER BY id'),count=db.prepare('SELECT count(*) n FROM pieces WHERE who=?')
  const byKey=db.prepare('SELECT id,item FROM pieces WHERE who=? AND key=?'),soldKey=db.prepare('SELECT 1 n FROM pieces_sold WHERE who=? AND key=?')
  const add=db.prepare('INSERT INTO pieces(who,item,paid,card,at,place,key) VALUES (?,?,?,?,?,NULL,?)'),drop=db.prepare('DELETE FROM pieces WHERE id=? AND who=? AND place IS NULL')
  const one=db.prepare('SELECT id,item,paid,card,at,place,key FROM pieces WHERE id=? AND who=?'),logSold=db.prepare('INSERT OR REPLACE INTO pieces_sold(who,key,item,paid,got,at) VALUES (?,?,?,?,?,?)')
  const at=db.prepare('SELECT item,count(*) n FROM pieces WHERE place=? GROUP BY item'),spare=db.prepare('SELECT id FROM pieces WHERE who=? AND item=? AND place IS NULL ORDER BY id LIMIT ?')
  const here=db.prepare('SELECT id FROM pieces WHERE place=? AND item=? ORDER BY who=? DESC, id DESC LIMIT ?'),move=db.prepare('UPDATE pieces SET place=? WHERE id=?'),empty=db.prepare('UPDATE pieces SET place=NULL WHERE place=?')
  const bought=db.prepare('SELECT id FROM pieces WHERE who=? AND substr(key,1,?)=? ORDER BY id')
  const costAt=db.prepare('SELECT sum(paid) n FROM pieces WHERE who=? AND place=?'),leaveAt=db.prepare('DELETE FROM pieces WHERE who=? AND place=?')
  const all=db.prepare('SELECT id,item,paid,at,place FROM pieces WHERE who=? ORDER BY id')
  const tx=fn=>{if(db.isTransaction)return fn();db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
  const placed=place=>Object.fromEntries(at.all(place).map(r=>[r.item,r.n]))
  return {
    db,path,tx,close:()=>{if(!shared)db.close()},
    count:who=>count.get(who).n,
    // B2076: many at once, for what each costs in the list: all of them or none. items: {t: n}; place: the home they stand in at once.
    // Called with the money already taken, inside one transaction with it (buyMany here, the purchase of a home in estate.mjs).
    // free (B2074): what came with a house is the player's, but was not paid for: back in the shop it is worth nothing.
    grant(who,items,key,now,card,place=null,free=false){
      const ids=[];let i=0
      for(const [t,n] of Object.entries(items))for(let k=0;k<n;k++){const id=Number(add.run(who,t,free?0:priceOf(t),card?1:0,now,key+':'+i++).lastInsertRowid);if(place)move.run(place,id);ids.push(id)}
      return ids
    },
    buyMany(who,items,key,price,now,card=false){
      if(!who||!validBuy(key))return {error:'Oota, ühendus alles käib'}
      const kinds=items&&typeof items==='object'&&!Array.isArray(items)?Object.entries(items):[]
      if(!kinds.length||kinds.length>300||kinds.some(([t,n])=>!priceOf(t)||!Number.isSafeInteger(n)||n<1||n>mostPieces))return {error:'Seda ei müüda'}
      if(byKey.get(who,key+':0'))return {ids:bought.all(who,key.length+1,key+':').map(r=>r.id),money:null}
      if(soldKey.get(who,key+':0'))return {error:'See ost on juba tagasi võetud'}
      const sum=kinds.reduce((s,[t,n])=>s+priceOf(t)*n,0),n=kinds.reduce((s,[,n])=>s+n,0),had=count.get(who).n
      if(price!==sum)return {error:'Hind on muutunud · nüüd '+sum+' €'}
      if(had+n>mostPieces)return {error:'Sul on juba '+had+' ostetud eset ja mahub '+mostPieces+' · müü enne mõni'}
      const st=this.pay(who,sum,now,card,()=>this.grant(who,Object.fromEntries(kinds),key,now,card))
      return st.error?st:{ids:st.done,money:st.money}
    },
    // Takes the money and does the rest in one transaction. When the purse has a file of its own (tests), a failure gives the money back.
    pay(who,sum,now,card,rest,why='furniture-buy'){
      const place=card?'bank':'cash';let taken=false
      try{
        return tx(()=>{
          const st=sum?money.adjust(who,-sum,now,place,'card',why):money.state(who,now)
          if(!st)return {error:(card?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja '+sum+' €'}
          taken=true;return {done:rest(),money:st}
        })
      }catch(e){if(taken&&sum&&!shared)money.adjust(who,sum,now,place,'card',why);throw e}
    },
    // Gives many back from the store room at once, all or none: a whole style undone.
    sellMany(who,ids,least,now){
      const list=Array.isArray(ids)&&ids.length&&ids.length<=mostPieces?[...new Set(ids)].map(id=>Number.isSafeInteger(id)?one.get(id,who):null):[null]
      if(list.includes(undefined)||list.includes(null))return {error:'Kõiki neid esemeid sul ei ole'}
      if(list.some(r=>r.place!==null))return {error:'Mõni ese on veel toas · võta enne ära'}
      const worth=list.map(r=>Math.min(r.paid,saleOf(r.paid,r.at,now))),got=worth.reduce((a,b)=>a+b,0)
      if(!(least<=got))return {error:'Tagasi saad nüüd '+got+' €',now:got}
      return tx(()=>{
        list.forEach((r,i)=>{if(!drop.run(r.id,who).changes)throw Error('a piece is gone');logSold.run(who,r.key,r.item,r.paid,worth[i],now)})
        const bank=list.reduce((s,r,i)=>s+(r.card?worth[i]:0),0),cash=got-bank
        if(bank&&!money.adjust(who,bank,now,'bank','card','furniture-sell'))money.adjust(who,bank,now,'cash','bourse','furniture-sell')
        if(cash)money.adjust(who,cash,now,'cash','bourse','furniture-sell')
        return {ids:list.map(r=>r.id),got,money:money.state(who,now)}
      })
    },
    // B2227: what the shop would give back for all of it now, wherever it stands.
    worth:(who,now)=>all.all(who).reduce((n,r)=>n+Math.min(r.paid,saleOf(r.paid,r.at,now)),0),
    free:who=>free.all(who),
    all:who=>all.all(who),
    placed,
    // key: the page's own mark of this purchase, so a message that comes twice buys once. price: what the player saw.
    // Returns {error} or {id, item, money: the purse's state, null when it was bought before}.
    buy(who,item,key,price,now,card=false){
      if(!who||!validBuy(key))return {error:'Oota, ühendus alles käib'}
      const was=byKey.get(who,key);if(was)return {id:was.id,item:was.item,money:null}
      if(soldKey.get(who,key))return {error:'See ost on juba tagasi võetud'}
      const cost=priceOf(item)
      if(!cost)return {error:'Seda ei müüda'}
      if(price!==cost)return {error:'Hind on muutunud · nüüd '+cost+' €'}
      if(count.get(who).n>=mostPieces)return {error:'Sul on juba '+mostPieces+' ostetud eset · müü enne mõni'}
      // The money first: whatever breaks after it, no piece is made for nothing.
      const st=money.adjust(who,-cost,now,card?'bank':'cash','card','furniture-buy')
      if(!st)return {error:(card?'Kontol ei jätku raha':'Raha ei jätku')+' · vaja '+cost+' €'}
      try{return {id:Number(add.run(who,item,cost,card?1:0,now,key).lastInsertRowid),item,money:st}}
      catch(e){
        money.adjust(who,cost,now,card?'bank':'cash','card','furniture-buy')
        const twin=byKey.get(who,key);if(twin)return {id:twin.id,item:twin.item,money:null} // two servers during a deploy
        throw e
      }
    },
    // Only from the store room. least: what the player was shown; less than that is not sold. The money goes where it came from.
    sell(who,id,least,now){
      const r=Number.isSafeInteger(id)?one.get(id,who):null
      if(!r)return {error:'Seda eset sul ei ole'}
      if(r.place!==null)return {error:'See on veel toas · võta enne ära'}
      const got=Math.min(r.paid,saleOf(r.paid,r.at,now))
      if(!(least<=got))return {error:'Tagasi saad nüüd '+got+' €',now:got}
      // The piece goes first: whatever breaks after it, no money is made.
      if(!tx(()=>{if(!drop.run(id,who).changes)return false;logSold.run(who,r.key,r.item,r.paid,got,now);return true}))return {error:'Seda eset sul ei ole'}
      const st=got?r.card&&money.adjust(who,got,now,'bank','card','furniture-sell')||money.adjust(who,got,now,'cash','bourse','furniture-sell'):money.state(who,now)
      return {id,item:r.item,got,money:st}
    },
    // Ties pieces of who's to the home until it has want {t: n} of each; what others put there (one flat key, two players) counts.
    // Returns the keys of what is missing, and then nothing has changed; [] when all is well.
    claim(who,place,want){
      return tx(()=>{
        const have=placed(place),take=[],lack=[]
        for(const [t,n] of Object.entries(want)){
          const need=n-(have[t]||0);if(need<=0)continue
          const rows=who?spare.all(who,t,need):[]
          if(rows.length<need)lack.push(t);else take.push(...rows)
        }
        if(!lack.length)for(const r of take)move.run(place,r.id)
        return lack
      })
    },
    // Back to their owners' store rooms: what is over want, first who's own and the newest.
    release(who,place,want={}){
      return tx(()=>{
        let n=0
        for(const [t,k] of Object.entries(placed(place)))for(const r of here.all(place,t,who||'',Math.max(0,k-(want[t]||0)))){move.run(null,r.id);n++}
        return n
      })
    },
    clear:place=>empty.run(place).changes, // a home that is no longer the player's: its furniture waits in the store room (B2089)
    // B2089: what who's furniture in a home cost, and the same furniture gone with the home that is sold.
    costAt:(who,place)=>costAt.get(who,place).n||0,
    leaveAt:(who,place)=>{const n=costAt.get(who,place).n||0;leaveAt.run(who,place);return n}
  }
}
// The names of the places.
export const placeOf=(who,id)=>'e:'+who+':'+id,flatPlace=owner=>'f:'+owner,builtPlace=who=>'o:'+who
