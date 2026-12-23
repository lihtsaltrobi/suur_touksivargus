// B1698: each identity's work and health insurance (rules: public/tookassa-rules.js): the job, the days without work, the
// registration at the Töötukassa. One small JSON record per identity (B1368) in its own table of the shared database file,
// so the nightly backup takes it along; one not touched in keepDays is forgotten (the player starts employed again).
// Only the server writes it: what counts as work is what it has judged or been told as an earning (server/msg/tookassa.mjs
// worked), the time is that of its own clock, and a knockout's fee is decided from here (server/msg/money.mjs).
// An identity's first record comes from its old progress key 'tookoht' (whoever was fired there is without a job). Where
// the browser's progress has not moved to the server yet (B1622), the record says so (early) and takes that word once.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as R from '../public/tookassa-rules.js'

export const keepDays=365
export const pace=20e3 // ms between two finished runs that count
export function tookassaStore(path=':memory:',{days=keepDays}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'tookassa',[`CREATE TABLE IF NOT EXISTS tookassa(who TEXT PRIMARY KEY, state TEXT NOT NULL, early INTEGER NOT NULL, updated INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS tookassa_updated ON tookassa(updated)`])
  const get=db.prepare('SELECT state,early FROM tookassa WHERE who=?')
  const put=db.prepare(`INSERT INTO tookassa(who,state,early,updated) VALUES (?,?,?,?)
    ON CONFLICT(who) DO UPDATE SET state=excluded.state,early=excluded.early,updated=excluded.updated`)
  const forget=db.prepare('DELETE FROM tookassa WHERE updated<?')
  const live=new Map() // the identities online: {s, early, dirty, last (the last counted run), due (as last shown)}
  let closed=false
  const write=(uid,r,now)=>{put.run(uid,JSON.stringify(r.s),r.early?1:0,now);r.dirty=false}
  function read(uid){
    const row=get.get(uid)
    if(!row)return null
    let s=null;try{s=JSON.parse(row.state)}catch{}
    return {s:R.revive(s),early:!!row.early,dirty:false,last:-Infinity}
  }
  // An identity came online: its record, made on first sight. old(): {fired,times} of its progress or null; moved: whether
  // that progress lives on the server already.
  function open(uid,now,old=()=>null,moved=true){
    if(closed||!uid)return null
    let r=live.get(uid)
    if(r)return r
    r=read(uid)
    if(!r){r={s:R.first(old(),now),early:!moved,dirty:true,last:-Infinity};write(uid,r,now)}
    r.due=R.due(r.s)
    live.set(uid,r);return r
  }
  // A change by the rules, written at once; what comes back is the rules' answer.
  function change(uid,now,fn){
    const r=open(uid,now)
    if(!r)return null
    const out=fn(r.s,r)
    r.due=R.due(r.s);write(uid,r,now)
    return out
  }
  return {
    open:(uid,now,old,moved)=>{open(uid,now,old,moved)},
    view:(uid,now)=>{const r=open(uid,now);return r&&R.view(r.s,now)},
    cover:(uid,now)=>{const r=open(uid,now);return r?R.cover(r.s):''},
    // The browser's progress came after the record was made.
    late(uid,old,now){
      const r=live.get(uid)
      if(!r?.early)return false
      r.early=false
      const gone=old?.fired>0&&r.s.job===R.home
      if(gone)r.s=R.first(old,now)
      write(uid,r,now)
      return gone
    },
    work(uid,what,now){
      const r=open(uid,now)
      if(!r||now-r.last<pace)return []
      r.last=now
      return change(uid,now,s=>R.work(s,what,now))
    },
    car(uid,now){const r=open(uid,now);return r?.s.job===R.home?change(uid,now,s=>R.carTaken(s,now)):[]},
    rehire:(uid,now)=>change(uid,now,s=>R.rehire(s,now)),
    register:(uid,now)=>change(uid,now,R.register),
    visit:(uid,now)=>change(uid,now,R.visit),
    // One look at a player in the game: {mail, turned} when there is something to show, else null.
    tick(uid,now){
      const r=open(uid,now)
      if(!r)return null
      const mail=R.tick(r.s,now),due=R.due(r.s),turned=due!==r.due
      r.due=due;r.dirty=true
      if(mail.length)write(uid,r,now)
      return mail.length||turned?{mail,turned}:null
    },
    // Everyone's time in the game, in one transaction.
    save(now){
      const list=[...live].filter(([,r])=>r.dirty)
      if(closed||!list.length)return
      db.exec('BEGIN IMMEDIATE')
      try{for(const [uid,r] of list)write(uid,r,now);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');for(const [,r] of list)r.dirty=true;throw e}
    },
    leave(uid,now){const r=live.get(uid);if(!r)return;live.delete(uid);if(!closed&&r.dirty)write(uid,r,now)},
    // A test server's record as the check wants it.
    set(uid,o,now){return change(uid,now,(s,r)=>{r.s=R.revive({...s,...o});return true})},
    prune(now){return closed?0:forget.run(now-days*864e5).changes},
    get live(){return live.size},
    close(){if(closed)return;try{this.save(Date.now())}finally{closed=true;db.close()}},
  }
}
