// B1989: the welcome screen is lit as the game is, so the programs made there are the game's own.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {strength,mirrorStrength,keyOf,needsRegen,skylight} from '../public/skylight-rules.js'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('the welcome screen is lit before each of its pictures, and by skylit() as in play',()=>{
  assert.match(src('join.js'),/welcomeLight\(\);plain\(renderer,scene,camera\)/)
  const own=src('view.js').match(/export function welcomeLight\(\)\{([\s\S]*?)\n\}/)[1]
  assert.match(own,/skylit\(sky,\{day:1,/)
  assert.match(own,/quality:level\(\)/,'the player\'s own tier: G.quality is 0, the best, until the first frame of play')
  assert.match(src('skylight.js'),/pick\(passed,at\.quality\?\?G\.quality\)/)
  assert.doesNotMatch(own,/eye/,'no houses in the glass: none is worked out before the game')
})
test('its light is that of a clear noon, and the first picture of the game draws its own over it',()=>{
  const way={x:.08,y:.53,z:.84},noon={day:1,snow:true,way,sun:0xfff0cc,power:2.1}
  assert.ok(strength(noon)>0&&mirrorStrength(noon)===1)
  assert.ok(skylight(noon).sh.flat().every(Number.isFinite))
  const night=keyOf({day:0,cloud:.4,snow:true,way:{x:0,y:-.4,z:.9}})
  assert.equal(needsRegen(keyOf(noon),night,2),true,'joining at night, once the pause between two maps is over')
})
test('the other tier\'s programs are still made only when a switch is due',()=>{
  const sky=src('skylight.js')
  assert.match(sky,/variant\('skylight'.*asked:true/)
  assert.equal(sky.match(/prepare\('skylight'\)/g).length,1)
  assert.match(sky,/if\(tier===null\)\{tier=want;return\}/,'the first call takes the tier, it does not switch')
  assert.doesNotMatch(src('join.js'),/prepare|ahead|compile/)
})
