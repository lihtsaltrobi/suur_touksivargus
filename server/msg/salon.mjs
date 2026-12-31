// B2343: the test drive of the car salon. {salong:{drive:{type,color,tyre}}} from its room: a car stands before the hall for whoever asked and
// {salong:{trial:{…}}} says which; {salong:{back:true}} gives it back. It also goes by itself (salonTick): {salong:{over:why}}.
// B2344: the same for a helicopter from its yard: it stands on a pad with whoever asked already in it. {salong:{wreck:true}}: it crashed.
// B2345: and for a boat from the quay: it lies at a berth.
// Buying is {autod:{buy}} (autod.mjs), as everything one owns.
import {valid,placeOf,freeStand,emptyStand,siteBy,sales,sold,trialKey} from '../../public/salon-rules.js'
import {kindOf,mostOut} from '../../public/autod-rules.js'
import {validState} from '../state.mjs'
import {put} from './autod.mjs'

export const afloat=-14.45 // the deck of a boat on the bay (public/boats.js deckAt): .35 over the bed of the sea, 14.8 m under the street of the office

const cars=w=>Object.entries(w.room('city').values).filter(([k,v])=>k.startsWith('ride:')&&v).map(([,v])=>v)
// The stand before that hall for a car of the salon, or of whoever has just bought it.
export const standAt=(w,site)=>freeStand(site,[...cars(w),...[...w.peers.values()].filter(q=>q.room==='city'&&q.ride)])
// B2344: the pad of the yard that nothing stands on, null when all are taken: what one bought is then brought by the phone.
// B2345: or the berth of the quay for such a boat, or the yacht. y: how high it stands or floats there.
export const padAt=(w,site,kind,y)=>{
  const at=emptyStand(site,Object.entries(w.room('city').values).filter(([k,v])=>v&&(k.startsWith('craft:')||k==='heli'||k==='heli2')).map(([,v])=>v),kind)
  return at&&{...at,y:site.kind==='boat'?afloat:y}
}
// The player moves within the city by the server's word: the guard of leaps lets it be.
function moved(w,q,at,now){const c=w.connOf?.(q);Object.assign(q,at);if(c)(c.leap??={}).lift={...at,until:now+20000}}
function finish(w,uid,why,now){
  const t=w.salon.end(uid,why,now);if(!t)return
  if(w.room('city').values[trialKey(t.id)])put(w,t.id,null,trialKey(t.id))
  for(const [s,q] of w.peers)if(q.id===t.conn){
    // Back at the hall's door, wherever the drive ended: from there the page goes in, and may buy.
    if(w.salon.home(why)&&q.room==='city'&&!q.dead){
      const at={x:siteBy[t.site].x,z:siteBy[t.site].z}
      moved(w,q,at,now);Object.assign(q,{ride:'',heli:undefined,boat:undefined});q.spot={...at,y:q.y,a:0,t:now}
    }
    w.send(s,{salong:{over:why,id:t.id,site:t.site,home:w.salon.home(why)}})
  }
}
function launch(w,s,p,q,site,now,no){
  const sea=site.kind==='boat',at=padAt(w,site,site.kind,p.y);if(!at)return no(sea?'Kõik paadikohad on kinni. Oota, kuni üks paat ära sõidab':'Kõik platsid on kinni. Oota, kuni üks õhku tõuseb')
  const t=w.salon.start(p,q,site,now),key=trialKey(t.id),values=w.room('city').values
  const v={id:t.id,type:q.type,color:q.color,x:at.x,y:at.y,z:at.z,a:at.a,owner:p.id},next={...values,[key]:v}
  if(Object.keys(next).filter(k=>k.startsWith('craft:')).length>mostOut||!validState('city',next)){w.salon.end(p.uid,'gone',now);return no((sea?'Laht':'Taevas')+' on praegu rahvast täis. Proovi hiljem')}
  moved(w,p,{x:at.x,z:at.z},now);put(w,t.id,v,key)
  w.send(s,{salong:{trial:{id:t.id,type:t.type,site:t.site,until:t.until,craft:v}}})
}
export const salon={
  salong(m,{s,p,now,c,w}){
    const o=m.salong
    if(!o||typeof o!=='object'||!w.salon||!p.uid)return
    const no=error=>w.send(s,{salong:{error}})
    if(o.back===true||o.wreck===true)return w.salon.drives(p)?finish(w,p.uid,o.wreck?'wreck':'back',now):undefined // never too soon after the start: the page is out of it already
    if(!o.drive||typeof o.drive!=='object'||now<(c.nextSalon||0))return
    c.nextSalon=now+400
    const q=o.drive,kind=kindOf(String(q.type||'')),site=placeOf(kind,p)
    if(!sold(q.type)||!valid(q))return no('Vali enne, mida proovida')
    if(!site||kind==='yacht')return no(sales[kind].trial)
    if(p.stars>0)return no('Politsei otsib sind. Tule siis, kui on rahulik')
    const why=w.salon.may(p,now);if(why)return no(why)
    if(kind!=='car')return launch(w,s,p,q,site,now,no)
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
  for(const {uid,why} of w.salon.due(now,byConn,id=>values[trialKey(id)]))finish(w,uid,why,now)
}
