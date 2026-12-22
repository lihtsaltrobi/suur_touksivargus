// B1727: the shared climate the weather stations set (public/weather-station-rules.js): the season the whole game shows
// and a chosen weather with its end, and when each may change again. One row in the graffiti database, so a restart
// keeps them; without a row it is the season of season.js (chosen) and the shared weather cycle.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {fresh,wish,refuse,apply,stations,serverReach} from '../public/weather-station-rules.js'
import {seasons,chosen,season as byDate} from '../public/season.js'

export function climateStore(path=':memory:',{start=seasons[chosen]?chosen:byDate()}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'climate',[`CREATE TABLE IF NOT EXISTS climate(id INTEGER PRIMARY KEY CHECK(id=1), state TEXT NOT NULL, at INTEGER)`])
  const get=db.prepare('SELECT state FROM climate WHERE id=1'),put=db.prepare('INSERT INTO climate(id,state,at) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state,at=excluded.at')
  let state=fresh(start)
  try{
    const o=JSON.parse(get.get()?.state||'null')
    if(o&&seasons[o.season])state={...fresh(o.season),weather:o.weather&&typeof o.weather.kind==='string'?o.weather:null,next:{...state.next,...o.next}}
  }catch{}
  return {
    view:now=>({...state,weather:state.weather&&state.weather.until>now?state.weather:null}),
    // A player's wish at a station: p the server's own copy of the player. Returns {wish} to charge for and then
    // done(), or {error}.
    check(o,p,now){
      const w=wish(o)
      if(!w)return {error:'Seda ei saa'}
      const s=stations[w.at]
      if(p.room!=='city'||Math.hypot(s.x-p.x,s.z-p.z)>serverReach)return {error:'Mine ilmajaama juurde'}
      const why=refuse(state,w,now)
      return why?{error:why}:{wish:w}
    },
    done(w,now){
      state=apply(state,w,now)
      try{put.run(JSON.stringify(state),now)}catch(e){console.error('climate',e.message)}
      return this.view(now)
    },
    close:()=>db.close()
  }
}
