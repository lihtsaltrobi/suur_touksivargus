// B1622 (B917b, docs/architecture-review.md step 3): each player identity's (B1368) progress: missions, jobs,
// collections, stats, the pet, the gym, records and the like, which lived in one browser's localStorage under the
// player's name. Kept by identity, never by name, so two players called Mari keep their own and a new tab finds it.
// Only the keys in public/progress-rules.js are taken, each value cleaned by its rule there and at most keyCap
// characters of JSON, an identity's together at most totalCap. The values are what the browser says (the server
// checks their shape and size, not how they were earned).
// progress_ids marks an identity whose browser progress has moved here (migrated): a browser uploads what it kept
// only once, and once moved the server's copy wins. A row not touched in keepDays is forgotten.
// Shares the graffiti database file, so the volume keeps it across deploys and the nightly backup takes it along.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {validUid} from './identity.mjs'
import {cleanText,totalCap} from '../public/progress-rules.js'

export const keepDays=365
const hour=3600000

export function progressStore(path=':memory:',{days=keepDays,most=totalCap}={}){
  const keep=days*864e5
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'progress',[`
    CREATE TABLE IF NOT EXISTS progress(who TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, updated INTEGER NOT NULL,
      PRIMARY KEY(who,key));
    CREATE TABLE IF NOT EXISTS progress_ids(who TEXT PRIMARY KEY, migrated INTEGER, updated INTEGER NOT NULL)`])
  const rows=db.prepare('SELECT key,value FROM progress WHERE who=?')
  const sizes=db.prepare('SELECT key,length(value) AS n FROM progress WHERE who=?')
  const idRow=db.prepare('SELECT migrated,updated FROM progress_ids WHERE who=?')
  const put=db.prepare(`INSERT INTO progress(who,key,value,updated) VALUES (?,?,?,?)
    ON CONFLICT(who,key) DO UPDATE SET value=excluded.value,updated=excluded.updated`)
  const touch=db.prepare(`INSERT INTO progress_ids(who,migrated,updated) VALUES (?,NULL,?)
    ON CONFLICT(who) DO UPDATE SET updated=excluded.updated`)
  const moved=db.prepare(`INSERT INTO progress_ids(who,migrated,updated) VALUES (?,?,?)
    ON CONFLICT(who) DO UPDATE SET migrated=coalesce(migrated,excluded.migrated),updated=excluded.updated`)
  const old=db.prepare('SELECT who FROM progress_ids WHERE updated<?')
  const dropRows=db.prepare('DELETE FROM progress WHERE who=?'),dropId=db.prepare('DELETE FROM progress_ids WHERE who=?')
  let closed=false
  const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
  const fresh=(r,now)=>!!r&&r.updated>=now-keep
  // Writes the known, clean values that fit; {stored:{key:value}, refused:[keys]}.
  function write(uid,values,now){
    const stored={},refused=[]
    const have=new Map(sizes.all(uid).map(r=>[r.key,r.n]))
    let total=[...have.values()].reduce((a,b)=>a+b,0)
    for(const [k,v] of Object.entries(values)){
      const t=cleanText(k,v,now)
      if(t===undefined){refused.push(String(k).slice(0,24));continue}
      const after=total-(have.get(k)||0)+t.length
      if(after>most){refused.push(k);continue}
      put.run(uid,k,t,now);total=after;have.set(k,t.length);stored[k]=JSON.parse(t)
    }
    return {stored,refused}
  }
  const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
  const isMoved=(uid,now)=>{const id=!closed&&validUid(uid)&&idRow.get(uid);return !!(id&&fresh(id,now)&&id.migrated)}
  return {
    close(){closed=true;db.close()},
    // This identity's progress for its browser: {v:{key:value}, migrated}. An expired identity starts over.
    view(uid,now){
      if(closed||!validUid(uid))return null
      const id=idRow.get(uid)
      if(id&&!fresh(id,now))tx(()=>{dropRows.run(uid);dropId.run(uid)})
      const live=id&&fresh(id,now)
      const v={}
      if(live)for(const r of rows.all(uid))try{v[r.key]=JSON.parse(r.value)}catch{}
      if(live&&id.updated<now-hour)touch.run(uid,now) // reading keeps it, at most one write an hour
      return {v,migrated:!!(live&&id.migrated)}
    },
    migrated:isMoved,
    // A browser's changes; any write means the identity's progress lives here from now on.
    set(uid,values,now){
      if(closed||!validUid(uid)||!plain(values))return {stored:{},refused:[]}
      return tx(()=>{const r=write(uid,values,now);moved.run(uid,now,now);return r})
    },
    // A part of the one-time move from the browser. Taken only while the identity has not moved yet (else the
    // server's copy wins: {conflict} counts the keys that differ, for the log); last marks it moved.
    move(uid,values,now,last){
      if(closed||!validUid(uid)||!plain(values))return {stored:{},refused:[],conflict:0}
      return tx(()=>{
        if(isMoved(uid,now)){
          const mine=Object.fromEntries(rows.all(uid).map(r=>[r.key,r.value]))
          return {stored:{},refused:[],conflict:Object.entries(values).filter(([k,v])=>{const t=cleanText(k,v,now);return t!==undefined&&mine[k]!==t}).length}
        }
        const id=idRow.get(uid)
        if(id&&!fresh(id,now)){dropRows.run(uid);dropId.run(uid)}
        const r=write(uid,values,now)
        if(last)moved.run(uid,now,now);else touch.run(uid,now)
        return {...r,conflict:0}
      })
    },
    prune(now){
      if(closed)return 0
      const gone=old.all(now-keep)
      if(gone.length)tx(()=>{for(const {who} of gone){dropRows.run(who);dropId.run(who)}})
      return gone.length
    }
  }
}
