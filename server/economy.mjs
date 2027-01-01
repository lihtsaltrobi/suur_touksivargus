// B2252: the ledger of the whole economy, over the purse (server/money.mjs). Every euro that changes in a purse or on a game
// table is booked here with its reason, in the transaction that moves it. A reason is one of three kinds (docs/economy.md):
//   in    comes into the players' money (pay, interest, a sale to the city)
//   out   leaves it (prices, fees, fines)
//   move  changes its place only: from one player to another, or between a purse and a store of theirs (store)
// The players' money is what is in the pockets and accounts, in running terms and on the game tables, less their loans.
// So at any moment: the start + everything in - everything out + the moves to and from stores outside it = the money there is.
// money_day keeps the sums of a day (Tallinn) and a reason for good: no player in it. up: what came to the purses, down: what
// left them, n: how many times. An `out` with something in up has given that back (a refund).
import {migrate} from './migrate.mjs'
import {log} from './log.mjs'
import {untaxed} from '../public/tax-rules.js'

const all=(kind,list,more)=>Object.fromEntries(list.split(' ').map(k=>[k,{kind,...more}]))
// Work that the newspaper may name (server/economy-page.mjs): the words for it.
const work={laksuamet:'laksuameti töö',parcel:'kulleritöö',taxi:'taksosõit',work:'aknapesu ja voldikud',errand:'poeskäik kontorile',chores:'talutööd',care:'naabriabi',favour:'teened möödujatele',hitch:'küüdi andmine',
  codriver:'sõit Kaardi-Helduriga',fishing:'kalapüük',desk:'kontoripiletid',kapajev:'töö Kapajevi juures',thief:'poevarga püüdmine',mission:'missioonid',mob:'jõugu ohjeldamine',seaboss:'merepiraadi püük',
  farm:'talupidamine',sniper:'õhupallijaht',race:'autovõidusõit',cider:'siidritegu',vargamae:'Vargamäe tööd',vabaohu:'vabaõhumuuseum',zoo:'loomaaia tööd',sorting:'jäätmejaama töö',island:'saarte tööd',lumi:'lumelükkamine',nightplough:'öine lumesahk',waste:'prügivedu',haul:'kaugvedu rekkaga',kutse:'metsalaager',tale:'pikad lood',deal:'panga tehingud',crewjob:'jõugutöö',insurance:'poodide kindlustamine'}
export const reasons={
  ...all('in','arena benefit blocks burglary canvass cider clip crewday daam ctf diamond duel event exam finns friends gang glider hobuvaras horse jaakeegel jasper kevadtuli kilekott lembitu laulupidu pickup police '+
    'nature plates poker casino-won casino-wheel rap santa singalong smuggle salakaup standup tunnel turniir varbola varvitehas vosu gift business project'),
  ...all('in',Object.keys(work).join(' ')),
  ...all('in','start carried interest game server car-sell home-sale furniture-sell crew-sell business-close test explorer'), // game: an earning without a word of its own
  ...all('out','toimik kohus advokaat'), // B2124: the police file settled (server/record.mjs)
  ...all('out','home-bills car-care car-repair'), // B2254: what owning things costs (server/costs.mjs)
  ...all('out','tax'), // B2135: Laksu- ja Molliamet (server/tax.mjs), the fine of a lie found out with it
  ...all('out','spent bank-fee loan-cost respawn knockout haul-cost arrest fine speeding shop market gear card ticket zoo-ticket ferry food-order power crew-new crew-home car-buy car-fee tyres garage home-buy home-fee furniture-buy flat '+
    'business-buy climate plot gift-send farm-buy sausage coin-make coin-ad poker-lost bag-lost casino-lost deal-lost deal-fee'),
  ...all('move','rob farm-stall crew-put crew-take crew-back crew-end'),
  ...all('move','envelope',{store:'post'}),
  ...all('move','chips casino casino-mates poker-in poker-out poker-won bag-left bag-back bag-loot',{store:'table'}), // casino, casino-mates: won chips changed into money
  ...all('move','shares order fund bond ipo coin',{store:'market'}), // what they are worth is the market's; dividend and bond interest come in
  ...all('in','dividend bourse'),
  ...all('in','risk-won'),...all('out','risk-lost'), // B2247: what a risk deposit brought or cost, without the stake
  ...all('move','till-put till-back guest',{store:'till'}), // guest: one player's meal is another's till; it comes out with `business`
  ...all('move','project-put project-back',{store:'project'}), // B2090: into a shared project and one's own money out of it; what it earned comes in as `project`
  ...all('move','deal-put deal-back',{store:'deal'}), // B2317: into a deal of the bank and the same money out of it
  ...all('move','goods-put goods-back',{store:'goods'}), // B2324: what was paid for smuggled goods; the gain comes in as `salakaup`
  ...all('in','kaup'),...all('move','kaup-put kaup-back kaubamuuk',{store:'kaubad'}), // B2255: the market of goods: what the city paid; what one put in, got back, was paid by another player
  ...all('in','unseen'), // a change that a server without the ledger made (a release before it): in, or out with a minus
  ...all('in','unsorted')
}
for(const k in work)reasons[k].work=work[k]
export const kindOf=why=>Object.hasOwn(reasons,why)?reasons[why].kind:null
const again={'food-refund':'food-order'} // a page's own names for money back
// The reason a page's change is booked under. A page may say anything, so only a known one with the right sign counts.
export function pageReason(why,d){
  if(d>0&&Object.hasOwn(again,why))return again[why]
  if(why.startsWith('power-'))why='power'
  if(d>0&&untaxed.has(why))return 'game' // the server's own words
  return kindOf(why)===(d>0?'in':'out')?why:d>0?'game':'spent'
}
// What one record holds: the pocket, the account and the terms, less what is owed.
export const worth=(cash,a)=>cash+a.balance+(a.terms||[]).reduce((n,t)=>n+t.n,0)-(a.loan?.owed||0)

