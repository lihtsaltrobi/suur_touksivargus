// B2227: the list of the rich (public/rich-rules.js): every player, in the game or not, by all that is theirs (server/net-worth.mjs).
// A round goes over the players of the purse a few at a time (step), a few thousandths of a second each, then sorts them and writes the
// stories; the next one begins `every` later. A look at the list only reads what the last round made. The rows are kept in the graffiti
// database file, a few at a time too, so a restart shows the last list at once, and with it the place and the sum each had in the last
// issue: a new issue begins with the first round of a day (Tallinn), and what was then becomes `was` and `had`.
// Who is behind a row never leaves the server: a row is called by its number k. A name, a look and what one did are kept from the last time
// they were known, as the stores they come from forget them after a while.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {validUid} from './identity.mjs'
import {messageText} from '../public/phone.js'
import {dayOf} from './economy.mjs'
import {storyOf} from './rich-stories.mjs'
import {page,away} from '../public/rich-rules.js'
import {start} from './money.mjs'

export const every=300e3,DAY=864e5
const parse=(t,or)=>{try{return JSON.parse(t)??or}catch{return or}}

// i: {everybody(): the identities, worth(who, now): net-worth.mjs, known(who, now): {name, look, profile, seen}, facts(who, now), first(row, sum): a new richest}; vip(who): of the casino's VIP floor (B2234)
export function richStore(path=':memory:',i,{vip=()=>false,played=()=>undefined,ms=4,clock=()=>performance.now(),now:opened=Date.now()}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'rich',[`
    CREATE TABLE rich(k INTEGER PRIMARY KEY, who TEXT NOT NULL UNIQUE, name TEXT NOT NULL, face TEXT NOT NULL, worth TEXT NOT NULL, facts TEXT NOT NULL,
      seen INTEGER NOT NULL, place INTEGER NOT NULL, was INTEGER NOT NULL, had INTEGER);
    CREATE TABLE rich_story(who TEXT PRIMARY KEY, text TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID;
    CREATE TABLE rich_issue(id INTEGER PRIMARY KEY CHECK(id=1), day TEXT NOT NULL, at INTEGER NOT NULL, made INTEGER NOT NULL)`])
  const put=db.prepare(`INSERT INTO rich(k,who,name,face,worth,facts,seen,place,was,had) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(k) DO UPDATE SET name=excluded.name,face=excluded.face,
    worth=excluded.worth,facts=excluded.facts,seen=excluded.seen,place=excluded.place,was=excluded.was,had=excluded.had`),drop=db.prepare('DELETE FROM rich WHERE k=?')
  const tell=db.prepare('INSERT INTO rich_story(who,text,at) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET text=excluded.text,at=excluded.at'),hush=db.prepare('DELETE FROM rich_story WHERE who=?')
  const setIssue=db.prepare('INSERT INTO rich_issue(id,day,at,made) VALUES (1,?,?,?) ON CONFLICT(id) DO UPDATE SET day=excluded.day,at=excluded.at,made=excluded.made')
  const rows=new Map(),texts=new Map(db.prepare('SELECT who,text FROM rich_story').all().map(r=>[r.who,r.text]))
  const issue={day:'',at:0,made:0,...db.prepare('SELECT day,at,made FROM rich_issue').get()}
  let list=[],below=[],sum={},round=null,next=0,dirty=[],made=0,last=db.prepare('SELECT COALESCE(MAX(k),0) AS k FROM rich').get().k
  const cells=r=>[r.k,r.who,r.name,JSON.stringify(r.face),JSON.stringify(r.worth),JSON.stringify(r.facts),r.seen,r.place,r.was,r.had]
  for(const {k,who,name,face,worth,facts,seen,place,was,had} of db.prepare('SELECT * FROM rich').all()){
    const r={k,who,name,face:parse(face,{}),worth:parse(worth,null),facts:parse(facts,{}),seen,place,was,had};if(!r.worth?.v)continue
    rows.set(who,r);r.kept=cells(r).join('\n')
  }
  const total=r=>r.worth.total
  // The order and the sums, out of what the rows hold.
  function set(now){
    const all=[...rows.values()].sort((a,b)=>total(b)-total(a)||(a.name<b.name?-1:a.name>b.name?1:a.k-b.k))
    list=[];below=[]
    for(const r of all)(now-r.seen>away*DAY?below:list).push(r)
    list.forEach((r,n)=>{r.place=n+1});for(const r of below)r.place=0
    const old=list.filter(r=>r.had!=null),by=r=>total(r)-r.had,most=(f)=>old.reduce((b,r)=>f(by(r))>f(b?by(b):0)?r:b,null)
    sum={count:list.length,all:list.reduce((n,r)=>n+total(r),0),had:old.reduce((n,r)=>n+r.had,0),grew:old.reduce((n,r)=>n+by(r),0),up:most(d=>d),down:most(d=>-d)}
  }
  if(rows.size){made=issue.made;set(opened)}
  // The stories of one page, written when somebody first turns to it and kept until the next round.
  function tales(all,n){
    const some=all.slice(n*page,(n+1)*page),near=[];if(some.every(r=>r.said))return
    for(const r of some)r.said=storyOf({...r.facts,v:r.worth.v,total:total(r),homes:r.worth.homes,firms:r.worth.firms,days:Math.floor((made-r.seen)/DAY)},r.k,near)
  }
  function look(who,now){
    const w=i.worth(who,now);if(!w)return
    const q=i.known(who,now)||{},old=rows.get(who),facts=i.facts?.(who,now)||{}
    const name=q.name||old?.name||''
    // One whose name nobody knows any more stands here only with more than everybody is given at first.
    if(!name&&w.total<=start)return
    const r={k:0,who,place:0,was:0,had:null,...old,said:null}
    r.name=name||'Nimetu rikas';r.face=q.profile?{look:q.look||0,profile:q.profile}:old?.face||{};r.worth=w;r.seen=Math.max(q.seen||0,old?.seen||0)
    r.facts={...facts,work:facts.work?.length?facts.work:old?.facts.work||[]} // the log of earnings goes back two weeks only
    round.got.set(who,r)
  }
  function finish(round,now){
    const day=dayOf(now),lead=list[0]?.who,over=issue.day!==day
    // The last list becomes the issue one is compared with, before the new sums are in it.
    const before=over&&issue.day?round.last:null
    for(const [who,r] of rows)if(!round.got.has(who)){rows.delete(who);if(r.k)dirty.push({gone:r.k})}
    for(const [who,r] of round.got){
      r.k||=++last
      if(before){const q=before.get(who);r.was=q?.place||0;r.had=q?q.total:null}
      rows.set(who,r)
    }
    if(over){issue.day=day;issue.at=now}
    made=now;setIssue.run(day,issue.at,now);set(now)
    for(const r of rows.values()){const c=cells(r).join('\n');if(c!==r.kept){r.kept=c;dirty.push({r})}}
    const first=list[0];if(lead&&first&&first.who!==lead&&!first.worth.cheat)i.first?.(first.who,first.name,total(first))
  }
  function write(n=40){
    db.exec('BEGIN IMMEDIATE')
    try{for(const q of dirty.slice(0,n))q.gone?drop.run(q.gone):put.run(...cells(q.r));db.exec('COMMIT');dirty.splice(0,n)}catch(e){db.exec('ROLLBACK');throw e}
  }
  const me={
    get size(){return rows.size},get made(){return made},
    // A few thousandths of a second of whatever is to be done. True while a round is under way.
    step(now){
      if(dirty.length){write();return true}
      if(!round){
        if(now<next)return false
        round={who:i.everybody().filter(validUid),at:0,got:new Map(),last:new Map([...rows].map(([who,r])=>[who,{place:r.place,total:total(r)}]))}
      }
      const t=clock()
      while(round.at<round.who.length){
        const who=round.who[round.at++]
        // One whose things cannot be reckoned keeps the row there is and holds nobody up.
        try{look(who,now)}catch(e){const old=rows.get(who);if(old)round.got.set(who,old);i.fault?.(e)}
        if(clock()-t>=ms)return true
      }
      const done=round;next=now+every;round=null;finish(done,now);return dirty.length>0
    },
    // The whole round at once: tests, and a test server that is told to.
    all(now){next=0;round=null;while(dirty.length)write();while(me.step(now)||dirty.length);},
    // A test server: the next round begins a new issue.
    turn(){issue.day=issue.day&&'0000'},
    // One page of the list as who sees it: n from 0. on(who): in the game now.
    view(who,n=0,on=()=>false){
      const all=[...list,...below],pages=Math.max(1,Math.ceil(all.length/page)),at=Math.min(Math.max(0,n),pages-1),mine=rows.get(who)
      tales(all,at);if(mine)tales(all,Math.floor(all.indexOf(mine)/page))
      const show=(r,full)=>{
        const text=texts.get(r.who),here=on(r.who),v=r.worth.v,time=played(r.who) // B2346: nothing unless the players' time is for others to see (playtime-rules.js)
        return {k:r.k,n:r.place,was:r.was,name:r.name,face:r.face,sum:total(r),...r.had!=null&&{had:r.had},cash:v.cash,v,field:r.said.field,story:text||r.said.story,long:text||r.said.long,...text&&{own:true},
          ...full&&{head:r.said.head},...r.worth.cheat&&{cheat:true},...!r.place&&{away:true},...vip(r.who)&&{vip:true},...time!==undefined&&{played:time},...here&&{on:true},...r.who===who&&{me:true}}
      }
      const brief=r=>r&&{k:r.k,name:r.name,d:total(r)-r.had}
      return {at:made,day:issue.at,page:at,pages,count:sum.count||0,below:below.length,all:sum.all||0,had:sum.had||0,grew:sum.grew||0,up:brief(sum.up),down:brief(sum.down),
        rows:all.slice(at*page,(at+1)*page).map(r=>show(r,r.place>0&&r.place<=3)),
        mine:mine&&{...show(mine),auto:mine.said.story,page:Math.floor(all.indexOf(mine)/page)}}
    },
    // The story in one's own words, cleaned as every text between players is; an empty one brings the paper's back.
    write(who,text,now){const t=messageText(text);if(t){tell.run(who,t,now);texts.set(who,t)}else{hush.run(who);texts.delete(who)}return t},
    close:()=>db.close()
  }
  return me
}
