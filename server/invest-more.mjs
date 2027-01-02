// B2038: the Börs's fund, bonds, subscriptions for new firms, shareholders' meetings and the investors' board (server/invest.mjs), in tables of
// their own in the purse's file. The numbers: public/invest-more-rules.js. Every change is one transaction with its euros, and a trade
// carries the key of the page's sheet (invest_key), so the same press sent twice counts once.
//   invest_fund     the fund's unit: nav (cents with fractions), cents, and the prices (x) it last followed; invest_fund_price: its history
//   invest_bond     a series: what it promises stands in its row, so a change of the table touches no bond that is sold. Whether the firm
//                   pays is drawn when the day has come, once for everybody who holds it. invest_bond_hold.owe: interest the hourly cap held back
//   invest_ipo      a new firm's subscription, invest_ipo_ask: what a player asked for and the euros put aside for it
//   invest_meeting, invest_vote   a firm's meeting; a vote counts for the shares held both when it was given and at the close
//   invest_board    who has joined the board: the profit and the money invested to count from, and the part last worked out
//   invest_when     when the next subscription and meeting come
// None of it gives anything for having several accounts: what is dealt out goes by shares asked for, rounded down; the result of a vote moves the price
// up as often as down, or pays what it takes off the price; the fund follows prices without the players' own push.
import {migrate} from './migrate.mjs'
import {sample} from './market.mjs'
import {every,coming,firmOf,quarter,percent} from '../public/firms.js'
import {trade,exact,quoteFor,tally,addUp} from '../public/invest-rules.js'
import {rates,fundId,fundName,choices,askCost,interest,bondLeft,portion,voteLeast,validKey} from '../public/invest-more-rules.js'

const minute=60000,hour=60*minute,day=24*hour,slot=10*minute
const floor=(t,n)=>Math.floor(t/n)*n,whole=n=>Number.isSafeInteger(n)&&n>0,brief=id=>firmOf(id).name.replace(/ AS$/,'')
const reload={error:'Laadi leht uuesti · börs on uuenenud'}
export const fundSudden=.001 // a unit that moved more than this no longer trades at the price before
export const boardEvery=10*minute

