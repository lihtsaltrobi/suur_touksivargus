// B1520: Tõuksi Tõde, the phone's news: the ring on the server (server/news.mjs), the stories and filler
// (public/news-rules.js), and that only the server's own handlers put a player's name in the paper.
import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {rmSync} from 'node:fs'
import {newsDesk} from '../server/news.mjs'
import {paper,news,newsName,stories,filler,nextFiller,write,ago,unseen,sections} from '../public/news-rules.js'
import {thiefRun} from '../server/thief.mjs'
import {thief as thiefHandler} from '../server/msg/thief.mjs'
import {contests} from '../server/msg/contests.mjs'
import {mathContest} from '../server/math.mjs'
import {questions} from '../public/math-rules.js'
import {spot} from '../public/thief-rules.js'
import {presence} from '../server/msg/position.mjs'
import {world} from '../server/msg/world.mjs'
import {hits} from '../server/msg/hits.mjs'
import {social} from '../server/msg/social.mjs'
import {pace} from '../server/msg/pace.mjs'
import {bug} from '../server/msg/bug.mjs'
import {purse} from '../server/msg/money.mjs'

const min=60e3
const desk=(o={})=>newsDesk(':memory:',{rand:()=>0,now:0,...o})

test('a new paper starts with a few world stories; the ring keeps the latest 100, newest first',()=>{
  const d=desk()
  const first=d.list()
  assert.equal(first.length,3)
  assert.ok(first.every(i=>i.kind==='world'&&!i.who),'filler names nobody')
  for(let i=0;i<150;i++)assert.ok(d.report('ko',{key:'k'+i,by:'P'+i,on:'Q'},i*1000))
  const list=d.list()
  assert.equal(list.length,news.keep)
  assert.deepEqual(list.map(i=>i.id),[...list.map(i=>i.id)].sort((a,b)=>b-a))
  assert.equal(list[0].who,'P149');assert.equal(list.at(-1).who,'P50')
  assert.ok(list.every(i=>!('key' in i)&&!JSON.stringify(i).includes('"k1')),'no server identity in an item')
  assert.equal(d.list(5).length,5)
})

test('the ring survives a restart of the server (graffiti database)',()=>{
  const path=join(tmpdir(),'news-test-'+process.pid+'.db')
  try{
    const a=newsDesk(path,{now:0})
    const r=a.report('thief',{key:'uid-a',by:'Mari'},5*min)
    a.close()
    const b=newsDesk(path,{now:10*min})
    const list=b.list()
    assert.equal(list.length,4,'three first fillers and the story; no new filler on reopening')
    assert.deepEqual(list[0],{...r.item,section:'Krimi',body:r.item.body})
    b.close()
  }finally{for(const f of ['','-wal','-shm'])rmSync(path+f,{force:true})}
})

test('names are cleaned and cut like the shown name; a story that needs a name has one',()=>{
  assert.equal(newsName('  Mari \u202e\u200b Maasikas\n'),'Mari Maasikas')
  assert.equal(newsName('<img src=x>'),'img src=x')
  assert.equal([...newsName('Ä'.repeat(40))].length,16)
  assert.equal(newsName(42),'');assert.equal(newsName({name:'x'}),'')
  assert.equal(write('thief',{by:' \u0000 '}),null,'no name, no story')
  assert.equal(write('rob',{by:'Mari'}),null,'a robbery needs both')
  assert.equal(write('thief',{by:'Mari\u202eiraM'}).who,'MariiraM')
  assert.equal(write('vote',{party:'Tõukside Liit',by:'Mari'}).who,undefined,'an election names no player')
  assert.equal(write('nope',{by:'Mari'}),null)
  assert.equal(write('world',{by:'Mari'}),null,'filler is not a story a handler can write')
  assert.equal(write('__proto__',{by:'Mari'}),null)
})

