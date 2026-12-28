// B2140: the picture of the controller says what the game does, and any trade of buttons keeps every action.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {B,moved,count,movable,order,plain,isPlain,clean,mark,read} from '../public/pad-buttons.js'
import {states,sides,does,at,traded} from '../public/pad-panel-rules.js'
import {streetKey} from '../public/pad-street-rules.js'
test('every button that has a key has words in every state',()=>{
  for(const [s] of states)for(const i of sides.flat())assert.equal(typeof does(s,i),'string',s+' '+i)
  for(const [s] of states)if(s!=='window'&&s!=='map')for(const i of [B.square,B.create,B.options])assert.ok(does(s,i),s+' '+i)
  assert.equal(new Set(sides.flat()).size,16);assert.equal(streetKey(B.triangle,'foot'),'KeyF');assert.match(at('foot',B.triangle),/haara/)
})
test('two buttons trade places, in the reading, the marks and the picture, and back',()=>{
  order(traded(B.circle,B.triangle));assert.equal(isPlain(),false)
  assert.match(at('foot',B.circle),/haara/);assert.equal(mark(B.triangle,true),'B')
  const down=Array(count).fill(false);read({buttons:Array.from({length:count},(_,i)=>({pressed:i===B.circle,value:0}))},down);assert.deepEqual([down[B.triangle],down[B.circle]],[true,false])
  // A chain of trades is still an order with everything in it, as kept and read again.
  order(traded(B.circle,B.r1));order(traded(B.r1,B.cross));assert.deepEqual(clean([...moved]),[...moved]);assert.equal(new Set(moved).size,count)
  for(const i of sides.flat())assert.equal(at('foot',i)===undefined,false)
  assert.equal(traded(B.options,B.cross),null);assert.equal(movable(B.options),false)
  assert.deepEqual(clean([1,2]),plain());assert.deepEqual(clean('x'),plain());order(plain());assert.equal(isPlain(),true)
})
