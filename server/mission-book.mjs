// B2011: what the missions leave behind, in the graffiti database file: who did what and how often, the perks and things
// one has, which perks are carried, the checkpoint of an unfinished mission, and the parties that are together now, so that
// a restart takes nobody's mission away. The money is not here: money.mjs once() pays a run to a player one time only.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {M,payFor} from '../public/mission-rules.js'
import {P} from '../public/party-rules.js'
import {choice} from '../public/perk-rules.js'

const json=(s,d)=>{try{return JSON.parse(s)??d}catch{return d}}
export function missionBook(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'missions',[`
    CREATE TABLE mission_done(who TEXT NOT NULL, mission TEXT NOT NULL, n INTEGER NOT NULL, ahead INTEGER NOT NULL, first INTEGER NOT NULL, last INTEGER NOT NULL, PRIMARY KEY(who,mission));
    CREATE TABLE mission_runs(run TEXT NOT NULL, who TEXT NOT NULL, mission TEXT NOT NULL, at INTEGER NOT NULL, again INTEGER NOT NULL, PRIMARY KEY(run,who));
    CREATE INDEX mission_runs_who ON mission_runs(who,mission,at);
    CREATE TABLE mission_has(who TEXT NOT NULL, what TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,what));
    CREATE TABLE mission_worn(who TEXT PRIMARY KEY, worn TEXT NOT NULL);
    CREATE TABLE mission_kept(who TEXT NOT NULL, mission TEXT NOT NULL, step INTEGER NOT NULL, seen TEXT NOT NULL, chose TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,mission));
    CREATE TABLE party_saved(id TEXT PRIMARY KEY, body TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE party_who(who TEXT PRIMARY KEY, party TEXT NOT NULL)`,
    // B2249: who has had the first-time pay since it changed. Empty at first: who did a mission before that gets it once more.
    `CREATE TABLE mission_first(who TEXT NOT NULL, mission TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,mission))`])
  const q=sql=>db.prepare(sql)
  const s={
    done:q('SELECT mission,n,ahead,first,last FROM mission_done WHERE who=?'),
    did:q('INSERT INTO mission_done(who,mission,n,ahead,first,last) VALUES (?,?,1,?,?,?) ON CONFLICT(who,mission) DO UPDATE SET n=n+1,last=excluded.last'),
    run:q('INSERT OR IGNORE INTO mission_runs(run,who,mission,at,again) VALUES (?,?,?,?,?)'),
    ran:q('SELECT 1 FROM mission_runs WHERE run=? AND who=?'),
    today:q('SELECT COUNT(*) n FROM mission_runs WHERE who=? AND mission=? AND again=1 AND at>?'),
    paid:q('SELECT 1 FROM mission_first WHERE who=? AND mission=?'),pay:q('INSERT OR IGNORE INTO mission_first(who,mission,at) VALUES (?,?,?)'),
    has:q('SELECT what FROM mission_has WHERE who=? ORDER BY at,what'),give:q('INSERT OR IGNORE INTO mission_has(who,what,at) VALUES (?,?,?)'),
    worn:q('SELECT worn FROM mission_worn WHERE who=?'),wear:q('INSERT INTO mission_worn(who,worn) VALUES (?,?) ON CONFLICT(who) DO UPDATE SET worn=excluded.worn'),
    kept:q('SELECT mission,step,seen,chose FROM mission_kept WHERE who=?'),
    keep:q('INSERT INTO mission_kept(who,mission,step,seen,chose,at) VALUES (?,?,?,?,?,?) ON CONFLICT(who,mission) DO UPDATE SET step=excluded.step,seen=excluded.seen,chose=excluded.chose,at=excluded.at'),
    unkeep:q('DELETE FROM mission_kept WHERE who=? AND mission=?'),
    save:q('INSERT INTO party_saved(id,body,at) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,at=excluded.at'),
    drop:q('DELETE FROM party_saved WHERE id=?'),dropWho:q('DELETE FROM party_who WHERE party=?'),
    who:q('INSERT INTO party_who(who,party) VALUES (?,?) ON CONFLICT(who) DO UPDATE SET party=excluded.party'),
    find:q('SELECT s.id,s.body,s.at FROM party_who w JOIN party_saved s ON s.id=w.party WHERE w.who=?'),
    old:q('SELECT id FROM party_saved WHERE at<?'),oldRuns:q('DELETE FROM mission_runs WHERE at<?')
  }
  let within=false
  const tx=fn=>{if(within)return fn();db.exec('BEGIN IMMEDIATE');within=true;try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}finally{within=false}}
  const worn=new Map() // who -> the perks carried: asked for with every position
  const split=who=>{const l=s.has.all(who).map(r=>r.what);return {perks:l.filter(w=>w.startsWith('perk:')).map(w=>w.slice(5)),things:l.filter(w=>w.startsWith('thing:')).map(w=>w.slice(6))}}
  const timesOf=(who,id)=>s.done.all(who).find(r=>r.mission===id)?.n||0
  const drop=id=>{s.drop.run(id);s.dropWho.run(id)}
  const me={
    close:()=>db.close(),
    batch:tx, // several changes in one write to the disk; no other store may write meanwhile (they share the file)
    view(who){
      const kept={};for(const r of s.kept.all(who))kept[r.mission]=r.step
      return {done:Object.fromEntries(s.done.all(who).map(r=>[r.mission,{n:r.n,...r.ahead&&{ahead:true}}])),kept,...split(who),worn:me.worn(who)}
    },
    times:timesOf,sum:who=>s.done.all(who).length, // B2227: how many different ones
    done:(who,ids)=>ids.every(id=>timesOf(who,id)>0),
    worn(who){let l=worn.get(who);if(!l)worn.set(who,l=json(s.worn.get(who)?.worn,[]));return l},
    cached:()=>worn.keys(),forget:who=>worn.delete(who),
    // The perks to carry; null when they are not theirs or too many.
    wear(who,list){const l=choice(list,split(who).perks);if(l){s.wear.run(who,JSON.stringify(l));worn.set(who,l)}return l},
    // What this run is worth to one player; changes nothing. {euros, done, first} (mission-rules.js payFor), or null when
    // the run is in the book already.
    worth(who,run,def,seen,of,now){
      if(s.ran.get(run,who))return null
      return payFor({pay:def.pay,seen,of,done:s.paid.get(who,def.id)?1:0,today:s.today.get(who,def.id,now-M.day).n})
    },
    // B2249: the first-time pay had already, and the repeats paid in the last day: for what the next time brings.
    had:(who,id,now)=>({first:!!s.paid.get(who,id),today:s.today.get(who,id,now-M.day).n}),
    // The run into the book, once: {perk?, thing?} what is new to them, or null when it was there. ahead: they have not come
    // this far in the story themselves yet; it need not be done again then. A new perk is carried at once while there is room.
    finish(who,run,def,{done,first,euros},ahead,now){
      return tx(()=>{
        if(!s.run.run(run,who,def.id,now,!first&&euros>0?1:0).changes)return null
        const out={}
        s.unkeep.run(who,def.id)
        if(!done)return out
        s.did.run(who,def.id,ahead?1:0,now,now);if(first)s.pay.run(who,def.id,now)
        if(def.perk&&s.give.run(who,'perk:'+def.perk,now).changes){
          out.perk=def.perk
          const l=choice([...me.worn(who),def.perk],split(who).perks);if(l){s.wear.run(who,JSON.stringify(l));worn.set(who,l)}
        }
        if(def.thing&&s.give.run(who,'thing:'+def.thing,now).changes)out.thing=def.thing
        return out
      })
    },
    give:(who,what,now)=>s.give.run(who,'thing:'+what,now).changes>0, // B2394: a thing that is of no single mission; true when it is new
    // The checkpoint of a mission left unfinished: where this player may go on from, and what they were there for.
    kept(who,id){const r=s.kept.all(who).find(r=>r.mission===id);return r?{step:r.step,seen:json(r.seen,[]),chose:json(r.chose,{})}:null},
    keep(who,id,{step,seen,chose},now){s.keep.run(who,id,step,JSON.stringify(seen),JSON.stringify(chose),now)},
    unkeep:(who,id)=>{s.unkeep.run(who,id)},
    // ---- Parties. Read again only when a member comes (party.mjs), as the server before this one may still be running.
    save(id,who,body,now){tx(()=>{s.save.run(id,JSON.stringify(body),now);s.dropWho.run(id);for(const w of who)s.who.run(w,id)})},
    drop(id){tx(()=>drop(id))},
    find(who,now){const r=s.find.get(who);return r&&now-r.at<P.fresh?{id:r.id,...json(r.body,{})}:null},
    prune(now){for(const {id} of s.old.all(now-P.fresh))tx(()=>drop(id));s.oldRuns.run(now-14*864e5)}
  }
  return me
}
