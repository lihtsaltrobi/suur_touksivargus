import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {canClaim,canStep,key} from '../public/build-rules.js'
import {whoOf,byOf,legacy} from './identity.mjs'

// B926: self-built houses on the Rapla plots. Shares the graffiti database file. One row a plot:
// the owner's game name (for show), its identity (who, B1368) and the stage reached; an identity
// holds one plot, only it builds there, and a stage only goes up by one.
export function buildBoard(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'build',[`
    CREATE TABLE IF NOT EXISTS builds(plot TEXT PRIMARY KEY, owner TEXT, who TEXT UNIQUE, stage INTEGER, updated INTEGER)`]) // B1621: step 1 is the schema from before the ledger
  const rows=db.prepare('SELECT plot,owner,who,stage FROM builds ORDER BY plot')
  const adopt=db.prepare(`UPDATE OR IGNORE builds SET who=? WHERE who=? AND ${legacy}`) // a plot from before B1368
  const insert=db.prepare('INSERT OR IGNORE INTO builds(plot,owner,who,stage,updated) VALUES (?,?,?,0,?)')
  const step=db.prepare('UPDATE builds SET stage=?,updated=? WHERE plot=? AND stage=?')
  // by is the owner's public id, so a client knows its own plot whatever name it shows now.
  const view=()=>({list:rows.all().map(({who,...r})=>({...r,by:byOf(who)}))})
  // Adopts this name's plot from before B1368 and returns the identity's key.
  const own=p=>{const w=whoOf(p);if(w&&p.name)adopt.run(w,key(p.name));return w}
  return {
    close:()=>db.close(),
    view,
    // Each returns an error string or null.
    claim(p,id,now){
      const w=own(p)
      if(!w&&p.name)return 'Not signed in'
      const e=canClaim(rows.all(),{...p,who:w},id)
      if(e)return e
      return insert.run(id,p.name,w,now).changes?null:'Plot taken'
    },
    step(p,id,stage,now){
      const w=own(p)
      if(!w)return 'Not signed in'
      const e=canStep(rows.all(),{...p,who:w},id,stage)
      if(e)return e
      return step.run(stage,now,id,stage-1).changes?null:'One stage at a time'
    }
  }
}
