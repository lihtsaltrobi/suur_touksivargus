// B966: the minigames' shared leaderboards (public/scores-rules.js), kept in the graffiti database file. One row per
// game and identity holds that identity's best and the name it played under then; a tie goes to the earlier result.
// B2000: a new season of a game (scores-rules.js season) is written under a key of its own ('race-ovaal#2'). The rows of the one
// before are not moved, changed or deleted: so there is nothing to migrate, a restart cannot do it twice, and the older release
// that runs beside this one during a deploy, or after a rollback, goes on with its own rows.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {games,board,fair,beats,tidyName,keyOf,seasonOf} from '../public/scores-rules.js'

export function scoreBook(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'scores',[`
    CREATE TABLE IF NOT EXISTS scores(game TEXT NOT NULL, who TEXT NOT NULL, name TEXT NOT NULL, value REAL NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(game,who))`]) // B1621: step 1 is the schema from before the ledger
  const one=db.prepare('SELECT * FROM scores WHERE game=? AND who=?')
  const put=db.prepare('INSERT INTO scores(game,who,name,value,at) VALUES (?,?,?,?,?) ON CONFLICT(game,who) DO UPDATE SET name=excluded.name,value=excluded.value,at=excluded.at')
  const up=db.prepare(`SELECT game,who,name,value,at FROM scores WHERE game=? ORDER BY value ASC,at ASC LIMIT ${board.size}`)
  const down=db.prepare(`SELECT game,who,name,value,at FROM scores WHERE game=? ORDER BY value DESC,at ASC LIMIT ${board.size}`)
  const ahead=db.prepare('SELECT COUNT(*) AS n FROM scores WHERE game=? AND (value<? OR value=? AND at<?)')
  const behind=db.prepare('SELECT COUNT(*) AS n FROM scores WHERE game=? AND (value>? OR value=? AND at<?)')
  const top=(game,season)=>(games[game].low?up:down).all(keyOf(game,season))
  function table(game,who,season){
    const key=keyOf(game,season),mine=who?one.get(key,who):null
    const rank=mine?(games[game].low?ahead:behind).get(key,mine.value,mine.value,mine.at).n+1:0
    return {top:top(game,season).map(r=>({name:r.name,value:r.value,...r.who===who&&{you:true}})),mine:mine?{value:mine.value,rank}:null}
  }
  // This season's board, and in past the season's before it.
  function view(game,who){
    if(!Object.hasOwn(games,game))return {}
    const season=seasonOf(game)
    return {game,...table(game,who,season),...season>1&&{past:table(game,who,season-1)}}
  }
  const named=db.prepare('SELECT name FROM scores WHERE who=? ORDER BY at DESC LIMIT 1') // B2227: for one whose look is forgotten
  return {
    view,nameOf:who=>named.get(who)?.name||'',
    // A result of who under name; record: it is this identity's new best; first: it now leads the game.
    put(game,who,name,value,now){
      if(!who||!fair(game,value))return {error:'Tulemust ei saa tabelisse panna'}
      const key=keyOf(game),old=one.get(key,who),record=beats(game,value,old?.value)
      if(record){
        const was=top(game)[0]
        put.run(key,who,tidyName(name),value,now)
        const lead=top(game)[0]
        return {...view(game,who),record,first:lead.who===who&&(was?.who!==who||was.value!==value)}
      }
      return {...view(game,who),record:false,first:false}
    },
    // The leader of every game that has one: {game:{name,value}}.
    firsts(){const o={};for(const g of Object.keys(games)){const r=top(g)[0];if(r)o[g]={name:r.name,value:r.value}}return o},
    close:()=>db.close()
  }
}
