// B966: the minigames' shared leaderboards (public/scores-rules.js), kept in the graffiti database file. One row per
// game and identity holds that identity's best and the name it played under then; a tie goes to the earlier result.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {games,board,fair,beats,tidyName} from '../public/scores-rules.js'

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
  const top=game=>(games[game].low?up:down).all(game)
  function view(game,who){
    if(!Object.hasOwn(games,game))return {}
    const mine=who?one.get(game,who):null
    const rank=mine?(games[game].low?ahead:behind).get(game,mine.value,mine.value,mine.at).n+1:0
    return {game,top:top(game).map(r=>({name:r.name,value:r.value,...r.who===who&&{you:true}})),mine:mine?{value:mine.value,rank}:null}
  }
  return {
    view,
    // A result of who under name; record: it is this identity's new best; first: it now leads the game.
    put(game,who,name,value,now){
      if(!who||!fair(game,value))return {error:'Tulemust ei saa tabelisse panna'}
      const old=one.get(game,who),record=beats(game,value,old?.value)
      if(record){
        const was=top(game)[0]
        put.run(game,who,tidyName(name),value,now)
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
