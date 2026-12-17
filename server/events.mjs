import {DatabaseSync} from 'node:sqlite'
import {plan,validate,endOf,key} from '../public/events-rules.js'

// B897: player-organised events. Shares the graffiti database file. An event keeps its
// organiser's game name; RSVPs keep one row per lower-cased game name. Ended events are pruned.
export function eventBoard(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec(`PRAGMA busy_timeout=1000;
    CREATE TABLE IF NOT EXISTS events(
      id INTEGER PRIMARY KEY AUTOINCREMENT, host TEXT, type TEXT, title TEXT, text TEXT, place TEXT, "where" TEXT,
      x REAL, z REAL, at INTEGER, len INTEGER, clock TEXT, cityAt TEXT, cancelled INTEGER DEFAULT 0, made INTEGER
    );
    CREATE TABLE IF NOT EXISTS event_rsvps(event INTEGER, who TEXT, name TEXT, PRIMARY KEY(event,who))`)
  const insert=db.prepare('INSERT INTO events(host,type,title,text,place,"where",x,z,at,len,clock,cityAt,made) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
  const rows=db.prepare('SELECT * FROM events ORDER BY at,id')
  const one=db.prepare('SELECT * FROM events WHERE id=?')
  const going=db.prepare('SELECT event,name FROM event_rsvps ORDER BY rowid')
  const join=db.prepare('INSERT OR IGNORE INTO event_rsvps(event,who,name) VALUES (?,?,?)')
  const leave=db.prepare('DELETE FROM event_rsvps WHERE event=? AND who=?')
  const cancel=db.prepare('UPDATE events SET cancelled=1 WHERE id=?')
  const expire=db.prepare('DELETE FROM events WHERE at+len*60000<=?')
  const orphans=db.prepare('DELETE FROM event_rsvps WHERE event NOT IN (SELECT id FROM events)')
  const last=new Map() // player id and name -> last new event, so neither a rename nor a reconnect skips the wait
  const live=(e,now)=>e&&endOf(e)>now
  function prune(now){const n=expire.run(now).changes;if(n)orphans.run();return n}
  return {
    close:()=>db.close(),
    prune,
    // Returns the new event's id, or an error string.
    create(p,o,now){
      if(!p.name)return 'Pick a name first'
      const e=validate(o,now,p.room==='city'?p:null)
      if(typeof e==='string')return e
      prune(now)
      const all=rows.all()
      if(all.filter(q=>!q.cancelled&&key(q.host)===key(p.name)).length>=plan.perName)return 'Too many events'
      if(all.length>=plan.max)return 'Calendar full'
      const who=['#'+p.id,'@'+key(p.name)]
      if(who.some(k=>now-(last.get(k)??-Infinity)<plan.gap))return 'Wait a moment'
      for(const k of who)last.set(k,now)
      if(last.size>500)for(const [k,t] of last)if(now-t>=plan.gap)last.delete(k)
      return Number(insert.run(p.name,e.type,e.title,e.text,e.place,e.where,e.x,e.z,e.at,e.len,e.clock,e.cityAt,now).lastInsertRowid)
    },
    // Toggles this name's RSVP; returns true when now going, false when not, or an error string.
    rsvp(p,id,now){
      if(!p.name)return 'Pick a name first'
      const e=Number.isSafeInteger(id)&&one.get(id)
      if(!live(e,now))return 'Event gone'
      if(e.cancelled)return 'Cancelled'
      if(key(e.host)===key(p.name))return 'You host it'
      if(join.run(id,key(p.name),p.name).changes)return true
      leave.run(id,key(p.name));return false
    },
    cancel(p,id,now){
      const e=Number.isSafeInteger(id)&&one.get(id)
      if(!live(e,now))return 'Event gone'
      if(!p.name||key(e.host)!==key(p.name))return 'Only the organiser can cancel'
      if(e.cancelled)return 'Cancelled'
      cancel.run(id);return null
    },
    view(now){
      prune(now)
      const names=new Map()
      for(const r of going.all())(names.get(r.event)??names.set(r.event,[]).get(r.event)).push(r.name)
      return {list:rows.all().map(({made:_,...e})=>({...e,cancelled:!!e.cancelled,going:names.get(e.id)||[]}))}
    }
  }
}
