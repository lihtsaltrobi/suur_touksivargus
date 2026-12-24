import test from 'node:test'
import assert from 'node:assert/strict'
import {choose,standing,arrival,allowance} from '../public/tile-build-rules.js'

const tile=(i,j,o={})=>({x:i*300,z:j*300,dirty:true,built:0,...o})
// The builder of city.js in short: a tile takes `frames` frames, one given up starts again. at(n) is where the player
// is on frame n. Returns the frames until every tile stands, or null when that never happens.
function run(tiles,frames,at,most=500){
  let hand=null
  for(let n=1;n<=most;n++){
    const [x,z]=at(n),{next,drop}=choose(tiles,hand?.t,x,z)
    if(drop){hand.t.dirty=true;hand=null}
    if(!hand&&next){hand={t:next,left:frames};next.dirty=false}
    if(hand&&--hand.left<=0){hand.t.built=n;hand=null}
    if(tiles.every(t=>t.built&&!t.dirty))return n
  }
  return null
}

test('B1731: two missing tiles by a border are both built, however many frames one takes',()=>{
  for(const x of [130,149,150,151,170])for(const frames of [1,2,7,40]){
    const n=run([tile(0,0),tile(1,0)],frames,()=>[x,20])
    assert.equal(n,2*frames,`at ${x} m, ${frames} frames a tile`)
  }
})

test('B1731: so are four at a corner, and with the player going to and fro over the border',()=>{
  assert.equal(run([tile(0,0),tile(1,0),tile(0,1),tile(1,1)],9,()=>[149,152]),36)
  assert.ok(run([tile(0,0),tile(1,0)],9,n=>[150+15*Math.sin(n/20),0]))
})

test('B1731: the nearest waiting tile comes first; a missing one takes over only when it is nearer and close',()=>{
  const here=tile(0,0),east=tile(1,0,{dirty:false}),list=[here,east]
  assert.equal(choose([tile(2,0),here],undefined,20,0).next,here)
  assert.deepEqual(choose(list,east,140,0),{next:here,drop:true})
  assert.equal(choose(list,east,160,0).drop,false,'the one in hand is nearer')
  here.built=1
  assert.equal(choose(list,east,140,0).drop,false,'a tile that only needs a rebuild waits')
  // Neither is within 40 m: the one in hand is finished first.
  const far=tile(3,0),hand=tile(4,0,{dirty:false})
  assert.equal(choose([far,hand],hand,0,0).drop,false)
  assert.ok(standing(far,711,0,40)&&!standing(far,709,0,40))
})

test('B1731: a half-built tile with new data or left behind is given up',()=>{
  const t=tile(0,0),o=tile(1,0,{built:1,dirty:false})
  assert.deepEqual(choose([t,o],t,0,0),{next:t,drop:true})
  t.dirty=false
  assert.deepEqual(choose([o],t,0,0),{next:undefined,drop:true})
  assert.deepEqual(choose([t,o],t,0,0),{next:undefined,drop:false})
  assert.deepEqual(choose([o],undefined,0,0),{next:undefined,drop:false})
})

test('B1735: driving on, the tile ahead is built before those beside the road, and one stood on before all',()=>{
  const row=[tile(1,-1),tile(1,0),tile(1,1)],side=tile(0,1)
  // At 14 m/s to the east, 8 s ahead: past the border of tile 0 the next column's middle comes first, then its sides.
  assert.equal(choose([...row,side],null,20,100).next,side,'on foot the nearest')
  assert.equal(choose([...row,side],null,20,100,20+112,100).next,row[1],'at speed the one ahead')
  // The player's own missing tile, though another lies nearer to the point ahead.
  const own=tile(0,0)
  assert.equal(choose([own,...row],null,100,0,250,0).next,own)
  assert.equal(choose([own,...row],row[1],100,0,250,0).drop,true)
  own.dirty=false
  assert.equal(choose([own,...row],own,100,0,250,0).drop,false,'and it is not given up')
  // B1879: high up and fast the missing one below comes after those ahead, and throws none of them out.
  own.dirty=true
  assert.deepEqual(choose([own,...row],row[1],100,0,480,0,true),{next:row[1],drop:true});row[1].dirty=false
  assert.equal(choose([own,...row],row[1],100,0,480,0,true).drop,false);row[1].dirty=true
  // Two missing ones by a border at speed: both are built.
  assert.equal(run([tile(0,0),tile(1,0)],9,()=>[149,20]),18)
})

