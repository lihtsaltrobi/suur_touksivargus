// B1937: Santa's side of the server (public/santa-rules.js): who got the last gift when, by identity, so a reconnect or a
// second tab brings nothing, and the short stops he makes for players on foot. The stops made so far are kept too, or he
// would jump along his loop at every update. Shares the graffiti database file.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {season,place,refused,stopFor,still,metres,near,hold,onFoot,wait} from '../public/santa-rules.js'

// mode: 'on' or 'off' for a test or dev server (env SANTA), else he goes by the calendar. open: pages may set it (test()).
export function santaKeeper(path=':memory:',mode='',open=false){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'santa',[`
    CREATE TABLE IF NOT EXISTS santa_gifts(who TEXT PRIMARY KEY, last INTEGER NOT NULL, n INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS santa_way(id INTEGER PRIMARY KEY CHECK(id=1), lag INTEGER NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL)`])
  const get=db.prepare('SELECT last,n FROM santa_gifts WHERE who=?')
  const put=db.prepare('INSERT INTO santa_gifts(who,last,n) VALUES (?,?,1) ON CONFLICT(who) DO UPDATE SET last=excluded.last,n=n+1')
  const save=db.prepare('INSERT INTO santa_way(id,lag,since,until) VALUES (1,?,?,?) ON CONFLICT(id) DO UPDATE SET lag=excluded.lag,since=excluded.since,until=excluded.until')
  const row=db.prepare('SELECT lag,since,until FROM santa_way WHERE id=1').get()
  let state=row?{lag:row.lag,from:row.since,until:row.until}:{...still}
  const stopped=new Map() // player id -> when he last stopped for them
  const active=now=>mode==='on'||mode!=='off'&&season(now)
  const lastOf=p=>p.uid&&get.get(p.uid)?.last||0
  return {
    active,open,
    view:now=>({on:active(now),...state}),
    place:now=>place(now,state),
    wait:(p,now)=>wait(lastOf(p),now),
    // pay() gives the euros and says whether it did; only then the gift counts.
    give(p,now,pay){
      if(!active(now))return {error:'Jõuluvana on Põhjamaal'}
      const last=lastOf(p),error=refused(p,last,now,place(now,state),near.slack)
      if(error)return {error,wait:wait(last,now)}
      if(!p.uid||!pay())return {error:'Oota hetk, kott on sõlmes',wait:30e3}
      const n=get.get(p.uid)?.n||0
      put.run(p.uid,now)
      return {n}
    },
    // Twice a second: whether he stops for somebody now. True when everybody shall hear of it.
    tick(now,players){
      if(!active(now))return false
      let at=null
      for(const p of players){
        if(!p.uid||!onFoot(p)||now-(stopped.get(p.id)??-Infinity)<hold.again)continue
        at??=place(now,state)
        if(metres(p.x,p.z,at)>near.stop||wait(lastOf(p),now)>0)continue
        const next=stopFor(now,state)
        if(!next)return false
        stopped.set(p.id,now);state=next;save.run(state.lag,state.from,state.until)
        return true
      }
      return false
    },
    gone:id=>stopped.delete(id),
    // A test server: whether he is about, and where on his loop.
    test(o){if(typeof o.mode==='string')mode=modeOf(o.mode);if(Number.isFinite(o.lag))state={...still,lag:Math.round(o.lag)};stopped.clear()},
    close:()=>db.close()
  }
}
export const modeOf=v=>v==='on'||v==='off'?v:''
