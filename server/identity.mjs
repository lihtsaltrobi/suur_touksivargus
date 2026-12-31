// B1368: who a player is, for votes, plots, events, likes and the Prangli house. Names are not
// authenticated, so the server issues a random secret token once per browser; the client keeps it in
// localStorage (one for all names, so a rename stays the same player) and shows it on every connection.
// Only its hash is stored (as the phone's, B983), so nobody can open an identity without its token,
// and a connection keeps the first identity it proves. A cleared storage or another browser is
// another identity. Shares the graffiti database file.
// B2008: one identity on several devices (server/link.mjs). Each device has a token of its own: player_devices holds its
// hash, and player_ids.key stays the first one, as a release from before reads it. A removed device's row stays, marked
// gone, so that its browser is told so and does not begin as a new player with the old one's copies.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {randomBytes,createHash} from 'node:crypto'
import {deviceOf} from '../public/link-rules.js'

export const validToken=s=>typeof s==='string'&&/^[\w-]{32}$/.test(s)
export const validUid=s=>typeof s==='string'&&/^[\w-]{12}$/.test(s)
const hash=t=>createHash('sha256').update(t).digest('base64url')
// The key the boards store for an identity; the public id (by) is safe to show, only the token proves it.
export const whoOf=p=>validUid(p?.uid)?'id:'+p.uid:''
export const byOf=who=>typeof who==='string'&&who.startsWith('id:')?who.slice(3):undefined
// SQL for rows still keyed by a lower-cased name (before B1368); the first identity that acts under
// that name adopts them, as that name's owner was anyone typing it until now. Only legacy rows match,
// so a name such as 'id:x' can never reach an identity's rows.
export const legacy="who NOT LIKE 'id:%'"

export const mostDevices=10
export function identities(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'identity',[`
    CREATE TABLE IF NOT EXISTS player_ids(id TEXT PRIMARY KEY, key TEXT UNIQUE, seen INTEGER)`, // B1621: step 1 is the schema from before the ledger
    // B2008: n is the device's name for the list and the server's memory, never a secret; last: the device that played last.
    // player_held: what else a browser proves with a secret of its own (the flat's key, the phone number's token).
    `CREATE TABLE player_devices(key TEXT PRIMARY KEY, id TEXT NOT NULL, n TEXT UNIQUE NOT NULL, name TEXT NOT NULL, made INTEGER, seen INTEGER, gone INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX player_devices_id ON player_devices(id);
    CREATE TABLE player_held(id TEXT NOT NULL, kind TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(id,kind));
    ALTER TABLE player_ids ADD COLUMN last TEXT`])
  const byKey=db.prepare('SELECT id FROM player_ids WHERE key=?')
  const seen=db.prepare('UPDATE player_ids SET seen=? WHERE id=?')
  const seenAt=db.prepare('SELECT seen FROM player_ids WHERE id=?') // B2227
  const add=db.prepare('INSERT INTO player_ids(id,key,seen) VALUES (?,?,?)')
  const q={
    device:db.prepare('SELECT id,n,name,gone FROM player_devices WHERE key=?'),
    add:db.prepare('INSERT INTO player_devices(key,id,n,name,made,seen) VALUES (?,?,?,?,?,?)'),
    list:db.prepare('SELECT n,name,made,seen FROM player_devices WHERE id=? AND gone=0 ORDER BY made,rowid'),
    seen:db.prepare('UPDATE player_devices SET seen=? WHERE n=?'),
    named:db.prepare('UPDATE player_devices SET name=? WHERE n=?'),
    gone:db.prepare('UPDATE player_devices SET gone=1 WHERE id=? AND n=?'),
    unkey:db.prepare('UPDATE player_ids SET key=NULL WHERE id=? AND key=(SELECT key FROM player_devices WHERE n=?)'),
    last:db.prepare('SELECT last FROM player_ids WHERE id=?'),setLast:db.prepare('UPDATE player_ids SET last=? WHERE id=?'),
    held:db.prepare('SELECT value FROM player_held WHERE id=? AND kind=?'),
    hold:db.prepare('INSERT INTO player_held(id,kind,value) VALUES (?,?,?) ON CONFLICT(id,kind) DO UPDATE SET value=excluded.value')
  }
  const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
  const put=(key,id,name,now)=>{const n=randomBytes(6).toString('base64url');q.add.run(key,id,n,deviceOf(name),now,now);return n}
  // The device a token belongs to, {id,n,name,gone}, or null. A token from before B2008 gets its row here.
  function device(token,now=Date.now(),name){
    if(!validToken(token))return null
    const key=hash(token),d=q.device.get(key)
    if(d)return d
    const old=byKey.get(key)
    if(!old)return null
    put(key,old.id,name,now)
    return q.device.get(key)
  }
  const list=id=>q.list.all(id)
  return {
    // Returns {id}, plus token when a new identity was made (send it to this client only), or {gone:true} for a device
    // that was removed from its player. name: what kind of device it says it is (link-rules.js).
    claim(token,now,name){
      const known=device(token,now,name)
      if(known?.gone)return {gone:true}
      if(known){
        seen.run(now,known.id);q.seen.run(now,known.n)
        if(name&&deviceOf(name)!==known.name)q.named.run(deviceOf(name),known.n)
        return {id:known.id}
      }
      const fresh=randomBytes(24).toString('base64url'),id=randomBytes(9).toString('base64url')
      tx(()=>{add.run(id,hash(fresh),now);put(hash(fresh),id,name,now)})
      return {id,token:fresh}
    },
    device,
    seenAt:id=>seenAt.get(id)?.seen||0, // when the player last came
    devices:list,
    seen:(n,now)=>{q.seen.run(now,n)},
    // A token of its own for one more device of the identity: {token,n}, or {error:'many'}.
    link(id,name,now){
      return tx(()=>{
        if(list(id).length>=mostDevices)return {error:'many'}
        const token=randomBytes(24).toString('base64url')
        return {token,n:put(hash(token),id,name,now)}
      })
    },
    // Removes a device: its token opens nothing any more. The last one stays, or nobody could reach the player.
    drop(id,n){
      return tx(()=>{
        const all=list(id)
        if(!all.some(d=>d.n===n))return {error:'none'}
        if(all.length<2)return {error:'last'}
        q.unkey.run(id,n);q.gone.run(id,n)
        return {ok:true}
      })
    },
    last:id=>q.last.get(id)?.last||null,
    setLast:(id,n)=>{q.setLast.run(n,id)},
    held:(id,kind)=>q.held.get(id,kind)?.value||null,
    hold:(id,kind,value)=>{q.hold.run(id,kind,value)},
    close:()=>db.close()
  }
}
