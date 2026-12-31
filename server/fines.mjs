// B1695: the speeding fines on the server. A page says what its radar car or a speed camera measured ({fine:{seq, kind,
// kmh, limit, cam}}, public/fines.js); the sum is worked out here by the shared steps (public/speed-checks-rules.js judge)
// and goes from the purse of the connection's own identity (server/money.mjs fine: all there is when that is less; logged
// in money_log as 'speeding' or 'speed-camera'). So a page can only ever fine itself, and gets nothing from it. How fast it went is the
// page's word; what is checked:
//   both    in the city, not in peaceful mode, a real excess, a new seq
//   camera  a camera of the list within CAMERA.near m of where the server has the player; one picture in CAMERA.pause s,
//           and the same camera again only after CAMERA.again s
//   stop    one in STOP_GAP s
// The times are kept by identity, so a reload or a second tab does not pay twice for one picture.
import {judge,CAMERA} from '../public/speed-checks-rules.js'
import {list} from './cameras.mjs'
import {fineBy} from '../public/fame-effects.js' // B2119

export const STOP_GAP=20,reasons={stop:'speeding',camera:'speed-camera'}
export function fineKeeper({money,cams=list}){
  const recs=new WeakMap(),times=new Map()
  const counts={stop:0,camera:0,euros:0,refused:{}}
  let swept=0
  const no=(ack,why)=>{counts.refused[why]=(counts.refused[why]||0)+1;return {reply:{ack,ok:false,why}}}
  const me={
    fame:null, // B2119: server.mjs sets the reputation store
    counts,
    // {reply, state} (state: the purse after, for every tab), or null for nothing to answer. now in ms.
    ask(p,o,now){
      if(!o||typeof o!=='object'||!Number.isSafeInteger(o.seq)||o.seq<1||!p.uid)return null
      const r=recs.get(p)||{seq:0,reply:null};recs.set(p,r)
      if(o.seq===r.seq&&r.reply)return {reply:r.reply} // a resend: the same answer, nothing taken twice
      if(o.seq<=r.seq)return null
      r.seq=o.seq
      const out=take(p,o,now);r.reply=out.reply
      return out
    }
  }
  return me
  function take(p,o,now){
    const ack=o.seq,why=Object.hasOwn(reasons,o.kind)?reasons[o.kind]:null,j=judge(o.kmh,o.limit)
    if(!why||!j)return no(ack,'bad')
    if(p.room!=='city')return no(ack,'room')
    if(p.chill)return no(ack,'calm')
    if(now-swept>600000){swept=now;for(const [k,t] of times)if(now-t.at>600000)times.delete(k)}
    let t=times.get(p.uid)
    if(!t)times.set(p.uid,t={at:now,stop:-Infinity,camera:-Infinity,cams:new Map()})
    if(o.kind==='stop'){
      if(now-t.stop<STOP_GAP*1000)return no(ack,'pace')
      t.stop=now
    }else{
      const c=Number.isSafeInteger(o.cam)?cams[o.cam]:null
      if(!c||!(Math.hypot(c[0]-p.x,c[1]-p.z)<=CAMERA.near))return no(ack,'place')
      if(now-t.camera<CAMERA.pause*1000||now-(t.cams.get(o.cam)??-Infinity)<CAMERA.again*1000)return no(ack,'pace')
      t.camera=now;t.cams.set(o.cam,now)
    }
    t.at=now
    // B2119: one the police think well of gets a word instead, one they know too well pays more.
    if(o.kind==='stop'&&me.fame?.warns(p,now))return {reply:{ack,ok:true,kind:o.kind,took:0,warned:true,...j}}
    const f=money.fine(p.uid,Math.round(j.fine*(me.fame?fineBy(me.fame.near(p,now)):1)),now,why)
    if(!f)return no(ack,'purse')
    counts[o.kind]++;counts.euros+=f.took
    return {reply:{ack,ok:true,kind:o.kind,took:f.took,...j},state:f.state}
  }
}
