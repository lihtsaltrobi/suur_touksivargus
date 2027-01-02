// B966: the minigames' shared leaderboards: bounds, best per identity, ranks, leaders, and one line in each game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {games,fair,beats,shown,ofPlugin,tidyName,board,signOf,ranked,titleOf,others as boards} from '../public/scores-rules.js'
import {scoreBook} from '../server/scores.mjs'
import {other,glance,known,others as kinds} from '../server/other-boards.mjs'
import {mathContest} from '../server/math.mjs'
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

test('B2437 looks that come together are all answered: the page no longer waits for good; a flood is not',()=>{
  const sent=[],w={scores:scoreBook(),send:(s,o)=>sent.push(o.scores),all(){}},p={uid:'u1',name:'Mari'},c={},ask=(o,now)=>scoresField.scores({scores:o},{s:1,p,now,c,w})
  ask({firsts:true},1000);ask({all:true},1000);ask({get:'kala'},1010);ask({get:'skate'},1020)
  assert.deepEqual(sent.map(m=>m.firsts?'firsts':m.all?'all':m.game),['firsts','all','kala','skate'])
  for(let i=0;i<50;i++)ask({get:'kala'},1100);assert.equal(sent.length,8);ask({get:'kala'},2100);assert.equal(sent.length,9)
})
test('B2437 every game at a glance, and far from the top one sees whom one stands between',()=>{
  const b=scoreBook();for(let i=0;i<14;i++)b.put('skate','p'+i,'P'+i,300-i,10+i);b.put('tunnel','p12','P12',30,1)
  const a=b.all('p12');assert.deepEqual(Object.keys(a).sort(),['skate','tunnel']);assert.deepEqual(a.skate,{n:14,first:{name:'P0',value:300},mine:{value:288,rank:13}});assert.equal(a.tunnel.first.you,true)
  assert.deepEqual(b.view('skate','p12').near.map(r=>[r.rank,r.name,!!r.you]),[[11,'P10',false],[12,'P11',false],[13,'P12',true],[14,'P13',false]])
  assert.equal(b.view('skate','p3').near,undefined);for(let i=0;i<13;i++)b.put('kala','f'+i,'F',5,i);assert.deepEqual(b.view('kala','f12').near.map(r=>r.rank),[11,12,13],'ties go by time')
  const {played,others,idle}=ranked(a);assert.deepEqual(played,['tunnel','skate']);assert.deepEqual(others,[]);assert.equal(idle.length,Object.keys(games).length-2+Object.keys(boards).length)
  for(const k of Object.keys(games)){const [sign,name]=signOf(k);assert.ok(name.length<=16,name);assert.match(readFileSync(new URL('../public/phone-ui.js',import.meta.url),'utf8'),new RegExp('\\b'+sign+":'M"),sign)}
})

test('B2439 among those one knows: only they stand in the table, in its order',()=>{
  const b=scoreBook()
  for(const [u,v] of [['a',10],['b',30],['c',20]])b.put('skate',u,u.toUpperCase(),v,v)
  assert.deepEqual(b.view('skate','a',['a','c']).mates,[{name:'C',value:20},{name:'A',value:10,you:true}])
  assert.equal(b.view('skate','a').mates,undefined)
})
test('B2439 the rich, the streets, the investors and the mental arithmetic come as boards; one that fails leaves the rest',()=>{
  const w={rich:{view:()=>({at:1,count:2,rows:[{n:1,name:'Mari',sum:900},{n:2,name:'Ott',sum:5,me:true}],mine:{n:2,sum:5}})},
    explorer:{board:()=>{throw Error('no map')}},bourse:{more:{board:()=>({on:false,part:0,place:0,of:1,top:[{name:'Ott',part:.125,me:true}]})}},
    contest:mathContest()}
  const g=glance(w,'u',Date.now())
  assert.deepEqual(Object.keys(g),['rich','invest']);assert.deepEqual(g.rich,{n:2,first:{name:'Mari',value:900},mine:{value:5,rank:2}})
  assert.equal(g.invest.mine,undefined);assert.equal(shown('invest',g.invest.first.value),'+12,5 %');assert.equal(shown('rich',900),'€900')
  assert.deepEqual(other(w,'streets','u',0),{});assert.deepEqual(other(w,'toString','u',0),{})
  assert.deepEqual(Object.keys(boards).sort(),[...kinds].sort(),'the page and the server know the same ones')
  for(const k of kinds)assert.ok(signOf(k)[1]===titleOf(k),k)
})
test('B2439 whom one knows: the crew, the party and who is in the game',()=>{
  const w={crews:{mine:()=>({crew:4}),members:id=>id===4?[{who:'u'},{who:'c'}]:[]},parties:{of:()=>({members:new Map([['p',{}]])})},peers:new Map([[1,{uid:'o'}],[2,{uid:'old',stale:true}]])}
  assert.deepEqual(known(w,{uid:'u'}).sort(),['c','o','p','u']);assert.deepEqual(known({},{uid:'u'}),['u'])
})
