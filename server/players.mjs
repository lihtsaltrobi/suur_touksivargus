// B1620 (B917a, docs/architecture-review.md step 1): where each player identity (B1368, p.uid) last stood
// and how it looked, so a server update, a later visit or a new tab of the same browser comes back there.
// Kept by identity, never by name: two players called Mari keep their own spots. Only a plain spot on foot
// in the city counts (spotOf): never a ride, a seat, a bus, a helicopter, a boat, a glider, the water, a fall,
// a knockout or a room, so the player keeps the last such spot while driving or inside. The connection holds
// that spot (p.spot, set by the pos handler from the position the B1369 leap guard accepted); the server
// writes it on disconnect, every 30 s for those whose spot or look changed (one transaction) and on shutdown.
// The look is stored as appearance() makes it (indices only, the same whitelist the broadcast uses), the
// name for display only. A row not refreshed in 30 days is forgotten (karl's poll #19453).
// Shares the graffiti database file, so the volume keeps it across deploys and the nightly backup takes it along.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {appearance} from '../public/appearance.js'
import {inWorld} from '../public/start-rules.js'
import {validUid} from './identity.mjs'
import {playerName} from './state.mjs'

export const keepDays=30
const real=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi
const cent=v=>Math.round(v*100)/100||0

// The spot to come back to from an accepted server player, or null when it is no plain spot on foot outdoors.
export function spotOf(p,now){
  if(!p||p.room!=='city'||p.venue||p.ride||p.seat||p.bus||p.heli||p.boat||p.glide||p.swimming||p.dead||p.fall)return null
  if(!inWorld(p.x,p.z)||!real(p.y,-100,1000)||!real(p.a,-1e6,1e6))return null
  return {x:cent(p.x),y:cent(p.y),z:cent(p.z),a:cent(Math.atan2(Math.sin(p.a),Math.cos(p.a))),t:now}
}
const validSpot=s=>!!s&&inWorld(s.x,s.z)&&real(s.y,-100,1000)&&real(s.a,-4,4)&&real(s.t,0,Infinity)
const lookOf=v=>Number.isInteger(v)?v&3:null
// The stored look: appearance()'s own output, so only whitelisted indices, a few hundred bytes at most.
const profileText=(profile,look)=>{
  if(!profile||typeof profile!=='object')return null
  const t=JSON.stringify(appearance(profile,look??0))
  return t.length<=1000?t:null
}

