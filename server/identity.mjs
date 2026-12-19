// B1368: who a player is, for votes, plots, events, likes and the Prangli house. Names are not
// authenticated, so the server issues a random secret token once per browser; the client keeps it in
// localStorage (one for all names, so a rename stays the same player) and shows it on every connection.
// Only its hash is stored (as the phone's, B983), so nobody can open an identity without its token,
// and a connection keeps the first identity it proves. A cleared storage or another browser is
// another identity: without accounts that is the limit. Shares the graffiti database file.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {randomBytes,createHash} from 'node:crypto'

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

export function identities(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'identity',[`
    CREATE TABLE IF NOT EXISTS player_ids(id TEXT PRIMARY KEY, key TEXT UNIQUE, seen INTEGER)`]) // B1621: step 1 is the schema from before the ledger
  const byKey=db.prepare('SELECT id FROM player_ids WHERE key=?')
  const seen=db.prepare('UPDATE player_ids SET seen=? WHERE id=?')
  const add=db.prepare('INSERT INTO player_ids(id,key,seen) VALUES (?,?,?)')
  return {
    // Returns {id}, plus token when a new identity was made (send it to this client only).
    claim(token,now){
      const known=validToken(token)&&byKey.get(hash(token))
      if(known){seen.run(now,known.id);return {id:known.id}}
      const fresh=randomBytes(24).toString('base64url'),id=randomBytes(9).toString('base64url')
      add.run(id,hash(fresh),now)
      return {id,token:fresh}
    },
    close:()=>db.close()
  }
}
