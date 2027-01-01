// B2417: the stamps of Hiiumaa's three lighthouses (public/hiiu-stamp-rules.js), by identity, in the graffiti database file, and whether one wears the badge for all three.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as R from '../public/hiiu-stamp-rules.js'

export function stampBook(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'hiiu_stamps',[`CREATE TABLE IF NOT EXISTS hiiu_stamps(who TEXT NOT NULL, tower TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,tower)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS hiiu_badge(who TEXT PRIMARY KEY, worn INTEGER NOT NULL) WITHOUT ROWID`])
  const all=db.prepare('SELECT tower,at FROM hiiu_stamps WHERE who=?'),put=db.prepare('INSERT OR IGNORE INTO hiiu_stamps(who,tower,at) VALUES (?,?,?)')
  const wear=db.prepare('INSERT INTO hiiu_badge(who,worn) VALUES (?,?) ON CONFLICT(who) DO UPDATE SET worn=excluded.worn'),one=db.prepare('SELECT worn FROM hiiu_badge WHERE who=?')
  const got=who=>Object.fromEntries(all.all(who).map(r=>[r.tower,r.at]))
  return {
    view:who=>({got:got(who),worn:!!one.get(who)?.worn}),
    worn:who=>!!one.get(who)?.worn,
    // {error}, {again: when} or {new: the tower, first set of three: whole}.
    stamp(p,id,now){
      const s=R.stampOf(id)
      if(!s||p.room!=='city'||p.ride||p.seat||!R.up(s,p.x,p.z,p.y))return {error:'Tempel ripub üleval rõdu käsipuul'}
      if(!put.run(p.uid,id,now).changes)return {again:got(p.uid)[id]}
      const whole=R.whole(got(p.uid));if(whole)wear.run(p.uid,1)
      return {new:id,whole}
    },
    wear(who,on){if(!R.whole(got(who)))return false;wear.run(who,on?1:0);return true},
    close:()=>db.close()
  }
}
