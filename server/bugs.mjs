// B1455: the last bug reports (public/bugs-rules.js), kept over restarts like the smoothness reports
// (server/pace.mjs). build is the server's version; a report names the version of the page it came from.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {kept} from '../public/bugs-rules.js'

export function bugBook(path=':memory:',build='local'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=1000')
  migrate(db,'bugs',['CREATE TABLE IF NOT EXISTS bugs(n INTEGER PRIMARY KEY AUTOINCREMENT, report TEXT)']) // B1621: step 1 is the schema from before the ledger
  const add=db.prepare('INSERT INTO bugs(report) VALUES (?)'),trim=db.prepare('DELETE FROM bugs WHERE n<=?'),all=db.prepare('SELECT n,report FROM bugs ORDER BY n DESC')
  return {
    add(report,visit,now){
      const {lastInsertRowid:n}=add.run(JSON.stringify({at:new Date(now).toISOString().slice(0,19)+'Z',server:build,visit,...report}))
      trim.run(Number(n)-kept)
      return Number(n)
    },
    // Newest first, each with its number.
    list:()=>all.all().map(r=>({n:Number(r.n),...JSON.parse(r.report)})),
    close:()=>db.close()
  }
}
