// B1313: a gentle vignette (vignette-rules.js, the #vignette layer).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {strength,most} from '../public/vignette-rules.js'

test('gentle by day, a little more at night and at speed in a vehicle, never heavy', () => {
  assert.equal(strength({day:1}),.16)
  assert.ok(strength({day:0})>strength({day:.5})&&strength({day:.5})>strength({day:1}))
  assert.ok(strength({day:1,speed:30,ride:true})>strength({day:1,speed:5,ride:true}))
  assert.equal(strength({day:1,speed:30,ride:false}),.16,'running is not a vehicle')
  assert.equal(strength({day:1,speed:5,ride:true}),.16,'slow driving is like standing')
  assert.ok(most<=.35,'at most '+most)
  assert.equal(strength({day:NaN}),.16);assert.equal(strength(),.16)
})

test('the layer lies between the view and the HUD, lets clicks through and is hidden while joining', () => {
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8')
  assert.ok(html.indexOf('<canvas id="game">')<html.indexOf('id="vignette"'),'after the canvas')
  const rule=css.match(/#vignette\{([^}]*)\}/)[1]
  assert.match(rule,/pointer-events:none/);assert.match(rule,/z-index:0/);assert.match(rule,/transparent 55%/)
  const hud=readFileSync(new URL('../public/screen.css',import.meta.url),'utf8')
  assert.match(hud,/#state,#tasks,#notes[^{]*\{[^}]*z-index:1/,'the HUD stays above it')
  assert.match(css,/\.joining>:not\(#game,#join,#update,noscript\)\{display:none\}/,'hidden on the join page')
})
