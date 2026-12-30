// B2035: the prices of the Börs's firms (public/firms.js), kept in the graffiti database file beside the holdings, so they are
// the same for everybody and after a restart. Every half minute tick() moves them (market-model.mjs) with numbers from the
// system's random source; nothing of what comes next is stored or sent. A story and its price are one write: when anybody can
// read the news, the price has already moved.
//   invest_firm    a firm's state now: x (the price is base*e^x), cents, the dividend a share has earned since the beginning
//                  (acc, euros), the next results and what is expected of them
//                  push (B2037): what the players' own trades have moved it by, on top of x, half of it gone in moveHalf
//   invest_price   the history: a point in ten minutes for two days, one an hour for forty, one a day for four hundred
//   invest_story   what was told of a firm, the latest storiesKept of each; invest_result: its latest quarters
//   invest_event   when an event last moved the prices
import {randomBytes} from 'node:crypto'
import {migrate,hasColumn} from './migrate.mjs'
import {beside} from './beside.mjs'
import {firms,every,firmOf,quarter,grand,percent,dividendOf} from '../public/firms.js'
import {quoteFor,moveOf,moveHalf,moveMost} from '../public/invest-rules.js'
import {books,drift,jump,react,chance,expected,results,temper} from './market-model.mjs'
import {own,shared,causes,crimes,rest} from './market-stories.mjs'
import {firstCents} from './market-first.mjs'
import {seasonAt} from '../public/calendar-rules.js'

export const systemRandom=()=>randomBytes(6).readUIntBE(0,6)/2**48
const minute=60000,hour=60*minute,day=24*hour
export const slot=10*minute,step=25000,lag=day // a holding's dividend counts for at most a day (lag) since the last payment
export const storiesKept=20,resultsKept=6
export const suddenly=.003 // a price that moved more than this at once no longer trades at the price before
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hour:'numeric',hourCycle:'h23'})
export const hourAt=t=>+clock.format(t)

