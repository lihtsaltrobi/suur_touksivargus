// B2447: no effect may be left out of one renderer without anybody knowing (docs/renderer-differences.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'

const base=new URL('../public/',import.meta.url),skip=/^(vendor|own|kit|tuum)\//
const files=readdirSync(base,{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>f.endsWith('.js')&&!skip.test(f)&&!/(^|\/)webgpu-/.test(f))
const asks=f=>readFileSync(new URL(f,base),'utf8').split('\n').some(l=>!/^\s*(import|\/\/)/.test(l)&&/isWebGPU\(|isOwnRenderer/.test(l))
const rows=new Map(readFileSync(new URL('../docs/renderer-differences.md',import.meta.url),'utf8').split(/\r?\n/).filter(l=>l.startsWith('| `')).map(l=>{const [,f,seen,how]=l.split('|').map(q=>q.trim());return [f.replaceAll('`',''),{seen,how}]}))

test('every file that asks which renderer draws says in the table what a player sees of it',()=>{
  const found=files.filter(asks);assert.ok(found.length>15)
  assert.deepEqual(found.filter(f=>!rows.has(f)),[],'not in docs/renderer-differences.md')
  assert.deepEqual([...rows.keys()].filter(f=>!found.includes(f)),[],'in the table, but asks no more')
})
test('what our renderer shows less of has a row on the board',()=>{
  for(const [f,{seen,how}] of rows){
    assert.match(seen,/^(same picture|speed only|better here|missing here)$/,f)
    if(seen==='missing here')assert.match(how,/B\d{4}/,f)
  }
})
