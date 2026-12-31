// B2343: the test drive of the car salon. {salong:{drive:{type,color,tyre}}} from its room: a car stands before the hall for whoever asked and
// {salong:{trial:{…}}} says which; {salong:{back:true}} gives it back. It also goes by itself (salonTick): {salong:{over:why}}.
// Buying is {autod:{buy}} (autod.mjs), as everything one owns.
import {valid,placeOf,freeStand,siteBy} from '../../public/salon-rules.js'
import {validState} from '../state.mjs'
import {put} from './autod.mjs'

const cars=w=>Object.entries(w.room('city').values).filter(([k,v])=>k.startsWith('ride:')&&v).map(([,v])=>v)
// The stand before that hall for a car of the salon, or of whoever has just bought it.
export const standAt=(w,site)=>freeStand(site,[...cars(w),...[...w.peers.values()].filter(q=>q.room==='city'&&q.ride)])
function finish(w,uid,why,now){
  const t=w.salon.end(uid,why,now);if(!t)return
  if(w.room('city').values['ride:'+t.id])put(w,t.id,null)
  for(const [s,q] of w.peers)if(q.id===t.conn){
    // Back at the hall's door, wherever the drive ended: from there the page goes in, and may buy.
    if(w.salon.home(why)&&q.room==='city'&&!q.dead){
      const at={x:siteBy[t.site].x,z:siteBy[t.site].z},c=w.connOf?.(q)
      Object.assign(q,at,{ride:''});q.spot={...at,y:q.y,a:0,t:now}
      if(c)(c.leap??={}).lift={...at,until:now+20000}
    }
    w.send(s,{salong:{over:why,id:t.id,site:t.site,home:w.salon.home(why)}})
  }
}
export const salon={
  salong(m,{s,p,now,c,w}){
    const o=m.salong
    if(!o||typeof o!=='object'||!w.salon||!p.uid||now<(c.nextSalon||0))return
    c.nextSalon=now+400
    const no=error=>w.send(s,{salong:{error}})
    if(o.back===true)return w.salon.drives(p)?finish(w,p.uid,'back',now):undefined
    if(!o.drive||typeof o.drive!=='object')return
    const site=placeOf('car',p),q=o.drive
    if(!site)return no('Proovisõit algab autosalongist')
    if(!valid(q))return no('Vali enne auto')
    if(p.stars>0)return no('Politsei otsib sind. Tule siis, kui on rahulik')
    const why=w.salon.may(p,now);if(why)return no(why)
    const t=w.salon.start(p,q,site,now),at=standAt(w,site)
    const v={type:q.type,id:t.id,x:at.x,z:at.z,a:at.a,wear:0,tyres:0,color:q.color,turbo:false,...q.tyre&&{rubber:q.tyre}}
    if(!validState('city',{...w.room('city').values,['ride:'+t.id]:v})){w.salon.end(p.uid,'gone',now);return no('Autot ei saanud ette tuua. Proovi uuesti')}
    put(w,t.id,v)
    w.send(s,{salong:{trial:{id:t.id,type:t.type,site:t.site,until:t.until,car:v}}})
  }
}
export function salonTick(w,now){
  if(!w.salon?.size)return
  const values=w.room('city').values,byConn=id=>{for(const q of w.peers.values())if(q.id===id)return q;return null}
  for(const {uid,why} of w.salon.due(now,byConn,id=>values['ride:'+id]))finish(w,uid,why,now)
}
