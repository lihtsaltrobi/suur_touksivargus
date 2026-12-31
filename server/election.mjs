import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {rules,phaseOf,canVote,canCampaign,tally,partyOf} from '../public/election-rules.js'
import {busAt} from '../public/canvass-rules.js'
import {whoOf,legacy} from './identity.mjs'
import {key} from '../public/build-rules.js'

// B918: the weekly city election. Shares the graffiti database file. Rows are keyed by the player's
// server-issued identity (B1368, server/identity.mjs), not the name a client sends: one party per
// identity (switched once a week), one vote per identity per week, leaflets capped per identity per
// Tallinn day, and one stored result per week. The name is kept for show only.
export function electionBoard(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'election',[`
    CREATE TABLE IF NOT EXISTS election_members(who TEXT PRIMARY KEY, name TEXT, party TEXT, week TEXT, switched INTEGER);
    CREATE TABLE IF NOT EXISTS election_votes(week TEXT, who TEXT, party TEXT, PRIMARY KEY(week,who));
    CREATE TABLE IF NOT EXISTS election_acts(week TEXT, who TEXT, day TEXT, party TEXT, n INTEGER, PRIMARY KEY(week,who,day,party));
    CREATE TABLE IF NOT EXISTS election_results(week TEXT PRIMARY KEY, winner TEXT, rows TEXT, at INTEGER)`]) // B1621: step 1 is the schema from before the ledger
  const member=db.prepare('SELECT * FROM election_members WHERE who=?')
  const enrol=db.prepare('INSERT INTO election_members(who,name,party,week,switched) VALUES (?,?,?,?,0)')
  const change=db.prepare('UPDATE election_members SET name=?,party=?,week=?,switched=1 WHERE who=?')
  const cast=db.prepare('INSERT OR IGNORE INTO election_votes(week,who,party) VALUES (?,?,?)')
  const ballot=db.prepare('SELECT party FROM election_votes WHERE week=? AND who=?')
  const votes=db.prepare('SELECT party FROM election_votes WHERE week=?')
  const acts=db.prepare('SELECT party,SUM(n) n FROM election_acts WHERE week=? GROUP BY party')
  const today=db.prepare('SELECT COALESCE(SUM(n),0) n FROM election_acts WHERE week=? AND who=? AND day=?')
  const act=db.prepare('INSERT INTO election_acts(week,who,day,party,n) VALUES (?,?,?,?,1) ON CONFLICT DO UPDATE SET n=n+1')
  const result=db.prepare('SELECT * FROM election_results WHERE week=?')
  const latest=db.prepare('SELECT * FROM election_results ORDER BY week DESC LIMIT 1')
  const store=db.prepare('INSERT OR IGNORE INTO election_results(week,winner,rows,at) VALUES (?,?,?,?)')
  // B1503: who sits for the last counted winner: its members who voted or leafleted for it that week.
  const tookPart=db.prepare('SELECT 1 FROM election_votes WHERE week=? AND who=? AND party=? UNION ALL SELECT 1 FROM election_acts WHERE week=? AND who=? AND party=? AND n>0 LIMIT 1')
  const busiest=db.prepare('SELECT who,SUM(n) n FROM election_acts WHERE week=? AND party=? GROUP BY who HAVING n>0 ORDER BY n DESC,who LIMIT ?')
  const old=[db.prepare('DELETE FROM election_votes WHERE week<?'),db.prepare('DELETE FROM election_acts WHERE week<?'),db.prepare('DELETE FROM election_results WHERE week<?')]
  // Rows from before B1368 are keyed by the lower-cased name; the first identity acting under it adopts them.
  const adopts=['election_members','election_votes','election_acts'].map(t=>db.prepare(`UPDATE OR IGNORE ${t} SET who=? WHERE who=? AND ${legacy}`))
  // The identity's key after adopting its name's old rows, or an error string.
  function who(p){
    if(!p.name)return {error:'Pick a name first'}
    const w=whoOf(p)
    if(!w)return {error:'Not signed in'}
    for(const q of adopts)q.run(w,key(p.name))
    return {w}
  }
  const closed=ph=>!!result.get(ph.week)
  const shown=r=>r&&{week:r.week,winner:r.winner,rows:JSON.parse(r.rows),at:r.at}
  // Counts a week once and keeps it; true when this call stored it.
  function close(week,now){
    const t=tally(votes.all(week),acts.all(week),week)
    return store.run(week,t.winner,JSON.stringify(t.rows),now).changes>0
  }
  return {
    close:()=>db.close(),
    partyOf:p=>{const w=whoOf(p);return w&&member.get(w)?.party||''}, // B2121
    // Each returns an error string or null.
    join(p,party,now){
      const {w,error}=who(p)
      if(error)return error
      if(!partyOf(party))return 'Unknown party'
      const ph=phaseOf(now),m=member.get(w)
      if(!m){enrol.run(w,p.name,party,ph.week);return null}
      if(m.party===party)return 'Already a member'
      if(m.week===ph.week&&m.switched)return 'Once a week'
      change.run(p.name,party,ph.week,w);return null
    },
    vote(p,party,now){
      const {w,error}=who(p)
      if(error)return error
      if(!partyOf(party))return 'Unknown party'
      const ph=phaseOf(now)
      if(!canVote(ph)||closed(ph))return 'Voting closed'
      return cast.run(ph.week,w,party).changes?null:'Already voted'
    },
    // A leaflet at the campaign bus for your own party; the bus timeline is shared (canvass-rules.js)
    // and runs on the real clock even when a test moves the election's.
    campaign(p,now,bus=now){
      const {w,error}=who(p)
      if(error)return error
      const m=member.get(w),ph=phaseOf(now)
      if(!m)return 'Join a party first'
      if(!canCampaign(ph)||closed(ph))return 'Campaign over'
      const sq=busAt(bus).square
      if(p.room!=='city'||Math.hypot(p.x-sq.x,p.z-sq.z)>rules.near)return 'Go to the campaign bus'
      if(today.get(ph.week,w,ph.day).n>=rules.perDay)return 'Enough for today'
      act.run(ph.week,w,ph.day,m.party);return null
    },
    // From the server's clock: stores the week's result once voting closes; true when it is new.
    tick(now){
      const ph=phaseOf(now)
      for(const q of old)q.run(phaseOf(now-28*864e5).week)
      return ph.phase==='result'&&close(ph.week,now)
    },
    // B1503: the player's seat from the last counted week: null, or {kind:'mp'|'minister', party, week, seat}.
    // A member of the winner who voted or leafleted for it that week is an MP; the winner's `ministers` busiest
    // leafleters are ministers (seat: their rank). Switching party gives the seat up.
    office(p,ministers=3){
      const w=whoOf(p),last=latest.get()
      if(!w||!last?.winner)return null
      const m=member.get(w)
      if(m?.party!==last.winner||!tookPart.get(last.week,w,last.winner,last.week,w,last.winner))return null
      const seat=busiest.all(last.week,last.winner,ministers).findIndex(r=>r.who===w)
      return {kind:seat>=0?'minister':'mp',party:last.winner,week:last.week,seat:Math.max(0,seat)}
    },
    // A test server may count the current week early.
    force:now=>close(phaseOf(now).week,now),
    view(p,now){
      const ph=phaseOf(now),w=whoOf(p),m=w&&member.get(w),done=result.get(ph.week)
      const last=shown(latest.get())
      return {...ph,closed:!!done,policy:last?.winner??null,last,
        live:tally([],acts.all(ph.week),ph.week).rows.map(r=>({id:r.id,acts:r.acts})),
        me:{party:m?.party??null,canSwitch:!m||m.week!==ph.week||!m.switched,voted:w&&ballot.get(ph.week,w)?.party||null,
          today:w?today.get(ph.week,w,ph.day).n:0}}
    }
  }
}