// i: what invest.mjs lends: tx, money, market, book, deal, refused, placeOf, home, has, short, out, into, qtyOf, putShare, tell, back, rand.
export function moreStore(db,i,{now:opened=Date.now()}={}){
  const {tx,money,market,book,rand}=i
  migrate(db,'invest-more',[`
    CREATE TABLE IF NOT EXISTS invest_fund(id TEXT PRIMARY KEY, nav REAL NOT NULL, cents INTEGER NOT NULL, at INTEGER NOT NULL, seen TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS invest_fund_price(at INTEGER PRIMARY KEY, cents INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS invest_fund_hold(who TEXT PRIMARY KEY, qty INTEGER NOT NULL, cost INTEGER NOT NULL, spent INTEGER NOT NULL, got INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS invest_bond(n INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, firm TEXT NOT NULL, rate REAL NOT NULL, odds INTEGER NOT NULL, back REAL NOT NULL,
      open INTEGER NOT NULL, close INTEGER NOT NULL, due INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS invest_bond_due ON invest_bond(done,due);
    CREATE TABLE IF NOT EXISTS invest_bond_hold(n INTEGER NOT NULL, who TEXT NOT NULL, qty INTEGER NOT NULL, owe INTEGER NOT NULL DEFAULT 0, got INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(n,who)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS invest_bond_hold_who ON invest_bond_hold(who);
    CREATE INDEX IF NOT EXISTS invest_bond_hold_owe ON invest_bond_hold(owe) WHERE owe>0;
    CREATE TABLE IF NOT EXISTS invest_ipo(firm TEXT PRIMARY KEY, cents INTEGER NOT NULL, supply INTEGER NOT NULL, open INTEGER NOT NULL, close INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, asked INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS invest_ipo_ask(firm TEXT NOT NULL, who TEXT NOT NULL, qty INTEGER NOT NULL, held INTEGER NOT NULL, place TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(firm,who)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS invest_meeting(n INTEGER PRIMARY KEY AUTOINCREMENT, firm TEXT NOT NULL, open INTEGER NOT NULL, close INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, result TEXT NOT NULL DEFAULT '', part REAL NOT NULL DEFAULT 0, move REAL NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS invest_vote(n INTEGER NOT NULL, who TEXT NOT NULL, choice TEXT NOT NULL, qty INTEGER NOT NULL, PRIMARY KEY(n,who)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS invest_board(who TEXT PRIMARY KEY, name TEXT NOT NULL, since INTEGER NOT NULL, base INTEGER NOT NULL, peak INTEGER NOT NULL, part REAL NOT NULL);
    CREATE TABLE IF NOT EXISTS invest_when(id TEXT PRIMARY KEY, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS invest_key(who TEXT NOT NULL, key TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,key)) WITHOUT ROWID`])
  const p=s=>db.prepare(s),q={
    fund:p('SELECT * FROM invest_fund WHERE id=?'),putFund:p('INSERT OR REPLACE INTO invest_fund(id,nav,cents,at,seen) VALUES (?,?,?,?,?)'),
    point:p('INSERT OR IGNORE INTO invest_fund_price(at,cents) VALUES (?,?)'),since:p('SELECT at,cents FROM invest_fund_price WHERE at>=? ORDER BY at'),
    thin:p(`DELETE FROM invest_fund_price WHERE (at<? AND at%${hour}!=0) OR (at<? AND at%${day}!=0) OR at<?`),
    units:p('SELECT qty,cost,spent,got FROM invest_fund_hold WHERE who=?'),putUnits:p('INSERT OR REPLACE INTO invest_fund_hold(who,qty,cost,spent,got) VALUES (?,?,?,?,?)'),allUnits:p('SELECT who,qty FROM invest_fund_hold WHERE qty>0'),
    onSale:p('SELECT * FROM invest_bond WHERE done=0 AND open<=?1 AND close>?1 ORDER BY n'),bond:p('SELECT * FROM invest_bond WHERE n=?'),running:p('SELECT firm FROM invest_bond WHERE done=0'),
    addBond:p('INSERT INTO invest_bond(kind,firm,rate,odds,back,open,close,due) VALUES (?,?,?,?,?,?,?,?)'),dueBonds:p('SELECT * FROM invest_bond WHERE done=0 AND due<=? ORDER BY due,n'),doneBond:p('UPDATE invest_bond SET done=? WHERE n=? AND done=0'),
    holders:p('SELECT * FROM invest_bond_hold WHERE n=?'),addHold:p('INSERT INTO invest_bond_hold(n,who,qty) VALUES (?,?,?) ON CONFLICT(n,who) DO UPDATE SET qty=qty+excluded.qty'),
    paidHold:p('UPDATE invest_bond_hold SET owe=?,got=? WHERE n=? AND who=?'),owing:p('SELECT h.*,b.firm FROM invest_bond_hold h JOIN invest_bond b USING(n) WHERE h.owe>0 LIMIT 500'),
    mine:p('SELECT b.*,h.qty,h.owe,h.got FROM invest_bond_hold h JOIN invest_bond b USING(n) WHERE h.who=? ORDER BY b.due'),
    held:p('SELECT coalesce(sum(h.qty),0) n FROM invest_bond_hold h JOIN invest_bond b USING(n) WHERE h.who=? AND b.done=0'),
    past:p('SELECT coalesce(sum(h.got),0) got,coalesce(sum(h.qty),0) qty FROM invest_bond_hold h JOIN invest_bond b USING(n) WHERE h.who=? AND b.done>0'),
    openHolds:p('SELECT h.*,b.firm FROM invest_bond_hold h JOIN invest_bond b USING(n) WHERE b.done=0'),
    ipo:p('SELECT * FROM invest_ipo WHERE done=0 LIMIT 1'),ipoOf:p('SELECT * FROM invest_ipo WHERE firm=?'),addIpo:p('INSERT OR IGNORE INTO invest_ipo(firm,cents,supply,open,close) VALUES (?,?,?,?,?)'),doneIpo:p('UPDATE invest_ipo SET done=1,asked=? WHERE firm=? AND done=0'),
    asks:p('SELECT * FROM invest_ipo_ask WHERE firm=? ORDER BY at,who'),ask:p('SELECT * FROM invest_ipo_ask WHERE firm=? AND who=?'),putAsk:p('INSERT OR REPLACE INTO invest_ipo_ask(firm,who,qty,held,place,at) VALUES (?,?,?,?,?,?)'),dropAsk:p('DELETE FROM invest_ipo_ask WHERE firm=? AND who=?'),allAsks:p('SELECT * FROM invest_ipo_ask'),
    meeting:p('SELECT * FROM invest_meeting WHERE done=0 LIMIT 1'),lastMeeting:p('SELECT * FROM invest_meeting WHERE done=1 ORDER BY n DESC LIMIT 1'),addMeeting:p('INSERT INTO invest_meeting(firm,open,close) VALUES (?,?,?)'),
    doneMeeting:p('UPDATE invest_meeting SET done=1,result=?,part=?,move=? WHERE n=? AND done=0'),votes:p('SELECT * FROM invest_vote WHERE n=?'),myVote:p('SELECT choice FROM invest_vote WHERE n=? AND who=?'),vote:p('INSERT OR REPLACE INTO invest_vote(n,who,choice,qty) VALUES (?,?,?,?)'),
    pay:p('UPDATE invest_hold SET owe=owe+qty*? WHERE asset=? AND qty>0'),
    member:p('SELECT * FROM invest_board WHERE who=?'),members:p('SELECT * FROM invest_board'),putMember:p('INSERT OR REPLACE INTO invest_board(who,name,since,base,peak,part) VALUES (?,?,?,?,?,?)'),leave:p('DELETE FROM invest_board WHERE who=?'),
    top:p('SELECT who,name,part FROM invest_board ORDER BY part DESC,since LIMIT '+rates.board.top),ahead:p('SELECT count(*) n FROM invest_board WHERE part>?'),count:p('SELECT count(*) n FROM invest_board'),
    when:p('SELECT at FROM invest_when WHERE id=?'),putWhen:p('INSERT OR REPLACE INTO invest_when(id,at) VALUES (?,?)'),
    key:p('SELECT 1 FROM invest_key WHERE who=? AND key=?'),putKey:p('INSERT INTO invest_key(who,key,at) VALUES (?,?,?)'),dropKeys:p('DELETE FROM invest_key WHERE at<?')
  }
  const again={text:'',again:true} // this press has been counted already
  const between=([a,b])=>a+(b-a)*rand()
  const gap=(id,days,now)=>q.putWhen.run(id,now+Math.round(between(days)*day))

  // ---- The fund.
  let old=null // the price before the last change, for a page that shows it (as market.mjs has for the firms)
  const f=rates.fund
  function step(now){ // inside a transaction: the unit follows what the prices have done since it last looked
    const r=q.fund.get(fundId),xs=market.xs(),seen=JSON.parse(r.seen),both=Object.keys(xs).filter(id=>seen[id]!==undefined)
    if(now<=r.at)now=r.at
    const went=both.length?both.reduce((n,id)=>n+Math.expm1(xs[id]-seen[id]),0)/both.length:0,days=Math.min(3,(now-r.at)/day)
    const nav=r.nav*(1+went)*(1+(f.yield-f.fee)*days),cents=Math.max(1,Math.round(nav))
    for(const s of new Set([floor(now,hour),floor(now,slot)]))if(s>r.at)q.point.run(s,r.cents)
    if(cents!==r.cents)old=Math.abs(cents/r.cents-1)<=fundSudden?{cents:r.cents,until:now+quoteFor}:null
    q.putFund.run(fundId,nav,cents,now,JSON.stringify(xs))
    return cents
  }
  tx(()=>{ // the first start: a month of history from the firms' own
    if(q.fund.get(fundId))return
    const from=floor(opened,hour)-30*day,n=720,ps=market.listed().map(x=>sample(market.since(x.id,from),from,hour,n+1)),line=[1]
    for(let k=1;k<=n;k++)line.push(line[k-1]*(1+ps.reduce((s,l)=>s+(l[k]/l[k-1]-1),0)/ps.length)*(1+(f.yield-f.fee)/24))
    line.forEach((v,k)=>q.point.run(from+k*hour,Math.round(f.start*v/line[n])))
    q.putFund.run(fundId,f.start,f.start,opened,JSON.stringify(market.xs()))
  })
  const fundCents=()=>q.fund.get(fundId).cents
  function fundTrade(who,side,n,cents,from,key,now){
    const k=side==='buy'?i.placeOf(from):'bank'
    if(!k||!validKey(key)||side!=='buy'&&side!=='sell')return reload
    if(!whole(n))return {error:'Mitu osakut?'}
    return i.deal(who,now,st=>{
      if(q.key.get(who,key))return again
      const c=step(now)
      if(cents!==c&&!(old&&old.cents===cents&&now<=old.until))return {error:'Hind on vahepeal muutunud · vaata uut summat'}
      const h=q.units.get(who)||{qty:0,cost:0,spent:0,got:0},{cost,gain,fee}=trade(cents,n);let state,text
      if(side==='buy'){
        if(h.qty+n>f.most)return {error:'Kuni '+f.most+' osakut inimese kohta'}
        if(i.has(st,k)<cost)return i.short(st,k,cost)
        state=money.adjust(who,-cost,now,k,'bourse','fund');if(!state)throw i.refused
        q.putUnits.run(who,h.qty+n,h.cost+cost*100,h.spent+cost*100,h.got)
        text='Ostsid '+n+' fondiosakut · €'+cost+' '+i.out[k]+' (tasu '+exact(fee)+')'
      }else{
        if(n>h.qty)return {error:'Sul on '+h.qty+' osakut'}
        const to=i.home(st);state=i.back(who,gain,to,now,'fund')
        q.putUnits.run(who,h.qty-n,h.cost-(n===h.qty?h.cost:Math.round(h.cost*n/h.qty)),h.spent,h.got+gain*100)
        text='Müüsid '+n+' fondiosakut · €'+gain+' '+i.into[to]+' (tasu '+exact(fee)+')'
      }
      q.putKey.run(who,key,now);book.write(who,fundId,side,n,cents,side==='buy'?-cost*100:gain*100,'market',now)
      return {state,text}
    })
  }
  function fundPage(now){
    const all=q.since.all(0),c=fundCents(),graph=(span,n)=>{const from=Math.max(now-span,all[0]?.at??0),s=(now-from)/n,l=sample(all,from,s,n+1);l[n]=c;return l}
    return {id:fundId,at:now,graph:{1:graph(day,72),7:graph(7*day,84),30:graph(30*day,90),0:graph(now,90)}}
  }

  // ---- Bonds.
  const bondAsset=b=>'BOND-'+b.firm
  function sell(now){ // a series of each kind is always on sale
    const on=q.onSale.all(now),busy=q.running.all().map(r=>r.firm)
    for(const [kind,k] of Object.entries(rates.bond.kinds)){
      if(on.some(b=>b.kind===kind))continue
      const all=market.listed().filter(x=>x.temper===k.temper),free=all.filter(x=>!busy.includes(x.id)),pool=free.length?free:all
      const firm=pool[Math.floor(rand()*pool.length)].id,close=floor(now,hour)+hour+k.open*day;busy.push(firm)
      q.addBond.run(kind,firm,k.rate,k.odds,rates.bond.back,now,close,close+k.days*day)
    }
  }
  function buyBond(who,n,qty,from,key,now){
    const k=i.placeOf(from),b=whole(n)&&q.bond.get(n)
    if(!k||!validKey(key))return reload
    if(!whole(qty))return {error:'Mitu võlakirja?'}
    return i.deal(who,now,st=>{
      if(q.key.get(who,key))return again
      if(!b||b.done||b.close<=now)return {error:'Selle võlakirja müük on läbi'}
      if(q.held.get(who).n+qty>rates.bond.most)return {error:'Kuni '+rates.bond.most+' võlakirja inimese kohta'}
      const cost=qty*rates.bond.unit
      if(i.has(st,k)<cost)return i.short(st,k,cost)
      const state=money.adjust(who,-cost,now,k,'bourse','bond');if(!state)throw i.refused
      q.addHold.run(n,who,qty);q.putKey.run(who,key,now);book.write(who,bondAsset(b),'bond',qty,rates.bond.unit*100,-cost*100,'',now)
      return {state,text:'Laenasid firmale '+brief(b.firm)+' €'+cost+' '+i.out[k]}
    })
  }
  // The interest is an earning, under the caps; what they hold back waits in owe and is tried again at every tick.
  function payInterest(who,n,now,to){
    const some=n>0?money.room(who,n,now,'bourse'):0
    return some>0&&money.earn(who,some,now,'bourse',to)?some:0
  }
  function mature(b,now,said){ // inside a transaction
    const fails=rand()<1/b.odds
    if(!q.doneBond.run(fails?2:1,b.n).changes)return null
    for(const h of q.holders.all(b.n)){
      const st=money.state(h.who,now);if(!st)continue
      const to=i.home(st),sum=h.qty*rates.bond.unit,first=fails?bondLeft(b,h.qty):sum;let state=i.back(h.who,first,to,now,'bond'),got=first,owe=0
      if(!fails){const more=interest(b,h.qty),paid=payInterest(h.who,more,now,to);got+=paid;owe=more-paid;state=money.state(h.who,now)}
      q.paidHold.run(owe,got,b.n,h.who);book.write(h.who,bondAsset(b),fails?'lost':'paid',h.qty,0,got*100,'',now)
      const text=fails?brief(b.firm)+' ei suutnud võlga maksta · €'+sum+' asemel said €'+got:brief(b.firm)+' maksis võla tagasi · €'+got+' '+i.into[to]+(owe?' · €'+owe+' ootab (teenimise piir)':'')
      i.tell(h.who,b.firm,text,now);said.push({who:h.who,state,text})
    }
    // The firm's price: down when it could not pay, a little up when it did, so that what is known ahead is worth nothing.
    const hit=rates.bond.hit,part=fails?-hit:hit/(b.odds-1),title=fails?firmOf(b.firm).name+' ei suutnud võlga maksta':'',line='Võlausaldajad saavad tagasi '+Math.round(b.back*100)+'%.'
    const went=market.story(b.firm,part,now,title,line)
    return fails?{headline:title,text:line+' Aktsia '+percent(went)+'.'}:null
  }
  function repayOwed(h,now,said){
    const st=money.state(h.who,now);if(!st)return
    const paid=payInterest(h.who,h.owe,now,i.home(st));if(!paid)return
    q.paidHold.run(h.owe-paid,h.got+paid,h.n,h.who);book.write(h.who,bondAsset(h),'paid',0,0,paid*100,'',now)
    said.push({who:h.who,state:money.state(h.who,now)})
  }

  // ---- A new firm.
  function ask(who,firm,n,from,key,now){ // sets how many one asks for; 0 takes the wish back
    const k=i.placeOf(from)
    if(!k||!validKey(key))return reload
    if(!Number.isSafeInteger(n)||n<0)return {error:'Mitu aktsiat?'}
    return i.deal(who,now,st=>{
      if(q.key.get(who,key))return again
      const o=typeof firm==='string'&&q.ipoOf.get(firm)
      if(!o||o.done||o.close<=now)return {error:'Märkimine on läbi'}
      const top=firmOf(firm).ask;if(n>top)return {error:'Kuni '+top+' aktsiat inimese kohta'}
      const was=q.ask.get(firm,who),{cost}=askCost(o.cents,n);let state=st
      if(!was&&!n)return {error:'Sul ei ole soovi, mida tagasi võtta'}
      if(i.has(st,k)+(was?.place===k?was.held:0)<cost)return i.short(st,k,cost)
      if(was){state=i.back(who,was.held,was.place,now,'ipo');q.dropAsk.run(firm,who)}
      if(n){state=money.adjust(who,-cost,now,k,'bourse','ipo');if(!state)throw i.refused;q.putAsk.run(firm,who,n,cost,k,now)}
      q.putKey.run(who,key,now)
      return {state,text:n?'Soov kirjas: '+n+' '+brief(firm)+' aktsiat · €'+cost+' on kõrvale pandud':'Soov tagasi võetud · €'+was.held+' '+i.into[was.place]}
    })
  }
  function newFirm(now){
    if(q.ipo.get()||(q.when.get('ipo')?.at??0)>now)return null
    const x=coming.find(x=>!q.ipoOf.get(x.id));if(!x)return null
    q.addIpo.run(x.id,x.cents,x.supply,now,floor(now,hour)+hour+rates.ipo.open)
    return {headline:x.name+' tuleb börsile',text:x.about+' Aktsiaid saab soovida kaks päeva, hind on '+exact(x.cents)+'.'}
  }
  function deliver(o,now,said){ // the subscription has closed: everybody gets the same part, the rest of the money goes back, the first price is drawn
    const asks=q.asks.all(o.firm),others=Math.round(o.supply*between(rates.ipo.others)),asked=others+asks.reduce((n,a)=>n+a.qty,0)
    if(!q.doneIpo.run(asked,o.firm).changes)return null
    const x=firmOf(o.firm);market.begin(o.firm,o.cents,now)
    const most=rates.ipo.first,part=Math.max(-most,Math.min(most,most/2.5*Math.sqrt(-2*Math.log(1-rand()))*Math.cos(2*Math.PI*rand())))
    const share=Math.min(1,o.supply/asked),line=share<1?'Soovijaid oli rohkem kui aktsiaid: igaüks sai '+Math.floor(share*100)+'% soovitust.':'Kõik said nii palju aktsiaid, kui soovisid.'
    const went=market.story(o.firm,part,now,x.name+' jõudis börsile',line)
    for(const a of asks){
      const got=portion(a.qty,o.supply,asked),{cost}=askCost(o.cents,got),state=i.back(a.who,a.held-cost,a.place,now,'ipo')
      q.dropAsk.run(o.firm,a.who)
      if(got){i.putShare(a.who,o.firm,got,now);book.trade(a.who,o.firm,'buy',got,o.cents,cost,'ipo',now)}
      const text=brief(o.firm)+' on börsil · said '+got+' aktsiat '+a.qty+'-st'+(a.held>cost?', €'+(a.held-cost)+' tuli tagasi':'')
      i.tell(a.who,o.firm,text,now);said.push({who:a.who,state,text})
    }
    gap('ipo',rates.ipo.gap,now)
    return {headline:x.name+' jõudis börsile',text:line+' Esimene hind '+exact(market.price(o.firm))+' ('+percent(went)+').'}
  }

  // ---- A shareholders' meeting.
  function vote(who,n,choice,now){
    if(!Object.hasOwn(choices,String(choice)))return reload
    return tx(()=>{
      const m=q.meeting.get();if(!m||m.n!==n||m.close<=now)return {error:'Hääletus on läbi'}
      const qty=i.qtyOf(who,m.firm);if(qty<voteLeast(m.firm))return {error:'Hääletada saad alates '+voteLeast(m.firm)+' aktsiast'}
      q.vote.run(n,who,choice,qty);return {text:'Hääl antud: '+choices[choice].toLowerCase()}
    })
  }
  function call(now){
    if(q.meeting.get())return null
    const at=q.when.get('meeting')?.at;if(at===undefined){gap('meeting',[.5,2],now);return null}
    if(at>now)return null
    const all=market.listed(),x=all[Math.floor(rand()*all.length)]
    q.addMeeting.run(x.id,now,floor(now,hour)+hour+rates.meeting.open)
    return {headline:x.name+' kutsub omanikud koosolekule',text:'Kaks päeva saavad suuremad aktsionärid valida: kas dividend kohe või raha laienemiseks.'}
  }
  function close(m,now,said){
    const r=rates.meeting,firm=firmOf(m.firm),votes=q.votes.all(m.n).map(v=>({...v,qty:Math.min(v.qty,i.qtyOf(v.who,m.firm))})).filter(v=>v.qty>=voteLeast(m.firm))
    const rest=firm.most*between(r.others),all=rest+votes.reduce((n,v)=>n+v.qty,0),pays=rest*between([.1,.9])+votes.reduce((n,v)=>n+(v.choice==='dividend'?v.qty:0),0)
    const result=pays*2>=all?'dividend':'grow',part=(result==='dividend'?pays:all-pays)/all,title=firm.name+(result==='dividend'?' maksab omanikele raha välja':' läheb laienema')
    let line,went
    if(result==='dividend'){
      // What a share pays is what its price falls by, to the cent. It goes into what the holding is owed, which does not run out. The fund's
      // own shares get it too, so the unit does not fall.
      step(now);const was=market.price(m.firm);line='Lisadividend on umbes '+Math.round(r.dividend*100)+'% hinnast ja hind langes sama palju.'
      went=market.story(m.firm,-r.dividend,now,title,line);q.pay.run((was-market.price(m.firm))/100,m.firm)
      const f=q.fund.get(fundId);q.putFund.run(fundId,f.nav,f.cents,f.at,JSON.stringify(market.xs()))
    }else{
      const size=Math.min(r.most,r.grow*(.6+.8*rand())),up=rand()<.5;line=up?'Uued plaanid meeldisid turule.':'Turu arvates läheb see liiga kalliks.'
      went=market.story(m.firm,up?size:-size,now,title,line)
    }
    if(!q.doneMeeting.run(result,part,went,m.n).changes)throw Error('invest-more: the meeting was closed twice')
    for(const v of votes){const text=brief(m.firm)+': võitis '+choices[result].toLowerCase()+' ('+Math.round(part*100)+'% häältest) · hind '+percent(went);i.tell(v.who,m.firm,text,now);said.push({who:v.who,text})}
    gap('meeting',r.gap,now)
    return {headline:title,text:Math.round(part*100)+'% häältest. '+line+' Aktsia '+percent(went)+'.'}
  }

  // ---- The board. In cents: what came of everything so far (total) and what is invested now (cost), at the prices without the players' push.
  function sums(who,now){
    const s=addUp(Object.entries(book.of(who,now)).filter(([id])=>market.has(id)).map(([id,b])=>tally(b,market.base(id)))),u=q.units.get(who),c=fundCents(),past=q.past.get(who),unit=rates.bond.unit
    return {total:s.total+(u?u.got-u.spent+u.qty*c:0)+(past.got-past.qty*unit)*100,cost:s.cost+(u?.cost||0)+q.held.get(who).n*unit*100}
  }
  const partOf=(m,s)=>(s.total-m.base)/Math.max(rates.board.least,m.peak)
  function count(m,now,name=m.name){ // a new quarter starts everybody from nothing
    const s=sums(m.who,now),n=floor(m.since,quarter)===floor(now,quarter)?{...m,peak:Math.max(m.peak,s.cost)}:{...m,since:now,base:s.total,peak:s.cost}
    q.putMember.run(m.who,name,n.since,n.base,n.peak,partOf(n,s))
  }
  let busy=false
  book.watch(who=>{ // the most that was invested, at every trade
    if(busy)return
    const m=q.member.get(who);if(m){const c=sums(who,m.since).cost;if(c>m.peak)q.putMember.run(who,m.name,m.since,m.base,c,m.part)}
  })
  function join(who,name,on,now){
    return tx(()=>{
      if(!on){q.leave.run(who);return {text:'Sind ei ole enam edetabelis'}}
      if(q.member.get(who))return {}
      const s=sums(who,now);q.putMember.run(who,name||'Keegi',now,s.total,s.cost,0);return {text:'Oled edetabelis · arvestus algab nüüd'}
    })
  }
  const board=who=>{
    const m=q.member.get(who),l=q.top.all().map(r=>({name:r.name,part:Math.round(r.part*1000)/1000,me:r.who===who}))
    return {on:!!m,part:m?Math.round(m.part*1000)/1000:0,place:m?q.ahead.get(m.part).n+1:0,of:q.count.get().n,top:l}
  }

  let counted=0,tidied=0
  const said=[]
  return {
    fundTrade,fundPage,buyBond,ask,vote,join,sums,board,
    prices:()=>({[fundId]:fundCents()}),
    // Every half minute, after the prices have moved. Returns the stories for the paper; what players are told waits for told(). Each part is a write of its
    // own, so that one which fails holds nothing else back.
    tick(now){
      const news=[]
      const go=fn=>{const mine=[];try{const r=tx(()=>fn(mine));if(r)news.push(r);said.push(...mine)}catch(e){console.error('invest more',e.message)}}
      go(()=>{step(now)})
      for(const b of q.dueBonds.all(now))go(l=>mature(b,now,l))
      for(const h of q.owing.all())go(l=>repayOwed(h,now,l))
      go(()=>{sell(now)})
      const o=q.ipo.get();if(o&&o.close<=now)go(l=>deliver(o,now,l))
      go(()=>newFirm(now))
      const m=q.meeting.get();if(m&&m.close<=now)go(l=>close(m,now,l))
      go(()=>call(now))
      if(now-counted>=boardEvery){counted=now;for(const m of q.members.all())go(()=>{count(m,now)})}
      if(now-tidied>=hour){tidied=now;go(()=>{q.thin.run(now-2*day,now-40*day,now-400*day);q.dropKeys.run(now-2*day)})}
      return news
    },
    told:()=>said.splice(0),
    // B2227: the units at what a sale pays, the bonds and the euros put aside for a new firm at what was paid, interest that waits.
    worth(who){
      const u=q.units.get(who),o=q.ipo.get()
      return (u?.qty>0?trade(fundCents(),u.qty).gain:0)+q.mine.all(who).reduce((n,b)=>n+b.owe+(b.done?0:b.qty*rates.bond.unit),0)+(o&&q.ask.get(o.firm,who)?.held||0)
    },
    // What the page shows one player.
    view(who,now,name){
      const m=q.member.get(who);if(m&&name&&name!==m.name)q.putMember.run(who,name,m.since,m.base,m.peak,m.part)
      const all=q.since.all(floor(now,hour)-26*hour),line=sample(all,floor(now,hour)-day,hour,25),c=fundCents(),u=q.units.get(who),o=q.ipo.get(),mt=q.meeting.get(),last=q.lastMeeting.get(),mine=q.mine.all(who),past=q.past.get(who);line[24]=c
      const show=b=>({n:b.n,kind:b.kind,firm:b.firm,rate:b.rate,odds:b.odds,back:b.back,close:b.close,due:b.due}),a=o&&q.ask.get(o.firm,who)
      return {
        fund:{cents:c,day:line,qty:u?.qty||0,cost:u?.cost||0,spent:u?.spent||0,got:u?.got||0},
        bonds:{sale:q.onSale.all(now).map(show),mine:mine.filter(b=>!b.done).map(b=>({...show(b),qty:b.qty})),held:q.held.get(who).n,profit:past.got-past.qty*rates.bond.unit,waits:mine.reduce((n,b)=>n+b.owe,0)},
        ipo:o&&o.close>now?{firm:o.firm,cents:o.cents,supply:o.supply,close:o.close,mine:a?{qty:a.qty,held:a.held,place:a.place}:null}:null,
        meeting:mt&&mt.close>now?{n:mt.n,firm:mt.firm,close:mt.close,qty:i.qtyOf(who,mt.firm),choice:q.myVote.get(mt.n,who)?.choice||''}:null,
        last:last?{firm:last.firm,at:last.close,result:last.result,part:Math.round(last.part*100),move:last.move}:null,
        board:board(who)
      }
    },
    // For going back for good to a release from before B2038 (dev/bourse-return.mjs): asked-for money and bonds at what they cost, units at their price.
    returnAll:now=>tx(()=>{
      const out=[];busy=true
      for(const a of q.allAsks.all()){i.back(a.who,a.held,a.place,now,'ipo');q.dropAsk.run(a.firm,a.who);out.push(a.held)}
      for(const h of q.openHolds.all()){const n=h.qty*rates.bond.unit;i.back(h.who,n,i.home(money.state(h.who,now)),now,'bond');q.paidHold.run(0,n,h.n,h.who);out.push(n)}
      for(const {n} of q.openHolds.all().map(h=>({n:h.n})))q.doneBond.run(1,n)
      const c=step(now);for(const u of q.allUnits.all()){const n=trade(c,u.qty).gain,h=q.units.get(u.who);i.back(u.who,n,i.home(money.state(u.who,now)),now,'fund');q.putUnits.run(u.who,0,0,h.spent,h.got+n*100);out.push(n)}
      busy=false;return out
    })
  }
}
