// B2378: the crosses the players have set up on Ristimägi (public/hiiu-cross-rules.js), in the graffiti database file: one of each identity, a new one in place of
// the old. Nobody is told whose a cross is; only one's own is marked as such.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as R from '../public/hiiu-cross-rules.js'

const rest=4000 // ms between two of one player
export function crossHill(path=':memory:',{kept=R.KEPT}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'crosses',['CREATE TABLE IF NOT EXISTS crosses(who TEXT PRIMARY KEY, x REAL NOT NULL, z REAL NOT NULL, a REAL NOT NULL, wood INTEGER NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID'])
  const put=db.prepare('INSERT INTO crosses(who,x,z,a,wood,at) VALUES (?,?,?,?,?,?) ON CONFLICT(who) DO UPDATE SET x=excluded.x,z=excluded.z,a=excluded.a,wood=excluded.wood,at=excluded.at'),drop=db.prepare('DELETE FROM crosses WHERE who=?')
  // In the order they were set up, so that the oldest is the first.
  const all=new Map(db.prepare('SELECT who,x,z,a,wood,at FROM crosses ORDER BY at').all().map(r=>[r.who,r])),pack=r=>[r.x,r.z,r.a,r.wood]
  return {
    get size(){return all.size},
    view:uid=>({list:[...all].filter(([who])=>who!==uid).map(([,r])=>pack(r)),...all.has(uid)&&{mine:[...pack(all.get(uid)),all.get(uid).at]}}),
    // {at: where, a, wood}: {add: the cross, gone: those that gave way, mine} or {error}.
    set(p,o,now){
      const was=all.get(p.uid),[x,z]=Array.isArray(o.at)?o.at:[]
      if(was&&now-was.at<rest)return {error:'Oota hetk'}
      if(p.room!=='city'||p.ride||p.seat||p.swimming||!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(o.a)||!(Number.isInteger(o.wood)&&R.woods[o.wood]))return {error:'Siia ei saa risti panna'}
      if(Math.hypot(x-p.x,z-p.z)>R.REACH||!R.free(x,z,[...all.values()].filter(r=>r!==was).map(pack)))return {error:'Siia ei mahu, astu samm edasi'}
      const r={who:p.uid,x:Math.round(x*100)/100,z:Math.round(z*100)/100,a:Math.round((o.a%(2*Math.PI))*100)/100,wood:o.wood,at:now},gone=[]
      if(was){gone.push(pack(was));all.delete(p.uid)}
      while(all.size>=kept){const [who,q]=all.entries().next().value;all.delete(who);drop.run(who);gone.push(pack(q))}
      all.set(p.uid,r);put.run(r.who,r.x,r.z,r.a,r.wood,r.at)
      return {add:pack(r),gone,mine:[...pack(r),now]}
    },
    close:()=>db.close()
  }
}
