// B2249: who is on which of the long stories (public/tale-rules.js) and what each finished run paid. The story itself is played on
// the page; here the server's own copy of the player is looked at every second: where the run began, that it went by every place in
// their order, and how long it took. In the graffiti database file: a run outlives a lost connection, another device and a restart.
// The pay is booked once under the run's own key (money.mjs once), so an end told twice, or by two tabs, pays once and hears the
// same answer again. Nobody has a row before B2249: whoever finished a story earlier gets the first pay once more.
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {tales,taleOf,rule,payFor,nextText,shortest,atStart,pass,skip,passed} from '../public/tale-rules.js'

const KEEP=90*864e5 // a run nobody went on with, and the answer to an old end
const floor=Object.fromEntries(Object.entries(tales).map(([id,t])=>[id,shortest(t)*1000]))
const json=s=>{try{const l=JSON.parse(s);return Array.isArray(l)?l:[]}catch{return []}}
export function taleBook(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'tales',[`
    CREATE TABLE tale_open(who TEXT NOT NULL, tale TEXT NOT NULL, run TEXT NOT NULL, at INTEGER NOT NULL, leg INTEGER NOT NULL, got TEXT NOT NULL, PRIMARY KEY(who,tale));
    CREATE TABLE tale_done(run TEXT PRIMARY KEY, who TEXT NOT NULL, tale TEXT NOT NULL, at INTEGER NOT NULL, first INTEGER NOT NULL, euros INTEGER NOT NULL);
    CREATE INDEX tale_done_who ON tale_done(who,tale,at)`])
  const q=s=>db.prepare(s)
  const s={open:q('SELECT tale,run,at,leg,got FROM tale_open WHERE who=?'),put:q('INSERT INTO tale_open(who,tale,run,at,leg,got) VALUES (?,?,?,?,?,?) ON CONFLICT(who,tale) DO UPDATE SET run=excluded.run,at=excluded.at,leg=excluded.leg,got=excluded.got'),
    drop:q('DELETE FROM tale_open WHERE who=? AND tale=?'),done:q('INSERT OR IGNORE INTO tale_done(run,who,tale,at,first,euros) VALUES (?,?,?,?,?,?)'),
    ran:q('SELECT tale,at,first,euros FROM tale_done WHERE run=? AND who=?'),
    had:q('SELECT MAX(first) first,COALESCE(SUM(first=0 AND euros>0 AND at>?),0) today FROM tale_done WHERE who=? AND tale=?'),old:q('DELETE FROM tale_open WHERE at<?')}
  return {
    open:who=>s.open.all(who).filter(r=>taleOf(r.tale)).map(r=>({id:r.tale,run:r.run,at:r.at,leg:r.leg,got:json(r.got)})),
    keep:(who,r)=>s.put.run(who,r.id,r.run,r.at,r.leg,JSON.stringify(r.got)),
    drop:(who,id)=>s.drop.run(who,id),
    // The end of a run and its going from the open ones, in one step.
    done(who,r,now,first,euros){db.exec('BEGIN IMMEDIATE');try{s.done.run(r.run,who,r.id,now,first?1:0,euros);s.drop.run(who,r.id);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}},
    ran:(who,run)=>s.ran.get(run,who),
    had:(who,id,now)=>{const r=s.had.get(now-rule.day,who,id);return {first:!!r.first,today:r.today}},
    prune:now=>s.old.run(now-KEEP),close:()=>db.close()
  }
}
// money: {once(who, key, n, now, reason), room(who, n, now, reason)}.
export function taleDesk({book,money}){
  const live=new Map() // who -> {runs: Map id -> run, away}: read once, written with every place reached
  const of=who=>{let o=live.get(who);if(!o)live.set(who,o={runs:new Map(book.open(who).map(r=>[r.id,{...r,gone:true}]))});return o.runs}
  function look(who,q){for(const r of of(who).values()){
    const t=taleOf(r.id);let news=pass(t,r,q)
    if(!news&&r.gone&&skip(t,r,q))news=true
    if(news){r.gone=false;book.keep(who,r)}
  }}
  const view=(who,now)=>({open:Object.fromEntries([...of(who).values()].map(r=>[r.id,r.run])),had:Object.fromEntries(Object.keys(tales).map(id=>[id,book.had(who,id,now)]).filter(([,h])=>h.first||h.today))})
  const told=(who,id,run,d,now)=>({id,run,euros:d.euros,first:!!d.first,next:nextText(taleOf(id),book.had(who,id,now))})
  return {
    view,
    look,
    // Begun, or the run that is open already. null: not there, or not where it begins.
    begin(who,q,id,now){
      const t=taleOf(id),l=t&&of(who);if(!t)return null
      if(l.has(id))return l.get(id)
      if(!atStart(t,q))return null
      const r={id,run:randomBytes(9).toString('base64url'),at:now,leg:0,got:[],gone:false};l.set(id,r);book.keep(who,r);look(who,q);return r
    },
    quit(who,id){if(!taleOf(id)||!of(who).delete(id))return false;book.drop(who,id);return true},
    // The page says that a run is over. {end}, {wait: ms} (it comes again by itself) or {error}.
    end(who,q,{id,run},now){
      if(!taleOf(id)||typeof run!=='string')return null
      const was=book.ran(who,run);if(was)return {end:told(who,was.tale,run,was,now)}
      const r=of(who).get(id);if(r?.run!==run)return {error:'none',id,run}
      look(who,q)
      const t=taleOf(id);if(!passed(t,r))return {error:'way',id,run}
      const left=r.at+floor[id]-now;if(left>0)return {wait:left,id,run}
      const had=book.had(who,id,now),euros=payFor(t,had)
      // Nobody loses a story's pay to the hour's limit: it is paid when there is room.
      if(euros&&money.room(who,euros,now,'tale')<euros)return {wait:60e3,id,run}
      const paid=euros?money.once(who,'tale:'+run,euros,now,'tale'):{n:0}
      if(!paid)return {wait:10e3,id,run}
      // Stopped between the two, the next try finds it paid and only writes the book.
      book.done(who,r,now,!had.first,paid.n);of(who).delete(id)
      return {end:told(who,id,run,{euros:paid.n,first:!had.first},now),state:paid.state}
    },
    // The last page of a player went: what is open waits, and one place may have gone by unseen.
    gone(who){live.delete(who)},
    forget(on){for(const who of live.keys())if(!on.has(who))live.delete(who)}
  }
}
