// B2070: the casino's chips per player identity, in the purse's file and its transaction (server/money.mjs batch). Whatever moves chips is one
// write: the account, the chips that lie on a table (casino_held), the line in the book (casino_log), the finished round and the answer to the
// request (casino_ops), so that a request sent twice is answered twice and counts once, and a server that dies leaves nothing half done.
//
//   casino_accounts  chips: what the player holds. own: money paid in and not taken out again; mates: won from other players; day, lost, most:
//                    today's net loss and the most it may be (casino-rules.js lossOf, set by the day's first look).
//                    staked: B2234, all that was ever staked in finished rounds (casino-rules.js stakedIn), for the VIP floor.
//   casino_held      chips on a table, per player, place and server process (host). A process beats in casino_hosts; what a silent one holds goes back
//                    to its owners (recover), and that process, should it wake, finds its host gone and calls its tables off (error 'lost').
//   casino_log       every move of chips with what is left after it; casino_rounds: every finished round with the chance in it (a deck, a number).
//   casino_free      B2082: who has had the wheel's free turn on which day and what it brought: a second one the same day is refused by the row itself.
//   casino_things    what was won and is no chips: the hat (kept here), a car (given: 0 till it stands among the player's own, server/autod.mjs).
// The log and the rounds are kept for keepDays, the answers for a day.
import {migrate} from './migrate.mjs'
import {limits,lossOf,stakedIn} from '../public/casino-rules.js'

export const keepDays=30,STALE=15000
const clock=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit'})
export const dayOf=now=>clock.format(now)
export const validOp=s=>typeof s==='string'&&/^[\w-]{6,24}$/.test(s)
const whole=n=>Number.isSafeInteger(n)&&n>0
class Refused extends Error{constructor(why,who){super(why);this.why=why;this.who=who}}

