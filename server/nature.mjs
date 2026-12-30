// B2100: who has seen which bird, on the server (public/nature-rules.js: the books, public/birds-rules.js: the birds). The page says „I
// have seen this one at this place"; here the player's own position, the season and the hour are looked at. It lies in the graffiti
// database file: for each identity the kinds seen, the hints bought, the books and the prizes had.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as N from '../public/nature-rules.js'

export function natureBook(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'nature',[`CREATE TABLE IF NOT EXISTS nature_seen(who TEXT NOT NULL, book TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,book,kind));
    CREATE TABLE IF NOT EXISTS nature_have(who TEXT NOT NULL, book TEXT NOT NULL, what TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,book,what))`])
  const seen=db.prepare('SELECT kind,n,at FROM nature_seen WHERE who=? AND book=?'),have=db.prepare('SELECT what FROM nature_have WHERE who=? AND book=? ORDER BY at')
  const put=db.prepare('INSERT INTO nature_seen(who,book,kind,n,at) VALUES (?,?,?,1,?) ON CONFLICT(who,book,kind) DO UPDATE SET n=n+1'),own=db.prepare('INSERT OR IGNORE INTO nature_have(who,book,what,at) VALUES (?,?,?,?)')
  return {
    // {own: the book is theirs, seen: {kind:{n,at}}, hints: [kind], steps: [kinds of a prize had]}
    view(who,book){
      const got=have.all(who,book).map(r=>r.what)
      return {own:got.includes('book'),seen:Object.fromEntries(seen.all(who,book).map(r=>[r.kind,{n:r.n,at:r.at}])),hints:got.filter(w=>w.startsWith('hint:')).map(w=>w.slice(5)),steps:got.filter(w=>w.startsWith('step:')).map(w=>+w.slice(5))}
    },
    see:(who,book,kind,now)=>{put.run(who,book,kind,now)},
    give:(who,book,what,now)=>own.run(who,book,what,now).changes>0,
    close:()=>db.close()
  }
}
const again=20e3 // ms before the same kind counts for the same person once more
// here(now): nowAt() of fish-rules.js. money: {fee(who,n,now,reason), once(who,key,n,now,reason)}. open: a DEBUG or test server.
export function natureDesk({store,here:town,money,random=Math.random,open=false}){
  const last=new Map();let set=null
  const here=now=>set||town(now)
  const free=p=>p.room==='city'&&!!p.uid
  function see(p,book,kind,id,now){
    const b=N.books[book],q=b.rules.placeOf(id)
    if(!free(p)||!q||q.kind!==kind||!b.rules.about(kind,here(now))||Math.hypot(p.x-q.x,p.z-q.z)>b.rules.reach(q))return null
    const key=p.uid+book+kind
    if(now-(last.get(key)||-1e9)<again)return null
    last.set(key,now)
    const was=store.view(p.uid,book),first=!was.seen[kind]
    store.see(p.uid,book,kind,now)
    if(!first)return {book,kind,first,n:was.seen[kind].n+1}
    const paid=money.once(p.uid,'nature:'+book+':'+kind,b.rules.kinds[kind].pay,now,'nature'),many=Object.keys(was.seen).filter(k=>b.rules.kinds[k]).length+1
    return {book,kind,first,n:1,many,of:N.total(book),pay:paid?.n||0,state:paid?.state,lead:!was.own&&many===1}
  }
  return {
    // The hour and the season for a check, on an open server only: {h, season}.
    wish(o){if(open&&Number.isFinite(o.h)&&typeof o.season==='string')set={h:o.h,season:o.season}},
    // What a player saw is seen by who stands beside them too: beside(p) gives those.
    see(p,o,now,beside=[]){
      if(!N.isBook(o.book)||typeof o.kind!=='string'||!Object.hasOwn(N.books[o.book].rules.kinds,o.kind)||typeof o.at!=='string')return []
      const mine=see(p,o.book,o.kind,o.at,now)
      if(!mine)return []
      return [[p,mine],...beside.map(q=>[q,see(q,o.book,o.kind,o.at,now)]).filter(([,r])=>r).map(([q,r])=>[q,{...r,with:p.name}])]
    },
    view:(p,book)=>N.isBook(book)&&p.uid?{book,...store.view(p.uid,book)}:null,
    // At the desk of who sells it: {what:'book'|'hint'|'prize'}. Answers {book, …, state} or {error}.
    desk(p,o,now){
      if(!N.isBook(o.book)||!p.uid)return null
      const b=N.books[o.book],v=store.view(p.uid,o.book)
      if(p.room!==b.room)return {error:'Seda saab ainult kohapeal'}
      if(o.what==='book'){
        if(v.own)return {error:'Raamat on sul juba olemas'}
        const state=money.fee(p.uid,b.price,now,'shop')
        if(!state)return {error:'Raamat maksab €'+b.price}
        store.give(p.uid,o.book,'book',now);return {got:'book',state}
      }
      if(o.what==='hint'){
        const left=N.hintable(o.book,v.seen,v.hints,here(now))
        if(!left.length)return {error:'Kõik vihjed on sul juba käes. Nüüd tuleb ainult vaadata.'}
        const kind=left[Math.min(left.length-1,Math.floor(random()*left.length))],state=money.fee(p.uid,b.hint,now,'shop')
        if(!state)return {error:'Vihje maksab €'+b.hint}
        store.give(p.uid,o.book,'hint:'+kind,now);return {got:'hint',kind,state}
      }
      if(o.what==='prize'){
        if(!v.own)return {error:'Auhinna jaoks on vaja raamatut, sinna lüüakse tempel'}
        const many=Object.keys(v.seen).filter(k=>b.rules.kinds[k]).length,step=N.steps(o.book).find(([m])=>many>=m&&!v.steps.includes(m))
        if(!step)return {error:'Järgmise auhinnani on veel natuke vaadata'}
        const paid=money.once(p.uid,'nature-step:'+o.book+':'+step[0],step[1],now,'nature')
        if(!paid)return {error:'Kassa on hetkel kinni, proovi uuesti'}
        store.give(p.uid,o.book,'step:'+step[0],now)
        return {got:'prize',step:step[0],pay:paid.n,all:many>=N.total(o.book),state:paid.state}
      }
      return null
    },
    tick(now){for(const [k,t] of last)if(now-t>again)last.delete(k)}
  }
}
