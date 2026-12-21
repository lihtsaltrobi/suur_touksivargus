// B1649: the join screen's look on tabs (public/join-tabs-rules.js, public/join-tabs.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {groups,groupOf,stepped,firstTab} from '../public/join-tabs-rules.js'

test('B1649: every look choice of the join screen is in exactly one tab, the name and the start place in none', () => {
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8')
  const selects=[...html.matchAll(/<select name="(\w+)"/g)].map(m=>m[1]).filter(n=>n!=='start')
  const fit=['preset','top','topColor','bottom','bottomColor','shoes','shoeColor'] // hair.js fitFields
  for(const name of [...selects,...fit,'character','hairColor'])assert.ok(groupOf(name),name)
  const all=groups.flatMap(g=>g.fields)
  assert.equal(new Set(all).size,all.length,'no field twice')
  for(const name of ['nickname','start'])assert.equal(groupOf(name),undefined,name)
  assert.deepEqual(groups.map(g=>g.name),['Keha','Juuksed','Riided','Lisad'])
  assert.ok(groups.every(g=>g.fields.length<=8),'a tab fits a phone screen under the character')
})
test('B1649: ‹ › go round the ends of a list, and the kept tab comes back only if it exists', () => {
  assert.equal(stepped(0,4,-1),3);assert.equal(stepped(3,4,1),0);assert.equal(stepped(1,4,1),2);assert.equal(stepped(0,0,1),0)
  assert.equal(firstTab('wear'),'wear');assert.equal(firstTab('nope'),'body');assert.equal(firstTab(null),'body')
})
test('B1649: join.js puts the look on tabs before the start picker, and the tools press the submit button', () => {
  const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
  const join=read('public/join.js')
  assert.ok(join.indexOf('joinTabs(form)')>join.indexOf('fitFields(')&&join.indexOf('joinTabs(form)')<join.indexOf('startPicker(form)'))
  for(const f of ['dev/shots.mjs','dev/cli.mjs','tests/check.mjs'])assert.ok(!/'#join button'/.test(read(f)),f)
  assert.ok(/b\.type='button'/.test(read('public/join-tabs.js')),'a tab or a step never submits the form')
})
