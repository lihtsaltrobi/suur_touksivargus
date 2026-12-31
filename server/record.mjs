// B2124: the police file of each identity (public/record-rules.js). The crimes are those of the reputation's book (server/fame.mjs), kept once;
// here is only what the police remember beside them: a picture, the car, the clothes, the parts of the country. The server alone writes it,
// from what it judged or heard as a crime. Settling a case lowers its weight in the book, and with it the direction Seadus. Shares the
// graffiti database file.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as R from '../public/record-rules.js'
import {traits} from '../public/known-rules.js'

export function recordStore(path=':memory:',{fame,money,area=()=>'',rand=Math.random}={}){
  const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'record',['CREATE TABLE record(who TEXT PRIMARY KEY, file TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID'])
  const get=db.prepare('SELECT file FROM record WHERE who=?'),put=db.prepare('INSERT INTO record(who,file,at) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET file=excluded.file,at=excluded.at')
  const live=new Map(),changed=new Set()
  function of(who){
    let f=live.get(who);if(f)return f
    try{f={...R.none(),...JSON.parse(get.get(who)?.file||'{}')}}catch{f=R.none()}
    if(live.size>3000)live.clear()
    live.set(who,f);return f
  }
  function save(who,f,now){live.set(who,f);put.run(who,JSON.stringify(f),now);changed.add(who)}
  const law=(p,now)=>fame.near(p,now).law
  const settle=(who,share,now,ks=R.kinds)=>{fame.settle(who,ks,share,now);changed.add(who)}
  const me={
    traits,
    rank:(who,now)=>R.rankOf(fame.book(who,now),now),
    // A chase of p begins with crime k: what the police know from the file at once, and whether they come armed (server/wanted.mjs begins).
    begins(p,k,looks,now){
      if(!p.uid)return null
      const rank=me.rank(p.uid,now)
      return {known:R.recalls(of(p.uid),rank,p,looks,now),armed:R.armedFor(rank,p,k)}
    },
    // A crime somebody saw or reported.
    crime(p,k,looks,now){
      if(!p?.uid||!R.cases[k])return
      const f=of(p.uid),next=R.filed(f,p,looks,area(p.x,p.z),now)
      if(next!==f)save(p.uid,next,now);else changed.add(p.uid)
    },
    // An arrest takes a picture. One who gave themselves up is judged more mildly for what they did in this chase.
    caught(p,gave,deeds,now){
      if(!p?.uid)return
      save(p.uid,{...of(p.uid),photo:now},now)
      if(gave){settle(p.uid,R.GAVE,now,deeds.filter(k=>R.cases[k]));fame.act(p.uid,'surrender',now,60e3)}
    },
    // A friend in the police loses the heaviest case that is not violence. Returns the crime, or ''.
    favour(who,now){
      const e=R.open(fame.book(who,now),now).find(e=>!e[2]);if(!e)return ''
      settle(who,R.left.fine,now,[e[0]]);return e[0]
    },
    // The fine for everything but violence, at once. {ok, paid, state} or {ok:false, why}.
    pay(p,now){
      const n=R.fineOf(fame.book(p.uid,now),now);if(!n)return {ok:false,why:'pole'}
      const state=money.adjust(p.uid,-n,now,'cash','bourse','toimik');if(!state)return {ok:false,why:'raha',n}
      settle(p.uid,R.left.fine,now,R.kinds.filter(k=>!R.cases[k].hurt));return {ok:true,did:'trahv',n,state}
    },
    // The hearing. plea: they admit it all and pay; else it is drawn, by the chance the page showed too.
    court(p,{plea,lawyer},now){
      const f=of(p.uid),book=fame.book(p.uid,now),fine=R.pleaOf(book,now)
      if(!fine)return {ok:false,why:'pole'}
      if(now-(f.court||0)<R.COURT_GAP)return {ok:false,why:'ootab',at:f.court+R.COURT_GAP}
      if(plea){
        const state=money.adjust(p.uid,-fine,now,'cash','bourse','kohus');if(!state)return {ok:false,why:'raha',n:fine}
        save(p.uid,{...R.none(),court:now},now);settle(p.uid,R.left.plea,now);return {ok:true,did:'tunnistas',n:fine,state}
      }
      let state=null
      if(lawyer){state=money.adjust(p.uid,-R.LAWYER,now,'cash','bourse','advokaat');if(!state)return {ok:false,why:'raha',n:R.LAWYER}}
      const won=rand()<R.chance(book,f,law(p,now),lawyer,now)
      if(won){save(p.uid,{...R.none(),court:now},now);settle(p.uid,R.left.won,now);return {ok:true,did:'õigeks',n:0,state}}
      const paid=money.fine(p.uid,R.lostOf(book,now),now,'kohus')
      save(p.uid,{...f,court:now},now);settle(p.uid,R.left.lost,now)
      return {ok:true,did:'süüdi',n:paid?.took||0,state:paid?.state||state}
    },
    view(p,now,looks={}){
      const f=of(p.uid),book=fame.book(p.uid,now),l=law(p,now)
      return {rank:R.rankOf(book,now),open:R.open(book,now).map(([k,n])=>[k,Math.round(n*100)/100]),days:R.daysLeft(book,now),photo:f.photo||0,
        cars:R.usual(f.cars,now),areas:R.usual(f.areas,now),clothes:R.usual(f.clothes,now).length,same:R.listed(f.clothes,looks.clothes,now),
        fine:R.fineOf(book,now),plea:R.pleaOf(book,now),lost:R.lostOf(book,now),chance:[R.chance(book,f,l,false,now),R.chance(book,f,l,true,now)],
        ...now-(f.court||0)<R.COURT_GAP&&{wait:f.court+R.COURT_GAP}}
    },
    tick(){const l=[...changed];changed.clear();return l},
    close:()=>db.close()
  }
  return me
}
