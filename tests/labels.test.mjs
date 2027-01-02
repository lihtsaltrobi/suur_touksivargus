// B2433: no floating label without a row in docs/labels.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {all,floating} from './helpers/labels.mjs'

test('the finder sees a label in the air and nothing else',()=>{
  assert.deepEqual(floating("sign(g,'a',0,f(1,2),0,1,1,'#fff','#000',true);Math.sign(x);sign(g,'b',0,1,0,1,1)"),["'a'"])
  assert.deepEqual(floating("function sign(a,b,c,d,e,f,g,h,i,j){} const o=sign(g,'x, (y',0,0,0,1,1,c?'a':'b','#000',k>2)"),["'x, (y'"])
})
test('every floating label of public/ has its row in docs/labels.md',()=>{
  const text=readFileSync(new URL('../docs/labels.md',import.meta.url),'utf8'),listed=Object.fromEntries([...text.matchAll(/^\| `([^`]+\.js)` \| (\d+) \| (need|speech|name|place)/gm)].map(m=>[m[1],+m[2]])),found=all()
  for(const [f,l] of Object.entries(found))assert.equal(listed[f]??0,l.length,f+' makes '+l.length+' floating labels, docs/labels.md has '+(listed[f]??'no row')+': can it be seen instead? '+l.join(' | '))
  for(const f of Object.keys(listed))assert.ok(found[f],f+' has none any more: take its row out of docs/labels.md')
  for(const f of ['chores.js','chores-art.js','plea.js'])assert.ok(!found[f],'the chores say it without words')
})
