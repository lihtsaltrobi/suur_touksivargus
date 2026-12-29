// B1623: a page's gear (server/gear.mjs, public/gear.js). After its identity (who, whose reply is followed by
// {gear:{on:true,have}}) a tab sends
//   {gear:{have,sel?}}                          what it holds now (a report; checked in shadow mode, kept as the record)
//   {gear:{seq,have,buy:{at,item,id}}}          a purchase, priced here; answered {gear:{ack:seq,ok,text,cost?,gun?}}
// B2236: a purchase is always answered: wait:true means it was not looked at yet (the page asks again by itself), and
// one whose id is already kept went through before, so nothing is charged again. The page also hears the last id kept
// with {gear:{on:true,have,bought}}, and knows from it whether a purchase cut off by a lost connection was made.
// A pickup's packet carries {gear:{have,sel}} too, so the pack (server/msg/world.mjs) is added to a current record.
import {tell} from './money.mjs'

export const gearField={
  gear(m,{s,p,now,c,w}){
    const o=m.gear,{gear}=w
    if(!o||typeof o!=='object'||!gear)return
    c.credits-=1
    const asks=o.buy&&typeof o.buy==='object'&&Number.isSafeInteger(o.seq),answer=a=>w.send(s,{gear:{ack:o.seq,...a}})
    // who comes first; B2008: another device plays now, and its gear is the newer one
    if(!p.uid||p.stale){
      if(asks)answer({ok:false,...p.uid?{text:'Mängid praegu teises seadmes'}:{wait:true,text:'Ühendus alles käib'}})
      return
    }
    if(asks&&gear.again(p.uid,o.buy.id))return answer({ok:true,text:''}) // before the report, which is from before it
    gear.select(c,o.sel)
    // B1626: the shots seen since the last record are held against the report first (server/shot-check.mjs kept).
    if(o.have!==undefined){w.shots?.guard(()=>w.shots.report(c,p,o.have));gear.report(c,p,o.have,now)}
    // A test server tells its counters (tests/gear.test.mjs).
    if(w.testClock&&o.test==='counts')w.send(s,{gear:{counts:gear.counts}})
    if(!asks)return
    c.credits-=1
    // Charged from the server purse, so the tab must have said hello to it (purse.js); the page waits for that.
    if(!s.money){answer({ok:false,wait:true,text:'Rahakott pole veel valmis'});return}
    const r=gear.buy(c,p,o.buy,now,w.money)
    answer({ok:r.ok,text:r.text,...r.ok&&{cost:r.cost},...r.gun!==undefined&&{gun:r.gun}})
    if(r.state)tell(w,p.uid,r.state)
  }
}
