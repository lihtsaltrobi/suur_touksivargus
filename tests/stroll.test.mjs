// B1093 (M008): three speeds on the keyboard: CapsLock strolls, W walks, Shift sprints.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {share,slow} from '../public/stroll-rules.js'
import {WALK,SPRINT} from '../public/boost.js'
import {bindings} from '../public/controls-data.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1093 a slow walk about half the usual pace; Shift sprints over it; off, nothing changes', () => {
  assert.ok(slow>1.5&&slow<WALK*.6);assert.equal(WALK*share(true,false),slow)
  assert.equal(share(true,true),1);assert.equal(share(false,false),1);assert.ok(SPRINT>WALK)
})

test('B1093 CapsLock toggles it on foot, movement.js slows by it, and the Controls list says so', () => {
  const s=read('stroll.js'),m=read('movement.js')
  assert.ok(s.includes("e.code!=='CapsLock'||p.ride||w.game")&&s.includes('G.stroll=!G.stroll'))
  assert.ok(m.includes('*share(G.stroll,sprint)'))
  assert.ok(bindings.some(b=>b.keys.includes('CapsLock')&&/Aeglane kõnd/.test(b.text)))
  assert.match(read('features.js'),/import '\.\/stroll\.js' \/\/ B1093\r?\n/)
})
