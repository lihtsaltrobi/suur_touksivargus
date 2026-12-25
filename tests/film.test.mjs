// B1999: the film's chapters are data (dev/film/ptk): every line has a voice and a place, every shot a staging, every sound
// and piece of music exists, nobody speaks over somebody else, and the subtitles can be read.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {plan,spoken,mouthAt} from '../dev/film/time.js'
import {rows,subtitles} from '../dev/film/cut.mjs'

const dir=new URL('../dev/film/',import.meta.url),read=f=>readFileSync(new URL(f,dir),'utf8')
const chapters=readdirSync(new URL('ptk/',dir)).filter(f=>/^\d+\.js$/.test(f)),sounds=read('sound.js'),score=read('score.js'),cast=read('cast.js'),voices=read('voice.py')
const has=(text,name)=>new RegExp('(^|[\\s{,])'+name+'[:(]','m').test(text)

for(const f of chapters){
  const {chapter}=await import(new URL('ptk/'+f,dir)),stage=read('ptk/'+f.replace('.js','-kaadrid.js')),{shots,when,total}=plan(chapter),said=spoken(chapter)
  test(`film ${f}: every shot is staged, every line, sound and piece is there`,()=>{
    assert.equal(new Set(shots.map(q=>q.name)).size,shots.length)
    for(const q of shots){
      if(!q.black)assert.ok(has(stage,q.like||q.name),'no staging of '+q.name)
      for(const [name,at] of q.sfx||[]){assert.ok(has(sounds,name),'no sound '+name);assert.ok(at<q.secs,`${name} after the end of ${q.name}`)}
      for(const name in q.amb||{})assert.ok(has(sounds,name),'no bed '+name)
    }
    for(const m of chapter.music){assert.ok(has(score,m.piece),'no piece '+m.piece);for(const v of [m.from,m.to])if(typeof v!=='number')when([v].flat()[0])}
    const used=said.filter(l=>l.first).map(l=>l.id);assert.deepEqual([...used].sort(),Object.keys(chapter.lines).sort(),'every line is said once')
    for(const l of Object.values(chapter.lines)){assert.ok(has(cast,l.who),'nobody called '+l.who);assert.ok(voices.includes(`"${l.who}": (`),'no voice for '+l.who)}
  })
  test(`film ${f}: subtitles come one at a time and stay long enough`,()=>{
    const subs=subtitles(chapter,{});assert.ok(subs.length>=Object.keys(chapter.lines).length)
    for(const [i,q] of subs.entries()){assert.ok(q.to-q.from>=.6,q.text);assert.ok(q.text.split('\n').length<=2);assert.ok(q.to<total);if(i)assert.ok(q.from>=subs[i-1].to,q.text)}
  })
}
test('film: a line that runs over a cut is known in the next shot too',()=>{
  const c={lines:{a:{who:'x',text:'Tere'}},shots:[{name:'p',secs:2,say:[['a',1]]},{name:'q',secs:3}]},l=spoken(c,{a:{secs:2.5}})
  assert.deepEqual(l.map(q=>[q.shot,q.from,q.at,!!q.first]),[['p',1,1,true],['q',-1,1,false]])
  assert.equal(rows('Lühike.'),'Lühike.');assert.equal(rows('Ta vilgub mul juba teist nädalat magamistuppa.').split('\n').length,2)
})
test('film: a mouth follows its marks and is nobody\'s business before and after the line',()=>{
  const l={dur:.06,mouth:{hz:50,open:[0,99,0],wide:[99,99,0]}}
  assert.deepEqual(mouthAt(l,.02),{open:1,wide:1});assert.ok(Math.abs(mouthAt(l,.03).open-.5)<1e-9)
  assert.equal(mouthAt(l,-.1),null);assert.equal(mouthAt(l,.1),null);assert.equal(mouthAt({dur:1},.5),null)
})
