// B2417: Kivivise at the end of Sääretirp (public/hiiu-throw-rules.js). Who takes a stone is followed here by the server's own copy of them: the run-up, the place and the
// heading at the moment of letting go are its own, and the page says only when it pressed, which counts within SLACK of when that was heard. The best of each thrower of
// the day is kept in the graffiti database file; the best of all time is in the shared leaderboards (scores).
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as R from '../public/hiiu-throw-rules.js'
import {wayAt} from '../public/wind-rules.js'
import {dayOf} from './economy.mjs'

const SLACK=120,KEEP=864e5*40,far=420
const num=Number.isFinite
export function throwBook(path=':memory:',{wind=()=>.4}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'kivivise',['CREATE TABLE IF NOT EXISTS kivivise(day TEXT NOT NULL, who TEXT NOT NULL, name TEXT NOT NULL, m REAL NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(day,who)) WITHOUT ROWID'])
  db.prepare('DELETE FROM kivivise WHERE at<?').run(Date.now()-KEEP)
  const top=db.prepare('SELECT who,name,m,kind,at FROM kivivise WHERE day=? ORDER BY m DESC,at LIMIT 5'),one=db.prepare('SELECT m FROM kivivise WHERE day=? AND who=?')
  const put=db.prepare('INSERT INTO kivivise(day,who,name,m,kind,at) VALUES (?,?,?,?,?,?) ON CONFLICT(day,who) DO UPDATE SET name=excluded.name,m=excluded.m,kind=excluded.kind,at=excluded.at')
  const held=new Map(),way={x:0,z:0};let day='',best=[],serial=Math.floor(Math.random()*1e6)
  function today(now){const d=dayOf(now);if(d!==day){day=d;best=top.all(d)}return best}
  const pack=r=>({name:r.name,m:r.m,kind:r.kind,at:r.at})
  const ok=p=>p.room==='city'&&!p.ride&&!p.seat&&!p.swimming&&R.onField(p.x,p.z)
  const sample=(h,p,now)=>{h.trail.push([now,p.x,p.z]);while(h.trail.length>2&&h.trail[1][0]<now-520)h.trail.shift()}
  return {
    view:now=>({best:today(now).map(pack)}),
    get busy(){return held.size},
    // Ten times a second while somebody holds a stone.
    tick(now){for(const [id,h] of held){if(!ok(h.p)||now-h.at>120e3)held.delete(id);else sample(h,h.p,now)}},
    take(p,kind,now){
      if(!ok(p)||!R.stoneOf(kind)||R.heapBy(p.x,p.z)?.id!==kind&&!R.stones.some(s=>s.id===kind&&Math.hypot(s.x-p.x,s.z-p.z)<R.reach+1.5))return {error:'Mine kivihunniku juurde'}
      held.set(p.id,{p,kind,at:now,wound:0,trail:[[now,p.x,p.z]]});return {held:kind}
    },
    drop(p){held.delete(p.id)},
    wind(p,now){const h=held.get(p.id);if(!h||!ok(p))return {error:'Kivi jäi maha'};h.wound=now;return {wound:true,kind:h.kind}},
    // t: ms from the page's own first press to its second. Returns {error} or the throw, the same for all who see it.
    go(p,t,now){
      const h=held.get(p.id);if(!h||!h.wound)return {error:'Kivi jäi maha'}
      held.delete(p.id);if(!ok(p))return {error:'Siit ei saa visata'}
      sample(h,p,now)
      const real=now-h.wound,ms=num(t)?Math.max(real-SLACK,Math.min(real+SLACK,t)):real,[a,x,z]=h.trail[0],dt=(now-a)/1000
      const gone=Math.hypot(p.x-x,p.z-z),run=dt>.15&&gone<14?Math.max(0,Math.min(R.RUN,(p.z-z)/dt)):0
      wayAt(now/1000,way);const blow=Math.max(0,Math.min(2,wind(now)))
      const o={kind:h.kind,run:Math.round(run*100)/100,deg:Math.round(R.angleAt(ms)*10)/10,wind:Math.round(blow*100)/100,tail:Math.round(way.z*100)/100}
      const back=R.line.z-p.z,off=(p.a||0)-R.south,j=R.judge({...o,back,off})
      const r={i:serial++,who:p.id,name:String(p.name||'Mängija').slice(0,24),x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100,a:Math.round((p.a||0)*1000)/1000,...o,...j.fail?{fail:j.fail}:{m:j.m},hops:j.f.hops}
      if(j.m&&p.uid){
        const list=today(now),was=one.get(day,p.uid)?.m||0;r.before=list[0]?.m||0
        if(j.m>was){put.run(day,p.uid,r.name,j.m,h.kind,now);best=top.all(day);r.own=true;if(best[0].who===p.uid&&j.m>r.before)r.record=true}
      }
      return r
    },
    gone(p){held.delete(p.id)},far,
    close:()=>db.close()
  }
}
