import test from 'node:test'
import assert from 'node:assert/strict'
import {under,steps,prints,leaves} from '../public/surface-rules.js'
import {strength,bend} from '../public/wind-rules.js'

test('what is under the feet follows the place, the season and the weather',()=>{
  assert.equal(under({}),'grass');assert.equal(under({snow:true}),'snow');assert.equal(under({road:true}),'asphalt')
  assert.equal(under({road:true,snow:true}),'slush');assert.equal(under({road:true,rain:.6}),'wet');assert.equal(under({ice:true,snow:true}),'ice')
  assert.equal(under({city:false,snow:true}),'floor');assert.equal(under({raised:true,snow:true,road:true}),'floor')
})
test('every surface has its own short step sound',()=>{
  const all=[{},{snow:true},{road:true},{road:true,snow:true},{road:true,rain:1},{ice:true},{city:false}].map(under)
  assert.equal(new Set(all).size,7)
  for(const k of all)for(const [delay,hz,spread,q,loud,length] of steps[k])assert.ok(delay+length<.22&&hz>200&&hz+spread<5000&&q>0&&loud<=.6,k)
  assert.equal(new Set(all.map(k=>JSON.stringify(steps[k]))).size,7)
})
test('only snow keeps prints, further apart at a run',()=>{
  assert.deepEqual(['snow','slush','ice','grass','floor','asphalt'].map(leaves),[true,false,false,false,false,false])
  assert.ok(prints.apart(8)>prints.apart(2)&&prints.apart(2)>.6&&prints.most>=300)
})
test('the wind moves the crown and not the foot, more in a storm, and never far',()=>{
  assert.ok(strength({cloud:1,rain:1,name:'Tuisk'})>strength({cloud:.4})&&strength({})>0)
  const power=strength({cloud:1,rain:1,flash:1,name:'Äike'});let top=0
  for(let t=0;t<400;t+=.1){assert.ok(bend(20,30,.9,t,power)===0);top=Math.max(top,Math.abs(bend(20,30,6.5,t,power)));assert.ok(Math.abs(bend(20,30,6.5,t,power)-bend(20,30,6.5,t+1/60,power))<.02)}
  assert.ok(top>.12&&top<.6,String(top))
  assert.ok(Math.abs(bend(0,0,6,50,1)-bend(60,0,6,50,1))>.001,'trees do not move as one')
})
