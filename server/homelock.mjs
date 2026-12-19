// B871: the home doors' locks per player identity (p.uid) and the break-in cool-downs per identity and NPC flat, in
// the graffiti database file like the homes (server/estate.mjs), so the nightly backup takes them along. A home with
// no row is locked (public/homelock-rules.js). The rules and the message are in public/homelock-rules.js,
// public/burglary-rules.js and server/msg/homelock.mjs.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {validHome} from '../public/homelock-rules.js'

export function lockStore(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'homelock',[`
    CREATE TABLE IF NOT EXISTS home_lock(who TEXT NOT NULL, home TEXT NOT NULL, open INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,home));
    CREATE TABLE IF NOT EXISTS burglary(who TEXT NOT NULL, flat TEXT NOT NULL, until INTEGER NOT NULL, PRIMARY KEY(who,flat))`])
  const one=db.prepare('SELECT open FROM home_lock WHERE who=? AND home=?')
  const all=db.prepare('SELECT home,open FROM home_lock WHERE who=?')
  const put=db.prepare('INSERT INTO home_lock(who,home,open,at) VALUES (?,?,?,?) ON CONFLICT(who,home) DO UPDATE SET open=excluded.open,at=excluded.at')
  const restRow=db.prepare('SELECT until FROM burglary WHERE who=? AND flat=?')
  const restPut=db.prepare('INSERT INTO burglary(who,flat,until) VALUES (?,?,?) ON CONFLICT(who,flat) DO UPDATE SET until=excluded.until')
  const old=db.prepare('DELETE FROM burglary WHERE until<?')
  return {
    close:()=>db.close(),
    locked:(who,home)=>!one.get(who,home)?.open,
    // {home: locked} for every home of who with a row; the others are locked.
    locks:who=>Object.fromEntries(all.all(who).filter(r=>validHome(r.home)).map(r=>[r.home,!r.open])),
    set(who,home,locked,now){
      if(!who||!validHome(home)||typeof locked!=='boolean')return false
      put.run(who,home,locked?0:1,now)
      return true
    },
    // Until when who may not break into flat again (0: now).
    until:(who,flat)=>restRow.get(who,flat)?.until||0,
    rest:(who,flat,until)=>{restPut.run(who,flat,until)},
    prune:now=>old.run(now).changes
  }
}
