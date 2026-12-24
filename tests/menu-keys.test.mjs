// B1155 (M086): a list of answers (hud.js choose) takes E, Enter and the arrows like the ☰ Tegevused list, and a key it
// used up goes no further, so the same E never opens the list again. Checked in the browser: holding W through a list,
// Escape, E, arrow and Enter, and a mouse click (no shot); here the wiring.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
test('B1155 the first answer has the focus, so Enter takes it and the × is not the default',()=>{
  const h=src('hud.js');assert.ok(h.includes('buttons.find(b=>!b.disabled)?.focus()'));assert.ok(h.includes("b.onclick=()=>{panel.close();run()}"))
})
test('B1155 E takes the focused answer and the arrows go round the answers that can be taken',()=>{
  const h=src('hud.js')
  assert.ok(h.includes("if(!panel.open||!['KeyE','ArrowUp','ArrowDown'].includes(k))return false"))
  assert.ok(h.includes("content.querySelectorAll('#choose button:not(:disabled)')"))
  assert.ok(h.includes("return {key(k){if(!still()&&answerKey(k))return true;if(choosing(k))return true;"))
})
test('B1155 a key the list used up stops there; with a list open every other key stops there too',()=>{
  assert.ok(src('keys.js').includes('onKey(20,e=>{if(ui.key(e.code))return true;if(ui.modal){releaseMouse();return true}})'))
  assert.ok(src('actions.js').includes("if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)e.target.closest('button')?.click()}"),'the same as ☰ Tegevused')
})
