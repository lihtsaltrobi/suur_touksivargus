// B1503: the influential friends of an MP or minister (public/friends-rules.js). The seat comes from the election
// board (server/election.mjs office), never from a client. Keyed by the server identity (B1368): the uses of each
// perk and the rides per cap, the vote on each game day's bill and each friend's offence. The cash envelope and the
// vote bonus are paid here through the purse's earning path (money.earn, with its caps). The wanted level and health
// are the browser's own state, so for those perks the server keeps only the daily count and the client applies
// them. Shares the graffiti database file.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {whoOf,byOf} from './identity.mjs'
import {rules,friends,friendOf,placeOf,perks,billOf,judge,capKey,dayKey,gameDay,dayEnds,offendedNow,cashOf,houseOf,countOf,passed,thanks} from '../public/friends-rules.js'

// office(p): the player's seat or null; earn(uid,d,now): the purse's new state or null when refused. from: when the new terms begin (B2248);
// money: the purse, whose connection and transaction are used, so that a bill's thanks are paid once.
export function friendStore(path=':memory:',{office=()=>null,earn=()=>null,money=null,from=money?.passive?.from||0,rand=Math.random}={}){
  const own=money?.db?null:new DatabaseSync(path),db=own||money.db,tx=money?.batch||(fn=>fn())
  own?.exec('PRAGMA busy_timeout=1000')
  migrate(db,'friends',[`
    CREATE TABLE IF NOT EXISTS friend_uses(who TEXT, perk TEXT, day TEXT, n INTEGER, at INTEGER, PRIMARY KEY(who,perk,day));
    CREATE TABLE IF NOT EXISTS friend_votes(who TEXT, day TEXT, bill TEXT, yes INTEGER, at INTEGER, PRIMARY KEY(who,day));
    CREATE TABLE IF NOT EXISTS friend_moods(who TEXT, friend TEXT, until INTEGER, PRIMARY KEY(who,friend))`, // B1621: step 1 is the schema from before the ledger
    // B2248: the house of a game day (day: its number) and the votes that wait for its count: thanks: what a pleased friend gives if it ends their way
    `CREATE TABLE friend_house(day INTEGER PRIMARY KEY, yes INTEGER NOT NULL, no INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE friend_call(who TEXT NOT NULL, day INTEGER NOT NULL, bill TEXT NOT NULL, yes INTEGER NOT NULL, seats INTEGER NOT NULL, thanks INTEGER NOT NULL, paid INTEGER, PRIMARY KEY(who,day)) WITHOUT ROWID`])
  const used=db.prepare('SELECT n FROM friend_uses WHERE who=? AND perk=? AND day=?')
  const use=db.prepare('INSERT INTO friend_uses(who,perk,day,n,at) VALUES (?,?,?,1,?) ON CONFLICT DO UPDATE SET n=n+1,at=excluded.at')
  const ballot=db.prepare('SELECT yes FROM friend_votes WHERE who=? AND day=?')
  const cast=db.prepare('INSERT OR IGNORE INTO friend_votes(who,day,bill,yes,at) VALUES (?,?,?,?,?)')
  const mood=db.prepare('SELECT until FROM friend_moods WHERE who=? AND friend=?')
  const sulk=db.prepare('INSERT INTO friend_moods(who,friend,until) VALUES (?,?,?) ON CONFLICT DO UPDATE SET until=excluded.until')
  const prunes=[db.prepare('DELETE FROM friend_uses WHERE at<?'),db.prepare('DELETE FROM friend_votes WHERE at<?'),db.prepare('DELETE FROM friend_moods WHERE until<?')]
  const house=db.prepare('SELECT * FROM friend_house WHERE day=?'),build=db.prepare('INSERT OR IGNORE INTO friend_house(day,yes,no) VALUES (?,?,?)'),finish=db.prepare('UPDATE friend_house SET yes=?,no=?,done=1 WHERE day=?')
  const call=db.prepare('INSERT INTO friend_call(who,day,bill,yes,seats,thanks) VALUES (?,?,?,?,?,?)'),calls=db.prepare('SELECT yes,seats FROM friend_call WHERE day=? ORDER BY who')
  const waits=db.prepare('SELECT * FROM friend_call WHERE paid IS NULL AND day<? ORDER BY day,who'),settled=db.prepare('UPDATE friend_call SET paid=? WHERE who=? AND day=?')
  const last=db.prepare('SELECT c.*,h.yes AS up,h.no AS down FROM friend_call c JOIN friend_house h ON h.day=c.day WHERE c.who=? AND c.paid IS NOT NULL ORDER BY c.day DESC LIMIT 1')
  prunes.push(db.prepare('DELETE FROM friend_call WHERE paid IS NOT NULL AND day<?'),db.prepare('DELETE FROM friend_house WHERE day<?'))
  // The house as the day began; who looks first draws it.
  function houseAt(day){let h=house.get(day);if(!h){const o=houseOf(rand);build.run(day,o.yes,o.no);h=house.get(day)}return h}
  const countAt=day=>countOf(houseAt(day),calls.all(day))
  const result=r=>({bill:r.bill,yes:!!r.yes,up:r.up,down:r.down,paid:r.paid})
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
    close:()=>own?.close(),turn:from,
    seat,
    // What the app shows; only the office when there is none.
    view(p,now){
      const o=seat(p)
      if(!o)return {office:null}
      const w=whoOf(p),day=dayKey(now),v=ballot.get(w,day)
      const moods={}
      for(const f of friends){const until=mood.get(w,f.id)?.until;if(offendedNow(until,now))moods[f.id]=until}
      const r=last.get(w)
      return {office:o,day,ends:dayEnds(now),bill:billOf(now).id,voted:v?!!v.yes:null,moods,turn:from,...now>=from&&{house:countAt(gameDay(now)),seats:rules.seats[o.kind],last:r?result(r):null},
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
      const sum=cashOf(now,from)
      if(f.perk==='cash'){state=earn(p.uid,sum,now);if(!state)return 'Purse full'}
      use.run(w,f.perk,day,now)
      return {perk:f.perk,friend:f.id,paid:state?sum:0,state}
    },
    // The day's bill: yes (poolt) or no. Once a game day; offends the friends who wished otherwise for a game day.
    // A pleased one thanks when the day is over and the bill has ended the way they wanted (tick; before the new terms at once). Returns {bill, yes, pleased, offended, paid, state} or an error string.
    vote(p,yes,now){
      const w=whoOf(p)
      if(!w||!seat(p))return 'Not in office'
      if(typeof yes!=='boolean')return 'Bad vote'
      const seats=rules.seats[seat(p).kind]||rules.seats.mp
      const day=dayKey(now),bill=billOf(now)
      if(!cast.run(w,day,bill.id,yes?1:0,now).changes)return 'Already voted'
      const {pleased,offended}=judge(bill,yes)
      for(const id of offended)sulk.run(w,id,now+rules.offended)
      if(now>=from){
        const day=gameDay(now),sum=pleased.length?thanks(countAt(day),yes):0
        call.run(w,day,bill.id,yes?1:0,seats,sum)
        return {bill:bill.id,yes,pleased,offended,paid:0,waits:sum,state:null}
      }
      const d=pleased.length*rules.was.bonus,state=d>0?earn(p.uid,d,now):null
      return {bill:bill.id,yes,pleased,offended,paid:state?d:0,state}
    },
    // The bills of the days that are over: the house is counted once, and every friend whose side has won thanks. [{who, last, state}]
    tick(now){
      const out=[],today=gameDay(now),rows=waits.all(today)
      for(const r of rows)tx(()=>{
        let h=houseAt(r.day)
        if(!h.done){const c=countOf(h,calls.all(r.day),rand);finish.run(c.yes,c.no,r.day);h=house.get(r.day)}
        const won=passed(h)===!!r.yes,state=won&&r.thanks>0?earn(byOf(r.who),r.thanks,now):null
        if(won&&r.thanks>0&&!state)return // the purse's caps: tried again
        settled.run(won?r.thanks:0,r.who,r.day);out.push({who:byOf(r.who),state,last:result({...r,up:h.yes,down:h.no,paid:won?r.thanks:0})})
      })
      return out
    },
    // A test server may give or take a seat: 'mp', 'minister' or null; undefined goes back to the election's.
    force(p,kind){
      const w=whoOf(p)
      if(!w)return
      if(kind===undefined)forced.delete(w)
      else forced.set(w,kind==='mp'||kind==='minister'?{kind,party:'tousk',week:'test',seat:0}:null)
    },
    prune(now){prunes[0].run(now-3*864e5);prunes[1].run(now-7*864e5);prunes[2].run(now);prunes[3].run(gameDay(now)-200);prunes[4].run(gameDay(now)-200)}
  }
}
