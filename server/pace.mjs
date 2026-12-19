// B1385: the last few hundred smoothness reports (public/pace-rules.js), kept over restarts because every new
// version restarts the server. build tells which version of the game a report is about.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {kept} from '../public/pace-rules.js'

export function paceBook(path=':memory:',build='local'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'pace',['CREATE TABLE IF NOT EXISTS paces(n INTEGER PRIMARY KEY AUTOINCREMENT, report TEXT)']) // B1621: step 1 is the schema from before the ledger
  const add=db.prepare('INSERT INTO paces(report) VALUES (?)'),trim=db.prepare('DELETE FROM paces WHERE n<=?'),all=db.prepare('SELECT report FROM paces ORDER BY n')
  return {
    add(report,visit,now){
      const {lastInsertRowid:n}=add.run(JSON.stringify({at:new Date(now).toISOString().slice(0,19)+'Z',build,visit,...report}))
      trim.run(Number(n)-kept)
    },
    list:()=>all.all().map(r=>JSON.parse(r.report)),
    close:()=>db.close()
  }
}