export function chipStore(money,{host='h'}={}){
  const db=money.db,tx=money.batch
  migrate(db,'casino',[`
    CREATE TABLE IF NOT EXISTS casino_accounts(who TEXT PRIMARY KEY, chips INTEGER NOT NULL, own INTEGER NOT NULL, mates INTEGER NOT NULL, day TEXT NOT NULL, lost INTEGER NOT NULL, most INTEGER NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS casino_held(who TEXT NOT NULL, place TEXT NOT NULL, host TEXT NOT NULL, chips INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,place,host));
    CREATE TABLE IF NOT EXISTS casino_hosts(host TEXT PRIMARY KEY, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS casino_log(id INTEGER PRIMARY KEY, who TEXT NOT NULL, at INTEGER NOT NULL, kind TEXT NOT NULL, d INTEGER NOT NULL, chips INTEGER NOT NULL, place TEXT, round TEXT, note TEXT);
    CREATE INDEX IF NOT EXISTS casino_log_who ON casino_log(who,id);
    CREATE INDEX IF NOT EXISTS casino_log_at ON casino_log(at);
    CREATE TABLE IF NOT EXISTS casino_rounds(id TEXT PRIMARY KEY, place TEXT NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS casino_rounds_at ON casino_rounds(at);
    CREATE TABLE IF NOT EXISTS casino_ops(who TEXT NOT NULL, op TEXT NOT NULL, at INTEGER NOT NULL, answer TEXT NOT NULL, PRIMARY KEY(who,op))`,
    // B2082: step 2, the wheel of fortune.
    `CREATE TABLE casino_free(who TEXT NOT NULL, day TEXT NOT NULL, at INTEGER NOT NULL, prize TEXT NOT NULL, PRIMARY KEY(who,day));
    CREATE TABLE casino_things(id TEXT PRIMARY KEY, who TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL, given INTEGER NOT NULL);
    CREATE INDEX casino_things_who ON casino_things(who)`,
    // B2234: step 3, what was staked so far; the rounds of the last keepDays are in the book.
    db=>{
      db.exec('ALTER TABLE casino_accounts ADD COLUMN staked INTEGER NOT NULL DEFAULT 0')
      const add=db.prepare('UPDATE casino_accounts SET staked=staked+? WHERE who=?'),all=new Map()
      for(const r of db.prepare('SELECT data FROM casino_rounds').iterate())try{for(const [who,n] of stakedIn(JSON.parse(r.data)))all.set(who,(all.get(who)||0)+n)}catch{/* a line nobody can read counts for nothing */}
      for(const [who,n] of all)add.run(n,who)
    }])
  const q=s=>db.prepare(s)
  const get=q('SELECT chips,own,mates,day,lost,most,staked FROM casino_accounts WHERE who=?')
  const put=q('INSERT INTO casino_accounts(who,chips,own,mates,day,lost,most,updated,staked) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(who) DO UPDATE SET chips=excluded.chips,own=excluded.own,mates=excluded.mates,day=excluded.day,lost=excluded.lost,most=excluded.most,updated=excluded.updated,staked=excluded.staked')
  const lying=q('SELECT COALESCE(SUM(chips),0) n FROM casino_held WHERE who=?'),rows=q('SELECT who,chips FROM casino_held WHERE place=? AND host=?')
  const putHeld=q('INSERT INTO casino_held(who,place,host,chips,at) VALUES (?,?,?,?,?) ON CONFLICT(who,place,host) DO UPDATE SET chips=excluded.chips,at=excluded.at'),delHeld=q('DELETE FROM casino_held WHERE who=? AND place=? AND host=?')
  const beatHost=q('UPDATE casino_hosts SET at=? WHERE host=?'),newHost=q('INSERT INTO casino_hosts(host,at) VALUES (?,?) ON CONFLICT(host) DO UPDATE SET at=excluded.at'),dropHost=q('DELETE FROM casino_hosts WHERE host=?')
  const silent=q('SELECT host FROM casino_hosts WHERE at<? AND host<>?'),ofHost=q('SELECT who,place,chips FROM casino_held WHERE host=?')
  const line=q('INSERT INTO casino_log(who,at,kind,d,chips,place,round,note) VALUES (?,?,?,?,?,?,?,?)'),lines=q('SELECT at,kind,d,chips,place,round,note FROM casino_log WHERE who=? ORDER BY id DESC LIMIT ?')
  const putRound=q('INSERT OR REPLACE INTO casino_rounds(id,place,at,data) VALUES (?,?,?,?)'),getRound=q('SELECT place,at,data FROM casino_rounds WHERE id=?')
  const putOp=q('INSERT INTO casino_ops(who,op,at,answer) VALUES (?,?,?,?)'),getOp=q('SELECT answer FROM casino_ops WHERE who=? AND op=?')
  const freeOf=q('SELECT 1 FROM casino_free WHERE who=? AND day=?'),putFree=q('INSERT INTO casino_free(who,day,at,prize) VALUES (?,?,?,?)')
  const putThing=q('INSERT INTO casino_things(id,who,kind,at,given) VALUES (?,?,?,?,?)'),hasThing=q('SELECT 1 FROM casino_things WHERE who=? AND kind=?'),waiting=q('SELECT id,kind,at FROM casino_things WHERE who=? AND given=0'),setGiven=q('UPDATE casino_things SET given=1 WHERE id=?')
  const prunes=[q('DELETE FROM casino_log WHERE at<?'),q('DELETE FROM casino_rounds WHERE at<?'),q('DELETE FROM casino_free WHERE at<?')],pruneOps=q('DELETE FROM casino_ops WHERE at<?')

  // The account as it stands today; a new day forgets yesterday's loss, and money lost before today is not the player's own any more.
  function load(who,now){
    const r=get.get(who)||{chips:0,own:0,mates:0,day:'',lost:0,most:0,staked:0},day=dayOf(now)
    if(r.day!==day){
      const st=money.state(who,now),all=r.chips+lying.get(who).n
      Object.assign(r,{day,lost:0,own:Math.min(r.own,all),mates:Math.min(r.mates,all),most:lossOf(all+(st?st.cash+st.bank.balance:0))})
    }
    return r
  }
  const save=(who,r,now)=>put.run(who,r.chips,r.own,r.mates,r.day,r.lost,r.most,now,r.staked)
  const view=r=>({chips:r.chips,left:Math.max(0,r.most-r.lost),most:r.most})
  // fn throws Refused to take everything back; its answer is kept under op for the next time the same request comes.
  function run(who,op,now,fn){
    try{
      return tx(()=>{
        const had=op&&getOp.get(who,op)
        if(had)return {...JSON.parse(had.answer),again:true}
        const a=fn()
        if(op&&a)putOp.run(who,op,now,JSON.stringify(a))
        return a
      })
    }catch(e){if(e instanceof Refused)return {ok:false,why:e.why,who:e.who};throw e}
  }
  // n euros from the pocket or the account become chips. Inside a transaction.
  function buyIn(who,r,n,from,now,place=null){
    if(r.chips+n>limits.hold)throw new Refused('hold',who)
    if(!money.adjust(who,-n,now,from,'casino','chips'))throw new Refused('short',who)
    r.chips+=n;r.own+=n;line.run(who,now,'buy',n,r.chips,place,null,from)
  }
  const placed=from=>from==='bank'?'bank':'cash'
  // Chips into the purse: the player's own first, then what was won from the house, then from other players, each within its caps.
  function sellOut(who,r,n,to,now){
    const own=Math.min(n,Math.max(0,r.own)),won=Math.max(0,r.chips-Math.max(0,r.own)),mates=Math.min(r.mates,won)
    if(own){if(!money.adjust(who,own,now,to,'casino','chips'))throw new Refused('account',who);r.own-=own}
    let got=own
    // In as many credits as the purse's cap on one of them asks for.
    const win=(most,why)=>{
      let sum=0
      for(let i=0;i<9;i++){const k=Math.min(n-got,most-sum),d=k>0?money.room(who,k,now,why):0;if(d<=0||!money.earn(who,d,now,why,to))break;got+=d;sum+=d}
      return sum
    }
    win(won-mates,'casino');r.mates-=win(mates,'casino-mates')
    return got
  }
  const me={
    host,
    // Today's account, made and kept on the first look.
    open:(who,now)=>tx(()=>{const r=load(who,now);save(who,r,now);return view(r)}),
    me:(who,now)=>view(load(who,now)),
    account:(who,now)=>load(who,now),
    staked:who=>get.get(who)?.staked||0,
    // What chips could be bought for at once: the pocket, or the account with a card.
    purse(who,from,now){const st=money.state(who,now);return !st?0:from==='bank'?st.bank.bank?st.bank.balance:0:st.cash},
    done(who,op){const had=getOp.get(who,op);return had?{...JSON.parse(had.answer),again:true}:null},
    buy(who,op,n,from,now){
      from=placed(from)
      return run(who,op,now,()=>{
        if(!whole(n))throw new Refused('bet');if(n>limits.change)throw new Refused('most')
        const r=load(who,now);if(r.lost>=r.most)throw new Refused('day')
        if(from==='bank'&&!money.state(who,now)?.bank.bank)throw new Refused('account')
        buyIn(who,r,n,from,now);save(who,r,now)
        return {ok:true,bought:n}
      })
    },
    // n chips back into money: {ok, sold, kept: what the caps left in chips}.
    sell(who,op,n,to,now){
      to=placed(to)
      return run(who,op,now,()=>{
        if(!whole(n))throw new Refused('bet');if(n>limits.change)throw new Refused('most')
        const r=load(who,now);if(r.chips<n)throw new Refused('chips')
        if(to==='bank'&&!money.state(who,now)?.bank.bank)throw new Refused('account')
        const got=sellOut(who,r,n,to,now);if(!got)throw new Refused('cap')
        r.chips-=got;line.run(who,now,'sell',-got,r.chips,null,null,to);save(who,r,now)
        return {ok:true,sold:got,kept:n-got}
      })
    },
    // One step of a table. moves: [{who, d, kind, note}], d<0 from the player's chips to the table; claims: Map who -> chips that lie on the table after it;
    // gift: {who, prize, for}: the day's free turn of who and what it brought (a chips prize is among the moves too); a second one that day: 'spun'.
    // mates: [{who, d}] won from (or lost to) other players; rounds: [{id, data}] finished; top: {who, n, from}: what is missing from n chips is bought
    // first; op: {who, id, answer}. A move the player cannot make refuses the whole step: {ok:false, why: 'chips'|'day'|'short', who}.
    step({place,claims,moves=[],mates=[],rounds=[],round=null,top=null,op=null,gift=null},now){
      return run(op?.who,op?.id,now,()=>{
        if(!beatHost.run(now,host).changes)throw new Refused('lost')
        const open=new Map(),of=who=>{let r=open.get(who);if(!r)open.set(who,r=load(who,now));return r}
        if(top){const r=of(top.who);if(r.chips<top.n)buyIn(top.who,r,top.n-r.chips,placed(top.from),now,place)}
        if(gift){
          const day=dayOf(now),{kind}=gift.prize;if(freeOf.get(gift.who,day))throw new Refused('spun',gift.who)
          putFree.run(gift.who,day,now,JSON.stringify(gift.prize))
          if(kind!=='chips')putThing.run(kind+'-'+day+'-'+gift.who,gift.who,kind,now,kind==='hat'?1:0)
        }
        for(const m of moves){
          if(!Number.isSafeInteger(m.d)||!m.d)throw Error('casino: a move of '+m.d)
          const r=of(m.who)
          if(m.d<0&&r.chips+m.d<0)throw new Refused('chips',m.who)
          if(m.d<0&&r.lost-m.d>r.most)throw new Refused('day',m.who)
          r.chips+=m.d;if(m.kind!=='free')r.lost-=m.d // a present is no loss won back
          line.run(m.who,now,m.kind,m.d,r.chips,place,m.round??round,m.note??null)
        }
        for(const m of mates){const r=of(m.who);r.mates=Math.max(0,r.mates+m.d)}
        for(const o of rounds)for(const [who,n] of stakedIn(o.data))of(who).staked+=n
        const was=new Map(rows.all(place,host).map(r=>[r.who,r.chips]))
        let made=0;for(const m of moves)made+=m.d;for(const n of was.values())made-=n;for(const n of claims.values())if(n>0)made+=n
        money.books.book(gift?'casino-wheel':made>0?'casino-won':'casino-lost',made,now) // B2252: what the house has paid the table, or won from it
        for(const who of was.keys())if(!(claims.get(who)>0))delHeld.run(who,place,host)
        for(const [who,n] of claims)if(n>0&&was.get(who)!==n)putHeld.run(who,place,host,n,now)
        for(const [who,r] of open)save(who,r,now)
        for(const o of rounds)putRound.run(o.id,place,now,JSON.stringify(o.data))
        return {ok:true,...op?.answer}
      })
    },
    // This process lives; false: it was not in the list (it is new, or was taken for dead).
    beat(now){const known=beatHost.run(now,host).changes>0;if(!known)newHost.run(host,now);return known},
    // What lies on the tables of a process goes back to its owners: [{who, chips}].
    giveBack(of,now,note){
      return tx(()=>{
        const back=new Map()
        for(const h of ofHost.all(of)){
          const r=load(h.who,now);r.chips+=h.chips;r.lost-=h.chips
          line.run(h.who,now,'back',h.chips,r.chips,h.place,null,note);save(h.who,r,now);delHeld.run(h.who,h.place,of)
          back.set(h.who,(back.get(h.who)||0)+h.chips)
        }
        dropHost.run(of)
        return [...back].map(([who,chips])=>({who,chips}))
      })
    },
    recover(now){return silent.all(now-STALE,host).flatMap(h=>me.giveBack(h.host,now,'restart'))},
    // B2082: whether the day's free turn is still to be had, and what was won before. waiting: cars that are not among the player's own yet.
    free:(who,now)=>!freeOf.get(who,dayOf(now)),
    hat:who=>!!hasThing.get(who,'hat'),
    waiting:who=>waiting.all(who),given:id=>{setGiven.run(id)},
    heldOf:place=>new Map(rows.all(place,host).map(r=>[r.who,r.chips])),
    log:(who,n=50)=>lines.all(who,n),
    round(id){const r=getRound.get(id);return r?{...r,data:JSON.parse(r.data)}:null},
    prune(now){for(const p of prunes)p.run(now-keepDays*864e5);pruneOps.run(now-864e5)}
  }
  return me
}
