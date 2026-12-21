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
  assert.ok((read('public/join-tabs.js').match(/\.type='button'/g)||[]).length>=2,'a tab or a pick never submits the form')
})

test('B1655: colours are swatches, man/woman and body shape a switch, height and weight a slider, the rest cards with pictures', async () => {
  const {kindOf,swatches,skinTones,iconOf}=await import('../public/join-tabs-rules.js')
  const {wear,tops,bottoms,shoes,cuts,shades,shapes}=await import('../public/appearance.js')
  for(const n of ['skin','topColor','bottomColor','shoeColor'])assert.equal(kindOf(n),'swatch',n)
  for(const n of ['model','shape'])assert.equal(kindOf(n),'switch',n)
  for(const n of ['tall','mass'])assert.equal(kindOf(n),'slider',n)
  for(const n of ['hair','gear','bag','jewel','preset','top','bottom','shoes'])assert.equal(kindOf(n),'cards',n)
  assert.equal(swatches('topColor').length,shades.length);assert.equal(swatches('topColor')[0],null,'0 is the jacket colour')
  const art=readFileSync(new URL('../public/person-art.js',import.meta.url),'utf8')
  assert.ok(art.includes('['+skinTones.map(c=>'0x'+c.toString(16)).join(',')+']'),'the skin swatches are the drawn tones')
  for(const t of [...wear.gear,...wear.bag,...wear.jewel,...wear.outfit,...tops,...bottoms,...shoes,...cuts,...shapes,'Mees','Naine','Oma valik'])assert.notEqual(iconOf(t),'•',t)
})
