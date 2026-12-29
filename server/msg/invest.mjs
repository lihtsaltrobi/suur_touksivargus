// B1569: the Börs (server/invest.mjs). {invest:{view}} answers the sender with the app's view; claim, buy, sell,
// make and pump change the identity's holdings and purse here, and the purse goes to its tabs (tell). B2027: buy, make and
// pump say from: 'bank' or 'cash', the place that pays (none from an older page: cash). A coin's
// price change goes to everyone as the coin list; a dump is told to everyone by name.
// B2035: a trade of shares says the price it was shown (cents); {firm:id} answers with that firm's page, {prices:true} with the
// present prices only.
// B2037: price beside it is what a share was said to cost or bring with the gap and the trade's own move; a page from before says none and is asked
// to load again. {order}, {cancel}, {watch}, {alert}, {unalert} change what waits, {trades:n} is an older page of the trades, {seen:n}
// forgets the notes shown. Any of them, or {view}, with book: a range also gets the portfolio. bourseRound sends what was filled.
// B2038: more:true comes with everything a page that knows the fund, bonds and the later firms sends; without it the answer holds the first
// twelve firms only. {fund}, {bond}, {ask}, {vote}, {board} are invest-more.mjs's, each trade with the key of its sheet.
import {tell} from './money.mjs'
import {newsName} from '../../public/news-rules.js'
import {firmOf} from '../../public/firms.js'
import {fundId} from '../../public/invest-more-rules.js'
import {dealPrice} from '../../public/invest-rules.js'

const int=v=>Number.isSafeInteger(v)?v:NaN
const whole=v=>Number.isSafeInteger(v)&&v>0
const said=(o,side)=>o.price===dealPrice(firmOf(o.asset),side,o.cents,o.n)?null:{error:'Laadi leht uuesti · börs on uuenenud'}
export const invest={
  invest(m,{s,p,now,c,w}){
    const o=m.invest,{bourse}=w
    if(!o||typeof o!=='object'||!bourse||!p.uid)return
    // B2037: looking and doing are paced apart, so a page's own look never swallows a player's press.
    if(whole(o.seen))return bourse.orders.seen(p.uid,o.seen)
    const look=o.view===true||o.prices===true||typeof o.firm==='string'||o.trades!==undefined?'nextLook':'nextInvest'
    if(now<(c[look]||0))return
    c[look]=now+250
    if(o.trades!==undefined)return whole(o.trades)&&w.send(s,{invest:{trades:{before:o.trades,...bourse.trades(p.uid,o.trades,o.more===true)}}})
    if(typeof o.firm==='string')return w.send(s,{invest:{firm:o.firm===fundId?bourse.more.fundPage(now):bourse.market.firm(o.firm,now)}})
    if(o.prices===true)return w.send(s,{invest:{prices:{...bourse.market.prices(),...bourse.more.prices()}}})
    let r=null,changed=false
    if(o.claim===true)r=bourse.claim(p.uid,now)
    else if(o.buy&&typeof o.buy==='object'){
      if(firmOf(o.buy.asset))r=said(o.buy,'buy')||bourse.buyShare(p.uid,o.buy.asset,int(o.buy.n),now,o.buy.cents,o.buy.from)
      else if(typeof o.buy.asset==='string'){r=bourse.buyCoin(p.uid,o.buy.asset,int(o.buy.euros),now,o.buy.from);changed=true}
    }else if(o.sell&&typeof o.sell==='object'){
      if(firmOf(o.sell.asset))r=said(o.sell,'sell')||bourse.sellShare(p.uid,o.sell.asset,int(o.sell.n),now,o.sell.cents)
      else if(typeof o.sell.asset==='string'){r=bourse.sellCoin(p.uid,o.sell.asset,int(o.sell.n),now);changed=true}
    }else if(o.make&&typeof o.make==='object'){r=bourse.make(p.uid,p.name,o.make.name,o.make.sym,now,o.make.from);changed=true}
    else if(o.pump!==undefined){r=bourse.pump(p.uid,int(o.pump),now,o.from);changed=true}
    else if(o.order&&typeof o.order==='object')r=bourse.orders.place(p.uid,o.order.asset,o.order.kind,int(o.order.n),int(o.order.cents),now,o.order.from)
    else if(o.cancel!==undefined)r=bourse.orders.cancel(p.uid,int(o.cancel),now)
    else if(o.watch&&typeof o.watch==='object')r=bourse.orders.watch(p.uid,o.watch.asset,o.watch.on===true)
    else if(o.alert&&typeof o.alert==='object')r=bourse.orders.alert(p.uid,o.alert.asset,int(o.alert.cents),now)
    else if(o.unalert!==undefined)r=bourse.orders.unalert(p.uid,int(o.unalert))
    else if(o.fund&&typeof o.fund==='object')r=bourse.more.fundTrade(p.uid,o.fund.side,int(o.fund.n),int(o.fund.cents),o.fund.from,o.fund.key,now)
    else if(o.bond&&typeof o.bond==='object')r=bourse.more.buyBond(p.uid,int(o.bond.n),int(o.bond.qty),o.bond.from,o.bond.key,now)
    else if(o.ask&&typeof o.ask==='object')r=bourse.more.ask(p.uid,o.ask.firm,int(o.ask.n),o.ask.from,o.ask.key,now)
    else if(o.vote&&typeof o.vote==='object')r=bourse.more.vote(p.uid,int(o.vote.n),o.vote.choice,now)
    else if(typeof o.board==='boolean')r=bourse.more.join(p.uid,newsName(p.name),o.board,now)
    if(r?.state)tell(w,p.uid,r.state)
    const more=o.more===true
    w.send(s,{invest:{view:bourse.view(p.uid,now,more,newsName(p.name)),book:Number.isSafeInteger(o.book)?bourse.portfolio(p.uid,o.book,now,more):undefined,text:r?.text,error:r?.error}})
    if(changed&&!r?.error){
      for(const [t] of w.peers)if(t!==s)w.send(t,{invest:{coins:bourse.coinList()}})
      if(r.dump)w.all({invest:{dump:r.dump}})
    }
  }
}
// B2037: after the prices moved: the orders and alerts whose price has come. Who is in the game gets the money and the note at once,
// who is not finds the note at the next hello (msg/money.mjs).
export function bourseRound(w,now){
  const got=new Set()
  for(const r of w.bourse.fill(now)){if(r.state)tell(w,r.who,r.state);got.add(r.who)}
  for(const uid of got)for(const [t,q] of w.peers)if(q.uid===uid)notesTo(w,t,uid)
}
export function notesTo(w,s,uid){const notes=w.bourse?.orders?.notes(uid);if(notes?.length)w.send(s,{invest:{notes}})}
