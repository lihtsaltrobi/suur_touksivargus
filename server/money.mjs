// B1496: cash and the bank account (B902) are kept here per player identity (B1368, p.uid), so closing
// the browser keeps them and two tabs of one identity share one purse. The client sends changes, never
// a balance: a delta with a reason, or a bank operation. Each runs in one write transaction (BEGIN
// IMMEDIATE, so even a second server on the same file during a deploy cannot interleave), a debit
// beyond the cash is refused (or, for fines and knockouts, takes what is there), and each tab's
// sequence number is stored with the change, so a change resent after a reconnect counts once.
// Earnings are still the client's word: each is capped, and an identity earns at most a bucket's worth
// an hour (env MONEY_CREDIT_MAX, MONEY_EARN_BURST, MONEY_EARN_PER_HOUR; `free` lifts the caps on a test server).
// B1596: the loan lives in the same account record (bank-rules.js borrow, repay, owe, dun): the client asks for a sum
// or a repayment, the server decides the offer, the interest, the due time and Võlakotkas OÜ's visits (dun).
// Shares the graffiti database file, so the nightly backup takes it along.
import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {migrate} from './migrate.mjs'
import {fresh,revive,bankOf,deposit,withdraw,choose,accrue,most,lock,unlock,borrow,repay,owe,dun,earned,lockRisk,shownTerms,note as statement} from '../public/bank-rules.js'
import {loot} from '../public/rob-rules.js'
import {bucket} from './upload-limit.mjs'
import {capOf} from '../public/earn-rules.js'
import {ledger,pageReason,worth} from './economy.mjs'
import {knockoutFee,afterKnockout} from '../public/knockout-rules.js'

export const start=250 // a new identity's cash, as a first visit always had
export {knockoutFee} from '../public/knockout-rules.js' // what waking up after a knockout costs (B1656, B1697)
// A bank balance and cash carried over from this browser's storage once, into a new identity's
// first record only, and never more than this: an hour of the best interest on the capped sum is €200,
// and earning €10 000 takes hours of jobs, so honest savings fit while a forged storage gains little.
export const migrateMost=10000
export const logDays=14 // B1624: how long money_log keeps a row
export const validTab=s=>typeof s==='string'&&/^[\w-]{8,24}$/.test(s)
const whole=v=>Number.isSafeInteger(v)&&v>=0&&v<=most
const why=s=>typeof s==='string'&&/^[a-z-]{1,24}$/.test(s)?s:'game'

// The legacy part of a hello: {cash, balance, bank, cheat} as the browser read them. Anything off is 0.
export function legacyOf(o){
  if(!o||typeof o!=='object')return null
  const cash=whole(o.cash)?o.cash:0,balance=whole(o.balance)?o.balance:0
  if(!cash&&!balance)return null
  const total=Math.min(migrateMost,cash+balance),bal=Math.min(balance,total)
  return {cash:total-bal,balance:bal,bank:bankOf(o.bank)?o.bank:'',cheat:o.cheat===true}
}