// from: when the new terms of dividends begin (B2247, server/money.mjs notice).
export function marketStore(db,tx,{rand=systemRandom,now=Date.now(),from=0}={}){
  migrate(db,'market',[`
    CREATE TABLE IF NOT EXISTS invest_firm(id TEXT PRIMARY KEY, x REAL NOT NULL, cents INTEGER NOT NULL, at INTEGER NOT NULL, acc REAL NOT NULL,
      due INTEGER NOT NULL, revenue INTEGER NOT NULL, profit INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS invest_price(id TEXT NOT NULL, at INTEGER NOT NULL, cents INTEGER NOT NULL, acc REAL NOT NULL, PRIMARY KEY(id,at)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS invest_story(n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL, at INTEGER NOT NULL, title TEXT NOT NULL, line TEXT NOT NULL, move REAL NOT NULL);
    CREATE INDEX IF NOT EXISTS invest_story_firm ON invest_story(id,n);
    CREATE TABLE IF NOT EXISTS invest_result(id TEXT NOT NULL, at INTEGER NOT NULL, revenue INTEGER NOT NULL, profit INTEGER NOT NULL, expect INTEGER NOT NULL, PRIMARY KEY(id,at)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS invest_event(id TEXT PRIMARY KEY, at INTEGER NOT NULL, told TEXT NOT NULL DEFAULT '')`,
    // B2037: a release from before leaves it alone and its price is x's
    db=>{if(!hasColumn(db,'invest_firm','push'))db.exec('ALTER TABLE invest_firm ADD COLUMN push REAL NOT NULL DEFAULT 0')},
    `CREATE TABLE IF NOT EXISTS invest_story_more(n INTEGER PRIMARY KEY, id TEXT NOT NULL, at INTEGER NOT NULL, title TEXT NOT NULL, line TEXT NOT NULL, move REAL NOT NULL);
    CREATE INDEX IF NOT EXISTS invest_story_more_firm ON invest_story_more(id,n)`]) // B2038: beside.mjs
  const stories=beside(db,'invest_story',['id','at','title','line','move'])
  const q={
    all:db.prepare('SELECT * FROM invest_firm'),one:db.prepare('SELECT * FROM invest_firm WHERE id=?'),
    add:db.prepare('INSERT OR IGNORE INTO invest_firm(id,x,cents,at,acc,due,revenue,profit) VALUES (?,?,?,?,?,?,?,?)'),
    set:db.prepare('UPDATE invest_firm SET x=?,cents=?,at=?,acc=?,due=?,revenue=?,profit=?,push=? WHERE id=?'),nudge:db.prepare('UPDATE invest_firm SET push=?,cents=?,acc=? WHERE id=?'),
    point:db.prepare('INSERT OR IGNORE INTO invest_price(id,at,cents,acc) VALUES (?,?,?,?)'),
    before:db.prepare('SELECT at,cents,acc FROM invest_price WHERE id=? AND at<=? ORDER BY at DESC LIMIT 1'),
    since:db.prepare('SELECT at,cents FROM invest_price WHERE id=? AND at>=? ORDER BY at'),
    thin:db.prepare(`DELETE FROM invest_price WHERE (at<? AND at%${hour}!=0) OR (at<? AND at%${day}!=0) OR at<?`),
    forget:stories.of('DELETE FROM $ WHERE id=? AND n NOT IN (SELECT n FROM $ WHERE id=? ORDER BY n DESC LIMIT '+storiesKept+')'),
    told:stories.of('SELECT at,title,line,move FROM $ WHERE id=? ORDER BY n DESC LIMIT 8'),
    latest:db.prepare('SELECT id,at,title,move FROM invest_story_all ORDER BY n DESC LIMIT ?'),
    result:db.prepare('INSERT OR IGNORE INTO invest_result(id,at,revenue,profit,expect) VALUES (?,?,?,?,?)'),
    drop:db.prepare('DELETE FROM invest_result WHERE id=? AND at NOT IN (SELECT at FROM invest_result WHERE id=? ORDER BY at DESC LIMIT '+resultsKept+')'),
    results:db.prepare('SELECT at,revenue,profit,expect FROM invest_result WHERE id=? ORDER BY at DESC LIMIT 4'),
    event:db.prepare('SELECT at,told FROM invest_event WHERE id=?'),
    happened:db.prepare('INSERT INTO invest_event(id,at,told) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET at=excluded.at,told=excluded.told')
  }
  const floor=(t,n)=>Math.floor(t/n)*n
  const earns=(f,cents,a,b)=>dividendOf(f,cents,a,b,from) // euros a share earns from the time a to b
  const centsOf=(id,x)=>Math.max(1,Math.round(books[id].base*Math.exp(x)))

  // A firm the database has not met: its price, a month of history and three quarters. Kraanivee goes on from the price it had,
  // with the two days of it that the dividends and the first graph need.
  function found(f,i){
    const kraan=f.id==='KRAAN',first=floor(now,hour)-(kraan?2:30)*day,points=[]
    for(let t=first;t<=now;t+=t<now-2*day?hour:slot)points.push(t)
    let cents
    if(kraan)cents=points.map(firstCents)
    else{
      const xs=[0];for(let k=1;k<points.length;k++)xs.push(xs[k-1]+(drift({[f.id]:0},(points[k]-points[k-1])/hour,12,rand)[f.id]))
      const end=xs.at(-1);cents=xs.map((x,k)=>centsOf(f.id,(x-end*k/(xs.length-1))*.8))
    }
    let acc=0
    points.forEach((t,k)=>{if(k)acc+=earns(f,cents[k-1],points[k-1],t);q.point.run(f.id,t,cents[k],acc)})
    acc+=earns(f,cents.at(-1),points.at(-1),now)
    const last=kraan?firstCents(now):cents.at(-1),x=Math.log(last/books[f.id].base),e=expected(f.id,x)
    // Results at 8:00 UTC, every firm on a day of its own within the quarter.
    let due=floor(now,quarter)+(i+1)*day+8*hour;while(due<=now)due+=quarter
    q.add.run(f.id,x,last,now,acc,due,e.revenue,e.profit)
    for(let k=1;k<=3;k++){const p=expected(f.id,x-.04*k),r=results(f,p,rand);q.result.run(f.id,due-k*quarter,r.revenue,r.profit,p.profit)}
  }
  tx(()=>firms.forEach((f,i)=>{if(!q.one.get(f.id))found(f,i)}))

  // The price before the last change, good for quoteFor after it, unless the change was sudden. In memory: after a restart the
  // page is asked to look again.
  const old=new Map()
  function put(r,x,t,cents=centsOf(r.id,x+r.push)){
    const f=firmOf(r.id),acc=r.acc+earns(f,r.cents,r.at,t)
    // The history is of whole ten minutes and hours, with the price that held then.
    for(const s of new Set([floor(t,hour),floor(t,slot)]))if(s>r.at)q.point.run(r.id,s,r.cents,r.acc+earns(f,r.cents,r.at,s))
    if(cents!==r.cents){if(Math.abs(cents/r.cents-1)<=suddenly)old.set(r.id,{cents:r.cents,until:t+quoteFor});else old.delete(r.id)}
    Object.assign(r,{x,cents,at:Math.max(t,r.at),acc})
    q.set.run(r.x,r.cents,r.at,r.acc,r.due,r.revenue,r.profit,r.push,r.id)
  }
  const rows=()=>Object.fromEntries(q.all.all().filter(r=>firmOf(r.id)&&books[r.id]).map(r=>[r.id,r]))
  // Move one firm by `part` of its price and write the story. Returns the part it moved, in whole cents.
  function move(r,part,t,title,line){
    const was=r.cents;put(r,r.x+Math.log(1+part),t)
    const went=r.cents/was-1
    stories.add(r.id,r.id,t,title,line,went);q.forget(r.id).run(r.id,r.id)
    return went
  }
  const went=(name,part)=>name+' '+percent(part)
  function happen(e,all,t){
    const list=Object.entries(e.to).filter(([id])=>all[id]).map(([id,way])=>[id,react(way,e.size,rand)])
    const moved=list.map(([id,part])=>[id,move(all[id],part,t,e.title,e.line)])
    return {headline:e.title,text:e.line+' '+moved.map(([id,part])=>went(firmOf(id).name,part)).join(', ')+'.'}
  }
  let crime=[],thinned=0
  return {
    // B2038: which firms are on the Börs; a new one's first day (its price as at the subscription; a move with a story follows, story()).
    has:id=>!!q.one.get(id),
    listed:()=>every.filter(f=>q.one.get(f.id)),
    begin(id,cents,t){
      const x=Math.log(cents/books[id].base),e=expected(id,x);let due=floor(t,quarter)+(every.findIndex(f=>f.id===id)%13+1)*day+8*hour;while(due<=t+2*day)due+=quarter
      q.add.run(id,x,cents,t,0,due,e.revenue,e.profit);q.point.run(id,floor(t,slot),cents,0)
    },
    // A firm's price moved by `part` with its story, in the caller's transaction: the part it moved in whole cents. title '': no story.
    story(id,part,t,title,line){
      const r=q.one.get(id);if(title)return move(r,part,t,title,line)
      const was=r.cents;put(r,r.x+Math.log(1+part),t);return r.cents/was-1
    },
    // Every firm's x: the price without the players' own push, for the fund.
    xs:()=>Object.fromEntries(Object.values(rows()).map(r=>[r.id,r.x])),
    // Everybody's prices half a minute on. Returns the stories for the paper: [{headline,text}].
    tick(t){
      return tx(()=>{
        const all=rows(),news=[],list=Object.values(all)
        if(!list.length||t-Math.max(...list.map(r=>r.at))<step)return news // another server on the same file has just done it
        // After a pause the time between is walked in steps of an hour at most.
        let at=Math.max(...list.map(r=>r.at));at=Math.max(at,t-3*day)
        while(at<t){
          const next=Math.min(t,at+hour),h=hourAt(next),d=drift(Object.fromEntries(list.map(r=>[r.id,r.x])),(next-at)/hour,h,rand)
          for(const r of list){r.push*=.5**((next-at)/moveHalf);if(Math.abs(r.push)<1e-6)r.push=0;put(r,r.x+d[r.id],next)}
          at=next
        }
        const hours=step/hour,h=hourAt(t) // a pause brings no heap of stories
        for(const r of list){
          const f=firmOf(r.id),k=temper[f.temper]
          if(r.due<=t){
            const expect=r.profit,got=results(f,{revenue:r.revenue,profit:r.profit},rand),due=r.due
            while(r.due<=t)r.due+=quarter
            const x=r.x+Math.log(1+got.move),e=expected(r.id,x)
            r.revenue=e.revenue;r.profit=e.profit
            const loss=got.profit<0,title=f.name+': kvartali '+(loss?'kahjum ':'kasum ')+grand(Math.abs(got.profit))
            const line='Oodati '+(expect<0?'kahjumit ':'kasumit ')+grand(Math.abs(expect))+'. Käive '+grand(got.revenue)+'.'
            const part=move(r,got.move,t,title,line)
            q.result.run(r.id,due,got.revenue,got.profit,expect);q.drop.run(r.id,r.id)
            news.push({headline:title,text:line+' Aktsia '+percent(part)+'.'})
          }else if(chance(k.jumps,hours,h,rand)){
            const part=jump(k.jump,rand),pool=own[r.id][part>0?'up':'down'],[title,line]=pool[Math.floor(rand()*pool.length)]
            news.push({headline:title,text:line+' '+went(f.name,move(r,part,t,title,line))+'.'})
          }
        }
        for(const e of shared)if(e.perDay&&chance(e.perDay,hours,h,rand)&&t-(q.event.get(e.id)?.at??-rest)>=rest){q.happened.run(e.id,t,'');news.push(happen(e,all,t))}
        const s=seasonAt(t),was=q.event.get('aastaaeg')
        if(was?.told!==s){q.happened.run('aastaaeg',t,s);if(was)news.push(happen(shared.find(e=>e.cause==='season'),all,t))}
        if(t-thinned>=hour){thinned=t;q.thin.run(t-2*day,t-40*day,t-400*day)}
        return news
      })
    },
    // Something the game's own servers judged and the paper told (server/news.mjs report): a story for the Börs, or null.
    event(kind,o,t){
      let cause=causes[kind]
      if(!cause)return null
      if(cause==='crime'){crime=[...crime.filter(c=>t-c<hour),t];if(crime.length<crimes)return null;crime=[]}
      const e=shared.find(e=>e.cause===cause&&(!e.when||e.when(o||{})))
      if(!e)return null
      return tx(()=>{
        if(t-(q.event.get(e.id)?.at??-rest)<rest)return null
        q.happened.run(e.id,t,'')
        return happen(e,rows(),t)
      })
    },
    price:id=>q.one.get(id)?.cents,
    // B2037: the price without what the players' trades have moved it by: what sets a stop order off.
    base(id){const r=q.one.get(id);return r&&centsOf(id,r.x)},
    // n shares bought (n>0) or sold (n<0) move the price, in the trade's own transaction. The firm's clock (at) is the tick's and
    // stays; acc is set so that what a share has earned is right from now on.
    nudge(id,n,t){
      const r=q.one.get(id),f=firmOf(id),push=Math.max(-moveMost,Math.min(moveMost,r.push+moveOf(f,n))),cents=centsOf(id,r.x+push)
      if(cents!==r.cents)old.delete(id)
      q.nudge.run(push,cents,r.acc+earns(f,r.cents,r.at,t)-earns(f,cents,r.at,t),id)
    },
    // The history from a time on, for a player's own graph (invest-book.mjs).
    since:(id,from)=>q.since.all(id,from),
    // The price a page showed: the present one, or the one before it while it holds. null: look again.
    quoted(id,cents,t){
      const c=q.one.get(id)?.cents,o=old.get(id)
      return cents===c||o&&o.cents===cents&&t<=o.until?cents:null
    },
    // What a share of the firm has earned in euros since the beginning, until now (t) and until a time before.
    acc(id,t){const r=q.one.get(id);return r?r.acc+earns(firmOf(id),r.cents,r.at,t):0},
    accAt(id,t){const r=q.one.get(id);if(r&&t>=r.at)return this.acc(id,t);const p=q.before.get(id,t);return p?p.acc+earns(firmOf(id),p.cents,p.at,t):0},
    list(t){
      const at=floor(t,hour)
      return every.flatMap(f=>{
        const r=q.one.get(f.id);if(!r)return []
        const line=sample(q.since.all(f.id,at-day-2*hour),at-day,hour,25);line[24]=r.cents
        return {id:f.id,cents:r.cents,day:line,next:r.due}
      })
    },
    prices:()=>Object.fromEntries(q.all.all().map(r=>[r.id,r.cents])),
    news:(n=4)=>q.latest.all(n).map(r=>({...r})),
    // A firm's page: the graphs (0: all there is) [cents at even steps from the first the history has, the last one now], news, results.
    firm(id,t){
      const r=q.one.get(id);if(!r||!firmOf(id))return null
      const all=q.since.all(id,0),graph=(span,n)=>{const from=Math.max(t-span,all[0]?.at??0),s=(t-from)/n,l=sample(all,from,s,n+1);l[n]=r.cents;return l}
      return {id,at:t,graph:{1:graph(day,72),7:graph(7*day,84),30:graph(30*day,90),0:graph(t,90)},news:q.told(id).all(id).map(r=>({...r})),results:q.results.all(id).map(r=>({...r})),next:r.due,expect:r.profit}
    }
  }
}
// The price at n moments `every` apart from `from`: at each the last point not after it (the first one for what is before all).
export function sample(points,from,every,n){
  const out=[];let k=0
  for(let i=0;i<n;i++){const t=from+i*every;while(k+1<points.length&&points[k+1].at<=t)k++;out.push(points[k]?.cents??0)}
  return out
}
