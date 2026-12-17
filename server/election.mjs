import {DatabaseSync} from 'node:sqlite'
import {rules,phaseOf,canVote,canCampaign,tally,partyOf} from '../public/election-rules.js'
import {busAt} from '../public/canvass-rules.js'
import {key} from '../public/build-rules.js'

// B918: the weekly city election. Shares the graffiti database file. Rows are keyed by the
// lower-cased game name: one party per name (switched once a week), one vote per name per week,
// leaflets capped per name per Tallinn day, and one stored result per week.
export function electionBoard(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec(`PRAGMA busy_timeout=1000;
    CREATE TABLE IF NOT EXISTS election_members(who TEXT PRIMARY KEY, name TEXT, party TEXT, week TEXT, switched INTEGER);
    CREATE TABLE IF NOT EXISTS election_votes(week TEXT, who TEXT, party TEXT, PRIMARY KEY(week,who));
    CREATE TABLE IF NOT EXISTS election_acts(week TEXT, who TEXT, day TEXT, party TEXT, n INTEGER, PRIMARY KEY(week,who,day,party));
    CREATE TABLE IF NOT EXISTS election_results(week TEXT PRIMARY KEY, winner TEXT, rows TEXT, at INTEGER)`)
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
  const old=[db.prepare('DELETE FROM election_votes WHERE week<?'),db.prepare('DELETE FROM election_acts WHERE week<?'),db.prepare('DELETE FROM election_results WHERE week<?')]
  const closed=ph=>!!result.get(ph.week)
  const shown=r=>r&&{week:r.week,winner:r.winner,rows:JSON.parse(r.rows),at:r.at}
  // Counts a week once and keeps it; true when this call stored it.
  function close(week,now){
    const t=tally(votes.all(week),acts.all(week),week)
    return store.run(week,t.winner,JSON.stringify(t.rows),now).changes>0
  }
  return {
    close:()=>db.close(),
    // Each returns an error string or null.
    join(p,party,now){
      if(!p.name)return 'Pick a name first'
      if(!partyOf(party))return 'Unknown party'
      const ph=phaseOf(now),m=member.get(key(p.name))
      if(!m){enrol.run(key(p.name),p.name,party,ph.week);return null}
      if(m.party===party)return 'Already a member'
      if(m.week===ph.week&&m.switched)return 'Once a week'
      change.run(p.name,party,ph.week,key(p.name));return null
    },
    vote(p,party,now){
      if(!p.name)return 'Pick a name first'
      if(!partyOf(party))return 'Unknown party'
      const ph=phaseOf(now)
      if(!canVote(ph)||closed(ph))return 'Voting closed'
      return cast.run(ph.week,key(p.name),party).changes?null:'Already voted'
    },
    // A leaflet at the campaign bus for your own party; the bus timeline is shared (canvass-rules.js)
    // and runs on the real clock even when a test moves the election's.
    campaign(p,now,bus=now){
      if(!p.name)return 'Pick a name first'
      const m=member.get(key(p.name)),ph=phaseOf(now)
      if(!m)return 'Join a party first'
      if(!canCampaign(ph)||closed(ph))return 'Campaign over'
      const sq=busAt(bus).square
      if(p.room!=='city'||Math.hypot(p.x-sq.x,p.z-sq.z)>rules.near)return 'Go to the campaign bus'
      if(today.get(ph.week,key(p.name),ph.day).n>=rules.perDay)return 'Enough for today'
      act.run(ph.week,key(p.name),ph.day,m.party);return null
    },
    // From the server's clock: stores the week's result once voting closes; true when it is new.
    tick(now){
      const ph=phaseOf(now)
      for(const q of old)q.run(phaseOf(now-28*864e5).week)
      return ph.phase==='result'&&close(ph.week,now)
    },
    // A test server may count the current week early.
    force:now=>close(phaseOf(now).week,now),
    view(p,now){
      const ph=phaseOf(now),m=p?.name&&member.get(key(p.name)),done=result.get(ph.week)
      const last=shown(latest.get())
      return {...ph,closed:!!done,policy:last?.winner??null,last,
        live:tally([],acts.all(ph.week),ph.week).rows.map(r=>({id:r.id,acts:r.acts})),
        me:{party:m?.party??null,canSwitch:!m||m.week!==ph.week||!m.switched,voted:p?.name&&ballot.get(ph.week,key(p.name))?.party||null,
          today:p?.name?today.get(ph.week,key(p.name),ph.day).n:0}}
    }
  }
}
