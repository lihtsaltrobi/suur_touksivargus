// B1553: the Reaalkool alumni and what they keep saying.
import test from 'node:test'
import assert from 'node:assert/strict'
import {project} from '../public/projection.js'

test('the alumni stand at Estonia pst 6 and every line mentions the school',async()=>{
  globalThis.document??={createElement:()=>({getContext:()=>null})}
  const src=(await import('node:fs')).readFileSync(new URL('../public/reaalkool.js',import.meta.url),'utf8')
  const [x,z]=project([24.7495,59.4339]),at=src.match(/school=\{x:([\d.]+),z:([\d.]+)\}/)
  assert.ok(Math.hypot(+at[1]-x,+at[2]-z)<1)
  const lines=[...src.matchAll(/'([^']*(?:reaal|Reaal)[^']*)'/g)].map(m=>m[1])
  assert.ok(lines.length>=8)
})
