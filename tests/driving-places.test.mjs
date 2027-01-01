// B2388: the traffic of several places for some minutes (dev/jam-sim.mjs, the game's own steps): nobody's rear axle goes sideways, nobody turns on the spot,
// nobody leaps, round the fences of holes in the street too, and it flows. Each place in its own process: the map is big.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const sim=fileURLToPath(new URL('../dev/jam-sim.mjs',import.meta.url)),root=fileURLToPath(new URL('..',import.meta.url))
for(const [name,at,least] of [['the centre','541,594',5],['Lasnamäe','6000,900',8],['the Muuga road','12852,-5730',12],['Rakvere','91274,5983',8]]){
  test('two minutes of '+name+': everybody goes where the wheels take it',()=>{
    const r=spawnSync(process.execPath,['--max-old-space-size=2048',sim,'--root',root,'--at='+at,'--minutes','2','--starts','1','--works','3','--list','2','--strict'],{encoding:'utf8',timeout:200e3,cwd:root})
    assert.equal(r.status,0,r.stdout+r.stderr.slice(-1500))
    const of=(what,s=r.stdout)=>+new RegExp(what+'\\s+([\\d.]+)').exec(s)[1]
    assert.ok(of('cars')>2,'there is traffic: '+r.stdout)
    assert.ok(of('km/h')>least,'it flows: '+r.stdout)
    assert.equal(of('into the fences:'),0,r.stdout)
  })
}
