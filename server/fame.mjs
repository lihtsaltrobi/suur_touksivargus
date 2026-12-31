// B2118: the reputation of every identity, in the five directions of public/fame-rules.js. The server alone writes it: it
// hears each pay and fine from the ledger (hear), each crime somebody saw or reported from the wanted level (act), and a
// page may only say one of the few small deeds of fame-rules.js `said`, seldom. What is heard inside a money transaction is
// queued and written by tick(), outside it. Shares the graffiti database file, so the nightly backup takes it.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {acts,done,level,scores,reasonsOf,tidy,old,keys,said} from '../public/fame-rules.js'
import {local,arrived,payBy,paid,twoLives,WARN_EVERY,high,effects} from '../public/fame-effects.js' // B2119
import {OFFSET,worn,earned} from '../public/fame-titles.js' // B2120

export const gaps={pay:20e3,crime:4e3},keptLog=6
// Money that goes out and still says something of the one who paid (or was made to).
const outs=new Set(['arrest','fine','gift-send','business-buy'])

export function fameStore(path=':memory:',{before=()=>0}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'fame',['CREATE TABLE fame(who TEXT PRIMARY KEY, book TEXT NOT NULL, log TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID','ALTER TABLE fame ADD COLUMN title INTEGER NOT NULL DEFAULT -1'])
  const get=db.prepare('SELECT book,log,title FROM fame WHERE who=?')
  const put=db.prepare('INSERT INTO fame(who,book,log,at,title) VALUES (?,?,?,?,?) ON CONFLICT(who) DO UPDATE SET book=excluded.book,log=excluded.log,at=excluded.at,title=excluded.title')
  const none=scores({},0),warned=new Map()
  const live=new Map(),queue=[] // live: who → {book, log, s, at, last: act → when, dirty}
  const parse=(t,or)=>{try{const v=JSON.parse(t);return v&&typeof v==='object'?v:or}catch{return or}}
  // The first look at an identity turns its old single score into a memory; nothing starts from nought.
  function of(who,now){
    let r=live.get(who)
    if(r){r.used=now;return r}
    const row=get.get(who),book=row?tidy(parse(row.book,{}),now):old(before(who,now),now),log=row?parse(row.log,[]):[]
    r={book,log:Array.isArray(log)?log:[],s:scores(book,now),at:now,used:now,last:new Map(),news:[],title:row?.title??-1,dirty:!row&&Object.keys(book).length>0}
    live.set(who,r);return r
  }
  // One deed of who's. gap: how soon after the same deed another one counts. Returns whether it counted.
  // at: where it was seen, from where the word of it goes round (fame-effects.js local).
  function act(who,k,now,gap=0,n=1,at=null){
    if(!who||!Object.hasOwn(acts,k)||!acts[k].step)return false
    const r=of(who,now)
    if(now-(r.last.get(k)??-Infinity)<gap)return false
    r.last.set(k,now)
    const was=scores(r.book,now);r.book=done(r.book,k,now,n);r.s=scores(r.book,now);r.at=now;r.dirty=true
    const d={};for(const s of keys)if(r.s[s]!==was[s])d[s]=r.s[s]-was[s]
    if(Object.keys(d).length){
      if(at&&Number.isFinite(at.x)){
        const e=r.news[0];if(e&&now-e.at<120e3&&Math.hypot(e.x-at.x,e.z-at.z)<2000)for(const s in d)e.d[s]=(e.d[s]||0)+d[s];else r.news.unshift({x:Math.round(at.x),z:Math.round(at.z),at:now,d:{...d}})
        r.news.length=Math.min(r.news.length,24)
      }
      const top=r.log[0]
      if(top?.k===k&&now-top.at<36e5){for(const s in d)top.d[s]=(top.d[s]||0)+d[s];top.at=now}else r.log.unshift({k,d,at:now})
      r.log.length=Math.min(r.log.length,keptLog)
    }
    return true
  }
  // The numbers as they are known where q ({uid, x, z}) stands now.
  const near=(q,now)=>{if(!q?.uid)return none;const r=of(q.uid,now);if(r.news.length)r.news=r.news.filter(e=>now-e.at<4*36e5);return local(r.s,r.news,q.x,q.z,now)}
  const view=(who,now,q)=>{const r=of(who,now),why={},here=q&&r.news.length?near({...q,uid:who},now):r.s;for(const s of keys){const q=reasonsOf(r.book,s,now);if(q.length)why[s]=q}return {s:r.s,log:r.log,why,...r.title>=0&&{title:r.title},...here!==r.s&&{near:here}}}
  return {
    act,view,near,
    // B2227: the numbers of one who may be long away: nothing is made, kept or written for the asking. null: nothing is known.
    peek(who,now){const r=live.get(who)?.book||parse(get.get(who)?.book||'null',null);return r&&scores(tidy(r,now),now)},
    // B2124: the crimes of the book are the open cases of the police file (server/record.mjs); settled ones weigh only share of what they did.
    book:(who,now)=>of(who,now).book,
    settle(who,ks,share,now){const r=of(who,now);for(const k of ks)if(r.book[k])r.book={...r.book,[k]:[Math.round(level(r.book,k,now)*share*1e4)/1e4,now]};r.s=scores(r.book,now);r.at=now;r.dirty=true;return r.s},
    // What an employer pays one of good name: a little more for the work in fame-effects.js paid.
    pay:(q,n,why,now)=>paid.has(why)?Math.round(n*payBy(near(q,now))):n,
    // A warning instead of a fine for one the police think well of, seldom. Asking uses it up.
    warns(q,now){if(!q?.uid||!high(near(q,now),'law')||now-(warned.get(q.uid)??-Infinity)<WARN_EVERY)return false;warned.set(q.uid,now);if(warned.size>5000)warned.delete(warned.keys().next().value);return true},
    // The arrest of one with two lives brings it out.
    arrested(q,now){if(q?.uid&&twoLives(of(q.uid,now).s))queue.push([q.uid,'paljastus',now,36e5,q])},
    crime:(p,k,now)=>{if(p?.uid)queue.push([p.uid,k,now,gaps.crime,{x:p.x,z:p.z}])},
    // The ledger's ear, inside its transaction: only remembered here.
    hear:(who,why,d,now)=>{if(d>0||outs.has(why))queue.push([who,why,now,gaps.pay])},
    // A deed the page says by itself: true when it counted.
    say:(who,k,now)=>Object.hasOwn(said,k)&&act(who,k,now,said[k]),
    // The title under a name tag (B2120, fame-titles.js), as a number of the snapshot; wear chooses one of the earned, -1 none.
    label:(who,now)=>{const r=of(who,now);return OFFSET+worn(r.s,r.title)},
    wear(who,i,now){const r=of(who,now);if(i!==-1&&!earned(r.s).includes(i))return false;r.title=i;r.dirty=true;return true},
    // Writes what was heard; returns the identities whose numbers changed.
    tick(now,where=()=>null){
      const changed=new Set()
      for(const [who,k,at,gap,q] of queue.splice(0))if(act(who,k,at,gap,1,q||where(who)))changed.add(who)
      for(const [who,r] of live){
        if(now-r.at>=60e3){const s=scores(r.book,now);r.at=now;if(keys.some(k=>s[k]!==r.s[k])){r.s=s;changed.add(who)}}
        if(r.dirty){r.book=tidy(r.book,now);put.run(who,JSON.stringify(r.book),JSON.stringify(r.log),now,r.title);r.dirty=false}
        else if(now-r.used>36e5)live.delete(who)
      }
      return changed
    },
    close:()=>db.close()
  }
}