test('one player: three different stories in ten minutes, a repeat merges into one "jälle" item',()=>{
  const d=desk()
  const a=d.report('ko',{key:'A',by:'Mari',on:'Jüri'},1000)
  assert.ok(a.item.headline.includes('Mari'));assert.equal(a.drop,undefined)
  assert.equal(d.report('ko',{key:'A',by:'Mari',on:'Jüri'},1000+news.again-1),null,'too soon after the same story')
  const again=d.report('ko',{key:'A',by:'Mari',on:'Mari2'},1000+news.again)
  assert.equal(again.drop,a.item.id);assert.match(again.item.headline,/jälle.*2/)
  assert.ok(!d.list().some(i=>i.id===a.item.id),'the old item is gone')
  assert.ok(d.report('thief',{key:'A',by:'Mari'},50e3))
  assert.ok(d.report('build',{key:'A',by:'Mari'},60e3))
  assert.equal(d.report('math',{key:'A',by:'Mari',score:99},70e3),null,'a fourth story waits')
  assert.ok(d.report('math',{key:'B',by:'Jüri',score:99},70e3),'others are not held back')
  assert.ok(d.report('ko',{key:'A',by:'Mari',on:'X'},80e3).drop,'repeats still merge')
  assert.ok(d.report('math',{key:'A',by:'Mari',score:99},60e3+news.window),'the window has moved on')
  // A story told once (an election week, a sea-boss run) is not told again.
  assert.ok(d.report('vote',{party:'Tõukside Liit',once:'vote:2026-W51'},1))
  assert.equal(d.report('vote',{party:'Tõukside Liit',once:'vote:2026-W51'},2),null)
})

test('filler rotates through the whole pool before it repeats, and only when the paper is quiet',()=>{
  const deck=[],seen=new Set()
  for(let i=0;i<filler.length;i++)seen.add(nextFiller(deck,Math.random).headline)
  assert.equal(seen.size,filler.length,'no repeat in one pass')
  assert.equal(deck.length,0)
  const d=desk() // its first fillers are 40, 25 and 10 minutes old
  const r=d.tick(0)
  assert.equal(r.item.kind,'world');assert.ok(sections[r.item.kind]);assert.equal(r.item.who,undefined)
  assert.equal(d.tick(news.filler-1),null,'not before the interval')
  assert.ok(d.tick(news.filler))
  const t=news.filler*3
  d.report('ko',{key:'A',by:'Mari',on:'Jüri'},t)
  assert.equal(d.tick(t+news.quiet-1),null,'fresh news keeps the filler away')
  assert.ok(d.tick(t+news.quiet))
  assert.equal(new Set(d.list().filter(i=>i.kind==='world').map(i=>i.headline)).size,d.list().filter(i=>i.kind==='world').length,'no repeats')
})

