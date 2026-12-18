// B1187 (M120): street animals run from people, cars and loud sounds; dogs bark at what rushes by.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {react,pace,scamper,kinds,louds,speedOf} from '../public/animal-fear-rules.js'
import {kinds as animalKinds} from '../public/animals.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1187 every street animal kind has its reactions', () => {
  for(const k of Object.keys(animalKinds))assert.ok(kinds[k],k)
})

test('B1187 hares and squirrels run from one walking by, cats only from one rushing by, dogs bark instead', () => {
  assert.equal(react('hare','walk',6),'run');assert.equal(react('hare','walk',8),null)
  assert.equal(react('squirrel','walk',3),'run');assert.equal(react('squirrel','walk',5),null)
  assert.equal(react('cat','walk',1),null,'a cat can still be petted');assert.equal(react('cat','fast',4),'run');assert.equal(react('cat','car',5),'run')
  assert.equal(react('dog','walk',1),null);assert.equal(react('dog','fast',5),'bark');assert.equal(react('dog','car',6),'bark');assert.equal(react('dog','car',9),null)
  assert.equal(react('pigeon','walk',1),null)
})

test('B1187 loud sounds reach further; a horn sets a dog barking, a shot or blast sends it running', () => {
  assert.equal(react('hare','shot',40),'run');assert.equal(react('hare','blast',60),'run');assert.equal(react('hare','horn',20),'run');assert.equal(react('hare','horn',25),null)
  assert.equal(react('dog','horn',8),'bark');assert.equal(react('dog','shot',15),'run');assert.equal(react('dog','blast',25),'run');assert.equal(react('dog','fight',5),'bark')
  for(const [k,v] of Object.entries(kinds))assert.ok(v.loud*louds.blast>v.loud*louds.horn,k)
})

test('B1187 a run, a sprint or a ride is fast; a teleport is not', () => {
  assert.equal(pace(speedOf({x:0,z:0},{x:1,z:0},.2)),'walk');assert.equal(pace(speedOf({x:0,z:0},{x:2,z:0},.2)),'fast')
  assert.equal(pace(speedOf({x:0,z:0},{x:200,z:0},.2)),'walk');assert.equal(pace(0),'walk')
})

test('B1187 a frightened animal goes along its trail faster, or back, away from what frightened it', () => {
  // A straight trail on x at pace 1 m/s: the clock is where it is.
  for(const [back,run] of [[false,3],[true,3],[false,2.2]]){
    let shift=0;for(let i=0;i<20;i++)shift+=scamper(back,run)*.1
    const moved=2+shift // where its clock is after two seconds: its own pace plus the shift
    assert.ok(back?moved<-2*run+.01:moved>2*run-.01,JSON.stringify({back,run,moved}))
  }
})

test('B1187 road-art.js runs a frightened animal by friend.fright; startle.js and the town cars\' horns spook them', () => {
  const r=read('road-art.js')
  assert.ok(r.includes("import {scamper} from './animal-fear-rules.js'")&&!/(const|let|function)\s+scamper\b|[,{]\s*scamper\s*=/.test(r),'scamper is the rule\'s, not shadowed')
  assert.ok(r.includes('const clock=time-friend.held-restedFor(time,manner)+friend.shift')&&r.includes('pet.rotation.y=heading+(scared?.back?0:Math.PI)'))
  assert.ok(r.includes('friend.shift+=(scamper(scared.back,scared.run)+(restingNow(time,manner)?1:0))*Math.min(.1,Math.max(0,time-prev))'),'B1186: a run from a rest adds the walk the rest leaves out')
  assert.ok(read('startle.js').includes('spook(x,z,kind) // B1187'))
  assert.match(read('main.js'),/\.\.\.cab\.solid\],honk\)\}\)/)
  assert.match(read('features.js'),/import '\.\/animal-fear\.js' \/\/ B1187\r?\n/)
})
