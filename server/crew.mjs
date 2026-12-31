// B1740: players' own gangs ("crews": the gangs of the map's characters keep the word gang), by identity (B1368), in their
// own tables of the shared database file, so the nightly backup takes them along. Rules: public/crew-rules.js; who may ask
// what and who hears of it: server/msg/crew.mjs. Nothing is cached: every look reads the few rows it needs.
// The till is a row of the purses (server/money.mjs till, shift) named tillOf(id): every euro in it left somebody's purse
// or is an earning under the caps. An identity never goes out of here: members are known by their own small number (m).
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {R,districts,crewName,nameKey,validColour,validSign,gainOf,grow,shrink,fade,holder,hideoutBy,hideouts,mayTake,whole,hasPerk} from '../public/crew-rules.js'
import {takes,PACTGAP} from '../public/ties-rules.js' // B2121

export const tillOf=id=>'crew:'+id
// A real day in Tallinn (the hour's change in summer does not matter here).
export const dayOf=now=>Math.floor((now+2*3600e3)/864e5)
const fail=error=>({error})

export function crewStore(path,money){
  const db=new DatabaseSync(path||':memory:')
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'crew',[`
    CREATE TABLE IF NOT EXISTS crew(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, key TEXT NOT NULL UNIQUE, colour INTEGER NOT NULL, sign TEXT NOT NULL,
      made INTEGER NOT NULL, day INTEGER NOT NULL, secs INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL, hideout INTEGER UNIQUE, rounds INTEGER NOT NULL DEFAULT 0, grenades INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS crew_members(m INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL UNIQUE, crew INTEGER NOT NULL, name TEXT NOT NULL, joined INTEGER NOT NULL, lead INTEGER NOT NULL DEFAULT 0, take INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS crew_members_crew ON crew_members(crew);
    CREATE TABLE IF NOT EXISTS crew_infl(crew INTEGER NOT NULL, district TEXT NOT NULL, n INTEGER NOT NULL, day INTEGER NOT NULL, PRIMARY KEY(crew,district));
    CREATE TABLE IF NOT EXISTS crew_deeds(crew INTEGER NOT NULL, kind TEXT NOT NULL, day INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(crew,kind));
    CREATE TABLE IF NOT EXISTS crew_hold(district TEXT PRIMARY KEY, crew INTEGER NOT NULL, since INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS crew_log(id INTEGER PRIMARY KEY AUTOINCREMENT, crew INTEGER NOT NULL, who TEXT NOT NULL, name TEXT NOT NULL, d INTEGER NOT NULL, why TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS crew_log_crew ON crew_log(crew,at)`,
    // B2121: a < b; ask: which of the two offers what, '' none
    "CREATE TABLE crew_pact(a INTEGER NOT NULL, b INTEGER NOT NULL, kind TEXT NOT NULL, since INTEGER NOT NULL, why TEXT NOT NULL, asker INTEGER NOT NULL DEFAULT 0, ask TEXT NOT NULL DEFAULT '', PRIMARY KEY(a,b))"])
  const q=s=>db.prepare(s)
  const S={
    crew:q('SELECT * FROM crew WHERE id=?'),all:q('SELECT id,name,colour,sign,hideout,seen FROM crew ORDER BY id'),count:q('SELECT COUNT(*) n FROM crew'),byKey:q('SELECT id FROM crew WHERE key=?'),
    add:q('INSERT INTO crew(name,key,colour,sign,made,day,seen) VALUES (?,?,?,?,?,?,?)'),look:q('UPDATE crew SET colour=?,sign=? WHERE id=?'),
    play:q('UPDATE crew SET secs=secs+?,seen=? WHERE id=?'),turn:q('UPDATE crew SET day=?,secs=0 WHERE id=?'),home:q('UPDATE crew SET hideout=? WHERE id=?'),
    locker:q('UPDATE crew SET rounds=?,grenades=? WHERE id=?'),
    me:q('SELECT * FROM crew_members WHERE who=?'),list:q('SELECT * FROM crew_members WHERE crew=? ORDER BY lead DESC,joined,m'),mate:q('SELECT * FROM crew_members WHERE crew=? AND m=?'),
    join:q('INSERT INTO crew_members(who,crew,name,joined,lead,seen) VALUES (?,?,?,?,?,?)'),out:q('DELETE FROM crew_members WHERE m=?'),lead:q('UPDATE crew_members SET lead=? WHERE m=?'),
    allow:q('UPDATE crew_members SET take=? WHERE m=?'),named:q('UPDATE crew_members SET name=?,seen=? WHERE who=?'),
    infl:q('SELECT district,n,day FROM crew_infl WHERE crew=?'),inflAt:q('SELECT crew,n,day FROM crew_infl WHERE district=?'),
    put:q('INSERT INTO crew_infl(crew,district,n,day) VALUES (?,?,?,?) ON CONFLICT(crew,district) DO UPDATE SET n=excluded.n,day=excluded.day'),
    deed:q('SELECT day,n FROM crew_deeds WHERE crew=? AND kind=?'),deeds:q('SELECT kind,n FROM crew_deeds WHERE crew=? AND day=?'),
    did:q('INSERT INTO crew_deeds(crew,kind,day,n) VALUES (?,?,?,?) ON CONFLICT(crew,kind) DO UPDATE SET day=excluded.day,n=excluded.n'),
    holds:q('SELECT district,crew FROM crew_hold'),hold:q('INSERT INTO crew_hold(district,crew,since) VALUES (?,?,?) ON CONFLICT(district) DO UPDATE SET crew=excluded.crew,since=excluded.since'),free:q('DELETE FROM crew_hold WHERE district=?'),
    log:q('INSERT INTO crew_log(crew,who,name,d,why,at) VALUES (?,?,?,?,?,?)'),logs:q('SELECT name,d,why,at FROM crew_log WHERE crew=? ORDER BY id DESC LIMIT 20'),
    taken:q("SELECT COALESCE(-SUM(d),0) n FROM crew_log WHERE who=? AND why='take' AND at>?"),own:q("SELECT COALESCE(SUM(d),0) n FROM crew_log WHERE crew=? AND who=? AND why IN ('put','take','back')"),prune:q('DELETE FROM crew_log WHERE at<?'),
    old:q('SELECT id FROM crew WHERE seen<?'),idle:q('SELECT id FROM crew WHERE seen<? AND hideout IS NOT NULL')
  }
  const P={get:q('SELECT * FROM crew_pact WHERE a=? AND b=?'),of:q('SELECT * FROM crew_pact WHERE a=? OR b=?'),put:q('INSERT INTO crew_pact(a,b,kind,since,why,asker,ask) VALUES (?,?,?,?,?,?,?) ON CONFLICT(a,b) DO UPDATE SET kind=excluded.kind,since=excluded.since,why=excluded.why,asker=excluded.asker,ask=excluded.ask'),out:q('DELETE FROM crew_pact WHERE a=? OR b=?')}
  const pair=(x,y)=>x<y?[x,y]:[y,x],pactOf=(x,y)=>P.get.get(...pair(x,y))||{kind:'',since:0,why:'',asker:0,ask:''},setPact=(x,y,o)=>P.put.run(...pair(x,y),o.kind,o.since,o.why,o.asker||0,o.ask||'')
  let closed=false
  const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
  const cash=(id,now)=>money.till(tillOf(id),now)
  const mine=uid=>S.me.get(uid)||null
  const asleep=now=>id=>{const c=S.crew.get(id);return !c||c.seen<now-R.asleep*864e5}
  // Who holds the district now; true when it changed.
  function settle(d,now){
    const was=S.holds.all().find(h=>h.district===d)?.crew||0,is=holder(S.inflAt.all(d),was,asleep(now))
    if(is===was)return false
    if(is)S.hold.run(d,is,now);else S.free.run(d)
    return true
  }
  // The crew ends: what is in the till goes to the last who was in it.
  function end(id,heir,now){
    const n=cash(id,now),was=S.holds.all().filter(h=>h.crew===id).map(h=>h.district)
    const paid=n>0&&heir?money.shift(tillOf(id),heir,n,now,'crew-end'):null
    tx(()=>{for(const t of ['crew_infl','crew_deeds','crew_log','crew_hold','crew_members'])db.prepare('DELETE FROM '+t+' WHERE crew=?').run(id);P.out.run(id,id);db.prepare('DELETE FROM crew WHERE id=?').run(id)})
    for(const d of was)settle(d,now)
    return paid?.to||null
  }
  const store={
    mine,
    get:id=>S.crew.get(id)||null,
    members:id=>S.list.all(id),
    make(uid,name,o,now){
      const nick=crewName(o?.name)
      if(!nick||nameKey(nick).length<3)return fail('name')
      if(!validColour(o.colour)||!validSign(o.sign))return fail('name')
      if(mine(uid))return fail('has')
      if(S.byKey.get(nameKey(nick)))return fail('taken')
      if(S.count.get().n>=R.crews)return fail('crews')
      const paid=money.fee(uid,R.fee,now,'crew-new')
      if(!paid)return fail('short')
      try{
        const id=tx(()=>{const id=Number(S.add.run(nick,nameKey(nick),o.colour,o.sign,now,dayOf(now),now).lastInsertRowid);S.join.run(uid,id,name||'?',now,1,now);return id})
        cash(id,now)
        return {id,money:paid}
      }catch(e){return {error:'taken',money:money.adjust(uid,R.fee,now,'cash','bourse','crew-new')}}
    },
    look(uid,o){
      const me=mine(uid)
      if(!me)return fail('none')
      if(!me.lead)return fail('leader')
      if(!validColour(o?.colour)||!validSign(o?.sign))return fail('busy')
      S.look.run(o.colour,o.sign,me.crew);return {id:me.crew}
    },
    join(uid,name,id,now){
      if(mine(uid))return fail('has')
      const c=S.crew.get(id)
      if(!c)return fail('gone')
      if(S.list.all(id).length>=R.most)return fail('full')
      try{S.join.run(uid,id,name||'?',now,0,now)}catch{return fail('has')}
      return {id}
    },
    // Leaving: the oldest member leads on; the last one out ends the crew and gets its till.
    leave(uid,now){
      const me=mine(uid)
      if(!me)return fail('none')
      if(S.list.all(me.crew).length===1)return {id:me.crew,ended:true,money:end(me.crew,uid,now)}
      let lead=null
      tx(()=>{S.out.run(me.m);if(me.lead){lead=S.list.all(me.crew)[0];S.lead.run(1,lead.m)}})
      return {id:me.crew,lead:lead?.name}
    },
    // Thrown out: what they paid in and did not take out (of the log's 60 days) goes back, as far as the till has it, so
    // a leader cannot throw everybody out and leave with their money.
    kick(uid,m,now){
      const me=mine(uid)
      if(!me)return fail('none')
      if(!me.lead)return fail('leader')
      const t=Number.isSafeInteger(m)?S.mate.get(me.crew,m):null
      if(!t||t.who===uid)return fail(t?'self':'away')
      const back=Math.min(S.own.get(me.crew,t.who).n,cash(me.crew,now)),r=back>0?money.shift(tillOf(me.crew),t.who,back,now,'crew-back'):null
      if(r&&!r.error)S.log.run(me.crew,t.who,t.name,-back,'back',now)
      S.out.run(t.m);return {id:me.crew,who:t.who,name:t.name,back:r&&!r.error?back:0,theirs:r?.to}
    },
    lead(uid,m){
      const me=mine(uid)
      if(!me)return fail('none')
      if(!me.lead)return fail('leader')
      const t=Number.isSafeInteger(m)?S.mate.get(me.crew,m):null
      if(!t||t.who===uid)return fail(t?'self':'away')
      tx(()=>{S.lead.run(0,me.m);S.lead.run(1,t.m)});return {id:me.crew,name:t.name}
    },
    allow(uid,m,on){
      const me=mine(uid)
      if(!me)return fail('none')
      if(!me.lead)return fail('leader')
      const t=Number.isSafeInteger(m)?S.mate.get(me.crew,m):null
      if(!t)return fail('away')
      S.allow.run(on?1:0,t.m);return {id:me.crew,name:t.name}
    },
    // ---- The till. at: the member is at the crew's hideout (or it has none).
    put(uid,n,now){
      const me=mine(uid)
      if(!me)return fail('none')
      if(!whole(n))return fail('short')
      cash(me.crew,now)
      const r=money.shift(uid,tillOf(me.crew),n,now,'crew-put',{keep:R.keep,free:true,top:R.tillMost})
      if(r.error)return fail(r.error==='most'?'limit':r.error)
      S.log.run(me.crew,uid,me.name,n,'put',now)
      return {id:me.crew,money:r.from,n}
    },
    take(uid,n,now,at){
      const me=mine(uid)
      if(!me)return fail('none')
      if(!whole(n))return fail('short')
      if(!me.lead&&!me.take)return fail('allowed')
      if(!at)return fail('far')
      const till=cash(me.crew,now)
      if(n>till)return fail('till')
      if(n>mayTake({leader:!!me.lead,allowed:!!me.take,till,past:S.taken.get(uid,now-R.day).n}))return fail('limit')
      const r=money.shift(tillOf(me.crew),uid,n,now,'crew-take')
      if(r.error)return fail('till')
      S.log.run(me.crew,uid,me.name,-n,'take',now)
      return {id:me.crew,money:r.to,n}
    },
    // An earning the server decided for the till, the job's or the held districts' for a day, under the caps of its reason.
    income(id,n,now,job,name){
      let st=null
      cash(id,now)
      if(job)st=money.earn(tillOf(id),n,now,'crewjob')
      else st=money.earn(tillOf(id),n,now,'crewday')
      if(!st)return 0
      S.log.run(id,'',name,n,'earn',now);return n
    },
    // ---- The hideout.
    buy(uid,place,now){
      const me=mine(uid),h=hideoutBy(place)
      if(!me)return fail('none')
      if(!me.lead)return fail('leader')
      if(!h)return fail('away')
      const c=S.crew.get(me.crew)
      if(c.hideout)return fail('home')
      if(S.all.all().some(o=>o.hideout===place))return fail('sold')
      cash(me.crew,now)
      if(!money.fee(tillOf(me.crew),h.price,now,'crew-home'))return fail('till')
      try{S.home.run(place,me.crew)}catch{money.adjust(tillOf(me.crew),h.price,now,'cash','bourse','crew-home');return fail('sold')}
      S.log.run(me.crew,uid,me.name,-h.price,'home',now)
      return {id:me.crew,h}
    },
    // The leader gives it up: half of its price comes back to the till.
    sell(uid,now){
      const me=mine(uid)
      if(!me)return fail('none')
      if(!me.lead)return fail('leader')
      const c=S.crew.get(me.crew),h=hideoutBy(c.hideout)
      if(!h)return fail('far')
      S.home.run(null,me.crew);money.adjust(tillOf(me.crew),Math.floor(h.price/2),now,'cash','bourse','crew-sell')
      S.log.run(me.crew,uid,me.name,Math.floor(h.price/2),'sell',now)
      return {id:me.crew,h}
    },
    // The locker: rounds and grenades more (or fewer); false when they do not fit.
    locker(id,rounds,grenades){
      const c=S.crew.get(id),a=c?c.rounds+rounds:-1,b=c?c.grenades+grenades:-1
      if(a<0||b<0||a>R.locker.rounds||b>R.locker.grenades)return false
      S.locker.run(a,b,id);return true
    },
    // ---- Influence: a deed the server judged, in a district. Returns {id, gain, n, turned} or null.
    deed(uid,kind,d,now,times=1){
      const me=mine(uid)
      if(!me||!Object.hasOwn(districts,d))return null
      store.turn(me.crew,now)
      const day=dayOf(now),row=S.deed.get(me.crew,kind),done=row?.day===day?row.n:0,gain=gainOf(kind,done)*times
      if(!gain)return null
      const was=S.holds.all().find(h=>h.district===d)?.crew||0,rows=S.inflAt.all(d),n=grow(rows.find(r=>r.crew===me.crew)?.n||0,gain)
      tx(()=>{
        S.did.run(me.crew,kind,day,done+1);S.put.run(me.crew,d,n,day)
        const h=was!==me.crew&&rows.find(r=>r.crew===was)
        const by=h?takes(pactOf(me.crew,was).kind):0 // B2121
        if(h&&by)S.put.run(was,d,shrink(h.n,gain*by),h.day)
      })
      const turned=settle(d,now)
      // B2121: a district taken from another gang makes rivals of the two, whatever they had agreed on.
      if(turned&&was&&was!==me.crew&&S.holds.all().find(h=>h.district===d)?.crew===me.crew&&pactOf(me.crew,was).kind!=='soda')setPact(me.crew,was,{kind:'rivaal',since:now,why:districts[d].name+' vahetas omanikku'})
      return {id:me.crew,gain,n,name:me.name,turned,from:turned&&was&&was!==me.crew?was:0}
    },
    // B2121: the leader's word to another gang: war and the end of a pact at once, an alliance and a truce once their leader says the same.
    pact(uid,other,how,now){
      const me=mine(uid)
      if(!me)return fail('none')
      if(!me.lead)return fail('leader')
      if(other===me.crew)return fail('self')
      if(!Number.isSafeInteger(other)||!S.crew.get(other))return fail('nocrew')
      const was=pactOf(me.crew,other),wait=was.why!=='' &&now-was.since<PACTGAP&&!(was.asker===other&&was.ask===how)
      if(how==='ei'){if(was.asker!==other&&was.asker!==me.crew)return fail('busy');setPact(me.crew,other,{...was,asker:0,ask:''});return {id:me.crew,other,kind:was.kind,did:'ei'}}
      if(how===was.kind)return fail('same')
      if(how==='soda'||how==='lopp'&&(was.kind==='liit'||was.kind==='rahu')){
        if(wait)return fail('soon')
        setPact(me.crew,other,{kind:how==='soda'?'soda':'',since:now,why:how==='soda'?S.crew.get(me.crew).name+' kuulutas sõja':S.crew.get(me.crew).name+' lõpetas kokkuleppe'})
        return {id:me.crew,other,kind:how==='soda'?'soda':'',did:how}
      }
      if(how!=='liit'&&how!=='rahu')return fail('busy')
      if(was.asker===other&&was.ask===how){setPact(me.crew,other,{kind:how,since:now,why:'juhid leppisid kokku'});return {id:me.crew,other,kind:how,did:'jah'}}
      if(wait)return fail('soon')
      setPact(me.crew,other,{...was,asker:me.crew,ask:how});return {id:me.crew,other,kind:was.kind,did:'pakkus',ask:how}
    },
    pacts:id=>P.of.all(id,id).map(o=>({id:o.a===id?o.b:o.a,kind:o.kind,since:o.since,why:o.why,...o.ask&&{ask:o.ask,mine:o.asker===id}})).filter(o=>o.kind||o.ask||o.why),
    // B913: whether this identity's crew holds the district that gives the perk k (crew-rules.js perks).
    perk(uid,k){const me=mine(uid);return !!me&&hasPerk(Object.fromEntries(S.holds.all().map(h=>[h.district,h.crew])),me.crew,k)},
    // The day turned since the crew last played: a day it really played fades what it left alone and pays for what it
    // holds; a day off changes nothing. Returns {paid, lost: districts} or null.
    turn(id,now){
      const c=S.crew.get(id),day=dayOf(now)
      if(!c||c.day>=day)return null
      const played=c.secs>=R.active,out={paid:0,lost:[],turned:false}
      if(played){
        const held=S.holds.all().filter(h=>h.crew===id).map(h=>h.district)
        tx(()=>{for(const r of S.infl.all(id))if(r.day<c.day&&r.n>0)S.put.run(id,r.district,fade(r.n),r.day)})
        if(held.length)out.paid=store.income(id,held.length*R.daily,now,false,held.map(d=>districts[d].name).join(', '))
        for(const d of held)if(settle(d,now)){out.turned=true;out.lost.push(d)}
      }
      S.turn.run(day,id)
      return out
    },
    // secs of play by at least one of the crew.
    play(id,secs,now){const r=store.turn(id,now);S.play.run(secs,now,id);return r},
    named(uid,name,now){if(name)S.named.run(name,now,uid)},
    // Everything the members may see. on: Map who -> the player's connection number.
    view(id,uid,now,on=new Map()){
      const c=S.crew.get(id),me=mine(uid)
      if(!c||me?.crew!==id)return null
      const holds=S.holds.all(),names=new Map(S.all.all().map(o=>[o.id,o])),infl={}
      const own=new Map(S.infl.all(id).map(r=>[r.district,r]))
      for(const d in districts){
        const by=holds.find(h=>h.district===d)?.crew||0
        infl[d]={n:own.get(d)?.n||0,mine:by===id||undefined,by:by&&by!==id?by:undefined,top:by&&by!==id?S.inflAt.all(d).find(r=>r.crew===by)?.n:undefined}
      }
      const till=cash(id,now),day=dayOf(now),past=S.taken.get(uid,now-R.day).n
      return {id,name:c.name,colour:c.colour,sign:c.sign,leader:!!me.lead,m:me.m,till,may:mayTake({leader:!!me.lead,allowed:!!me.take,till,past}),
        members:S.list.all(id).map(r=>({m:r.m,name:r.name,lead:!!r.lead||undefined,take:!!r.take||undefined,on:on.get(r.who),seen:r.seen})),
        hideout:c.hideout||0,taken:[...names.values()].map(o=>o.hideout).filter(Boolean),locker:{rounds:c.rounds,grenades:c.grenades},
        infl,pacts:store.pacts(id),today:Object.fromEntries(S.deeds.all(id,day).map(r=>[r.kind,r.n])),log:S.logs.all(id)}
    },
    // What everybody knows of all crews: names, colours, signs, hideouts, who holds what.
    book(){
      return {list:S.all.all().map(o=>[o.id,o.name,o.colour,o.sign,o.hideout||0]),hold:Object.fromEntries(S.holds.all().map(h=>[h.district,h.crew]))}
    },
    // Crews nobody plays: the hideout goes back after R.idle days, the crew ends after R.gone.
    prune(now){
      if(closed)return 0
      S.prune.run(now-60*864e5)
      let n=0
      for(const {id} of S.old.all(now-R.gone*864e5)){end(id,S.list.all(id)[0]?.who,now);n++}
      for(const {id} of S.idle.all(now-R.idle*864e5)){
        const h=hideoutBy(S.crew.get(id).hideout)
        S.home.run(null,id);if(h){money.adjust(tillOf(id),h.price,now,'cash','bourse','crew-sell');S.log.run(id,'','',h.price,'sell',now)}
        n++
      }
      for(const d in districts)if(settle(d,now))n++
      return n
    },
    // A test server's shortcuts (dev/crew-check.mjs, the tests): influence, the day as played and over.
    test(id,o,now){
      if(o.infl)for(const d in o.infl)if(Object.hasOwn(districts,d)){S.put.run(id,d,Math.max(0,Math.min(R.most1,o.infl[d]|0)),dayOf(now));settle(d,now)}
      if(whole(o.till))money.adjust(tillOf(id),o.till,now,'cash','bourse','test')
      if(o.day)db.prepare('UPDATE crew SET day=day-1,secs=? WHERE id=?').run(R.active,id)
      if(o.fresh)db.prepare('DELETE FROM crew_deeds WHERE crew=?').run(id)
    },
    places:hideouts.length,
    close(){if(!closed){closed=true;db.close()}}
  }
  return store
}
