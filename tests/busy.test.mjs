// B1445: busy streets start more cars and pull cars at junctions (busy-rules.js, road-art.js, rounds.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {share,carsOn,pull,choose} from '../public/busy-rules.js'

const mean=n=>{let s=0;for(let i=0;i<4000;i++)s+=carsOn(n,i);return s/4000}

test('a main road starts about two cars, a quiet side street now and then one; one as before with no map', () => {
  for(let i=0;i<200;i++)assert.equal(carsOn(undefined,i),1)
  assert.equal(mean(75),2);assert.ok(Math.abs(mean(70)-1.7)<.05);assert.equal(mean(60),1)
  assert.ok(Math.abs(mean(40)-.3)<.05);assert.ok(mean(55)<mean(65))
  for(let n=35;n<75;n+=5)assert.ok(share(n)<=share(n+5))
  assert.equal(carsOn(70,12),carsOn(70,12),'the same for every player')
})

test('at a junction the busier street more often; the old pick where nothing is mapped', () => {
  const list=['a','b','c']
  for(let n=0;n<50;n++)assert.equal(choose(list,()=>undefined,n),list[n%3])
  const noise={main:75,side:40},count={main:0,side:0}
  for(let n=0;n<3000;n++)count[choose(['main','side'],q=>noise[q],n)]++
  assert.ok(count.main>count.side*8&&count.side>0,JSON.stringify(count))
  assert.equal(choose(['only'],q=>noise[q],7),'only');assert.ok(pull(75)>pull(60)&&pull(60)>pull(40)&&pull(undefined)===1)
})

test('the traffic builders use it', () => {
  const art=readFileSync(new URL('../public/road-art.js',import.meta.url),'utf8'),rounds=readFileSync(new URL('../public/rounds.js',import.meta.url),'utf8')
  assert.match(art,/carsOn\(way\.noise,index\)/);assert.match(rounds,/choose\(pick,q=>q\.e\.way\?\.noise/)
  assert.match(readFileSync(new URL('../server/geo.mjs',import.meta.url),'utf8'),/return (?:settle\()?(?:layLimits\()?noisy\(/) // B977 wraps it in the mapped limits
})
