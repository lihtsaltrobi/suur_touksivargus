// B2346: the time played (server/playtime.mjs). {aeg:{view:true}} answers the sender with their own: {aeg:{today,week,all,from}}. Where the rules
// leave it to each player, {aeg:{show:true|false}} says whether others see it. Nothing a page sends names a time: the server counts.
import {isAway} from '../../public/away-rules.js'
import {playing} from '../../public/playtime-rules.js'

export const playtimeField={
  aeg(m,{s,p,now,c,w}){
    const o=m.aeg
    if(!o||typeof o!=='object'||!w.playtime||!p.uid||now<(c.nextTime||0))return
    c.nextTime=now+300
    if(typeof o.show==='boolean')w.playtime.show(p.uid,o.show)
    else if(o.view!==true)return
    w.send(s,{aeg:w.playtime.view(p.uid,now)})
  }
}
// Every few seconds, once for both counters, each player once whatever their tabs: here: who is not away, whose things cost (costs.mjs);
// plays: whose time is counted.
export function present(w,now){
  const here=new Set(),plays=new Set()
  for(const p of w.peers.values()){
    if(!p.uid)continue
    if(!isAway(p.active,now,w.awayAfter))here.add(p.uid)
    if(!p.stale&&!plays.has(p.uid)&&playing(p,now,!!w.missions?.filming(w.parties?.of(p.uid),p.uid),w.awayAfter))plays.add(p.uid)
  }
  return {here,plays}
}
