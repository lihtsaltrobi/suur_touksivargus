// B1503: the influential friends of an MP or minister (public/friends-rules.js). The seat comes from the election
// board (server/election.mjs office), never from a client. Keyed by the server identity (B1368): the uses of each
// perk and the rides per cap, the vote on each game day's bill and each friend's offence. The cash envelope and the
// vote bonus are paid here through the purse's earning path (money.earn, with its caps). The wanted level and health
// are the browser's own state, so for those perks the server keeps only the daily count and the client applies
// them. Shares the graffiti database file.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {whoOf} from './identity.mjs'
import {rules,friends,friendOf,placeOf,perks,billOf,judge,capKey,dayKey,dayEnds,offendedNow} from '../public/friends-rules.js'

// office(p): the player's seat or null; earn(uid,d,now): the purse's new state or null when refused.
export function friendStore(path=':memory:',{office=()=>null,earn=()=>null}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'friends',[`
    CREATE TABLE IF NOT EXISTS friend_uses(who TEXT, perk TEXT, day TEXT, n INTEGER, at INTEGER, PRIMARY KEY(who,perk,day));
    CREATE TABLE IF NOT EXISTS friend_votes(who TEXT, day TEXT, bill TEXT, yes INTEGER, at INTEGER, PRIMARY KEY(who,day));
    CREATE TABLE IF NOT EXISTS friend_moods(who TEXT, friend TEXT, until INTEGER, PRIMARY KEY(who,friend))`]) // B1621: step 1 is the schema from before the ledger
  const used=db.prepare('SELECT n FROM friend_uses WHERE who=? AND perk=? AND day=?')
  const use=db.prepare('INSERT INTO friend_uses(who,perk,day,n,at) VALUES (?,?,?,1,?) ON CONFLICT DO UPDATE SET n=n+1,at=excluded.at')
  const ballot=db.prepare('SELECT yes FROM friend_votes WHERE who=? AND day=?')
  const cast=db.prepare('INSERT OR IGNORE INTO friend_votes(who,day,bill,yes,at) VALUES (?,?,?,?,?)')
  const mood=db.prepare('SELECT until FROM friend_moods WHERE who=? AND friend=?')
  const sulk=db.prepare('INSERT INTO friend_moods(who,friend,until) VALUES (?,?,?) ON CONFLICT DO UPDATE SET until=excluded.until')
  const prunes=[db.prepare('DELETE FROM friend_uses WHERE at<?'),db.prepare('DELETE FROM friend_votes WHERE at<?'),db.prepare('DELETE FROM friend_moods WHERE until<?')]
  const forced=new Map() // a test server's seats by identity
  function seat(p){
    const w=whoOf(p)
    if(!w)return null
    return forced.has(w)?forced.get(w):office(p)
  }
  const n=(w,perk,day)=>used.get(w,perk,day)?.n||0
  const sore=(w,id,now)=>offendedNow(mood.get(w,id)?.until,now)
  // The office, then the friend: the {w} to act for, or an error string.
  function check(p,id,now){
    const w=whoOf(p)
    if(!w||!seat(p))return {error:'Not in office'}
    const f=typeof id==='string'&&friendOf(id)
    if(!f)return {error:'Unknown friend'}
    if(sore(w,f.id,now))return {error:'Offended'}
    return {w,f}
  }
  return {
    close:()=>db.close(),
    seat,
    // What the app shows; only the office when there is none.
    view(p,now){
      const o=seat(p)
      if(!o)return {office:null}
      const w=whoOf(p),day=dayKey(now),v=ballot.get(w,day)
      const moods={}
      for(const f of friends){const until=mood.get(w,f.id)?.until;if(offendedNow(until,now))moods[f.id]=until}
      return {office:o,day,ends:dayEnds(now),bill:billOf(now).id,voted:v?!!v.yes:null,moods,
        used:Object.fromEntries(Object.keys(perks).map(k=>[k,n(w,k,capKey(k,now))>0])),rides:n(w,'ride',day)}
    },
    // A free ride with friend id to place to: checked and counted; the drive itself is the client's taxi.
    ride(p,id,to,now){
      const {w,f,error}=check(p,id,now)
      if(error)return error
      const place=typeof to==='string'&&placeOf(to)
      if(!place)return 'No such place'
      if(p.room!=='city')return 'In the city only'
      if(n(w,'ride',dayKey(now))>=rules.rides)return 'Enough rides today'
      use.run(w,'ride',dayKey(now),now)
      return {friend:f.id,to:place.id}
    },
    // The friend's own perk, once per its cap. Returns {perk, paid, state} or an error string.
    perk(p,id,now){
      const {w,f,error}=check(p,id,now)
      if(error)return error
      if(!f.perk)return 'No perk'
      const day=capKey(f.perk,now)
      // No transaction round the purse: it writes the same file through its own connection. Node runs one
      // handler at a time, so the count cannot change between the check and the use.
      if(n(w,f.perk,day)>0)return 'Used today'
      let state=null
      if(f.perk==='cash'){state=earn(p.uid,rules.cash,now);if(!state)return 'Purse full'}
      use.run(w,f.perk,day,now)
      return {perk:f.perk,friend:f.id,paid:state?rules.cash:0,state}
    },
    // The day's bill: yes (poolt) or no. Once a game day; offends the friends who wished otherwise for a game day
    // and pays each pleased one's bonus. Returns {bill, yes, pleased, offended, paid, state} or an error string.
    vote(p,yes,now){
      const w=whoOf(p)
      if(!w||!seat(p))return 'Not in office'
      if(typeof yes!=='boolean')return 'Bad vote'
      const day=dayKey(now),bill=billOf(now)
      if(!cast.run(w,day,bill.id,yes?1:0,now).changes)return 'Already voted'
      const {pleased,offended}=judge(bill,yes)
      for(const id of offended)sulk.run(w,id,now+rules.offended)
      const d=pleased.length*rules.bonus,state=d>0?earn(p.uid,d,now):null
      return {bill:bill.id,yes,pleased,offended,paid:state?d:0,state}
    },
    // A test server may give or take a seat: 'mp', 'minister' or null; undefined goes back to the election's.
    force(p,kind){
      const w=whoOf(p)
      if(!w)return
      if(kind===undefined)forced.delete(w)
      else forced.set(w,kind==='mp'||kind==='minister'?{kind,party:'tousk',week:'test',seat:0}:null)
    },
    prune(now){prunes[0].run(now-3*864e5);prunes[1].run(now-7*864e5);prunes[2].run(now)}
  }
}
