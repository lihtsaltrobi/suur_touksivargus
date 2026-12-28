// B1174 (M106): control schemes on the keyboard: WASD, Arrows, swapping any two keys, and back to the usual.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {presets,swap,clean,logical,physical,named,shown,keyOf,movable} from '../public/key-scheme-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1174 a swap trades what two keys do, a second swap undoes it, and no action is lost', () => {
  const m=swap({},'KeyE','KeyQ')
  assert.deepEqual(m,{KeyE:'KeyQ',KeyQ:'KeyE'});assert.equal(logical(m,'KeyQ'),'KeyE');assert.equal(physical(m,'KeyE'),'KeyQ')
  assert.deepEqual(swap(m,'KeyQ','KeyE'),{})
  const a=swap(presets.arrows,'KeyW','KeyF') // W did the up arrow's job; now F does, and W does F's
  assert.equal(logical(a,'KeyF'),'ArrowUp');assert.equal(logical(a,'KeyW'),'KeyF');assert.equal(logical(a,'ArrowUp'),'KeyW')
  assert.equal(new Set(Object.values(a)).size,Object.keys(a).length)
  assert.deepEqual(swap({},'Escape','KeyE'),{},'Esc stays');assert.deepEqual(swap({},'ShiftLeft','KeyE'),{})
  assert.ok(!movable.test('Tab')&&movable.test('Digit4')&&movable.test('ArrowLeft'))
})

test('B1174 the Arrows scheme moves on the arrows, and a stored scheme must be a proper swap table', () => {
  assert.equal(logical(presets.arrows,'ArrowUp'),'KeyW');assert.equal(logical(presets.arrows,'KeyD'),'ArrowRight')
  assert.equal(named(presets.arrows),'arrows');assert.equal(named({}),'wasd');assert.equal(named(swap({},'KeyE','KeyQ')),null)
  assert.deepEqual(clean(presets.arrows),presets.arrows)
  for(const bad of [{KeyQ:'KeyE'},{Escape:'KeyE',KeyE:'Escape'},[1],'x',null,{KeyQ:'KeyE',KeyE:'KeyE'}])assert.deepEqual(clean(bad),{})
})

test('B1174 hints show the player\'s own key, and the text a moved key types', () => {
  assert.equal(shown('E',{}),'E');assert.equal(shown('E',swap({},'KeyE','KeyQ')),'Q')
  assert.equal(shown('W',presets.arrows),'↑');assert.equal(shown('Space',presets.arrows),'Space');assert.equal(shown(undefined),undefined)
  assert.equal(keyOf('KeyQ'),'q');assert.equal(keyOf('Digit3'),'3');assert.equal(keyOf('Minus'),'-')
})

test('B1174 only real key presses pass through the scheme, before every other listener; the pad keeps its marks', () => {
  const k=read('key-scheme.js'),f=read('features.js')
  assert.match(k,/for\(const type of \['keydown','keyup'\]\)window\.addEventListener\(type,e=>\{\r?\n  if\(!e\.isTrusted\|\|/)
  assert.ok(/\nfor\(const type of/.test(k)&&!k.includes('onSetup(()'),'added as the module loads, before onSetup listeners')
  assert.ok(k.includes("if(!pick&&document.querySelector('.win[open]'))return"),'B2040: in a window the arrows go from line to line')
  assert.ok(f.indexOf("import './key-scheme.js'")>0)
  assert.ok(read('hud.js').includes("const g=glyph(prompt?.[0]),mark=prompt?String(g!==prompt[0]?g:shown(g)):''"))
  const c=read('controls.js')
  assert.ok(c.includes('map.get(logical(scheme.map,code))')&&c.includes('physical(scheme.map,k0)||k0')&&c.includes('export function keysPart()'))
})
