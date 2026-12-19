// B1621: numbered schema steps for the server's SQLite stores. Most stores share one file (GRAFFITI_DB), so each
// store keeps its own count in the file's schema_steps table instead of one PRAGMA user_version that every module
// would have to agree on. user_version only marks that the file uses this ledger (LEDGER).
//
//   migrate(db,'events',[
//     `CREATE TABLE IF NOT EXISTS events(...)`,          // step 1: the schema as it was before B1621
//     db=>{if(!hasColumn(db,'events','owner'))db.exec('ALTER TABLE events ADD COLUMN owner TEXT')}, // step 2
//   ])
//
// Rules (docs/contributing.md): a step is never edited or removed once released, a change is a new step at the end.
// Step 1 of every store is its old CREATE TABLE IF NOT EXISTS, so the first run on a production file from before
// the ledger finds the tables there, keeps every row and only records step 1. Each step runs in its own
// BEGIN IMMEDIATE transaction with its ledger row: a failing step leaves the file as it was and throws, so the
// server does not start on a half-changed schema. A deploy starts the new task before the old one stops, and a
// rollback runs older code on a newer file, so steps add (tables, columns, indexes) and never take away what the
// previous release still reads.
import {log} from './log.mjs'

export const LEDGER=1
const name=/^[a-z][a-z0-9_-]{0,39}$/

export function migrate(db,store,steps){
  if(!name.test(store))throw Error('migrate: bad store name '+store)
  if(!Array.isArray(steps)||!steps.every(s=>typeof s==='string'||typeof s==='function'))throw Error('migrate: steps must be SQL text or functions')
  db.exec('CREATE TABLE IF NOT EXISTS schema_steps(store TEXT PRIMARY KEY, step INTEGER NOT NULL, at INTEGER)')
  const read=db.prepare('SELECT step FROM schema_steps WHERE store=?')
  const write=db.prepare('INSERT INTO schema_steps(store,step,at) VALUES (?,?,?) ON CONFLICT(store) DO UPDATE SET step=excluded.step,at=excluded.at')
  const done=()=>read.get(store)?.step||0
  const from=done()
  // A newer release ran here (a rollback): its extra steps only added, so this code can still run on the file.
  if(from>steps.length)log('warn','schema-ahead',{store,step:from,known:steps.length})
  let at=from
  while(at<steps.length){
    db.exec('BEGIN IMMEDIATE')
    try{
      at=done() // another server process on the same file may have moved on while this one waited for the lock
      if(at<steps.length){
        const step=steps[at]
        if(typeof step==='function')step(db)
        else db.exec(step)
        write.run(store,++at,Date.now())
      }
      db.exec('COMMIT')
    }catch(e){
      try{db.exec('ROLLBACK')}catch{}
      throw Object.assign(Error(`migrate ${store} step ${at+1}: ${e?.message||e}`),{cause:e})
    }
  }
  const mark=db.prepare('PRAGMA user_version').get().user_version
  if(mark<LEDGER)db.exec('PRAGMA user_version='+LEDGER)
  else if(mark>LEDGER)log('warn','schema-ledger-ahead',{store,user_version:mark,known:LEDGER})
  // Only a real file says so (stderr, so a test's first stdout line stays the server's listen line).
  if(at>from&&onDisk(db))log('notice','schema-step',{store,from,to:at})
  return at
}

// Whether a table already has a column: for a step that adds one to a file an older hand-written check changed.
export function hasColumn(db,table,column){
  if(!/^\w+$/.test(table))throw Error('hasColumn: bad table name')
  return db.prepare(`PRAGMA table_info(${table})`).all().some(c=>c.name===column)
}

function onDisk(db){
  try{return db.prepare('PRAGMA database_list').all().some(d=>d.name==='main'&&d.file)}catch{return false}
}
