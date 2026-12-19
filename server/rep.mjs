// B1590: street rep ("tänavarepp") per player identity (B1368, p.uid): what Pudeli-Enn's handovers earned
// (public/enn-rules.js). The browser only asks; the handler (server/msg/enn.mjs) checks the server's own copy of the
// player against Enn's place on the shared clock, and this store keeps the cooldown and the day's count with the
// rep, so a reload or a second tab changes nothing. Shares the graffiti database file, so the nightly backup takes it.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {refused,gift,dayOf} from '../public/enn-rules.js'

export function repStore(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'rep',[`
    CREATE TABLE IF NOT EXISTS street_rep(who TEXT PRIMARY KEY, rep INTEGER NOT NULL, given INTEGER NOT NULL, bottles INTEGER NOT NULL,
      last INTEGER NOT NULL, day INTEGER NOT NULL, today INTEGER NOT NULL)`]) // B1621: step 1 is the schema from before the ledger
  const get=db.prepare('SELECT rep,given,bottles,last,day,today FROM street_rep WHERE who=?')
  const put=db.prepare(`INSERT INTO street_rep(who,rep,given,bottles,last,day,today) VALUES (?,?,?,?,?,?,?)
    ON CONFLICT(who) DO UPDATE SET rep=excluded.rep,given=excluded.given,bottles=excluded.bottles,last=excluded.last,day=excluded.day,today=excluded.today`)
  const view=r=>({rep:r?.rep||0,given:r?.given||0,bottles:r?.bottles||0})
  return {
    view:who=>view(who&&get.get(who)),
    // A handover of n bottles by the server's player p: {state, d} when it counts, {error, state} when not.
    give(p,n,now,epoch){
      db.exec('BEGIN IMMEDIATE')
      try{
        const r=p?.uid?get.get(p.uid):null,error=refused(p,r,n,now,epoch)
        if(error){db.exec('COMMIT');return {error,state:view(r)}}
        const day=dayOf(now),next={rep:(r?.rep||0)+gift.rep,given:(r?.given||0)+1,bottles:(r?.bottles||0)+n,last:now,day,today:r?.day===day?r.today+1:1}
        put.run(p.uid,next.rep,next.given,next.bottles,next.last,next.day,next.today)
        db.exec('COMMIT')
        return {state:view(next),d:gift.rep}
      }catch(e){db.exec('ROLLBACK');throw e}
    },
    close:()=>db.close()
  }
}
