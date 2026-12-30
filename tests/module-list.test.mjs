// B1982: the gentler start for an Xbox (server/module-list.mjs, public/few-at-once.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {imports,moduleList,few} from '../server/module-list.mjs'

test('B1982: what a file imports, by every way of writing it, and not what it loads later',()=>{
  const text="// about\nimport {a} from './a.js'\nimport './b.js'\nimport T,{b as c,\n  d} from '../up.js'\nexport {x} from './sub/x.js';import y from './y.js'\nimport slopes from './slopes.json' with {type:'json'}\nconst later=()=>import('./later.js')\n"
  assert.deepEqual(imports(text,'plugins/p/index.js'),['plugins/p/a.js','plugins/p/b.js','plugins/up.js','plugins/p/sub/x.js','plugins/p/y.js'])
})
test('B1982: every file once, the importing one first; a name that is no file is left out',async()=>{
  const files={'main.js':"import './a.js'\nimport './b.js'",'a.js':"import './b.js'\nimport './gone.js'",'b.js':"import './a.js'"}
  assert.deepEqual(await moduleList(['main.js'],async f=>files[f]??Promise.reject(Error(f))),['main.js','a.js','b.js'])
})
test('B1982: the real list holds the game, and only files there are',async()=>{
  const list=await moduleList(['main.js','updates.js'])
  assert.ok(list.length>900,String(list.length));assert.equal(new Set(list).size,list.length)
  for(const f of ['main.js','updates.js','join.js','net.js','art.js'])assert.ok(list.includes(f),f)
  for(const f of list)assert.ok(existsSync(new URL('../public/'+f,import.meta.url)),f)
})
test('B1982: only an Xbox and the Xbox app get it',()=>{
  assert.ok(few('few',''));assert.ok(few('test&few=1',''));assert.ok(few('','Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) Edg/150'))
  assert.ok(!few('','Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/150'));assert.ok(!few('test&fewer',''));assert.ok(!few(undefined,undefined))
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8')
  assert.match(html,/<script type="module" src="\/updates\.js"><\/script>/);assert.match(html,/<script type="module" src="\/main\.js"><\/script>/)
})
// Firefox imports JSON in no worker: the tile workers failed there over slopes.json and every tile was built on the page.
test('B2299: no file of the page imports JSON',async()=>{
  const {readdirSync,readFileSync}=await import('node:fs'),root=new URL('../public/',import.meta.url)
  const bad=readdirSync(root,{recursive:true}).filter(f=>/\.m?js$/.test(f)&&!/vendor/.test(f)&&/\bfrom ?['"][^'"]+\.json['"]/.test(readFileSync(new URL(f.replaceAll('\\','/'),root),'utf8')))
  assert.deepEqual(bad,[])
})
