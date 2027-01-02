import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {randomInt} from 'node:crypto'
import {math,scoreRound,weekKey,rollover,ranked,holds,sunday} from '../public/math-rules.js'
import {whoOf,byOf,legacy} from './identity.mjs'

// B924: the Peastarvutus contest. Shares the graffiti database file. A round is a seed the
// server deals and remembers; the answers come back and are scored here. The week's best per
// identity (B1368) is kept, and at the week's end its winner becomes the Prangli house holder.
export function mathContest(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'math',[`
    CREATE TABLE IF NOT EXISTS math_scores(week TEXT, who TEXT, name TEXT, score INTEGER, correct INTEGER, at INTEGER, PRIMARY KEY(week,who));
    CREATE TABLE IF NOT EXISTS math_meta(k TEXT PRIMARY KEY, v TEXT)`]) // B1621: step 1 is the schema from before the ledger
  const get=db.prepare('SELECT v FROM math_meta WHERE k=?'),put=db.prepare('INSERT OR REPLACE INTO math_meta(k,v) VALUES (?,?)')
  const rows=db.prepare('SELECT who,name,score,correct,at FROM math_scores WHERE week=?')
  const adopt=db.prepare(`UPDATE OR IGNORE math_scores SET who=? WHERE who=? AND ${legacy}`) // scores from before B1368
  const best=db.prepare('SELECT score FROM math_scores WHERE week=? AND who=?')
  const save=db.prepare('INSERT OR REPLACE INTO math_scores(week,who,name,score,correct,at) VALUES (?,?,?,?,?,?)')
  const clear=db.prepare('DELETE FROM math_scores WHERE week<>?')
  const rounds=new Map() // player id -> {seed,start}
  let skew=0 // test servers only: moves the contest's clock to force a week rollover
  const meta=k=>{const v=get.get(k)?.v;return v?JSON.parse(v):null}
  // Every read first settles a week that has ended.
  function tick(now){
    const cur=weekKey(now+skew),week=meta('week')
    if(!week){put.run('week',JSON.stringify(cur));return cur}
    const r=rollover(week,rows.all(week),cur)
    if(r){put.run('week',JSON.stringify(r.week));put.run('holder',JSON.stringify(r.holder));clear.run(r.week)}
    return cur
  }
  function view(now){
    const cur=tick(now),h=meta('holder'),live=h&&h.week===cur
    return {week:cur,until:sunday(cur),board:ranked(rows.all(cur)).slice(0,math.top).map(({name,score,correct})=>({name,score,correct})),
      holder:live?{name:h.name,until:sunday(h.week),by:byOf(h.who)}:null}
  }
  // A holder from before B1368 has only a name; the first identity entering under it keeps the house.
  function enters(p,now){
    const cur=tick(now),h=meta('holder'),who=whoOf(p)
    if(!who||!holds(h,cur,p.name,who))return false
    if(!h.who)put.run('holder',JSON.stringify({...h,who}))
    return true
  }
  return {
    close:()=>db.close(),view,
    // B2439: this week's table as who sees it (other-boards.mjs).
    table(who,now){const l=ranked(rows.all(tick(now))),i=l.findIndex(r=>r.who===who);return {n:l.length,top:l.slice(0,10).map(r=>({name:r.name,score:r.score,you:r.who===who})),mine:i<0?null:{value:l[i].score,rank:i+1}}},
    holds:enters,
    shift(ms){skew+=ms},
    start(p,now){
      if(!p.name)return {error:'Pick a name first'}
      const last=rounds.get(p.id)
      if(last&&now-last.start<2000)return {error:'Wait a moment'}
      const round={seed:randomInt(2**31),start:now}
      rounds.set(p.id,round)
      return {seed:round.seed,seconds:math.seconds}
    },
    // One submission per dealt seed; only the round's own player can hand it in.
    submit(p,answers,now){
      const round=rounds.get(p.id)
      if(!round)return {error:'No round'}
      rounds.delete(p.id)
      const elapsed=now-round.start
      if(elapsed>(math.seconds*1000)+math.late)return {error:'Too late'}
      const r=scoreRound(round.seed,answers,elapsed)
      if(r.error||!p.name)return r.error?r:{error:'Pick a name first'}
      const who=whoOf(p)
      if(!who)return {error:'Not signed in'}
      const cur=tick(now);adopt.run(who,p.name.trim().toLowerCase())
      const old=best.get(cur,who)?.score??-1
      if(r.score>old)save.run(cur,who,p.name,r.score,r.correct,now)
      return {...r,best:Math.max(r.score,old)}
    },
    forget:id=>rounds.delete(id)
  }
}
