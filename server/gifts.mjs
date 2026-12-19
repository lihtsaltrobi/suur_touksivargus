// B1483: Christmas gifts between phone identities (server/messages.mjs ids). A gift row waits for its receiver
// and is removed when it is opened, so a parcel opens once however many devices the receiver has. The sender's
// money is a client matter: the client pays only when send() has stored the gift.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {validGift,perDay,waiting,keepDays} from '../public/gift-rules.js'
import {validId,dayMs} from './messages.mjs'

export function giftStore(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'gifts',[`
    CREATE TABLE IF NOT EXISTS gifts(n INTEGER PRIMARY KEY AUTOINCREMENT, sender TEXT, sender_name TEXT, receiver TEXT, item TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS gifts_sent(sender TEXT, at INTEGER);
    CREATE INDEX IF NOT EXISTS gifts_receiver ON gifts(receiver,n);
    CREATE INDEX IF NOT EXISTS gifts_sent_sender ON gifts_sent(sender,at)`]) // B1621: step 1 is the schema from before the ledger
  const q={
    put:db.prepare('INSERT INTO gifts(sender,sender_name,receiver,item,at) VALUES (?,?,?,?,?)'),
    sent:db.prepare('INSERT INTO gifts_sent(sender,at) VALUES (?,?)'),
    today:db.prepare('SELECT COUNT(*) AS n FROM gifts_sent WHERE sender=? AND at>?'),
    waiting:db.prepare('SELECT COUNT(*) AS n FROM gifts WHERE receiver=?'),
    pending:db.prepare('SELECT n,sender_name AS "from",item,at FROM gifts WHERE receiver=? AND at>? ORDER BY n'),
    open:db.prepare('DELETE FROM gifts WHERE n=? AND receiver=? RETURNING n,sender_name AS "from",item'),
    old:db.prepare('DELETE FROM gifts WHERE at<=?'),
    oldSent:db.prepare('DELETE FROM gifts_sent WHERE at<=?')
  }
  const cutoff=now=>now-keepDays*dayMs
  // Stores a gift; {gift} on success or {error} with the reason for the sender. from: {id,name}.
  function send(from,to,item,now){
    if(!validId(from?.id)||!validId(to)||!validGift(item))return {error:'Seda kingi ei saa saata'}
    if(from.id===to)return {error:'Endale kingi ei saada'}
    if(q.today.get(from.id,now-dayMs).n>=perDay)return {error:'Täna oled juba '+perDay+' kingi saatnud'}
    if(q.waiting.get(to).n>=waiting)return {error:'Saajal on juba palju pakke ootel'}
    db.exec('BEGIN')
    try{
      const n=Number(q.put.run(from.id,from.name||'',to,item,now).lastInsertRowid);q.sent.run(from.id,now)
      db.exec('COMMIT')
      return {gift:{n,from:from.name||'',item,at:now}}
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  return {
    send,
    pending:(to,now)=>validId(to)?q.pending.all(to,cutoff(now)).map(r=>({...r})):[],
    // The gift if it was still waiting for this receiver; null when it is gone (opened elsewhere).
    open:(to,n)=>{if(!validId(to)||!Number.isSafeInteger(n))return null;const r=q.open.get(n,to);return r?{...r}:null},
    prune(now){q.old.run(cutoff(now));q.oldSent.run(now-dayMs)},
    close:()=>db.close()
  }
}
