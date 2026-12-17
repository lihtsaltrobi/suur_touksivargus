// B1146: a wet road holds less, and holds again once it has dried.
import test from 'node:test'
import assert from 'node:assert/strict'
import {wetness,hold,damp} from '../public/grip-rules.js'
import {forecast,weatherPeriod} from '../public/weather.js'
import {controls,vehicles} from '../public/motion.js'

const cars=Object.keys(vehicles).filter(type=>vehicles[type].mass&&vehicles[type].mass<5000) // lorries: trucks.test.mjs
// The same bend at the same speed: how far out the car is carried after two seconds of the same steering.
function bend(type,grip,speed=19){
  const p={ride:type,x:0,y:0,z:0,a:0,speed};let x=0,z=0
  for(let i=0;i<120;i++){
    const turn=controls(p,.3,1,false,1/60,0,1,grip),[X,Y]=p.move||[p.speed/60,0]
    x+=-Math.sin(p.a)*X-Math.cos(p.a)*Y;z+=-Math.cos(p.a)*X+Math.sin(p.a)*Y;p.a+=turn
  }
  return {a:p.a,z:-z,x:-x}
}
function stopping(type,grip,speed=20){
  const p={ride:type,x:0,y:0,z:0,a:0,speed};let d=0
  for(let i=0;i<900&&p.speed>.05;i++){controls(p,-1,0,false,1/60,0,1,grip);d+=Math.max(0,p.speed)/60}
  return d
}
test('the road soaks in the rain and dries within a few minutes after it',()=>{
  let last=0,wettest=0,driest=1
  for(let t=weatherPeriod*9;t<weatherPeriod*10;t+=1){
    const w=wetness(t,'spring'),rain=forecast(t,'spring').rain
    assert.ok(w>=0&&w<=1);if(rain>.45)assert.ok(w>.95);assert.ok(last-w<.06,'it does not dry at once')
    last=w;wettest=Math.max(wettest,w);driest=Math.min(driest,w)
  }
  assert.equal(wettest,1);assert.equal(driest,0)
  // The last shower of the storm ends about 245 s into the cycle; the sun is out again at 300 s.
  const at=s=>wetness(weatherPeriod*9+s,'spring')
  assert.ok(at(220)===1&&at(255)>.5&&at(300)<.25);assert.equal(at(400),0)
})
test('a winter street is never quite dry and worst in falling snow',()=>{
  const list=[];for(let t=0;t<weatherPeriod;t+=5)list.push(wetness(weatherPeriod+t,'winter'))
  assert.equal(Math.min(...list),damp);assert.equal(Math.max(...list),1)
  assert.ok(hold(damp)>.9&&hold(1)>=.69&&hold(0)===1)
})
test('the same bend is wider and the same stop longer on a wet road, and as before on a dry one',()=>{
  for(const type of cars){
    const dry=bend(type,1),wet=bend(type,hold(1))
    assert.deepEqual(dry,bend(type,undefined));assert.ok(wet.a<dry.a*.9,type+' turns less '+wet.a+' '+dry.a)
    const a=stopping(type,1),b=stopping(type,hold(1));assert.ok(b>a*1.1&&b<a*1.8,type+' stops in '+a+' and '+b)
  }
  for(const type of ['Bolt','Moto'])assert.ok(stopping(type,hold(1),10)>stopping(type,1,10)*1.2,type)
})
