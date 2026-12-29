// B2077: the things one uses at home (server/home-use.mjs).
import {here} from './homelock.mjs'
export const homeUseField={
  homeuse(m,{s,p,now,c,w}){
    const o=m.homeuse
    if(!o||typeof o!=='object'||!w.homeUse||!p.home)return
    c.credits-=1
    const h=here(p)
    if(o.hello===true)return w.homeUse.hello(p,s,h?.show?undefined:h?.guestOf||p.uid)
    w.homeUse.ask(p,s,o,now)
  }
}
