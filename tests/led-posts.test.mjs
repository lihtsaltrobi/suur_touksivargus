// B2202: the LED posts of Vabaduse väljak: the same for everybody by the clock, calm, the flag's days, one light mesh.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as L from '../public/led-posts-rules.js'
import * as C from '../public/vabaduse-column-rules.js'
import {onYard} from '../public/jaani-kirik-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),at=(t,flag=false,still=false)=>L.mix(t,flag,still,[9,9,9,9]),day=s=>L.flagDay(Date.parse(s))
test('five of the nine masts, twelve metres apart, before the church and off its yard',()=>{
  assert.equal(C.masts.length,9);assert.equal(L.lit.length,5);assert.deepEqual(L.lit,C.masts.slice(0,5))
  for(let i=1;i<9;i++)assert.ok(Math.abs(C.masts[i][1]-C.masts[i-1][1]-12)<.3)
  for(const [x,z,top] of C.masts){assert.ok(top>35&&top<36.3);assert.ok(!onYard(x-1,z));assert.ok(17.2+L.HIGH<top,'the rings end under the arm')}
})
test('a round: blue-white, mixed, blue-white, Ukraine, faded into each other, the shares always one',()=>{
  assert.equal(L.PERIOD,240);assert.deepEqual(at(10),[1,0,0,0]);assert.deepEqual(at(100),[0,1,0,0]);assert.deepEqual(at(170),[1,0,0,0]);assert.deepEqual(at(220),[0,0,1,0])
  let last=at(0);for(let t=0;t<=L.PERIOD;t+=.05){const m=at(t%L.PERIOD);assert.ok(Math.abs(m.reduce((a,b)=>a+b)-1)<1e-9);assert.ok(Math.max(...m.map((v,i)=>Math.abs(v-last[i])))<.02,'no jump at '+t);last=[...m]}
  assert.deepEqual(at(220,true),[0,0,0,1]);assert.deepEqual(at(220,false,true),[1,0,0,0]);assert.deepEqual(at(5,true,true),[0,0,0,1])
})
test('the round comes from the server clock, runs on over its own end, and is calm',()=>{
  const now=Date.parse('2026-12-29T18:00:00Z');assert.equal(L.roundAt(now),L.roundAt(now+L.PERIOD*1000))
  for(const p of [L.WAVE,L.HUES])assert.equal(L.PERIOD%p,0)
  assert.ok(L.WAVE>=6,'far from flashing');assert.match(read('led-posts.js'),/net\.now\(\)/);assert.doesNotMatch(read('led-posts.js'),/Date\.now|performance\.now/)
})
test('the days of the Estonian flag by the date in Tallinn',()=>{
  for(const s of ['2027-02-24T12:00Z','2027-02-23T22:30Z','2027-06-04T12:00Z','2027-08-20T12:00Z','2027-05-09T12:00Z','2027-10-16T12:00Z','2027-11-14T12:00Z','2028-05-14T12:00Z'])assert.ok(day(s),s)
  for(const s of ['2027-02-24T22:30Z','2026-12-29T12:00Z','2027-10-09T12:00Z','2027-10-23T12:00Z','2027-11-07T12:00Z','2027-12-24T12:00Z'])assert.ok(!day(s),s)
})
test('nothing is made in a frame and nothing lights the scene',()=>{
  const code=read('led-posts.js'),frame=code.slice(code.indexOf('  const time=net.now()'),code.indexOf('testApi('))
  assert.doesNotMatch(frame,/new |=>|\[\.\.\.|\{[a-z]+:/);assert.doesNotMatch(code,/PointLight|SpotLight/);assert.equal(code.match(/new T\.Mesh\(/g).length,1)
  assert.match(read('features.js'),/led-posts\.js/)
})