test('B1837: the time until a tile is reached, going straight on',()=>{
  assert.equal(arrival(tile(0,0),0,0,14,0),0,'on it');assert.ok(Math.abs(arrival(tile(1,0),100,0,14,0)-10/14)<1e-9)
  assert.ok(Math.abs(arrival(tile(2,0),0,0,14,0)-410/14)<1e-9)
  assert.equal(arrival(tile(-1,0),100,0,14,0),Infinity,'behind');assert.equal(arrival(tile(1,2),0,0,14,0),Infinity,'beside the way')
  assert.equal(arrival(tile(2,0),0,0,3,0),Infinity,'on foot');assert.ok(Math.abs(arrival(tile(1,1),0,0,10,10)-11)<1e-9,'over a corner')
})
test('B1837: on a drive the missing tile ahead comes before one beside the road that is nearer',()=>{
  // The case of the freeze: at 784,699 going west, 600,900 beside the way and 300,600 on it.
  const side=tile(2,3),ahead=tile(1,2),here=tile(3,2,{built:1,dirty:false}),mid=tile(2,2,{built:1,dirty:false}),all=[side,ahead,here,mid]
  assert.equal(choose(all,undefined,784,699,784-14*8,699).next,side,'by distance alone')
  assert.equal(choose(all,undefined,784,699,784-14*8,699,false,{vx:-14}).next,ahead)
  // A built tile with new data is no hurry, wherever it lies.
  assert.equal(choose([{...ahead,built:5},side],undefined,784,699,784-14*8,699,false,{vx:-14}).next.x,600)
})
test('B1837: the tile in hand goes for the one ahead once, only while little is done and time is short',()=>{
  const side=tile(2,3,{dirty:false}),ahead=tile(1,2),go=(o,hand=side)=>choose([hand,ahead],hand,784,699,784-14*8,699,false,{vx:-14,...o}).drop
  assert.equal(go({done:.2,late:true}),true);assert.equal(go({done:.7,late:true}),false);assert.equal(go({done:.2,late:false}),false)
  assert.equal(go({done:.2,late:true},{...side,spared:true}),false)
  ahead.dirty=false
  assert.equal(choose([side,ahead],ahead,784,699,672,699,false,{vx:-14,done:.1,late:true}).drop,false,'the one ahead is in hand')
})
test('B1837: a slow machine builds a share of its frame, more when the tile ahead would be late',()=>{
  const usual={under:false,soon:false,rushing:false,first:false,built:9}
  assert.equal(allowance({...usual,pace:16}),3);assert.equal(allowance({...usual,pace:80}),8)
  assert.equal(allowance({...usual,pace:16,left:600,eta:20}),3,'a quick machine has time enough')
  const due=allowance({...usual,pace:80,left:2700,eta:8});assert.ok(due>30&&due<45,due+'')
  assert.equal(allowance({...usual,pace:80,left:9000,eta:2}),60);assert.equal(allowance({...usual,soon:true,pace:80,left:9000,eta:2}),60)
  assert.equal(allowance({...usual,under:true,on:false}),250);assert.equal(allowance({...usual,under:true,on:true}),Infinity)
})
test('B1982: in a frame that shows a picture of its own the build takes what is left of it, a hurried one what it must',()=>{
  const slow={pace:33,built:8}
  assert.equal(allowance({...slow,cap:6}),6)
  assert.equal(allowance({...slow,cap:-4}),3,'it never stands still')
  assert.equal(allowance({...slow,cap:2,soon:true}),8)
  assert.ok(allowance({...slow,cap:2,soon:true,left:900,eta:2})>15,'the street ahead must stand in time')
  assert.equal(allowance({...slow,cap:2,under:true}),Infinity)
})