export function playerStore(path=':memory:',{days=keepDays}={}){
  const keep=days*864e5
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'players',[`
    CREATE TABLE IF NOT EXISTS players(who TEXT PRIMARY KEY, x REAL, y REAL, z REAL, a REAL, at INTEGER,
      look INTEGER, profile TEXT, name TEXT, updated INTEGER NOT NULL)`, // B1621: step 1 is the schema from before the ledger
    'ALTER TABLE players ADD COLUMN chill INTEGER']) // B1794: 1 in peaceful mode
  const getRow=db.prepare('SELECT x,y,z,a,at,look,profile,name,updated FROM players WHERE who=?')
  // The newer spot wins (two tabs of one identity may save in either order); the look and name are the last saved.
  const put=db.prepare(`INSERT INTO players(who,x,y,z,a,at,look,profile,name,updated) VALUES (?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(who) DO UPDATE SET
      x=CASE WHEN excluded.at>=coalesce(at,0) THEN excluded.x ELSE x END,
      y=CASE WHEN excluded.at>=coalesce(at,0) THEN excluded.y ELSE y END,
      z=CASE WHEN excluded.at>=coalesce(at,0) THEN excluded.z ELSE z END,
      a=CASE WHEN excluded.at>=coalesce(at,0) THEN excluded.a ELSE a END,
      at=CASE WHEN excluded.at>=coalesce(at,0) THEN excluded.at ELSE at END,
      look=coalesce(excluded.look,look),profile=coalesce(excluded.profile,profile),name=coalesce(excluded.name,name),
      updated=excluded.updated`)
  const getChill=db.prepare('SELECT chill,updated FROM players WHERE who=?')
  const putChill=db.prepare('INSERT INTO players(who,chill,updated) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET chill=excluded.chill,updated=excluded.updated')
  const prune=db.prepare('DELETE FROM players WHERE updated<?')
  let closed=false
  return {
    close(){closed=true;db.close()},
    // What the identity comes back to: {x,y,z,a,t} when a spot is kept, look and profile when a look is, name; or null.
    load(uid,now){
      if(closed||!validUid(uid))return null
      const r=getRow.get(uid)
      if(!r||r.updated<now-keep)return null
      const out={}
      if(r.x!=null&&validSpot({x:r.x,y:r.y,z:r.z,a:r.a,t:r.at}))Object.assign(out,{x:r.x,y:r.y,z:r.z,a:r.a,t:r.at})
      if(r.look!=null)out.look=r.look&3
      if(r.profile)try{out.profile=appearance(JSON.parse(r.profile),out.look??0)}catch{}
      if(r.name)out.name=playerName(r.name)
      return Object.keys(out).length?out:null
    },
    // Rows [{uid,spot,look,profile,name}] in one transaction; anything invalid in a row is left as it was.
    // Returns how many rows were written.
    save(rows,now){
      if(closed)return 0
      let n=0
      db.exec('BEGIN IMMEDIATE')
      try{
        for(const r of rows){
          if(!validUid(r?.uid))continue
          const s=validSpot(r.spot)?r.spot:null,look=lookOf(r.look)
          put.run(r.uid,s?.x??null,s?.y??null,s?.z??null,s?.a??null,s?.t??null,look,profileText(r.profile,look),playerName(r.name)||null,now)
          n++
        }
        db.exec('COMMIT')
      }catch(e){db.exec('ROLLBACK');throw e}
      return n
    },
    // B1794: peaceful mode is the identity's too, so an update of the server, a lost connection or a reload keeps it.
    // Written when the change takes effect (after its wait), so nobody gets round the wait by coming back.
    chill(uid,now){
      if(closed||!validUid(uid))return false
      const r=getChill.get(uid)
      return !!r&&r.chill===1&&r.updated>=now-keep
    },
    setChill(uid,on,now){if(!closed&&validUid(uid))putChill.run(uid,on?1:0,now)},
    prune(now){if(!closed)prune.run(now-keep)}
  }
}

// Which online identities changed since their last save, so the 30 s round writes only those.
export function playerKeeper(store){
  const last=new Map() // uid -> what was saved
  // The look and name come with the profile in every pos; a connection that sent none (yet) leaves them alone.
  const rowOf=p=>({uid:p.uid,spot:p.spot||null,...p.profile&&{look:p.look,profile:p.profile,name:p.name}})
  const mark=r=>JSON.stringify([r.spot&&[r.spot.x,r.spot.y,r.spot.z,r.spot.a],r.look,r.profile,r.name])
  function save(players,now){
    const rows=[]
    for(const p of players){
      if(!validUid(p?.uid)||p.stale)continue // B2008: another device of this player plays now
      const r=rowOf(p),m=mark(r)
      if(!r.spot&&!r.profile||last.get(p.uid)===m)continue
      last.set(p.uid,m);rows.push(r)
    }
    return rows.length?store.save(rows,now):0
  }
  return {
    save,
    chill:(uid,now)=>store.chill(uid,now),
    named:(uid,now)=>store.load(uid,now)?.name, // B2008
    setChill:(uid,on,now)=>store.setChill(uid,on,now),
    // A connection closes: its state is written now (unless unchanged) and forgotten.
    leave(p,now){const n=save([p],now);if(p?.uid)last.delete(p.uid);return n},
    // The reply to who: the kept record, or an online tab of the same identity where it stands now and its look,
    // when that tab's spot is newer than the kept one (the 30 s round may not have written it yet).
    load(uid,now,online=[]){
      const r=store.load(uid,now)
      let tab=null
      for(const q of online)if(q.uid===uid&&!q.stale&&q.spot&&q.spot.t>(tab?.spot.t??r?.t??-1))tab=q
      if(!r&&!tab)return null
      const out={...r}
      delete out.name
      if(!tab)return out
      const {x,y,z,a,t}=tab.spot
      Object.assign(out,{x,y,z,a,t})
      if(tab.profile)Object.assign(out,{look:tab.look&3,profile:tab.profile})
      return out
    }
  }
}
