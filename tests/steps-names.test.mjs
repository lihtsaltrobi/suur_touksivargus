import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'

// B1732: city.js had `let building` for the tile in hand, which hid a function of that name it imported: the office's
// tile failed at `yield* building(...)` and was never drawn, while every test that calls the function itself passed.
test('B1732: no function a module imports for its steps is hidden by a variable of the same name there',()=>{
  const dir=new URL('../public/',import.meta.url),hidden=[],fine=['city.js: roads'] // a const inside another function there
  let seen=0
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.js'))){
    const s=readFileSync(new URL(f,dir),'utf8')
    const imported=new Set([...s.matchAll(/^import\s*(?:\w+\s*,\s*)?\{([^}]*)\}/gm)].flatMap(m=>m[1].split(',').map(n=>n.trim().split(/\s+as\s+/).pop())))
    for(const [,name] of s.matchAll(/yield\*\s*(\w+)\(/g)){
      if(!imported.has(name))continue
      seen++
      if(!hidden.includes(f+': '+name)&&new RegExp(`\\b(?:let|const|var)\\s+${name}\\b`).test(s))hidden.push(f+': '+name)
    }
  }
  assert.ok(seen>10,'the pattern still finds them: '+seen)
  assert.deepEqual(hidden.filter(h=>!fine.includes(h)),[])
})
