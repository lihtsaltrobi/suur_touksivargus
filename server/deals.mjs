// B2317: the bank's deals (public/deal-rules.js), one open deal for an identity, in the graffiti database file beside the purse, whose
// connection and transaction this store shares: the euros and the state are one write, or none of it happens. A deal has a mark
// (id) and a count (n) that goes up with every change; an act says which it means, so one told twice, or by a second tab, changes
// nothing and hears the state again. The luck is drawn when the money goes in and is never told.
// The money: what is put in leaves the account ('deal-put') and comes back whole ('deal-back'); then a loss is taken ('deal-lost') or the
// pay is added ('deal'). A deal given up or past its last day gives the capital back less a fee said beforehand ('deal-fee').
import {randomInt,randomBytes} from 'node:crypto'
import {migrate} from './migrate.mjs'
import * as D from '../public/deal-rules.js'

const {R,firms,firmOf,people,sums,feeOf,dayOf}=D
const chance=()=>randomInt(2**40)/2**40,number=()=>randomInt(2**32),stop=error=>Object.assign(Error(error),{said:error})
export function dealStore(money,{luck=chance,seed=number}={}){
  const db=money.db,tx=money.batch
  migrate(db,'deals',[`
    CREATE TABLE deal_open(who TEXT PRIMARY KEY, state TEXT NOT NULL, until INTEGER NOT NULL);
    CREATE TABLE deal_done(id TEXT PRIMARY KEY, who TEXT NOT NULL, firm TEXT NOT NULL, day TEXT NOT NULL, at INTEGER NOT NULL, how TEXT NOT NULL, d INTEGER NOT NULL);
    CREATE INDEX deal_done_who ON deal_done(who,at)`])
  const S={open:db.prepare('SELECT state FROM deal_open WHERE who=?'),keep:db.prepare('INSERT INTO deal_open(who,state,until) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET state=excluded.state,until=excluded.until'),
    drop:db.prepare('DELETE FROM deal_open WHERE who=?'),done:db.prepare('INSERT INTO deal_done(id,who,firm,day,at,how,d) VALUES (?,?,?,?,?,?,?)'),
    had:db.prepare('SELECT firm FROM deal_done WHERE who=? AND day=?'),last:db.prepare('SELECT id,firm,at,how,d FROM deal_done WHERE who=? ORDER BY at DESC,rowid DESC LIMIT 1'),late:db.prepare('SELECT who FROM deal_open WHERE until>0 AND until<=?')}
  const read=who=>{const r=S.open.get(who);return r?JSON.parse(r.state):null}
  const keep=(who,s)=>S.keep.run(who,JSON.stringify(s),s.until)
  // Into the account, or into the pocket when there is none any more.
  const give=(who,n,now,why)=>{const st=money.adjust(who,n,now,'bank','deal',why)||money.adjust(who,n,now,'cash','deal',why);if(!st)throw Error('deal: no purse');return st}
  // The deal is over, in the caller's transaction: the capital back, and what it brought or cost.
  function close(who,s,now,how){
    let st=s.cap?give(who,s.cap,now,'deal-back'):null,d=0;const sum=s.cap&&sums(s.firm,s.how,s.cap)
    if(how==='good'){
      d=sum.win;const pay=place=>money.earn(who,d,now,'deal',place);st=pay('bank')||pay('cash');if(!st)throw stop('Pank maksab veidi hiljem. Proovi mõne minuti pärast uuesti.')
    }else if(s.cap){d=-(how==='bad'?sum.lose:feeOf(s.cap));st=give(who,d,now,how==='bad'?'deal-lost':'deal-fee')}
    S.drop.run(who);if(s.cap)S.done.run(s.id,who,s.firm,s.day,now,how,d)
    return st
  }
  const api={
    // What the page may know: the deal without its seed and luck, and what the people of this step say.
    view(who,now){
      const s=read(who),day=dayOf(now),last=S.last.get(who),v={day,offers:D.offers(day),had:S.had.all(who,day).map(r=>r.firm),last:last?{...last}:null,open:null}
      if(s){
        const {seed,luck,...rest}=s;v.open={...rest,goal:D.goal(s),note:D.remember(s),talk:Object.fromEntries(D.whom(s).map(w=>[w,D.talk(s,w)]).filter(([,t])=>t))}
        if(s.cap)Object.assign(v.open,sums(s.firm,s.how,s.cap),{bad:D.badOf(s),fee:feeOf(s.cap)})
      }
      return v
    },
    worth:who=>read(who)?.cap||0, // B2227: the capital in the open deal
    // {ok, say?, good?, money?, over?} or {error}; {old:true}: it was done already, or the state has moved on.
    act(who,p,o,now){
      try{return tx(()=>{
        const s=read(who),day=dayOf(now)
        if(o.op==='take'){
          if(!firmOf(o.firm))throw stop('?')
          if(s)return s.firm===o.firm?{old:true}:(()=>{throw stop('Üks tehing on juba pooleli')})()
          if(S.had.all(who,day).some(r=>r.firm===o.firm))throw stop('Selle firmaga tegid tehingu täna juba ära')
          keep(who,D.begin(randomBytes(9).toString('base64url'),o.firm,day));return {ok:true}
        }
        if(!s||s.id!==o.id||s.n!==o.n)return {old:true}
        if(s.until&&now>=s.until)return {ok:true,over:'late',money:close(who,s,now,'late')}
        if(o.op==='quit')return {ok:true,over:'quit',money:close(who,s,now,'quit')}
        if(!D.whom(s).includes(o.who))throw stop('?')
        if(!D.there(s,o.who,p,R.slack))throw stop(D.byCar(s)?'Tule autoga lähemale':'Mine jalgsi '+people[o.who].name+' juurde')
        if(o.op==='agree'){
          if(s.step!=='terms')return {old:true}
          const sum=sums(s.firm,o.how,o.cap);if(!sum)throw stop('?')
          if(S.had.all(who,s.day).some(r=>r.firm===s.firm))throw stop('Selle firmaga tegid tehingu täna juba ära')
          const st=money.adjust(who,-o.cap,now,'bank','deal','deal-put');if(!st)throw stop('Pangakontol peab olema '+D.euro(o.cap))
          D.agree(s,o.how,o.cap,seed(),luck(),now);keep(who,s);return {ok:true,money:st}
        }
        if(o.op!=='answer'||typeof o.a!=='string')throw stop('?')
        if(s.step==='end'){
          if(o.a!=='done')throw stop('?')
          if(now-s.at<firms[s.firm].least*1000)throw stop('Omanik alles loeb raha. Oota natuke.')
          const how=D.wentWell(s)?'good':'bad';return {ok:true,over:how,money:close(who,s,now,how)}
        }
        const r=D.answer(s,o.who,o.a);if(!r)throw stop('?')
        keep(who,s);return {ok:true,...r}
      })}catch(e){if(e.said)return {error:e.said};throw e}
    },
    // Deals past their last day: [{who, money}].
    tick(now){return S.late.all(now).map(({who})=>tx(()=>{const s=read(who);return s&&now>=s.until?{who,money:close(who,s,now,'late')}:null})).filter(Boolean)},
    // A test server: the open deal as if ms more had passed, and its luck.
    test(who,{ms=0,luck:l}={}){tx(()=>{const s=read(who);if(!s)return;if(s.until){s.at-=ms;s.until-=ms}if(l>=0&&l<1)s.luck=l;keep(who,s)})},
    peek:read
  }
  return api
}
