import test from 'node:test'
import assert from 'node:assert/strict'
import {own,lampLevel,windowsLit,townGlow,rise,dusk,dawn} from '../public/night-rules.js'
import {daylightAt} from '../public/clock.js'

const seeds=Array.from({length:60},(_,i)=>own(i*17.3,i*-5.1))
const burning=m=>seeds.filter(s=>lampLevel(m,s)>0).length
test('street lamps are dark by day, come on one by one at dusk and burn all night',()=>{
  for(const m of [400,720,1000,1200])assert.equal(burning(m),0,m)
  let was=0;for(let m=dusk;m<=dusk+45;m+=5){const n=burning(m);assert.ok(n>=was);was=n}
  assert.ok(burning(dusk+10)>3&&burning(dusk+10)<40);assert.equal(was,seeds.length)
  for(const m of [1300,1439,0,120,dawn-1])for(const s of seeds)assert.equal(lampLevel(m,s),1)
  for(const s of seeds)for(let m=0;m<1440;m+=.25)if(daylightAt(m)===0&&m!==0)assert.ok(lampLevel(m,s)>=.4)
})
test('a lamp flickers, warms up and stays on',()=>{
  const v=[];for(let t=.01;t<6;t+=.1)v.push(lampLevel(dusk+t,0))
  assert.ok(Math.min(...v.slice(0,10))<.1&&Math.max(...v.slice(0,10))>.3)
  for(let i=13;i<v.length;i++)assert.ok(v[i]>=v[i-1]);assert.equal(v.at(-1),1)
})
test('windows: most in the evening, few in the small hours, none by day, and no jumps',()=>{
  const h=m=>windowsLit(m)
  assert.deepEqual(h(720),{home:0,shop:0});assert.ok(h(1290).home>.5&&h(180).home<.1&&h(390).home>h(180).home&&h(1260).shop>.9)
  let was=h(0);for(let m=1;m<=1440;m++){const now=h(m);for(const k of ['home','shop'])assert.ok(Math.abs(now[k]-was[k])<.03,k+m);was=now}
})
test('the sky glows all round inside a town and towards it from the country',()=>{
  const list=[['A',0,0,9000,1]]
  assert.ok(Math.abs(townGlow(0,-1,0,0,list)-townGlow(0,1,0,0,list))<.01&&townGlow(0,-1,0,0,list)>.6)
  const to=townGlow(0,-1,0,30000,list),away=townGlow(0,1,0,30000,list)
  assert.ok(to>.1&&away<to*.02,[to,away].join())
  assert.ok(townGlow(0,-1,0,60000,list)<to);assert.equal(townGlow(0,-1,0,200000,list),0)
  assert.ok(townGlow(0,-1,0,30000,list,1)>to,'clouds reflect it')
  assert.ok(rise(0)>rise(.3)&&rise(.8)<.01&&rise(-.2)===0&&rise(.3,1)>rise(.3,0))
})
