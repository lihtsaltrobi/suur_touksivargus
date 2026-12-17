import {DatabaseSync} from 'node:sqlite'
import {canClaim,canStep,key} from '../public/build-rules.js'

// B926: self-built houses on the Rapla plots. Shares the graffiti database file. One row a plot:
// the owner's game name and the stage reached; a name holds one plot, a stage only goes up by one.
export function buildBoard(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec(`PRAGMA busy_timeout=1000;
    CREATE TABLE IF NOT EXISTS builds(plot TEXT PRIMARY KEY, owner TEXT, who TEXT UNIQUE, stage INTEGER, updated INTEGER)`)
  const rows=db.prepare('SELECT plot,owner,stage FROM builds ORDER BY plot')
  const insert=db.prepare('INSERT OR IGNORE INTO builds(plot,owner,who,stage,updated) VALUES (?,?,?,0,?)')
  const step=db.prepare('UPDATE builds SET stage=?,updated=? WHERE plot=? AND stage=?')
  const view=()=>({list:rows.all().map(r=>({...r}))})
  return {
    close:()=>db.close(),
    view,
    // Each returns an error string or null.
    claim(p,id,now){
      const e=canClaim(rows.all(),p,id)
      if(e)return e
      return insert.run(id,p.name,key(p.name),now).changes?null:'Plot taken'
    },
    step(p,id,stage,now){
      const e=canStep(rows.all(),p,id,stage)
      if(e)return e
      return step.run(stage,now,id,stage-1).changes?null:'One stage at a time'
    }
  }
}
