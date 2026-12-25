import test from 'node:test'
import assert from 'node:assert/strict'
import {controls} from '../public/motion.js'

test('B1997 a loaded lorry needs 40-48 m to stop from 80 km/h, a car about 25',()=>{
  const stop=ride=>{const p={ride,x:0,y:0,z:0,a:0,speed:80/3.6};let s=0;for(let i=0;i<900&&p.speed>.3;i++){controls(p,-1,0,false,1/60);s+=Math.abs(p.speed)/60}return s}
  for(const ride of ['Truck','Rig','Timber'])assert.ok(stop(ride)>40&&stop(ride)<48,ride+' '+stop(ride))
  assert.ok(stop('Car')<27)
})
