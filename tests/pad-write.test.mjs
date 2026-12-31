import test from 'node:test'
import assert from 'node:assert/strict'
import {ROWS,typed,erased,letters} from '../public/pad-write-rules.js'
import {padKeys} from '../public/join-booth-rules.js'

test('B1982 the letters for a pad have the Estonian ones and full rows',()=>{
  const all=ROWS.join('')
  for(const c of 'abcdefghijklmnopqrstuvwxyzõäöü0123456789')assert.ok(all.includes(c),c)
  assert.equal(new Set(all).size,all.length)
  for(const r of ROWS)assert.equal(r.length,ROWS[0].length)
})
test('B1982 a word begins with a big letter, the rest is small',()=>{
  let t=''
  for(const c of 'rob õun'){const add=typed(t,letters(c,letters(t)));t=add}
  assert.equal(t,'Rob Õun')
})
test('B1982 writing stops at the longest length and never begins with a space',()=>{
  assert.equal(typed('abc','d',3),null)
  assert.equal(typed('abc','d',-1),'abcd')
  assert.equal(typed('',' '),null)
  assert.equal(typed('a ',' '),null)
  assert.equal(erased('õu'),'õ')
  assert.equal(erased(''),'')
})
test('B1982 the step of the name tells the pad how to write it',()=>{
  assert.ok(padKeys('name',true).some(([k,t])=>k==='Y'&&/kirjuta/.test(t)))
  assert.ok(padKeys('name',true).some(([k,t])=>k==='☰'&&t==='edasi'))
})
