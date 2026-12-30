// B2135: Laksu- ja Molliamet, the tax (public/tax-rules.js), in the purse's own database (money.db) so that what a player earns
// is counted in the same transaction that pays it (the ledger's hear, server/economy.mjs), and a tax paid leaves the purse with
// its bill paid, or neither. Per identity:
//   tax_who     the first week the player earned in: that week's bill is free, and the welcome letter tells about the tax
//   tax_income  each week's earnings, until its bill is written
//   tax_bill    a past week: its earnings, the declared sum, what is owed and paid, and its state (tax-rules.js states)
// A bill is written when the player is about after the week has ended; nothing grows while a player is away: no interest, and
// 'late' only says that the deadline went by.
import {migrate} from './migrate.mjs'
import {untaxed,taxOf,payable,caughtChance,penalty,weekOf,dueDay,dayOf,validWeek,plus,visits,planDays} from '../public/tax-rules.js'

export function taxStore(money,{random=Math.random}={}){
  const db=money.db
  migrate(db,'tax',[`
    CREATE TABLE tax_who(who TEXT PRIMARY KEY, first TEXT NOT NULL) WITHOUT ROWID;
    CREATE TABLE tax_income(who TEXT NOT NULL, week TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(who,week)) WITHOUT ROWID;
    CREATE TABLE tax_bill(who TEXT NOT NULL, week TEXT NOT NULL, income INTEGER NOT NULL, declared INTEGER, owed INTEGER NOT NULL, paid INTEGER NOT NULL,
      state TEXT NOT NULL, caught INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,week)) WITHOUT ROWID`,
    // Part 2: slaps, the officers' visits on a late bill (from visits.moll on, two of them and a moll); plan, the deadline put off
    // once by a week (ajatamine).
    db=>{db.exec('ALTER TABLE tax_bill ADD COLUMN slaps INTEGER NOT NULL DEFAULT 0');db.exec('ALTER TABLE tax_bill ADD COLUMN plan INTEGER NOT NULL DEFAULT 0')}])
  const first=db.prepare('INSERT INTO tax_who(who,first) VALUES (?,?) ON CONFLICT(who) DO NOTHING')
  const firstOf=db.prepare('SELECT first FROM tax_who WHERE who=?')
  const add=db.prepare('INSERT INTO tax_income(who,week,n) VALUES (?,?,?) ON CONFLICT(who,week) DO UPDATE SET n=n+excluded.n')
  const incomes=db.prepare('SELECT week,n FROM tax_income WHERE who=? ORDER BY week')
  const dropIncome=db.prepare('DELETE FROM tax_income WHERE who=? AND week=?')
  const bills=db.prepare('SELECT week,income,declared,owed,paid,state,caught,slaps,plan FROM tax_bill WHERE who=? ORDER BY week DESC')
  const bill=db.prepare('SELECT week,income,declared,owed,paid,state,caught,slaps,plan FROM tax_bill WHERE who=? AND week=?')
  const write=db.prepare('INSERT INTO tax_bill(who,week,income,declared,owed,paid,state,caught,at) VALUES (?,?,?,?,?,?,?,?,?)')
  const set=db.prepare('UPDATE tax_bill SET declared=?,owed=?,paid=?,state=?,caught=?,at=? WHERE who=? AND week=?')
  const old=db.prepare("DELETE FROM tax_bill WHERE week<? AND state IN ('paid','free')")
  const slapped=db.prepare('UPDATE tax_bill SET paid=?,state=?,slaps=?,at=? WHERE who=? AND week=?')
  const planned=db.prepare("UPDATE tax_bill SET state='filed',plan=1,at=? WHERE who=? AND week=?")
  const lastVisit=new Map() // who -> when the officers last came (this server's memory: a restart only lets them come sooner)
  const due=b=>b.plan?plus(dueDay(b.week),planDays):dueDay(b.week)
  const tx=fn=>db.isTransaction?fn():money.batch(fn)

  // The ledger's word: d euros came into who's money for why.
  function earned(who,why,d,now){
    if(untaxed.has(why)||!(d>0))return
    const w=weekOf(now)
    first.run(who,w);add.run(who,w,Math.round(d))
  }
  // The weeks that have ended get their bills; bills past their deadline unpaid are late. Inside a transaction.
  function close(who,now){
    const w=weekOf(now),today=dayOf(now),f=firstOf.get(who)?.first
    for(const r of incomes.all(who)){
      if(r.week>=w)continue
      const owed=taxOf(r.n),free=r.week===f||owed<=0
      write.run(who,r.week,r.n,free?r.n:null,free?0:owed,0,free?'free':'open',0,now)
      dropIncome.run(who,r.week)
    }
    for(const b of bills.all(who))if((b.state==='open'||b.state==='filed')&&today>due(b))
      set.run(b.declared??b.income,b.declared==null?taxOf(b.income):b.owed,b.paid,'late',b.caught,now,who,b.week) // not handed in: the real sum
  }
  const shown=b=>({...b,caught:!!b.caught,plan:!!b.plan,due:due(b),left:Math.max(0,b.owed-b.paid)})
  function view(who,now){
    return tx(()=>{
      close(who,now)
      const w=weekOf(now),running=incomes.all(who).find(r=>r.week===w)?.n||0,list=bills.all(who).slice(0,8).map(shown),f=firstOf.get(who)?.first||null
      const late=list.filter(b=>b.state==='late'&&b.left>0)
      return {week:w,running,first:f,newcomer:f===w,bills:list,owed:list.reduce((n,b)=>n+(b.state==='paid'||b.state==='free'?0:b.left),0),
        late:late.reduce((n,b)=>n+b.left,0),slaps:late.reduce((n,b)=>Math.max(n,b.slaps),0)}
    })
  }
  return {
    earned,view,
    // A test server's: the player's first week long ago (server/msg/tax.mjs shift).
    veteran(who){db.prepare('INSERT INTO tax_who(who,first) VALUES (?,?) ON CONFLICT(who) DO UPDATE SET first=excluded.first').run(who,'2000-01-03')},
    // Hands in the week's declaration with n euros of earnings (at most the real sum). A smaller sum may be found out at once:
    // then the hidden tax and the fine are owed. Returns the view with {filed, caught} or {error}.
    declare(who,week,n,now){
      if(!validWeek(week)||!Number.isSafeInteger(n)||n<0)return {error:'Vigane deklaratsioon'}
      let out
      tx(()=>{
        close(who,now)
        const b=bill.get(who,week)
        if(!b)return out={error:'Seda nädalat pole veel deklareerida'}
        if(b.state!=='open')return out={error:b.state==='free'?'Selle nädala eest maksu ei ole':'See deklaratsioon on juba esitatud'}
        const said=Math.min(n,b.income),caught=said<b.income&&random()<caughtChance(b.income,said)
        const owed=caught?taxOf(b.income)+penalty(b.income,said).fine:taxOf(said)
        set.run(said,owed,0,owed>0?'filed':'paid',caught?1:0,now,who,week)
        out={filed:week,caught}
      })
      return out.error?out:{...view(who,now),...out}
    },
    // Pays what may be paid of a filed or late bill now, from the pocket or by card (the account): never the last money
    // (tax-rules.js keep). Returns the view with {paid: euros} or {error}.
    pay(who,week,card,now){
      if(!validWeek(week))return {error:'Vigane arve'}
      let out
      tx(()=>{
        close(who,now)
        const b=bill.get(who,week)
        if(!b||b.state==='open')return out={error:b?'Esita enne deklaratsioon':'Sellist arvet pole'}
        if(b.state==='paid'||b.state==='free')return out={error:'See arve on tasutud'}
        const st=money.state(who,now),wealth=money.wealth(who,now)
        if(!st||!wealth)return out={error:'Rahakott pole veel valmis'}
        const have=card?Math.max(0,st.bank?.balance??wealth.bank):st.cash
        const n=Math.min(payable(b.owed-b.paid,wealth.cash+wealth.bank),have)
        if(n<=0)return out={error:have<=0?(card?'Kontol pole raha · maksa sularahas':'Taskus pole raha · maksa kaardiga'):'Praegu pole millestki maksta · maks ei võta viimast raha'}
        if(!money.adjust(who,-n,now,card?'bank':'cash','card','tax'))return out={error:card?'Kaart ei läinud läbi':'Taskus pole nii palju'}
        const paid=b.paid+n
        set.run(b.declared,b.owed,paid,paid>=b.owed?'paid':b.state,b.caught,now,who,week)
        out={paid:n}
      })
      return out.error?out:{...view(who,now),...out}
    },
    // The officers have reached the player (the page's word, public/laks-officer.js), at most once in visits.gap: they take what may
    // be taken of the oldest late bill (pocket first, then the account; never the last money) and give a laks, or from visits.moll
    // on a moll. hit: the player struck an officer, so it is a moll at once. Returns the view with {visit:{took, cash, account,
    // left, slaps, kind, done}}, or null when nobody is to be visited now.
    caught(who,now,hit=false){
      if(now-(lastVisit.get(who)??-Infinity)<visits.gap)return null
      let out=null
      tx(()=>{
        close(who,now)
        const b=bills.all(who).filter(b=>b.state==='late'&&b.owed>b.paid).at(-1)
        if(!b)return
        lastVisit.set(who,now)
        const st=money.state(who,now),wealth=money.wealth(who,now)
        let take=st&&wealth?payable(b.owed-b.paid,wealth.cash+wealth.bank):0,cash=0,account=0
        if(take>0){cash=Math.min(take,st.cash);if(cash>0&&!money.adjust(who,-cash,now,'cash','bourse','tax'))cash=0;take-=cash}
        if(take>0){const have=Math.max(0,st.bank?.balance||0);account=Math.min(take,have);if(account>0&&!money.adjust(who,-account,now,'bank','card','tax'))account=0}
        const paid=b.paid+cash+account,slaps=Math.max(b.slaps+1,hit?visits.moll:0),done=paid>=b.owed
        slapped.run(paid,done?'paid':'late',slaps,now,who,b.week)
        out={week:b.week,took:cash+account,cash,account,left:b.owed-paid,slaps,kind:slaps>=visits.moll?'moll':'laks',done}
      })
      return out&&{...view(who,now),visit:out}
    },
    // Ajatamine: a late bill's deadline put off by planDays, once a bill; the officers stay away meanwhile.
    plan(who,week,now){
      if(!validWeek(week))return {error:'Vigane arve'}
      let out
      tx(()=>{
        close(who,now)
        const b=bill.get(who,week)
        if(!b||b.state!=='late')return out={error:'Ajatada saab ainult hilinenud maksu'}
        if(b.plan)return out={error:'Seda maksu on juba ajatatud'}
        planned.run(now,who,week);out={planned:week}
      })
      return out.error?out:{...view(who,now),...out}
    },
    // Paid and free bills older than eight weeks go.
    prune(now){old.run(plus(weekOf(now),-56))}
  }
}
