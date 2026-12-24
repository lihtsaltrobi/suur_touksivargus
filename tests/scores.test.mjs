// B966: the minigames' shared leaderboards: bounds, best per identity, ranks, leaders, and one line in each game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {games,fair,beats,shown,ofPlugin,tidyName,board} from '../public/scores-rules.js'
import {scoreBook} from '../server/scores.mjs'
import {scoresField} from '../server/msg/scores.mjs'

test('B966 results stand only for known games within bounds; times are better smaller, points bigger',()=>{
  assert.ok(fair('tehvandi',128.5));assert.ok(!fair('tehvandi',9999));assert.ok(!fair('nope',5));assert.ok(!fair('kala',NaN))
  assert.ok(!fair('toString',1),'no inherited names');assert.ok(!fair('race-ovaal',100),'a lap under 3 s is no lap')
  assert.ok(beats('tunnel',30,31));assert.ok(!beats('tunnel',31,30));assert.ok(beats('skate',500,400));assert.ok(beats('skate',1,undefined))
  assert.equal(shown('race-ovaal',83456),'1:23,5');assert.equal(shown('tunnel',12.34),'12,3 s');assert.equal(shown('kala',4.2),'4,20 kg');assert.equal(shown('tehvandi',128.4),'128 p')
  assert.deepEqual(ofPlugin('race'),['race-ovaal','race-sadam','race-kopli']);assert.deepEqual(ofPlugin('gym'),['gym-squat','gym-bench','gym-curl','gym-run']);assert.deepEqual(ofPlugin('bar'),[])
  assert.equal(shown('gym-squat',90.087),'90 kg · 87 %');assert.equal(shown('gym-run',12.1),'12 km/h · 100 %');assert.ok(beats('gym-squat',90.087,90.06)&&beats('gym-squat',100.05,90.1),'the weight first, then how clean')
  assert.equal(tidyName('  Mari   Maasikas '),'Mari Maasikas');assert.equal(tidyName(''),'Mängija');assert.equal(tidyName('x'.repeat(40)).length,board.name)
})

test('B966 the board keeps each identity\'s best; the same name of two identities is two rows; ties go to the earlier',()=>{
  const b=scoreBook()
  assert.equal(b.put('tehvandi','u1','Mari',100,1).record,true)
  assert.equal(b.put('tehvandi','u1','Mari',90,2).record,false,'a worse jump changes nothing')
  assert.equal(b.view('tehvandi','u1').mine.value,100)
  b.put('tehvandi','u2','Mari',120,3);b.put('tehvandi','u3','Jaan',100,4)
  const v=b.view('tehvandi','u1')
  assert.deepEqual(v.top.map(r=>[r.name,r.value]),[['Mari',120],['Mari',100],['Jaan',100]]);assert.ok(v.top[1].you&&!v.top[0].you)
  assert.equal(v.mine.rank,2);assert.equal(b.view('tehvandi','u3').mine.rank,3)
  b.put('tunnel','u1','Mari',40,5);b.put('tunnel','u2','Ott',35,6)
  assert.equal(b.view('tunnel','u2').mine.rank,1,'a shorter time leads')
  assert.deepEqual(b.firsts(),{tehvandi:{name:'Mari',value:120},tunnel:{name:'Ott',value:35}})
  assert.deepEqual(b.view('nope','u1'),{})
  assert.equal(b.put('kala','u1','Mari',999,7).error,'Tulemust ei saa tabelisse panna')
})

test('B966 a result that takes the lead says so; the top is ten long',()=>{
  const b=scoreBook()
  assert.equal(b.put('skate','a','A',100,1).first,true)
  assert.equal(b.put('skate','b','B',50,2).first,false)
  assert.equal(b.put('skate','b','B',150,3).first,true)
  for(let i=0;i<14;i++)b.put('skate','p'+i,'P'+i,200+i,10+i)
  assert.equal(b.view('skate','a').top.length,10);assert.equal(b.view('skate','a').mine.rank,16)
})

test('B966 the handler needs an identity, waits a second between results and tells everyone a new leader',()=>{
  const sent=[],all=[],w={scores:scoreBook(),send:(s,o)=>sent.push(o),all:o=>all.push(o)},p={uid:'u1',name:'Mari'},c={}
  scoresField.scores({scores:{put:{game:'tehvandi',value:100}}},{s:1,p,now:1000,c,w})
  assert.equal(sent.pop().scores.record,true);assert.deepEqual(all.pop().scores.firsts,{tehvandi:{name:'Mari',value:100}})
  scoresField.scores({scores:{put:{game:'tehvandi',value:120}}},{s:1,p,now:1500,c,w});assert.equal(sent.length,0,'too soon')
  scoresField.scores({scores:{get:'tehvandi'}},{s:1,p,now:1500,c,w});assert.equal(sent.pop().scores.mine.value,100)
  scoresField.scores({scores:{get:'nope'}},{s:1,p,now:1700,c,w});assert.equal(sent.length,0)
  scoresField.scores({scores:{put:{game:'tehvandi',value:110}}},{s:1,p:{name:'Anon'},now:9000,c:{},w});assert.equal(sent.length,0,'no identity, no row')
})

test('B966 every game sends its result with one line, the doors show the leader, the server wires the board',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  for(const [f,line] of [['plugins/tehvandi/index.js',"w.score?.('tehvandi',j.result.points)"],['plugins/race/index.js',"w.score?.('race-'+t.id,lap)"],
    ['plugins/tunnel/index.js',"w.score?.('tunnel',time)"],['plugins/skate/index.js',"w.score?.('skate',result.points)"],['plugins/varvitehas/index.js',"w.score?.('varvitehas',round.score)"],
    ['fps.js',"score('raudkoridor',s.score)"],['office-desk.js','arcade({release:releaseMouse,score})'],['prompts.js','game.manifest.name+doorLabel(game.id)'],
    ['features.js',"import './scores.js' // B966"]])assert.ok(src(f).includes(line),f+': '+line)
  for(const id of new Set(Object.values(games).map(g=>g.plugin).filter(Boolean)))assert.ok(src('plugins/'+id+'/index.js'),id)
  const ids=readFileSync(new URL('../public/plugins/race/laps.js',import.meta.url),'utf8').match(/id:'(\w+)'/g).map(s=>'race-'+s.slice(4,-1))
  for(const id of ids)assert.ok(games[id],id+' has a board')
  assert.ok(readFileSync(new URL('../server/msg/fishing.mjs',import.meta.url),'utf8').includes("w.scores.put('kala'")) // B1943: weighed by the server
  const server=readFileSync(new URL('../server.mjs',import.meta.url),'utf8')
  for(const s of ['const scores=scoreBook(process.env.GRAFFITI_DB)','...scoresField,',"'insure','scores',",'scores.put(RUN,p.uid,p.name,ms,now)'])assert.ok(server.includes(s),s)
})