const format=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit'})
let hour=-1,day=''
export function dayOf(now){const h=Math.floor(now/36e5);if(h!==hour){day=format.format(h*36e5);hour=h}return day} // Tallinn's midnight falls on a whole hour
const DAY=864e5
// Monday of the week of a day, as YYYY-MM-DD, and the day n days on.
export const plus=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*DAY).toISOString().slice(0,10)
export const mondayOf=d=>plus(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7))

export const jump={times:3,least:5000,fresh:20000,days:7} // when a source has grown suddenly: see watch()

// db: the purse's own connection. records(): every purse as stored, {cash, a}.
export function ledger(db,records){
  // Chips: on the tables of the games before B2070 and in bags, and the casino's (server/casino-chips.mjs, whose tables come after these).
  const tables=()=>['chips_held','casino_accounts','casino_held'].filter(t=>db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t))
  const held=()=>tables().reduce((n,t)=>n+db.prepare('SELECT COALESCE(SUM(chips),0) AS n FROM '+t).get().n,0)
  let chipsOf=[] // B2227: the same for one player; the statements are kept once all the tables are there
  const heldBy=who=>{
    if(chipsOf.length<3)chipsOf=tables().map(t=>db.prepare('SELECT COALESCE(SUM(chips),0) AS n FROM '+t+' WHERE who=?'))
    return chipsOf.reduce((n,q)=>n+q.get(who).n,0)
  }
  const total=()=>{let n=held();for(const r of records())n+=worth(r.cash,r.a);return n}
  migrate(db,'economy',[db=>{
    db.exec(`CREATE TABLE money_day(day TEXT NOT NULL, why TEXT NOT NULL, up INTEGER NOT NULL, down INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(day,why)) WITHOUT ROWID;
      CREATE TABLE money_part(week TEXT NOT NULL, who TEXT NOT NULL, up INTEGER NOT NULL, down INTEGER NOT NULL, PRIMARY KEY(week,who)) WITHOUT ROWID;
      CREATE TABLE money_base(id INTEGER PRIMARY KEY CHECK(id=1), n INTEGER NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE money_page(week TEXT PRIMARY KEY, at INTEGER NOT NULL, page TEXT NOT NULL) WITHOUT ROWID`)
    db.prepare('INSERT INTO money_base(id,n,at) VALUES (1,?,?)').run(total(),Date.now())
  }])
  const put=db.prepare('INSERT INTO money_day(day,why,up,down,n) VALUES (?,?,?,?,1) ON CONFLICT(day,why) DO UPDATE SET up=up+excluded.up,down=down+excluded.down,n=n+1')
  // Who had a part in this week's sums (up: of what came in, down: of what went out), only until its page is written: then the
  // page can tell whether a sum would show a purse. '' is what belongs to no one purse: a game table, a gang's till.
  const part=db.prepare('INSERT INTO money_part(week,who,up,down) VALUES (?,?,?,?) ON CONFLICT(week,who) DO UPDATE SET up=up+excluded.up,down=down+excluded.down')
  const span=db.prepare('SELECT day,why,up,down,n FROM money_day WHERE day>=? AND day<=? ORDER BY day,why')
  const sums=db.prepare('SELECT why,SUM(up) AS up,SUM(down) AS down,SUM(n) AS n FROM money_day WHERE day>=? AND day<=? GROUP BY why')
  let week='',weekDay=''
  const said=new Set()
  // B2135: who hears each euro that comes into one purse (the tax, server/tax.mjs): (who, why, d, now), inside the same transaction.
  const ears=[],eyes=[] // eyes (B2118): every change of a purse, in or out: (who, why, d, now)
  // d euros of who's (null: of a game table) under a reason, inside the transaction that moves them.
  function book(why,d,now,who=null){
    if(!d)return
    if(!Object.hasOwn(reasons,why)){
      if(!said.has(why)){said.add(why);log('error','money-reason',{why:String(why).slice(0,40)})}
      why='unsorted'
    }
    const t=dayOf(now),up=d>0?d:0,down=d<0?-d:0
    put.run(t,why,up,down)
    const kind=reasons[why].kind
    if(kind!=='move'){if(t!==weekDay)week=mondayOf(weekDay=t);part.run(week,!who||who.startsWith('crew:')?'':who,kind==='in'?d:0,kind==='out'?-d:0)}
    if(kind==='in'&&d>0&&who&&!who.startsWith('crew:'))for(const f of ears)f(who,why,d,now)
    if(kind!=='move'&&who&&!who.startsWith('crew:'))for(const f of eyes)f(who,why,d,now)
  }
  const rows=(from,to=from)=>sums.all(from,to).map(r=>({...r}))
  // {up, down, net} of the kinds in and out over days, and what went to (put) and came from (got) each store.
  function totals(from,to=from){
    const out={up:0,down:0,stores:{},between:0}
    for(const r of rows(from,to)){
      const q=reasons[r.why]||reasons.unsorted
      if(q.kind==='in'){out.up+=r.up-r.down}
      else if(q.kind==='out'){out.down+=r.down-r.up}
      else if(q.store){const s=out.stores[q.store]??={put:0,got:0};s.put+=r.down;s.got+=r.up}
      else out.between+=r.down
    }
    const guest=rows(from,to).find(r=>r.why==='guest');if(guest)out.up-=guest.down-guest.up // it comes out of the till as business
    return {...out,net:out.up-out.down}
  }
  // The books against the purses: {booked, there, off}; off is 0 unless a server without the ledger wrote to the file.
  function audit(){
    let booked=db.prepare('SELECT n FROM money_base').get().n
    for(const r of rows('0000','9999'))if(reasons[r.why]?.store!=='table')booked+=r.up-r.down
    const there=total();return {booked,there,off:there-booked}
  }
  // Puts such a difference into the books, so that they are right from here on. Runs inside a transaction.
  function settle(now){const {off}=audit();if(off){book('unseen',off,now);log('warn','money-unseen',{off})}return off}
  // The makers' warning: a source that has brought far more today than on its usual day. One line a reason and a day.
  const warned=new Set()
  function watch(now){
    const today=dayOf(now),out=[]
    for(const r of rows(today)){
      const kind=kindOf(r.why),sum=r.up-r.down
      if(kind!=='in'||sum<jump.least||warned.has(today+r.why)||r.why==='unseen')continue
      const past=span.all(plus(today,-jump.days),plus(today,-1)).filter(q=>q.why===r.why).reduce((n,q)=>n+q.up-q.down,0)/jump.days
      if(past>0?sum<Math.max(jump.least,past*jump.times):sum<jump.fresh)continue
      if(warned.size>500)warned.clear()
      warned.add(today+r.why);out.push({why:r.why,today:sum,usual:Math.round(past),times:r.n});log('warn','money-jump',out.at(-1))
    }
    return out
  }
  return {book,rows,totals,audit,settle,watch,total,held,heldBy,hear:f=>{ears.push(f)},watchAll:f=>{eyes.push(f)},
    days:(from,to)=>span.all(from,to).map(r=>({...r})),
    parts:w=>db.prepare('SELECT who,up,down FROM money_part WHERE week=?').all(w).map(r=>({...r})),
    since:(who,at)=>!!db.prepare('SELECT 1 FROM money WHERE who=? AND made>=?').get(who,at), // first seen after then
    // Which earnings how many people had in a span and how often (money_log, kept for 14 days): {why: {people, times}}.
    done(from,to){return Object.fromEntries(db.prepare("SELECT why,COUNT(DISTINCT who) AS people,COUNT(*) AS times FROM money_log WHERE at>=? AND at<? AND ok=1 AND d>0 AND who NOT LIKE 'crew:%' GROUP BY why").all(from,to).map(r=>[r.why,{people:r.people,times:r.times}]))},
    page:w=>{const r=db.prepare('SELECT page FROM money_page WHERE week=?').get(w);return r?JSON.parse(r.page):null},
    pages:(n=8)=>db.prepare('SELECT page FROM money_page ORDER BY week DESC LIMIT ?').all(n).map(r=>JSON.parse(r.page)),
    // The page is written once, and what told people apart goes with it. True when this call wrote it.
    keep(w,page,now){
      const made=db.prepare('INSERT OR IGNORE INTO money_page(week,at,page) VALUES (?,?,?)').run(w,now,JSON.stringify(page)).changes>0
      db.prepare('DELETE FROM money_part WHERE week<=?').run(w);return made
    }}
}
