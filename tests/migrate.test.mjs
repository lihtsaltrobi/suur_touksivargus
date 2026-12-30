// B1621: numbered schema steps per store (server/migrate.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {migrate,hasColumn,LEDGER} from '../server/migrate.mjs'
import {eventBoard} from '../server/events.mjs'
import {graffiti} from '../server/graffiti.mjs'
import {moneyStore} from '../server/money.mjs'

const steps=[
  'CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY, text TEXT)',
  db=>{if(!hasColumn(db,'notes','at'))db.exec('ALTER TABLE notes ADD COLUMN at INTEGER')}
]
const stepOf=(db,store)=>db.prepare('SELECT step FROM schema_steps WHERE store=?').get(store)?.step
const version=db=>db.prepare('PRAGMA user_version').get().user_version
const tmp=t=>{const dir=mkdtempSync(join(tmpdir(),'migrate-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return join(dir,'game.sqlite')}

test('a fresh file runs every step once and marks the ledger', ()=>{
  const db=new DatabaseSync(':memory:')
  assert.equal(migrate(db,'notes',steps),2)
  assert.equal(stepOf(db,'notes'),2)
  assert.equal(version(db),LEDGER)
  assert.ok(hasColumn(db,'notes','at'))
  // Again: nothing to do, nothing changes.
  db.prepare('INSERT INTO notes(text,at) VALUES (?,?)').run('a',1)
  assert.equal(migrate(db,'notes',steps),2)
  assert.equal(db.prepare('SELECT count(*) AS n FROM notes').get().n,1)
})

test('a file from before the ledger keeps its tables and rows; step 1 is only recorded', ()=>{
  const db=new DatabaseSync(':memory:')
  db.exec('CREATE TABLE notes(id INTEGER PRIMARY KEY, text TEXT);INSERT INTO notes(text) VALUES (\'old\'),(\'older\')')
  assert.equal(version(db),0)
  migrate(db,'notes',steps)
  assert.deepEqual(db.prepare('SELECT text,at FROM notes ORDER BY id').all().map(r=>({...r})),[{text:'old',at:null},{text:'older',at:null}])
  assert.equal(stepOf(db,'notes'),2)
  // A column an older hand-written check already added: step 2 sees it and goes on.
  const done=new DatabaseSync(':memory:')
  done.exec('CREATE TABLE notes(id INTEGER PRIMARY KEY, text TEXT, at INTEGER);INSERT INTO notes VALUES (7,\'kept\',5)')
  migrate(done,'notes',steps)
  assert.deepEqual({...done.prepare('SELECT * FROM notes').get()},{id:7,text:'kept',at:5})
})

test('stores sharing a file count their steps apart', ()=>{
  const db=new DatabaseSync(':memory:')
  migrate(db,'notes',steps)
  migrate(db,'other',['CREATE TABLE IF NOT EXISTS other(k TEXT)'])
  assert.equal(stepOf(db,'notes'),2)
  assert.equal(stepOf(db,'other'),1)
  // A new step later runs only that step.
  let ran=0
  migrate(db,'notes',[...steps,()=>{ran++}])
  migrate(db,'notes',[...steps,()=>{ran++}])
  assert.equal(ran,1)
  assert.equal(stepOf(db,'notes'),3)
})

test('a failing step rolls back with its ledger row and stops', ()=>{
  const db=new DatabaseSync(':memory:')
  migrate(db,'notes',steps.slice(0,1))
  db.exec("INSERT INTO notes(text) VALUES ('keep')")
  const broken=[...steps,db=>{db.exec('CREATE TABLE half(x)');db.exec("INSERT INTO notes(text) VALUES ('half')");throw Error('boom')},'CREATE TABLE never(x)']
  assert.throws(()=>migrate(db,'notes',broken),/migrate notes step 3: boom/)
  assert.equal(stepOf(db,'notes'),2) // step 2 went through in its own transaction
  assert.ok(hasColumn(db,'notes','at'))
  assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name IN ('half','never')").get().n,0)
  assert.deepEqual(db.prepare('SELECT text FROM notes').all().map(r=>r.text),['keep'])
  assert.equal(db.isTransaction,false)
  // Bad SQL as text fails the same way.
  assert.throws(()=>migrate(db,'notes',[...steps,'CREATE TABLE oops(']),/migrate notes step 3/)
  assert.equal(stepOf(db,'notes'),2)
})

test('code older than the file (a rollback) keeps running; bad input is refused', ()=>{
  const db=new DatabaseSync(':memory:')
  migrate(db,'notes',steps)
  assert.equal(migrate(db,'notes',steps.slice(0,1)),2)
  assert.throws(()=>migrate(db,'Bad name',steps),/bad store name/)
  assert.throws(()=>migrate(db,'notes',[1]),/steps/)
})

test('real stores on a production-like file: rows survive the first run, a second process finds nothing to do', t=>{
  const path=tmp(t)
  // The file as an older release left it: graffiti and events tables (events without owner) and a row in each.
  const old=new DatabaseSync(path)
  old.exec(`CREATE TABLE tags(id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT, color INTEGER, x REAL, y REAL, z REAL, a REAL, expires INTEGER);
    INSERT INTO tags(text,color,x,y,z,a,expires) VALUES ('tere',1,0,1,0,0,${Date.now()+1e9});
    CREATE TABLE events(id INTEGER PRIMARY KEY AUTOINCREMENT, host TEXT, type TEXT, title TEXT, text TEXT, place TEXT, "where" TEXT,
      x REAL, z REAL, at INTEGER, len INTEGER, clock TEXT, cityAt TEXT, cancelled INTEGER DEFAULT 0, made INTEGER);
    CREATE TABLE event_rsvps(event INTEGER, who TEXT, name TEXT, PRIMARY KEY(event,who));
    INSERT INTO events(host,title,at) VALUES ('Mari','Pidu',1)`)
  old.close()
  const tags=graffiti(path),board=eventBoard(path),money=moneyStore(path)
  tags.close();board.close();money.close()
  const db=new DatabaseSync(path)
  assert.equal(db.prepare('SELECT text FROM tags').get().text,'tere')
  assert.deepEqual({...db.prepare('SELECT host,title,owner FROM events').get()},{host:'Mari',title:'Pidu',owner:null})
  assert.deepEqual(Object.fromEntries(db.prepare('SELECT store,step FROM schema_steps').all().map(r=>[r.store,r.step])),{graffiti:1,events:2,money:4,economy:1}) // B1631: money step 2, chips_held; B2011: step 3, money_once; B2247: step 4, money_notice; B2252: the purse's books
  assert.equal(version(db),LEDGER)
  // The next start of the same release (or the other task of a deploy) changes nothing.
  const at=db.prepare("SELECT at FROM schema_steps WHERE store='events'").get().at
  eventBoard(path).close()
  assert.equal(db.prepare("SELECT at FROM schema_steps WHERE store='events'").get().at,at)
  db.close()
})
