// B1569: the Börs (server/invest.mjs). {invest:{view}} answers the sender with the app's view; claim, buy, sell,
// make and pump change the identity's holdings and purse here, and the purse goes to its tabs (tell). B2027: buy, make and
// pump say from: 'bank' or 'cash', the place that pays (none from an older page: cash). A coin's
// price change goes to everyone as the coin list; a dump is told to everyone by name.
import {tell} from './money.mjs'
import {share} from '../../public/invest-rules.js'

const int=v=>Number.isSafeInteger(v)?v:NaN
export const invest={
  invest(m,{s,p,now,c,w}){
    const o=m.invest,{bourse}=w
    if(!o||typeof o!=='object'||!bourse||!p.uid)return
    if(now<(c.nextInvest||0))return
    c.nextInvest=now+250
    let r=null,changed=false
    if(o.claim===true)r=bourse.claim(p.uid,now)
    else if(o.buy&&typeof o.buy==='object'){
      if(o.buy.asset===share.id)r=bourse.buyShare(p.uid,int(o.buy.n),now,o.buy.at,o.buy.from)
      else if(typeof o.buy.asset==='string'){r=bourse.buyCoin(p.uid,o.buy.asset,int(o.buy.euros),now,o.buy.from);changed=true}
    }else if(o.sell&&typeof o.sell==='object'){
      if(o.sell.asset===share.id)r=bourse.sellShare(p.uid,int(o.sell.n),now,o.sell.at)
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