// B2247: how long before they begin new terms are told (docs/economy.md rule 9).
export const noticeDays=7
// now: when the store is opened; draw: the numbers for risk deposits, from 0 up to 1.
export function moneyStore(path=':memory:',env=process.env,free=false,{now:opened=Date.now(),draw=()=>randomBytes(6).readUIntBE(0,6)/2**48}={}){
  const num=(k,d)=>env[k]!==undefined&&env[k]!==''&&+env[k]>=0?+env[k]:d
  const creditMax=num('MONEY_CREDIT_MAX',2000),burst=num('MONEY_EARN_BURST',5000),rate=num('MONEY_EARN_PER_HOUR',5000)/3600000
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'money',[`
    CREATE TABLE IF NOT EXISTS money(who TEXT PRIMARY KEY, cash INTEGER NOT NULL, account TEXT NOT NULL, rev INTEGER NOT NULL, made INTEGER, updated INTEGER);
    CREATE TABLE IF NOT EXISTS money_tabs(who TEXT NOT NULL, tab TEXT NOT NULL, seq INTEGER NOT NULL, at INTEGER, PRIMARY KEY(who,tab));
    CREATE TABLE IF NOT EXISTS money_log(who TEXT NOT NULL, at INTEGER NOT NULL, d INTEGER NOT NULL, why TEXT NOT NULL, ok INTEGER NOT NULL, note TEXT);
    CREATE INDEX IF NOT EXISTS money_log_who ON money_log(who,at)`, // B1621: step 1 is the schema from before the ledger
    // B1631: step 2, chips a player has at a server-run game table (poker), per server process (host), so a crash returns them.
    `CREATE TABLE IF NOT EXISTS chips_held(who TEXT NOT NULL, game TEXT NOT NULL, host TEXT NOT NULL, chips INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,game,host))`,
    // B2011: step 3, what was paid once and never again (a mission's run to a player), in the purse's own transaction.
    `CREATE TABLE money_once(who TEXT NOT NULL, key TEXT NOT NULL, d INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,key))`,
    // B2247: step 4, new terms of the bank and the dividends: when they were told, and when they begin for everybody.
    `CREATE TABLE money_notice(id TEXT PRIMARY KEY, told INTEGER NOT NULL, start INTEGER NOT NULL)`])
  // Told once, by the first server with these terms on the file; the date stays, whatever restarts. BANK_NOTICE_DAYS: a test server's.
  const noticeOf=id=>{
    db.prepare('INSERT OR IGNORE INTO money_notice(id,told,start) VALUES (?,?,?)').run(id,opened,opened+num('BANK_NOTICE_DAYS',noticeDays)*864e5)
    const {told,start}=db.prepare('SELECT told,start FROM money_notice WHERE id=?').get(id);return {told,from:start}
  }
  const notice=noticeOf('interest'),passive=noticeOf('passive'),costs=noticeOf('costs') // costs (B2254): what owning things costs; passive (B2248): insured shops, friends in the Riigikogu
  // B2252: the books of the economy, written with every change of a record (save) in its own transaction.
  const books=ledger(db,function*(){for(const q of db.prepare('SELECT cash,account FROM money').iterate()){let a;try{a=revive(JSON.parse(q.account))}catch{a=fresh()}yield {cash:q.cash,a}}})
  const getRow=db.prepare('SELECT cash,account,rev FROM money WHERE who=?')
  const insert=db.prepare('INSERT INTO money(who,cash,account,rev,made,updated) VALUES (?,?,?,0,?,?)')
  const update=db.prepare('UPDATE money SET cash=?,account=?,rev=?,updated=? WHERE who=?')
  const getSeq=db.prepare('SELECT seq FROM money_tabs WHERE who=? AND tab=?')
  const putSeq=db.prepare('INSERT INTO money_tabs(who,tab,seq,at) VALUES (?,?,?,?) ON CONFLICT(who,tab) DO UPDATE SET seq=excluded.seq,at=excluded.at')
  const prune=db.prepare('DELETE FROM money_tabs WHERE at<?')
  // B1624: every earning and every refused change with its reason, kept for logDays (the review's evidence for caps).
  const logRow=db.prepare('INSERT INTO money_log(who,at,d,why,ok,note) VALUES (?,?,?,?,?,?)')
  const logOf=db.prepare('SELECT at,d,why,ok,note FROM money_log WHERE who=? ORDER BY at DESC, rowid DESC LIMIT ?')
  const whoAll=db.prepare('SELECT who FROM money'),earnedBy=db.prepare('SELECT why,COUNT(*) AS n,SUM(d) AS d FROM money_log WHERE who=? AND ok=1 AND d>0 GROUP BY why ORDER BY d DESC') // B2227
  const logPrune=db.prepare('DELETE FROM money_log WHERE at<?')
  const heldRows=db.prepare('SELECT who,chips FROM chips_held WHERE game=? AND host=?')
  const heldPut=db.prepare('INSERT INTO chips_held(who,game,host,chips,at) VALUES (?,?,?,?,?) ON CONFLICT(who,game,host) DO UPDATE SET chips=excluded.chips,at=excluded.at')
  const heldDel=db.prepare('DELETE FROM chips_held WHERE who=? AND game=? AND host=?')
  const heldOld=db.prepare('SELECT who,host,chips FROM chips_held WHERE game=? AND at<?')
  const onceOf=db.prepare('SELECT d FROM money_once WHERE who=? AND key=?'),oncePut=db.prepare('INSERT INTO money_once(who,key,d,at) VALUES (?,?,?,?)')
  let logPruned=0
  function note(who,d,reason,ok,why2,now){
    if(!Number.isSafeInteger(d)||ok&&d<=0)return // a malformed change is refused unlogged
    try{
      logRow.run(who,now,d,reason,ok?1:0,why2||null)
      if(now-logPruned>3600000){logPruned=now;logPrune.run(now-logDays*864e5)}
    }catch(e){console.error('money_log',e.message)} // the log never stops a payment
    if(!ok&&why2==='earn')console.log('money: refused €'+d+' for '+reason+' ('+String(who).slice(0,8)+')')
  }
  const earns=new Map() // identity -> bucket of euros it may still earn now
  const kinds=new Map() // B1624: identity and reason -> that kind's hourly bucket (earn-rules.js)
  // An earning within the caps takes its euros from the identity's hourly bucket (and its kind's, for a capped
  // reason); over them, nothing changes.
  function may(who,d,now,why){
    if(free)return true
    if(d>creditMax)return false
    const cap=why&&capOf(why)
    if(cap&&d>cap.each)return false
    let b=earns.get(who)
    if(!b)earns.set(who,b=bucket(burst,rate))
    let k=null
    if(cap){const id=who+'\n'+why;k=kinds.get(id);if(!k)kinds.set(id,k=bucket(cap.hour,cap.hour/3600000))}
    if(b.wait(d,now)||k?.wait(d,now))return false
    b.take(d,now);k?.take(d,now)
    return true
  }
  // B1633: how many of d euros the caps let who earn now for why (whole euros, 0 to d); takes nothing (may() does).
  function room(who,d,now,why){
    if(free)return d
    const cap=why&&capOf(why)
    let n=Math.min(d,creditMax,earns.get(who)?.level(now)??burst)
    if(cap)n=Math.min(n,cap.each,kinds.get(who+'\n'+why)?.level(now)??cap.hour)
    return Math.max(0,Math.floor(n))
  }
  let within=false // B2011: several payments that belong together are one write to the disk (batch)
  const tx=fn=>{
    if(within||db.isTransaction)return fn() // B2076: or one of a store that shares this connection (pieces, estate)
    db.exec('BEGIN IMMEDIATE');within=true
    try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}finally{within=false}
  }
  // A record with its interest brought up to now (written back with the change that follows).
  function load(who,now){
    const row=getRow.get(who)
    if(!row)return null
    let a;try{a=revive(JSON.parse(row.account))}catch{a=fresh()}
    a.from=notice.from
    const was=worth(row.cash,a),risk={won:0,lost:0};accrue(a,now,risk)
    const got=worth(row.cash,a)-was-risk.won-risk.lost;owe(a,now)
    const at=worth(row.cash,a)
    return {cash:row.cash,a,rev:row.rev,got,risk,cost:at-was-got-risk.won-risk.lost,at} // B2252: what came by itself since the last write, for the books
  }
  // reason: of what has changed since load(); a change without one is booked as unsorted and the log says so.
  function save(who,r,now,reason='',bump=true){
    update.run(r.cash,JSON.stringify(r.a),bump?++r.rev:r.rev,now,who)
    const at=worth(r.cash,r.a)
    books.book('interest',r.got,now,who);books.book('risk-won',r.risk.won,now,who);books.book('risk-lost',r.risk.lost,now,who);books.book('loan-cost',r.cost,now,who);books.book(reason,at-r.at,now,who)
    r.got=r.cost=r.risk.won=r.risk.lost=0;r.at=at
  }
  const view=r=>({cash:r.cash,rev:r.rev,bank:{bank:r.a.bank,balance:r.a.balance,frac:r.a.frac,at:r.a.at,cheat:r.a.cheat,from:r.a.from,terms:shownTerms(r.a),log:r.a.log,
    loan:r.a.loan,credit:r.a.credit,week:r.a.week}})
  // B2027: d euros more (or less) in the pocket or in the account; false without an account or when it does not cover a debit.
  function put(r,d,place,kind,now){
    if(place==='bank'){
      if(!bankOf(r.a.bank)||r.a.balance+d<0)return false
      r.a.balance=Math.min(most,r.a.balance+d);statement(r.a,kind,d,now);return true
    }
    if(r.cash+d<0)return false
    r.cash=Math.min(most,r.cash+d);return true
  }
  const ackOf=(who,tab)=>validTab(tab)&&getSeq.get(who,tab)?.seq||0
  // A sequenced change: run once per tab and seq, in order. Returns the state, the tab's ack and the result.
  function step(who,tab,seq,now,reason,fn){
    if(!validTab(tab)||!Number.isSafeInteger(seq)||seq<1)return null
    return tx(()=>{
      const r=load(who,now)
      if(!r)return null
      const done=getSeq.get(who,tab)?.seq||0
      if(seq<=done){save(who,r,now,'',false);return {state:view(r),ack:done,again:true}}
      const result=fn(r)
      save(who,r,now,reason,result.ok)
      putSeq.run(who,tab,seq,now)
      return {state:view(r),ack:seq,result}
    })
  }
  let trust=null
  return {
    trustBy(fn){trust=fn}, // B2119: how far the bank trusts one (fame-effects.js loanBy)
    close:()=>db.close(),
    passive, // B2248: {told, from} of the other new terms
    costs, // B2254: {told, from}: what owning things costs
    notice, // B2247: {told, from}: when the new terms were told and when they begin
    has:who=>!!getRow.get(who),
    // The hello: the identity's record, made on first sight with the starting cash plus what this
    // browser carried over (legacyOf, capped). may() is asked before anything is carried over (B1377).
    open(who,tab,now,legacy=null,may=()=>true){
      return tx(()=>{
        let r=load(who,now),migrated=0
        if(!r){
          const a=fresh(),l=legacy&&may(now)?legacy:null
          if(l){a.balance=l.balance;a.bank=l.bank;a.cheat=l.cheat&&l.balance>0;a.at=now;migrated=l.cash+l.balance}
          insert.run(who,start+(l?.cash||0),JSON.stringify(a),now,now)
          books.book('start',start,now,who);books.book('carried',migrated,now,who)
          r=load(who,now)
        }else save(who,r,now,'',false)
        return {state:view(r),ack:ackOf(who,tab),migrated}
      })
    },
    state(who,now){const r=load(who,now);return r&&view(r)},
    ack:ackOf,
    // Cash plus d euros (whole). A debit beyond the cash is refused, or with clamp takes all there is.
    // B2039: card, a payment from the account (a debit only, never clamped), with a line in its statement.
    change(who,tab,seq,d,now,{clamp=false,why:reason,card=false}={}){
      reason=why(reason)
      const out=step(who,tab,seq,now,pageReason(reason,d),r=>{
        if(!Number.isSafeInteger(d)||Math.abs(d)>most)return {ok:false,why:'bad'}
        if(card){
          if(d>=0)return {ok:false,why:'bad'}
          return put(r,d,'bank','card',now)?{ok:true,d}:{ok:false,why:'card',d}
        }
        if(d>0&&(capOf(reason)?.own||!may(who,d,now,reason)))return {ok:false,why:'earn'}
        if(r.cash+d<0){
          if(!clamp)return {ok:false,why:'short',d}
          d=-r.cash
        }
        r.cash=Math.min(most,r.cash+d)
        if(d>0)earned(r.a,d,now) // B1596: the week's earnings for the loan offer
        return {ok:true,d}
      })
      if(out?.result)note(who,out.result.d??d,reason,out.result.ok,out.result.why,now)
      return out
    },
    // B1656: a respawn after a knockout, sequenced like a change, so a resend counts once. B1697: no money comes in
    // any more (dying paid out up to the starting sum); below the starting sum the fee is let off (knockout-rules.js).
    respawn(who,tab,seq,now,fee=knockoutFee){
      const out=step(who,tab,seq,now,'respawn',r=>{
        const before=r.cash
        r.cash=afterKnockout(r.cash,fee)
        return {ok:true,d:r.cash-before}
      })
      if(out?.result)note(who,out.result.d,'respawn',true,null,now)
      return out
    },
    // B1624: the identity's latest log rows, newest first.
    log:(who,n=50)=>logOf.all(who,n),
    // A bank operation through the shared rules (bank-rules.js): {deposit:n}, {withdraw:n} or {choose:id}.
    // at(bank) says whether the player stands at that bank's branch or at a cash machine of it. B1909: moving cash at another
    // bank's machine: the client says whose (via), guest(bank) whether one of those stands there; the fee is worked out here.
    bank(who,tab,seq,o,now,at=()=>true,guest=()=>false){
      return step(who,tab,seq,now,'bank-fee',r=>{
        const stats={money:r.cash},own=bankOf(r.a.bank),via=o?.via===undefined?own:typeof o.via==='string'?bankOf(o.via):undefined
        const away=!!own&&!!via&&via!==own
        let out
        // B1592: the phone bank moves money only inside the account, so it needs no branch.
        if(o?.term&&typeof o.term==='object')out=lock(r.a,o.term.n,o.term.hours,now)
        else if(o?.risk&&typeof o.risk==='object')out=lockRisk(r.a,o.risk.n,o.risk.id,now,draw) // B2247
        else if(o?.collect===true)out={ok:true,text:'Lõppenud hoiused on kontol'} // load() has brought them in; an older page still asks
        else if(o?.unlock!==undefined)out=Number.isSafeInteger(o.unlock)?unlock(r.a,o.unlock,now):{ok:false,text:'?'}
        // B1596: the loan, from anywhere too: it comes into the account and is paid back from it.
        else if(o?.borrow!==undefined)out=borrow(r.a,o.borrow,now,trust?.(who,now)??1)
        else if(o?.repay!==undefined)out=repay(r.a,o.repay,now)
        else if(o?.choose!==undefined)out=bankOf(o.choose)&&at(bankOf(o.choose))?choose(r.a,o.choose,now):{ok:false,text:'Mine panga kontorisse'}
        else if(!own||!via)out={ok:false,text:'Mine oma panga kontorisse'}
        else if(!(away?guest(via):at(own)))out={ok:false,text:'Mine sularahaautomaadi juurde'}
        else if(o?.deposit!==undefined)out=deposit(r.a,stats,o.deposit,false,away)
        else if(o?.withdraw!==undefined)out=withdraw(r.a,stats,o.withdraw,away)
        else out={ok:false,text:'?'}
        r.cash=stats.money
        return {ok:out.ok,text:out.text}
      })
    },
    // B870: a robbery settled here: loot() of the victim's cash moves to the robber in one transaction.
    rob(robber,victim,now){
      if(robber===victim)return null
      return tx(()=>{
        const a=load(robber,now),b=load(victim,now)
        if(!a||!b)return null
        const n=Math.min(loot(b.cash),b.cash)
        if(n>0){b.cash-=n;a.cash=Math.min(most,a.cash+n);save(victim,b,now,'rob');save(robber,a,now,'rob')}
        return {n,robber:view(a),victim:view(b)}
      })
    },
    // A change the server itself decides (B1483 gifts: the price, the envelope's euros): no tab seq,
    // no earning cap. A debit the cash cannot cover is refused (null). Returns the new state.
    // B2027: place 'bank' moves the account's balance instead, with a line in its statement (kind); refused without an account.
    db,path, // B2076: a purchase of a furnished home is one transaction over the purse, the home and its furniture
    // B2252: reason: one of server/economy.mjs, for the books; money given back goes under the reason it was paid for.
    books,
    adjust(who,d,now,place='cash',kind='bourse',reason=''){
      if(!Number.isSafeInteger(d))return null
      return tx(()=>{
        const r=load(who,now)
        if(!r||!put(r,d,place,kind,now))return null
        save(who,r,now,reason)
        return view(r)
      })
    },
    // B1629: a fine the server itself decides (an arrest's bail, server/arrest.mjs): at most n euros, all the cash there
    // is when it is less (never below 0), in one transaction, logged in money_log with its reason. Returns {took, state}
    // or null without a record.
    fine(who,n,now,reason='arrest'){
      if(!Number.isSafeInteger(n)||n<0)return null
      const out=tx(()=>{
        const r=load(who,now)
        if(!r)return null
        const took=Math.min(n,Math.max(0,r.cash))
        if(took>0){r.cash-=took;save(who,r,now,why(reason))}
        return {took,state:view(r)}
      })
      if(out?.took>0)try{logRow.run(who,now,-out.took,why(reason),1,null)}catch(e){console.error('money_log',e.message)}
      return out
    },
    // B1631: a game table's chips (until B2070 the poker table; now casino-chips.mjs) in one transaction with the purse moves that bring them there or back:
    // moves [{who,d,why,note?}] (a buy-in is d<0, a cash-out d>0; never capped as an earning, since a cash-out returns the
    // player's own chips) and then the rows of this game and host set to claims (Map who -> chips; who is missing or 0 has
    // none left). A buy-in beyond the cash refuses the whole step: {error:'short', who}. Otherwise {states: Map who -> state,
    // lost: Map who -> euros}. The moves go to money_log with their reasons. claims null leaves the rows as they are.
    // B1633: a move with earn:true (d>0, the part of a cash-out won from the house's bots) is an earning under the caps
    // (overall and its reason's, as earn): what they let through now is paid, the rest is lost to the house (lost, and a
    // refused row with note 'earn' in money_log). Nothing is ever paid twice or made: the chips have left the table either way.
    held(game,host,claims,moves,now){
      for(const m of moves)if(!Number.isSafeInteger(m.d)||!m.d||Math.abs(m.d)>most||m.earn&&m.d<0)return {error:'bad',who:m.who}
      let out
      const paid=new Map()
      try{out=tx(()=>{
        const states=new Map(),lost=new Map()
        for(const m of moves){
          const r=load(m.who,now)
          if(!r||r.cash+m.d<0)throw Object.assign(Error('short'),{short:m.who})
          let d=m.d
          if(m.earn){
            d=room(m.who,m.d,now,why(m.why))
            if(d>0&&!may(m.who,d,now,why(m.why)))d=0
            if(d<m.d)lost.set(m.who,(lost.get(m.who)||0)+m.d-d)
            if(d>0)earned(r.a,d,now)
          }
          paid.set(m,d)
          r.cash=Math.min(most,r.cash+d);save(m.who,r,now,m.earn?game+'-won':why(m.why))
          states.set(m.who,view(r))
        }
        let made=0;for(const d of paid.values())made+=d // B2252: euros that the purses and the table have more than before
        if(claims){
          for(const {who,chips} of heldRows.all(game,host)){made-=chips;if(!(claims.get(who)>0))heldDel.run(who,game,host)}
          for(const [who,n] of claims)if(n>0){made+=n;heldPut.run(who,game,host,n,now)}
        }
        books.book(made>0?game:game+'-lost',made,now)
        return {states,lost}
      })}catch(e){if(e.short)return {error:'short',who:e.short};throw e}
      for(const m of moves){
        const d=paid.get(m)
        try{
          if(d)logRow.run(m.who,now,d,why(m.why),1,m.note||null)
          if(d<m.d)logRow.run(m.who,now,m.d-d,why(m.why),0,'earn')
        }catch(e){console.error('money_log',e.message)}
      }
      return out
    },
    // The rows of one game and host (Map who -> chips), for the tests and the keeper's own check.
    heldOf:(game,host)=>new Map(heldRows.all(game,host).map(r=>[r.who,r.chips])),
    // Rows not renewed since before (a server that stopped without paying out: a crash, a kill): each goes back to its purse
    // as reason (logged, note 'restart'). Returns [{who, chips, state}].
    unheld(game,before,now,reason){
      const back=tx(()=>heldOld.all(game,before).map(({who,host,chips})=>{
        heldDel.run(who,game,host)
        const r=load(who,now)
        if(!r||!(chips>0)){books.book(game+'-lost',-chips,now);return null}
        r.cash=Math.min(most,r.cash+chips);save(who,r,now,why(reason))
        return {who,chips,state:view(r)}
      }).filter(Boolean))
      for(const b of back)try{logRow.run(b.who,now,b.chips,why(reason),1,'restart')}catch(e){console.error('money_log',e.message)}
      return back
    },
    // B1521: an earning the server itself decides (the shoplifter's reward): no tab seq, but the same caps as
    // the client's earnings (each credit, the hourly bucket). Returns the new state, or null when refused.
    // B1633: and its reason's own caps (earn-rules.js), as a page's earning of that reason has: a minigame's prize the
    // server pays (server/minigames.mjs) shares the hour's bucket with the same prize a page from before pays itself.
    // B2027: place 'bank' pays it into the account, under the same caps.
    earn(who,d,now,reason='server',place='cash'){
      if(!Number.isSafeInteger(d)||d<=0)return null
      const st=tx(()=>{
        const r=load(who,now)
        if(!r||place==='bank'&&!bankOf(r.a.bank)||!may(who,d,now,why(reason)))return null
        put(r,d,place,why(reason),now);earned(r.a,d,now);save(who,r,now,why(reason))
        return view(r)
      })
      note(who,d,why(reason),!!st,st?null:'earn',now)
      return st
    },
    // B2011: an earning that is paid once for its key, whatever happens between two tries (a crash, two servers on the file, a
    // second device): the key and the euros go into the file together. What the caps let through is paid. {n, state} or, when
    // the key is there already, {n, again:true}; null without a record.
    batch:tx,db, // B2027: a store of the same file (server/invest.mjs) writes in the purse's own transaction
    // B2028: the overall caps as the Börs shows them: euros an hour (of), what is free now (left), the most in one payment (each).
    limits:(who,now)=>({of:burst,left:free?burst:Math.max(0,Math.floor(earns.get(who)?.level(now)??burst)),hour:Math.round(rate*3600000),each:creditMax}),
    // B2255: an earning taken in goods instead of euros (server/goods.mjs) uses up the same caps: true when they let it.
    allow:(who,d,now,reason)=>Number.isSafeInteger(d)&&d>0&&may(who,d,now,why(reason)),
    // How many of d euros the caps let through now, taking nothing.
    room:(who,d,now,reason)=>room(who,d,now,why(reason)),
    once(who,key,d,now,reason){
      if(!Number.isSafeInteger(d)||d<0||typeof key!=='string'||!key)return null
      const out=tx(()=>{
        const r=load(who,now)
        if(!r)return null
        const had=onceOf.get(who,key)
        if(had)return {n:had.d,again:true}
        let n=room(who,d,now,why(reason))
        if(n>0&&!may(who,n,now,why(reason)))n=0
        oncePut.run(who,key,n,now)
        if(n>0){r.cash=Math.min(most,r.cash+n);earned(r.a,n,now);save(who,r,now,why(reason))}
        return {n,state:view(r)}
      })
      if(out&&!out.again&&d>0){if(out.n)note(who,out.n,why(reason),true,null,now);if(out.n<d)note(who,d-out.n,why(reason),false,'earn',now)}
      return out
    },
    // B1564: one identity pays another a sum the server decided (a farm stall's sale): both purses in one transaction,
    // the payee's side an earning under the same caps (it may be offline: its record changes all the same).
    // Returns {from, to} (the new states) or {error: 'short' | 'earn' | 'bad'}.
    transfer(from,to,d,now,reason='transfer'){
      if(from===to||!Number.isSafeInteger(d)||d<=0||d>most)return {error:'bad'}
      const out=tx(()=>{
        const a=load(from,now),b=load(to,now)
        if(!a||!b)return {error:'bad'}
        if(a.cash<d)return {error:'short'}
        if(!may(to,d,now))return {error:'earn'}
        a.cash-=d;b.cash=Math.min(most,b.cash+d);earned(b.a,d,now)
        save(from,a,now,why(reason));save(to,b,now,why(reason))
        return {from:view(a),to:view(b)}
      })
      if(out.error!=='bad'&&out.error!=='short')note(to,d,why(reason),!out.error,out.error,now)
      return out
    },
    // B1740: the shared till of a players' gang is a row of its own (who 'crew:<id>'), made empty: no starting cash.
    till(who,now){if(!getRow.get(who))insert.run(who,0,JSON.stringify(fresh()),now,now);return getRow.get(who).cash},
    // B1740: a price the server decided, taken whole and logged, or null when the cash cannot cover it.
    fee(who,n,now,reason){
      const st=Number.isSafeInteger(n)&&n>0?this.adjust(who,-n,now,'cash','bourse',why(reason)):null
      if(st)try{logRow.run(who,now,-n,why(reason),1,null)}catch(e){console.error('money_log',e.message)}
      return st
    },
    // B1740: euros that change hands without being earned (a member's own money into the till, out of it): both rows in one
    // transaction, logged on both sides, nothing made or lost. keep: what must stay with the payer; free: the payer may have
    // no loan. Returns {from, to} or {error: 'short' | 'keep' | 'loan' | 'most' | 'bad'}.
    shift(from,to,d,now,reason,{keep=0,free=false,top=most}={}){
      if(from===to||!Number.isSafeInteger(d)||d<=0||d>most)return {error:'bad'}
      const out=tx(()=>{
        const a=load(from,now),b=load(to,now)
        if(!a||!b)return {error:'bad'}
        if(a.cash<d)return {error:'short'}
        if(a.cash-d<keep)return {error:'keep'}
        if(free&&a.a.loan)return {error:'loan'}
        if(b.cash+d>top)return {error:'most'}
        a.cash-=d;b.cash+=d
        save(from,a,now,why(reason));save(to,b,now,why(reason))
        return {from:view(a),to:view(b)}
      })
      if(!out.error)try{logRow.run(from,now,-d,why(reason),1,null);logRow.run(to,now,d,why(reason),1,null)}catch(e){console.error('money_log',e.message)}
      return out
    },
    // B1596: Võlakotkas OÜ's visit to an overdue debtor (bank-rules.js dun): how is 'caught' when the client's
    // collector reached the player (only ever takes the player's own money for the player's own debt, so a
    // forged catch gains nothing), 'self' from the server's own round. Null when he does not come now.
    dun(who,now,how){
      const peek=load(who,now)
      if(!peek?.a.loan||now<peek.a.loan.due)return null
      return tx(()=>{
        const r=load(who,now)
        if(!r)return null
        const stats={money:r.cash},d=dun(r.a,stats,now,how==='caught'?'caught':'self')
        if(!d)return null
        r.cash=stats.money;save(who,r,now,'loan-cost')
        return {state:view(r),dun:d}
      })
    },
    // A test server's loan clock: the running loan as if ms more had passed (its interest follows on the next look).
    hurry(who,ms,now){
      if(!Number.isFinite(ms)||ms<=0)return null
      return tx(()=>{
        const r=load(who,now),l=r?.a.loan
        if(!l)return null
        for(const k of ['from','due','at'])l[k]-=ms
        if(l.visit)l.visit-=ms
        owe(r.a,now);save(who,r,now,'loan-cost')
        return view(r)
      })
    },
    // What the wealth board shows for this identity (validWealth's shape); a loan's debt is not wealth (B1596).
    // B2227: all of one's money by where it lies, changing nothing (server/net-worth.mjs). chips: on the tables and in bags of the games.
    lies(who,now){const r=load(who,now);return r&&{cash:r.cash,chips:books.heldBy(who),bank:r.a.balance,terms:(r.a.terms||[]).reduce((n,t)=>n+t.n,0),loan:r.a.loan?.owed||0,cheat:r.a.cheat}},
    everybody:()=>whoAll.all().map(r=>r.who),
    // What one has earned lately (logDays): [{why, n: how often, d: euros}], the most first.
    earnedBy:who=>earnedBy.all(who).map(r=>({...r})),
    wealth(who,now){const r=load(who,now);return r&&{cash:r.cash,bank:Math.max(0,r.a.balance-(r.a.loan?.owed||0)),at:r.a.bank,cheat:r.a.cheat}},
    // Tab sequence numbers older than two days are forgotten (a tab that old has long reconnected),
    // and so are full earning buckets.
    // B2252: what a server without the ledger wrote while it stood in for this one goes into the books as `unseen`.
    prune(now){tx(()=>books.settle(now));prune.run(now-2*864e5);for(const [k,b] of earns)if(b.full(now))earns.delete(k)}
  }
}
