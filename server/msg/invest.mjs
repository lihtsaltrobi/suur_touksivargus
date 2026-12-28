// B1569: the Börs (server/invest.mjs). {invest:{view}} answers the sender with the app's view; claim, buy, sell,
// make and pump change the identity's holdings and purse here, and the purse goes to its tabs (tell). B2027: buy, make and
// pump say from: 'bank' or 'cash', the place that pays (none from an older page: cash). A coin's
// price change goes to everyone as the coin list; a dump is told to everyone by name.
// B2035: a trade of shares says the price it was shown (cents); {firm:id} answers with that firm's page, {prices:true} with the
// present prices only.
import {tell} from './money.mjs'
import {firmOf} from '../../public/firms.js'

const int=v=>Number.isSafeInteger(v)?v:NaN
export const invest={
  invest(m,{s,p,now,c,w}){
    const o=m.invest,{bourse}=w
    if(!o||typeof o!=='object'||!bourse||!p.uid)return
    if(now<(c.nextInvest||0))return
    c.nextInvest=now+250
    if(typeof o.firm==='string')return w.send(s,{invest:{firm:bourse.market.firm(o.firm,now)}})
    if(o.prices===true)return w.send(s,{invest:{prices:bourse.market.prices()}})
    let r=null,changed=false
    if(o.claim===true)r=bourse.claim(p.uid,now)
    else if(o.buy&&typeof o.buy==='object'){
      if(firmOf(o.buy.asset))r=bourse.buyShare(p.uid,o.buy.asset,int(o.buy.n),now,o.buy.cents,o.buy.from)
      else if(typeof o.buy.asset==='string'){r=bourse.buyCoin(p.uid,o.buy.asset,int(o.buy.euros),now,o.buy.from);changed=true}
    }else if(o.sell&&typeof o.sell==='object'){
      if(firmOf(o.sell.asset))r=bourse.sellShare(p.uid,o.sell.asset,int(o.sell.n),now,o.sell.cents)
      else if(typeof o.sell.asset==='string'){r=bourse.sellCoin(p.uid,o.sell.asset,int(o.sell.n),now);changed=true}
    }else if(o.make&&typeof o.make==='object'){r=bourse.make(p.uid,p.name,o.make.name,o.make.sym,now,o.make.from);changed=true}
    else if(o.pump!==undefined){r=bourse.pump(p.uid,int(o.pump),now,o.from);changed=true}
    if(r?.state)tell(w,p.uid,r.state)
    w.send(s,{invest:{view:bourse.view(p.uid,now),text:r?.text,error:r?.error}})
    if(changed&&!r?.error){
      for(const [t] of w.peers)if(t!==s)w.send(t,{invest:{coins:bourse.coinList()}})
      if(r.dump)w.all({invest:{dump:r.dump}})
    }
  }
}
