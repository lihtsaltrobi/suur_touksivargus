// B1727: {climate:{at, season|weather}} at a weather station (server/climate.mjs). The server checks its own copy of the
// player's position, the wait since the last change of that kind and the price, takes the money from the identity's
// purse (money.adjust: never below zero), sends everyone the new climate, and Tõuksi Tõde writes about it. An error or
// the receipt goes to the sender only.
import {tell} from './money.mjs'
import {price,told,stations} from '../../public/weather-station-rules.js'

export const climateField={
  climate(m,{s,p,now,c,w}){
    const o=m.climate,{climate,money}=w
    if(!o||typeof o!=='object'||!climate||!money||!p.uid)return
    if(now<(c.nextClimate||0))return
    c.nextClimate=now+1000
    const r=climate.check(o,p,now)
    if(r.error)return w.send(s,{climate:{error:r.error,state:climate.view(now)}})
    const cost=price[r.wish.kind],purse=money.adjust(p.uid,-cost,now,'cash','bourse','climate')
    if(!purse)return w.send(s,{climate:{error:'Ilmajaam tahab '+cost+' €',state:climate.view(now)}})
    tell(w,p.uid,purse)
    const state=climate.done(r.wish,now),what=told(r.wish),by=p.name||'Keegi'
    for(const [t] of w.peers)if(t!==s)w.send(t,{climate:{state,by,...r.wish.kind==='weather'&&{weather:r.wish.value}}})
    w.send(s,{climate:{state,done:'Tehtud: '+what+' terves Eestis (−'+cost+' €)'}})
    w.news?.('climate',{key:p.uid,by:p.name,title:what,place:stations[r.wish.at].name,season:r.wish.kind==='season'})
  }
}
