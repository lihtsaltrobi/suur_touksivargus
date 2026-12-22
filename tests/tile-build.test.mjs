import test from 'node:test'
import assert from 'node:assert/strict'
import {choose,standing} from '../public/tile-build-rules.js'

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
