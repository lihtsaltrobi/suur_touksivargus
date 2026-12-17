import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {graph,cycles,loop} from '../tools/import-cycles.mjs'

// B984: these eight once formed one static import cycle (rides ↔ weapons-play, police-play ↔ pickups…). Shared bits
// now live in leaf modules (pointer.js, dismount.js, officers.js) and the rest is wired at startup.
const ring=['rides.js','weapons-play.js','police-play.js','pickups.js','input.js','busride.js','melee.js','wounds.js']
const g=graph(fileURLToPath(new URL('../public/',import.meta.url)))

test('no import cycle runs through rides, weapons, police, pickups, input, busride, melee or wounds',t=>{
  for(const m of ring)assert.ok(g.has(m),m+' missing')
  const found=cycles(g)
  // Other cycles are reported but not enforced; tools/import-cycles.mjs lists them.
  for(const c of found)t.diagnostic('import cycle: '+loop(g,c).join(' → '))
  for(const c of found){
    const hit=c.filter(m=>ring.includes(m))
    assert.equal(hit.length,0,'cycle through '+hit.join(', ')+': '+loop(g,c).join(' → '))
  }
})

test('the cycle finder sees a loop and a self-import',()=>{
  const toy=new Map([['a.js',['b.js']],['b.js',['c.js']],['c.js',['a.js']],['d.js',['d.js']],['e.js',['a.js']]])
  assert.deepEqual(cycles(toy).map(c=>c.join()).sort(),['a.js,b.js,c.js','d.js'])
  assert.deepEqual(loop(toy,['a.js','b.js','c.js']),['a.js','b.js','c.js','a.js'])
})
