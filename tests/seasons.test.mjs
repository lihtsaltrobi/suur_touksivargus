// B2000: cars hold less in bends, so the race's lap records begin a new season; the old ones stay to be read and are never
// written again. The rows of the release before are made here by its own statements (server/scores.mjs before B2000).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {games,keyOf,seasonOf} from '../public/scores-rules.js'
import {scoreBook} from '../server/scores.mjs'
import {scoresField} from '../server/msg/scores.mjs'
import {migrate} from '../server/migrate.mjs'
import {tracks,rivals,pace} from '../public/plugins/race/laps.js'

const races=['race-ovaal','race-sadam','race-kopli']
const tmp=t=>{const dir=mkdtempSync(join(tmpdir(),'seasons-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return join(dir,'game.sqlite')}
const put='INSERT INTO scores(game,who,name,value,at) VALUES (?,?,?,?,?) ON CONFLICT(game,who) DO UPDATE SET name=excluded.name,value=excluded.value,at=excluded.at'
function before(path){
  const db=new DatabaseSync(path)
  migrate(db,'scores',['CREATE TABLE IF NOT EXISTS scores(game TEXT NOT NULL, who TEXT NOT NULL, name TEXT NOT NULL, value REAL NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(game,who))'])
  const add=db.prepare(put)
  for(const [g,...r] of [['race-ovaal','u1','Mari',14600,10],['race-ovaal','u2','Jaan',15200,11],['race-kopli','u2','Jaan',30100,12],['run-park','u1','Mari',61000,13],['skate','u1','Mari',640,14]])add.run(g,...r)
  db.close()
}
const rows=path=>{const db=new DatabaseSync(path);try{return db.prepare('SELECT * FROM scores ORDER BY game,who').all().map(r=>({...r}))}finally{db.close()}}

test('B2000 only the three race tracks have a second season; a game without one keeps its plain name',()=>{
  assert.deepEqual(Object.keys(games).filter(g=>games[g].season),races)
  for(const g of Object.keys(games)){assert.equal(seasonOf(g),races.includes(g)?2:1);assert.equal(keyOf(g),races.includes(g)?g+'#2':g);assert.equal(keyOf(g,1),g);assert.equal(keyOf(g,0),'')}
  assert.ok(!Object.keys(games).some(g=>g.includes('#')))
})

test('B2000 a database of the release before: old laps become last season, untouched, also after restarts; other games go on',t=>{
  const path=tmp(t);before(path)
  const was=rows(path)
  let b=scoreBook(path)
  let v=b.view('race-ovaal','u2')
  assert.deepEqual([v.top,v.mine],[[],null],'the new season starts empty')
  assert.deepEqual(v.past,{top:[{name:'Mari',value:14600},{name:'Jaan',value:15200,you:true}],mine:{value:15200,rank:2}})
  assert.deepEqual(b.firsts(),{'run-park':{name:'Mari',value:61000},skate:{name:'Mari',value:640}},'the door shows no old lap')
  assert.equal(b.view('skate','u1').past,undefined);assert.equal(b.view('skate','u1').mine.value,640)
  // A slower lap than the old one is a record of the new season, and leads it.
  const r=b.put('race-ovaal','u2','Jaan',16100,100)
  assert.deepEqual([r.record,r.first,r.mine,r.past.mine.value],[true,true,{value:16100,rank:1},15200])
  assert.equal(b.put('race-ovaal','u2','Jaan',16500,101).record,false)
  b.close()
  for(let i=0;i<3;i++){b=scoreBook(path);v=b.view('race-ovaal','u2');assert.equal(v.mine.value,16100);assert.equal(v.past.mine.value,15200);b.close()}
  const now=rows(path)
  assert.deepEqual(now.filter(r=>!r.game.includes('#')),was,'every old row as it was')
  assert.equal(now.length,was.length+1)
})

test('B2000 the older release beside this one or after a rollback keeps its own rows and leaves the new ones alone',t=>{
  const path=tmp(t);before(path)
  const b=scoreBook(path);b.put('race-kopli','u1','Mari',41000,100)
  const old=new DatabaseSync(path);old.exec('PRAGMA busy_timeout=2000');old.prepare(put).run('race-kopli','u1','Mari',33000,101)
  assert.deepEqual(old.prepare("SELECT who FROM scores WHERE game='race-kopli' ORDER BY value").all().map(r=>r.who),['u2','u1']);old.close()
  const v=b.view('race-kopli','u1');b.close()
  assert.equal(v.mine.value,41000);assert.deepEqual(v.past.mine,{value:33000,rank:2})
})

test('B2000 a page from before the new season cannot put its lap into either season',()=>{
  const sent=[],w={scores:scoreBook(),send:(s,o)=>sent.push(o),all(){}},p={uid:'u1',name:'Mari'}
  const say=put=>{scoresField.scores({scores:{put}},{s:1,p,now:5000,c:{},w});return sent.pop().scores}
  assert.match(say({game:'race-ovaal',value:14000}).error,/uus hooaeg/);assert.match(say({game:'race-ovaal',value:14000,season:1}).error,/uus hooaeg/)
  assert.deepEqual([w.scores.view('race-ovaal','u1').mine,w.scores.view('race-ovaal','u1').past.mine],[null,null])
  assert.equal(say({game:'race-ovaal',value:16000,season:2}).mine.value,16000)
  assert.equal(say({game:'skate',value:100}).mine.value,100,'games without a season as before')
})

test('B2000 the page says which season it plays, keeps its own old lap and shows the season before',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.ok(src('scores.js').includes('season:games[game].season'));assert.ok(src('scores.js').includes("heading('Eelmine hooaeg')"))
  const race=src('plugins/race/index.js')
  assert.ok(race.includes("oldKey=t=>'race:best:'+t.id+':'+car"));assert.ok(!/store\.set\(oldKey/.test(race))
})

test('B2000 the best made-up rival is about as fast as an ordinary car driven well, on every track',()=>{
  // The Car's best race by dev/handling-bench.mjs's driver: 58.1, 62.6 and 85.9 s (55.3, 58.7 and 76.7 when it held more).
  const car={ovaal:58.1,sadam:62.6,kopli:85.9}
  for(const t of tracks){const s=pace(t,rivals[0].skill,-8).finish;assert.ok(s>car[t.id]-.8&&s<car[t.id]+1.6,t.id+' '+s.toFixed(1))}
})
