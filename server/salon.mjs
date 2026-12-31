// B2343: the test drives of the car salon B2344 of the helicopter yard and B2345 of the boat quay (public/salon-rules.js): which one each driver has and when it goes back. It is
// an ordinary ride or craft in the city's state, made here with a 'proov-' id and taken away here; no page makes, moves to another or removes one (guard). In memory only: a server that
// starts again has none, and neither has the city then. The message is server/msg/salon.mjs.
import {trialOf,trialKey,over,ends,shut,isTrial} from '../public/salon-rules.js'

export function salonDesk(){
  const by=new Map(),rest=new Map() // identity -> {id, conn, type, site, until, seen}; identity -> until when no new one
  let serial=0
  return {
    of:p=>p?.uid&&by.get(p.uid)||null,
    drives:p=>{const t=p?.uid&&by.get(p.uid);return !!t&&t.conn===p.id},
    // Whether this field of a packet waits until the test drive is over.
    shut(p,field){return by.size>0&&shut.has(field)&&this.drives(p)},
    // Why there is no test drive now, or ''.
    may(p,now){
      if(by.has(p.uid))return 'Üks proov korraga'
      const t=rest.get(p.uid);return t>now?'Müüja kogub ennast veel. Proovi '+Math.ceil((t-now)/1000)+' sekundi pärast uuesti':''
    },
    start(p,o,site,now){
      const rule=trialOf(site.kind),t={id:'proov-'+(site.kind?'k':'')+p.id+'-'+now%1e6+'-'+serial++,conn:p.id,type:o.type,site:site.id,until:now+rule.ms,seen:now+rule.start-rule.out}
      by.set(p.uid,t);return t
    },
    end(uid,why,now){const t=by.get(uid);if(!t)return null;by.delete(uid);if(why==='wreck'||why==='crime')rest.set(uid,now+trialOf().rest);return t},
    // The ones that are over: [{uid, t, why}]. at(conn): that connection's player; car(id): the ride as the city has it.
    due(now,at,car){
      for(const [k,t] of rest)if(t<=now)rest.delete(k)
      const list=[]
      for(const [uid,t] of by){
        const p=at(t.conn),v=car(t.id);if(!p){list.push({uid,t,why:'gone'});continue}
        if(!v){list.push({uid,t,why:'left'});continue}
        const on=v.owner===p.id&&!!(p.ride||p.heli||p.boat);if(on)t.seen=now
        const why=over(t,{x:p.room==='city'?p.x:v.x,z:p.room==='city'?p.z:v.z,wear:Math.max(on?p.wear||0:0,v.wear||0,v.sank?3:0),stars:p.stars||0},now,now-t.seen)
        if(why)list.push({uid,t,why})
      }
      return list
    },
    // A page's change of the city's rides and crafts: why it is refused, or ''. Only its driver sits in it, nobody makes or removes one.
    guard(p,values,change){
      for(const [key,v] of Object.entries(change)){
        const id=key.slice(key.indexOf(':')+1);if(!isTrial(id))continue
        const was=values[key],t=[...by.values()].find(t=>t.id===id&&trialKey(id)===key)
        if(!was||!t||!v||typeof v!=='object'||v.type!==was.type||v.color!==was.color)return 'shape'
        if(v.owner!=null&&v.owner!==was.owner&&t.conn!==p.id)return 'driver'
      }
      return ''
    },
    home:why=>!!ends[why],
    get size(){return by.size}
  }
}
