// B1132 (M050), B1133 (M051): the view settings: look speed, swapped up and down, camera shake.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {range,percent,scaled} from '../public/camera-settings-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1132 B1133 a saved value is kept within its range, anything else is the usual', () => {
  assert.equal(percent('lookSpeed',null),100);assert.equal(percent('lookSpeed','abc'),100);assert.equal(percent('lookSpeed',''),100)
  assert.equal(percent('lookSpeed','150'),150);assert.equal(percent('lookSpeed',5),range.lookSpeed[0]);assert.equal(percent('lookSpeed',999),range.lookSpeed[1])
  assert.equal(percent('shake','0'),0,'shake can be turned off');assert.equal(percent('shake',null),100);assert.equal(percent('shake',140),100)
})

test('B1132 the look step scales with the speed and swaps up and down when asked', () => {
  assert.deepEqual(scaled(10,4,100,false),[10,4])
  assert.deepEqual(scaled(10,4,200,false),[20,8])
  assert.deepEqual(scaled(10,4,50,true),[5,-2])
})

test('B1132 B1133 every look goes through the settings and every shake is scaled by them', () => {
  const input=read('input.js'),view=read('view.js'),ride=read('ride-camera.js')
  const look=input.slice(input.indexOf('export function look('))
  assert.ok(look.split('\n')[1].includes('[dx,dy]=scaled(dx,dy,lookSpeed(),invertY())'),'first thing in look()')
  assert.ok(view.includes('const jolt=G.shake*shakeAmount()')&&!/\(Math\.random\(\)-\.5\)\*G\.shake/.test(view))
  assert.ok(ride.includes('*shakeAmount(),s.t)'))
})

// B1131 (M049): the horizon stays straight: no camera rolls, except the plane's cockpit and the shaking chase camera,
// and those two only while "Horisont alati otse" is off.
test('B1131 no camera rolls the horizon unless the setting allows it', async () => {
  const {readdirSync}=await import('node:fs')
  const dir=new URL('../public/',import.meta.url),rolls=[]
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.js'))){
    const text=readFileSync(new URL(f,dir),'utf8')
    for(const line of text.split(/\r?\n/)){
      for(const m of line.matchAll(/camera\.rotation\.set\(([^;]*?),'YXZ'\)/g)){
        const args=m[1];let depth=0,last=0
        for(let i=0;i<args.length;i++){const c=args[i];if(c==='('||c==='[')depth++;else if(c===')'||c===']')depth--;else if(c===','&&!depth)last=i}
        const roll=args.slice(last+1).trim()
        if(roll!=='0'&&!roll.startsWith('levelHorizon()?0:'))rolls.push(f+': '+roll)
      }
      for(const m of line.matchAll(/camera\.rotation\.z=([^;}]*)/g))if(!m[1].startsWith('levelHorizon()?0:'))rolls.push(f+': z='+m[1])
      if(/camera\.up\.set\(/.test(line))rolls.push(f+': camera.up')
    }
  }
  assert.deepEqual(rolls,[])
  const mod=readFileSync(new URL('camera-settings.js',dir),'utf8')
  assert.ok(mod.includes("flag('levelHorizon',{tab:'kaamera'")&&mod.includes("levelHorizon:saved('levelHorizon')==='1'"),'a switch, kept, off at first')
})
