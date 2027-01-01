// B2412: every figure that is kept has its place on the page Mina, and the page is looked at, not read.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as R from '../public/mina-rules.js'
import {counted,fresh} from '../public/stats-rules.js'
import {ways} from '../public/travel-rules.js'
import {icons} from './mina-icons.mjs'

test('whatever is counted has a row, a page and an icon',()=>{
  assert.deepEqual(R.homeless(),[])
  assert.deepEqual(R.deedsShown.map(d=>d[0]).sort(),[...counted].sort())
  assert.deepEqual(Object.keys(R.strip).sort(),ways.map(w=>w[0]).sort())
  for(const f of R.figures)assert.ok(icons.has(f.icon),f.id+': '+f.icon)
  for(const [id,,icon] of R.pages)assert.ok(icons.has(icon),id)
  assert.equal(new Set(R.figures.map(f=>f.id)).size,R.figures.length)
})
test('the strip: the longest first, all of it, and the shortest still seen',()=>{
  const l=R.shares({jala:900,ohk:4e6,auto:2e5})
  assert.deepEqual(l.map(e=>e[0]),['ohk','auto','jala']);assert.ok(Math.abs(l.reduce((n,e)=>n+e[1],0)-1)<1e-9);assert.ok(l[2][1]>.05)
  assert.deepEqual(R.shares({}),[])
})
test('the last seven days, with the empty ones, by their names',()=>{
  const now=Date.UTC(2027,0,2,12),d=Math.floor(now/864e5),w=R.weekOf([{d,n:50},{d:d-3,n:7},{d:d-9,n:99}],now) // a Saturday
  assert.deepEqual(w.map(e=>e.n),[0,0,0,7,0,0,50]);assert.equal(w.map(e=>e.name).join(''),'PETKNRL');assert.equal(R.weekOf(undefined,now).length,7)
})
test('big figures are short',()=>{
  assert.deepEqual([0,950,12400,1234567,2e6].map(R.short),['0','950','12 400','1,2 mln','2 mln'])
  assert.deepEqual([0,45*6e4,7.9*36e5].map(R.hours),['0 min','45 min','7 h'])
  assert.deepEqual(R.medals({a:{mine:{rank:1}},b:{mine:{rank:3}},c:{},d:{mine:{rank:9}},e:{mine:{rank:1}}}),[2,0,1])
})
test('who knocks one down again and again stands first',()=>{
  const b={...fresh(),lost:{Mari:[1,2],Jaan:[3,3]},beat:{Mari:[0,5]}}
  assert.deepEqual(R.foesOf(b,n=>n==='Jaan').map(f=>[f.name,f.lost,f.beat]),[['Jaan',3,0],['Mari',2,5]])
})
test('the first page says at most '+R.MOST+' words: names of six pictures, the player and their title',()=>{
  const said=[...R.pages.filter(p=>p[0]!=='aeg').map(p=>p[1]),'Mari Maasikas','Hea naaber','7 h','34,5 km'].join(' ')
  assert.ok(R.words(said)<=R.MOST/2);const src=readFileSync(new URL('../public/mina.js',import.meta.url),'utf8')
  assert.ok(!/<p|class=hint|<table/.test(src),'no paragraphs and no tables')
})
