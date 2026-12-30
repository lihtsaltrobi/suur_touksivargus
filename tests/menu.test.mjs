// B1574: the ☰ menu that replaced the bottom bar, its shortcuts, and the first minutes' hint line.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {entries,entryFor,tutorialLine,TUTORIAL} from '../public/menu-rules.js'
import {bindings,keyName} from '../public/controls-data.js'
import {browser} from './helpers/browser.mjs'

const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8')
const sheet=html.slice(html.indexOf('<dialog id="menu"'),html.indexOf('</dialog>',html.indexOf('<dialog id="menu"')))

test('every menu entry is a button in #menu with its key written on it, and no bottom bar is left',()=>{
  const buttons=[...sheet.matchAll(/<button id="(\w+)" data-key="(\w+)"[^>]*>(.*?)<\/button>/g)].map(m=>({id:m[1],key:m[2],body:m[3]}))
  assert.deepEqual(buttons.map(b=>b.id),entries.map(e=>e.id))
  for(const e of entries){
    const b=buttons.find(b=>b.id===e.id)
    assert.equal(b.key,e.key,e.id)
    assert.ok(b.body.includes('<kbd>'+e.cap+'</kbd>')&&b.body.includes(e.label),e.id)
    assert.equal(keyName(e.key),e.cap)
    assert.ok(bindings.some(x=>x.keys.includes(e.key)),e.key+' is in the controls list')
  }
  const footer=html.slice(html.indexOf('<footer>'),html.indexOf('</footer>'))
  assert.deepEqual([...footer.matchAll(/<button id="(\w+)"/g)].map(m=>m[1]),['menuButton'])
  assert.ok(footer.includes('id="unread"'),'the phone dot sits on ☰')
  assert.ok(sheet.includes('class="dot"'),'and on the Telefon entry')
  assert.ok(bindings.some(x=>x.keys.includes('Tab')),'Tab is in the controls list')
})
test('the entries are the old bar plus Tegevused; only Heli and Muusika keep the menu open',()=>{
  assert.deepEqual(entries.map(e=>e.key).sort(),['Enter','F2','KeyC','KeyE','KeyH','KeyI','KeyM','KeyN','KeyO','KeyV'])
  assert.deepEqual(entries.filter(e=>e.stay).map(e=>e.id),['sound','music'])
  assert.equal(entryFor('KeyM').id,'openMap');assert.equal(entryFor('KeyW'),null);assert.equal(entryFor('Tab'),null)
})
test('the hint line steps through for the first minutes and then is gone',()=>{
  assert.match(tutorialLine(false,0),/WASD/)
  assert.match(tutorialLine(true,0),/pöial/)
  assert.notEqual(tutorialLine(false,0),tutorialLine(false,TUTORIAL.step))
  assert.ok([0,1,2,3].some(i=>/Tab/.test(tutorialLine(false,i*TUTORIAL.step))))
  assert.ok([0,1,2,3].some(i=>/☰/.test(tutorialLine(true,i*TUTORIAL.step))))
  assert.equal(tutorialLine(false,TUTORIAL.shown),null,'B2272: said, then gone, on every device')
  assert.equal(tutorialLine(false,TUTORIAL.seconds),null)
  assert.equal(tutorialLine(true,NaN),null)
  for(let i=0;i<4;i++){assert.doesNotMatch(tutorialLine(false,i*TUTORIAL.step,'xbox'),/WASD|Klõps|Tab|hiir/);assert.doesNotMatch(tutorialLine(false,i*TUTORIAL.step,'ps'),/WASD|Klõps|Tab|hiir/)}
})
test('Tab is its own key hook, ahead of the window keys (20) that stop at an open dialog',async()=>{
  browser()
  const {testObject}=await import('../public/game.js')
  await import('../public/features.js')
  const keys=testObject().hooks.chain('key')
  const tab=keys.filter(h=>h.at.startsWith('menu.js'))
  assert.equal(tab.length,1)
  assert.ok(tab[0].order<20)
  assert.equal(tab[0].fn({code:'KeyM'}),undefined,'other keys pass')
})
