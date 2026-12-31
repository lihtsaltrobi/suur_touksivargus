// B2118: the reputation of every identity, in the five directions of public/fame-rules.js. The server alone writes it: it
// hears each pay and fine from the ledger (hear), each crime somebody saw or reported from the wanted level (act), and a
// page may only say one of the few small deeds of fame-rules.js `said`, seldom. What is heard inside a money transaction is
// queued and written by tick(), outside it. Shares the graffiti database file, so the nightly backup takes it.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {acts,done,scores,single,reasonsOf,tidy,old,keys,said} from '../public/fame-rules.js'

export const gaps={pay:20e3,crime:4e3},keptLog=6
// Money that goes out and still says something of the one who paid (or was made to).
const outs=new Set(['arrest','fine','gift-send','business-buy'])

export function fameStore(path=':memory:',{before=()=>0}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'fame',['CREATE TABLE fame(who TEXT PRIMARY KEY, book TEXT NOT NULL, log TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID'])
  const get=db.prepare('SELECT book,log FROM fame WHERE who=?')
  const put=db.prepare('INSERT INTO fame(who,book,log,at) VALUES (?,?,?,?) ON CONFLICT(who) DO UPDATE SET book=excluded.book,log=excluded.log,at=excluded.at')
  const live=new Map(),queue=[] // live: who → {book, log, s, at, last: act → when, dirty}
  const parse=(t,or)=>{try{const v=JSON.parse(t);return v&&typeof v==='object'?v:or}catch{return or}}
  // The first look at an identity turns its old single score into a memory; nothing starts from nought.
  function of(who,now){
    let r=live.get(who)
    if(r){r.used=now;return r}
    const row=get.get(who),book=row?tidy(parse(row.book,{}),now):old(before(who,now),now),log=row?parse(row.log,[]):[]
    r={book,log:Array.isArray(log)?log:[],s:scores(book,now),at:now,used:now,last:new Map(),dirty:!row&&Object.keys(book).length>0}
    live.set(who,r);return r
  }
  // One deed of who's. gap: how soon after the same deed another one counts. Returns whether it counted.
  function act(who,k,now,gap=0,n=1){
    if(!who||!Object.hasOwn(acts,k)||!acts[k].step)return false
    const r=of(who,now)
    if(now-(r.last.get(k)??-Infinity)<gap)return false
    r.last.set(k,now)
    const was=scores(r.book,now);r.book=done(r.book,k,now,n);r.s=scores(r.book,now);r.at=now;r.dirty=true
    const d={};for(const s of keys)if(r.s[s]!==was[s])d[s]=r.s[s]-was[s]
    if(Object.keys(d).length){
      const top=r.log[0]
      if(top?.k===k&&now-top.at<36e5){for(const s in d)top.d[s]=(top.d[s]||0)+d[s];top.at=now}else r.log.unshift({k,d,at:now})
      r.log.length=Math.min(r.log.length,keptLog)
    }
    return true
  }
  const view=(who,now)=>{const r=of(who,now),why={};for(const s of keys){const q=reasonsOf(r.book,s,now);if(q.length)why[s]=q}return {s:r.s,log:r.log,why}}
  return {
    act,view,
    crime:(p,k,now)=>{if(p?.uid)queue.push([p.uid,k,now,gaps.crime])},
    // The ledger's ear, inside its transaction: only remembered here.
    hear:(who,why,d,now)=>{if(d>0||outs.has(why))queue.push([who,why,now,gaps.pay])},
    // A deed the page says by itself: true when it counted.
    say:(who,k,now)=>Object.hasOwn(said,k)&&act(who,k,now,said[k]),
    // The number under a name tag (the five as one, until the titles of B2120).
    label:(who,now)=>single(of(who,now).s),
    // Writes what was heard; returns the identities whose numbers changed.
    tick(now){
      const changed=new Set()
      for(const [who,k,at,gap] of queue.splice(0))if(act(who,k,at,gap))changed.add(who)
      for(const [who,r] of live){
        if(now-r.at>=60e3){const s=scores(r.book,now);r.at=now;if(keys.some(k=>s[k]!==r.s[k])){r.s=s;changed.add(who)}}
        if(r.dirty){r.book=tidy(r.book,now);put.run(who,JSON.stringify(r.book),JSON.stringify(r.log),now);r.dirty=false}
        else if(now-r.used>36e5)live.delete(who)
      }
      return changed
    },
    close:()=>db.close()
  }
}
