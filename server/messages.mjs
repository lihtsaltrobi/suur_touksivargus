// B983: phone messages kept on the server. A conversation belongs to two identities, not sockets.
// Names are not authenticated, so an identity is a server-issued secret token: the client keeps it
// in localStorage and shows it on later joins. Only its hash is stored, under a key such as
// 'token:<sha256>' so a later account (B917, 'firebase:<uid>') can name the same identity.
// Each side has its own copy of a message: deleting yours leaves theirs, and a query by owner
// can never return another identity's rows.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {randomBytes,createHash} from 'node:crypto'
import {messageText,threadLength} from '../public/phone.js'
import {playerName} from './state.mjs'

export const keepDays=30,maxContacts=60,dayMs=86400000 // real days, not the game clock's
export const validToken=s=>typeof s==='string'&&/^[\w-]{32}$/.test(s)
const tokenKey=t=>'token:'+createHash('sha256').update(t).digest('base64url')
export const validId=s=>typeof s==='string'&&/^[\w-]{12}$/.test(s)

export function messageStore(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000;PRAGMA secure_delete=ON')
  migrate(db,'messages',[`
    CREATE TABLE IF NOT EXISTS phone_ids(id TEXT PRIMARY KEY, key TEXT UNIQUE, name TEXT, seen INTEGER);
    CREATE TABLE IF NOT EXISTS phone_links(owner TEXT, peer TEXT, at INTEGER, PRIMARY KEY(owner,peer));
    CREATE TABLE IF NOT EXISTS phone_msgs(n INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT, peer TEXT,
      me INTEGER, text TEXT, at INTEGER, unread INTEGER);
    CREATE INDEX IF NOT EXISTS phone_msgs_owner ON phone_msgs(owner,peer,n)`]) // B1621: step 1 is the schema from before the ledger
  const q={
    byKey:db.prepare('SELECT id,name FROM phone_ids WHERE key=?'),
    byId:db.prepare('SELECT id,name FROM phone_ids WHERE id=?'),
    add:db.prepare('INSERT INTO phone_ids(id,key,name,seen) VALUES (?,?,?,?)'),
    seen:db.prepare('UPDATE phone_ids SET seen=?,name=? WHERE id=?'),
    linked:db.prepare('SELECT 1 FROM phone_links WHERE owner=? AND peer=? AND at>?'),
    link:db.prepare('INSERT INTO phone_links(owner,peer,at) VALUES (?,?,?) ON CONFLICT DO UPDATE SET at=excluded.at'),
    put:db.prepare('INSERT INTO phone_msgs(owner,peer,me,text,at,unread) VALUES (?,?,?,?,?,?)'),
    trim:db.prepare(`DELETE FROM phone_msgs WHERE owner=? AND peer=? AND n NOT IN
      (SELECT n FROM phone_msgs WHERE owner=? AND peer=? ORDER BY n DESC LIMIT ${threadLength})`),
    links:db.prepare(`SELECT l.peer,i.name FROM phone_links l JOIN phone_ids i ON i.id=l.peer
      WHERE l.owner=? AND l.at>? ORDER BY l.at DESC LIMIT ${maxContacts}`),
    thread:db.prepare('SELECT n AS id,me,text,at,unread FROM phone_msgs WHERE owner=? AND peer=? AND at>? ORDER BY n'),
    remove:db.prepare('DELETE FROM phone_msgs WHERE n=? AND owner=?'),
    read:db.prepare('UPDATE phone_msgs SET unread=0 WHERE owner=? AND peer=? AND unread=1'),
    oldMsgs:db.prepare('DELETE FROM phone_msgs WHERE at<=?'),
    oldLinks:db.prepare('DELETE FROM phone_links WHERE at<=?'),
    // An identity that has talked to nobody for 30 days has nothing left to protect.
    oldIds:db.prepare('DELETE FROM phone_ids WHERE seen<=? AND id NOT IN (SELECT owner FROM phone_links) AND id NOT IN (SELECT peer FROM phone_links)')
  }
  const cutoff=now=>now-keepDays*dayMs
  // Returns {id,name}, plus token when a new identity was made (send it to this client only).
  // A wrong, missing or other-name token never opens an existing identity. may() (B1377) is asked
  // before a new one is stored; false writes nothing and returns {refused:true}.
  function identify(token,name,now,may=()=>true){
    name=playerName(name)
    if(!name)return null
    const known=validToken(token)&&q.byKey.get(tokenKey(token))
    if(known&&known.name.toLowerCase()===name.toLowerCase()){q.seen.run(now,name,known.id);return {id:known.id,name}}
    if(!may(now))return {refused:true}
    const fresh=randomBytes(24).toString('base64url'),id=randomBytes(9).toString('base64url')
    q.add.run(id,tokenKey(fresh),name,now)
    return {id,name,token:fresh}
  }
  // B2008: an identity that a player already holds (server/identity.mjs held), without its token; null when it is gone.
  function known(id,name,now){
    name=playerName(name)
    const o=name&&q.byId.get(id)
    if(!o||o.name.toLowerCase()!==name.toLowerCase())return null
    q.seen.run(now,name,id);return {id,name}
  }
  const owner=token=>validToken(token)&&q.byKey.get(tokenKey(token))||null
  // Anyone online can be messaged; an offline identity only by someone it has talked with.
  function send(from,to,text,now,online){
    text=messageText(text)
    if(!text||!validId(from)||!validId(to)||from===to)return null
    const a=q.byId.get(from),b=q.byId.get(to)
    if(!a||!b||!online&&!q.linked.get(from,to,cutoff(now)))return null
    db.exec('BEGIN')
    try{
      const mine=q.put.run(from,to,1,text,now,0).lastInsertRowid,theirs=q.put.run(to,from,0,text,now,1).lastInsertRowid
      q.link.run(from,to,now);q.link.run(to,from,now)
      q.trim.run(from,to,from,to);q.trim.run(to,from,to,from)
      db.exec('COMMIT')
      return {mine:{id:Number(mine),with:to,name:b.name,me:true,text,at:now},theirs:{id:Number(theirs),with:from,name:a.name,text,at:now}}
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  // This identity's contacts, newest first, each with its own copies of the messages.
  function history(owner,now){
    if(!validId(owner))return []
    return q.links.all(owner,cutoff(now)).map(({peer,name})=>{
      const items=q.thread.all(owner,peer,cutoff(now)).map(m=>({id:m.id,me:m.me===1,text:m.text,at:m.at,unread:m.unread===1}))
      return {with:peer,name,unread:items.filter(m=>m.unread).length,items:items.map(({unread,...m})=>m)}
    })
  }
  return {
    identify,known,owner,send,history,
    name:id=>q.byId.get(id)?.name,
    remove:(owner,n)=>Number.isSafeInteger(n)&&q.remove.run(n,owner).changes>0,
    read:(owner,peer)=>q.read.run(owner,peer).changes,
    prune(now){q.oldMsgs.run(cutoff(now));q.oldLinks.run(cutoff(now));q.oldIds.run(cutoff(now))},
    close:()=>db.close()
  }
}