// Estonian text from the stories: whole words, no leftovers of a template, in the paper's limits.
const letters=/^[\p{L}\p{N} .,:;!?'’„“”"«»()\-–—€%+…/]+$/u
function estonian(text,where,max){
  assert.equal(typeof text,'string',where)
  assert.ok(text.length>3&&[...text].length<=max,where+': '+text)
  assert.doesNotMatch(text,/undefined|null|NaN|\[object|\$\{|\{|\}| {2}|^\s|\s$/,where+': '+text)
  assert.match(text,letters,where+': '+text)
  assert.match(text,/^[\p{Lu}\p{N}„"]/u,where+' starts like a sentence: '+text)
  assert.match(text,/[\p{Ll}]/u,where)
}
test('every headline and body is valid Estonian with the names in it',()=>{
  const cases=[{by:'Mari',on:'Jüri',n:250,score:120,crew:3,party:'Seapraadi Erakond',caught:true},{by:'Kask Õun',on:'Ülle',n:12,crew:1},{by:'Mari',on:'Jüri'}]
  for(const kind of Object.keys(stories))for(const o of cases)for(const n of [1,2,7])for(const r of [0,.99]){
    const s=write(kind,o,n,()=>r),where=kind+' '+n
    assert.ok(s,where)
    estonian(s.headline,where,news.headline);estonian(s.body,where,news.body)
    assert.equal(s.section,sections[kind])
    for(const k of stories[kind].who)assert.ok((s.headline+' '+s.body).includes(o[k]),where+' names '+k)
  }
  for(const [section,h,b] of filler){estonian(h,'filler',news.headline);estonian(b,'filler',news.body);assert.ok(section)}
  assert.equal(new Set(filler.map(f=>f[1])).size,filler.length,'no filler twice')
  // A made-up paper: no real Estonian outlet's name anywhere.
  const all=[paper.name,paper.motto,...filler.flat(),...Object.keys(stories).flatMap(k=>{const s=write(k,cases[0]);return [s.headline,s.body]})].join(' ')
  assert.doesNotMatch(all,/Postimees|Õhtuleht|Delfi|ERR\b|Päevaleht|Teataja|Kroonika|Maaleht|Äripäev|Pealinn|Linnaleht|Sakala|Lääne Elu|Bolt/)
})

test('relative times and the unread count',()=>{
  assert.equal(ago(0,30e3),'äsja');assert.equal(ago(0,5*min),'5 min tagasi')
  assert.equal(ago(0,2*3600e3+1),'2 h tagasi');assert.equal(ago(0,3*86400e3),'3 p tagasi');assert.equal(ago(10,0),'äsja')
  const items=[{id:5},{id:4},{id:2}]
  assert.deepEqual(unseen(items,3),{count:2,seen:3})
  assert.deepEqual(unseen(items,0),{count:3,seen:0})
  assert.deepEqual(unseen(items,90),{count:0,seen:5},'a fresh server database starts the count again')
})

test('no packet from a client writes the news: there is no news field and stories use the server\'s name',()=>{
  const fields={...presence,...world,...contests,...hits,...social,...pace,...bug,...purse,thief:thiefHandler.thief}
  assert.ok(!Object.keys(fields).some(k=>/news/i.test(k)),'no news handler')
  // The shoplifter handed over: the name is the server's p.name, not anything in the packet.
  const told=[],peers=new Map(),stations=[[spot.x+300,spot.z,'Jaoskond']]
  const w={peers,thieves:thiefRun({stations,now:0}),money:{earn:()=>null},send(){},all(){},news:(kind,o)=>told.push([kind,o])}
  const p={id:1,name:'Mari',room:'city',x:spot.x,z:spot.z};Object.defineProperty(p,'uid',{value:'uid-aaaaaaaa',enumerable:false})
  const s={},c={},run=(m,now)=>thiefHandler.thief(m,{s,p,c,now,w})
  run({thief:{handover:true,name:'Häkker'}},1000)
  assert.equal(told.length,0,'nothing to hand over, no story')
  run({thief:{catch:true,name:'Häkker'}},2000)
  Object.assign(p,{x:stations[0][0],z:stations[0][1]})
  run({thief:{handover:true,name:'Häkker',news:{headline:'x'}}},3000)
  assert.deepEqual(told,[['thief',{key:'uid-aaaaaaaa',by:'Mari'}]])
  // A math round the server scored and that tops the week; the packet's own name or score count for nothing.
  const contest=mathContest(':memory:'),k={s:{},p,c:{nextMath:0},w:{contest,send(){},all(){},news:(kind,o)=>told.push([kind,o])}}
  contests.math({math:{start:true}},{...k,now:10000})
  let dealt;k.w.send=(_,o)=>{if(o.math?.round)dealt=o.math.round}
  contests.math({math:{start:true}},{...k,now:13000})
  const answers=questions(dealt.seed).slice(0,4).map((q,i)=>[q.answer,400*(i+1)])
  contests.math({math:{submit:{answers},name:'Häkker',score:9999}},{...k,now:14000})
  assert.deepEqual(told.at(-1),['math',{key:'uid-aaaaaaaa',by:'Mari',score:52}])
  contest.close()
})
