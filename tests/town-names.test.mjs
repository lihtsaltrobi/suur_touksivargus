// B2423: a name of the town's own (city.js createTown) that is also one of its imports hides the import for every tile's build: all nine
// tiles failed, and only a tour in a browser saw it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../public/city.js',import.meta.url),'utf8').replaceAll('\r\n','\n')
test('nothing the town keeps at its first level has the name of an import',()=>{
  const imported=new Set([...src.matchAll(/^import \{([^}]*)\}/gm)].flatMap(m=>m[1].split(',').map(s=>s.trim().split(' as ').at(-1))))
  // `let a=4,b=[],c=()=>…`: what stands in brackets goes first, then every name before its =.
  const flat=l=>{for(let was='';was!==l;){was=l;l=l.replace(/\([^()]*\)|\[[^\[\]]*\]|\{[^{}]*\}|'[^']*'/g,'')}return l}
  const own=src.split('\n').flatMap(l=>{const m=/^ {2}(?:(let|const) |function\*? )(.*)/.exec(l);return !m?[]:m[1]?flat(m[2]).replace(/=>.*/,'').split(',').map(s=>/^\s*([A-Za-z_$][\w$]*)/.exec(s)?.[1]).filter(Boolean):[/^[\w$]+/.exec(m[2])[0]]})
  assert.ok(imported.size>100&&own.length>30,imported.size+' '+own.length)
  assert.deepEqual(own.filter(n=>imported.has(n)),[])
})
