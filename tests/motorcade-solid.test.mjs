// B1918: the motorcade's cars stop one on foot and one at the wheel as the traffic does.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1918: the motorcade cars are among the walking solids and the traffic a vehicle meets', () => {
  const rides=src('rides.js'),solids=rides.slice(rides.indexOf('export function vehicleSolids'),rides.indexOf('// Prompts for vehicles')),meet=rides.slice(rides.indexOf('export function around'),rides.indexOf('export const standingRides'))
  assert.match(solids,/motorcadeCars\(\)/)
  assert.match(meet,/motorcadeCars\(\)/)
  const m=src('motorcade.js')
  assert.match(m,/export const motorcadeCars=/)
  // only the cars that are on the street, and not the SUV taken as a stolen car
  assert.match(m,/k\.o\.visible&&!k\.taken/)
})
