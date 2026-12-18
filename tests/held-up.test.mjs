// B1179 (M111): passers-by put their hands up to a gun aimed at them, and run when it lasts or comes close.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {aimedAt,next,line,lines,up,reach,close,flee,letGo} from '../public/held-up-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1179 only one on the gun\'s line, in front and near enough, is aimed at', () => {
  // Facing a=0 looks along -z.
  assert.equal(aimedAt(0,0,-5),true);assert.equal(aimedAt(0,.3,-5),true)
  assert.equal(aimedAt(0,1.2,-5),false,'a step aside');assert.equal(aimedAt(0,0,5),false,'behind')
  assert.equal(aimedAt(0,0,-(reach+1)),false);assert.equal(aimedAt(0,0,-.2),false)
  assert.equal(aimedAt(Math.PI/2,-5,0),true,'turned left')
})

test('B1179 hands up while aimed at, a run when it lasts or the gun comes close, and back to its way when let go', () => {
  const s={since:null,lost:null}
  assert.equal(next(s,true,6,10),'hold');assert.equal(next(s,true,6,10+flee-.1),'hold');assert.equal(next(s,true,6,10+flee),'run')
  const c={since:null,lost:null};assert.equal(next(c,true,close-.1,0),'run')
  const g={since:null,lost:null};next(g,true,6,0)
  assert.equal(next(g,false,Infinity,1),'hold');assert.equal(next(g,false,Infinity,1+letGo-.05),'hold');assert.equal(next(g,false,Infinity,1+letGo),'free')
  assert.equal(next(g,true,6,5),'hold','a new aim starts the count again');assert.equal(next(g,true,6,5+flee-.1),'hold')
  assert.equal(next({since:null,lost:null},false,Infinity,0),'free')
})

test('B1179 what they say is one of theirs, the same for the same walker; both hands go up', () => {
  assert.ok(lines.includes(line('-3000,2700,4')));assert.equal(line('-3000,2700,4'),line('-3000,2700,4'))
  assert.ok(up[0].arm[2]<-2.5&&up[1].arm[2]>2.5,'arms[0] is on the left (-x)')
})

test('B1179 held-up.js holds the walker by B1180\'s look, remembers only a run, and the grudge leaves it be', () => {
  const h=read('held-up.js')
  assert.ok(h.includes("o.fright={x:q.x,z:q.z,look:1e9,held:true}")&&h.includes("else if(o.fright?.held)o.fright=null"))
  assert.ok(h.includes("if(act==='run'){o.fright={x:q.x,z:q.z};runs++;bubble(o.actor,'Appi!');if(q===p)remember(o.id,'scared')}"))
  assert.equal((h.match(/remember\(/g)||[]).length,1)
  assert.ok(read('grudge.js').includes('||o.fright?.held)continue // B1179'))
  assert.match(read('features.js'),/import '\.\/held-up\.js' \/\/ B1179\r?\n/)
})
