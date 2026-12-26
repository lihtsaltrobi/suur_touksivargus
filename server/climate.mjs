// B1727: the shared climate the weather stations set (public/weather-station-rules.js): the season the whole game shows
// and a chosen weather, each with its end, and when each may change again. One row in the graffiti database, so a restart
// keeps them; without a row, or when they are over, it is the season of the game's date (B2025, public/calendar-rules.js)
// and the shared weather cycle.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {fresh,wish,refuse,apply,current,stations,serverReach} from '../public/weather-station-rules.js'
import {seasons} from '../public/season.js'
import {seasonAt} from '../public/calendar-rules.js'

export function climateStore(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'climate',[`CREATE TABLE IF NOT EXISTS climate(id INTEGER PRIMARY KEY CHECK(id=1), state TEXT NOT NULL, at INTEGER)`])
  const get=db.prepare('SELECT state FROM climate WHERE id=1'),put=db.prepare('INSERT INTO climate(id,state,at) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state,at=excluded.at')
  let state=fresh(seasonAt(Date.now()))
  try{
    const o=JSON.parse(get.get()?.state||'null')
    if(o&&seasons[o.season])state={...fresh(o.season),chosen:seasons[o.chosen?.season]&&Number.isFinite(o.chosen.until)?o.chosen:null,weather:o.weather&&typeof o.weather.kind==='string'?o.weather:null,next:{...state.next,...o.next}}
  }catch{}
  const view=now=>current(state,now)
  return {
    view,
    // A player's wish at a station: p the server's own copy of the player. Returns {wish} to charge for and then
    // done(), or {error}.
    check(o,p,now){
      const w=wish(o)
      if(!w)return {error:'Seda ei saa'}
      const s=stations[w.at]
      if(p.room!=='city'||Math.hypot(s.x-p.x,s.z-p.z)>serverReach)return {error:'Mine ilmajaama juurde'}
      const why=refuse(view(now),w,now)
      return why?{error:why}:{wish:w}
    },
    done(w,now){
      state=apply(view(now),w,now)
      try{put.run(JSON.stringify(state),now)}catch(e){console.error('climate',e.message)}
      return view(now)
    },
    close:()=>db.close()
  }
}
