// B1447: cycle paths and cycle lanes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cycling,cycle,kinds as codes} from '../server/cycle.mjs'
import {kinds,lanes,lane,laneAt,lineAt,fits,taken,seen,marks,bicycle} from '../public/cycle-ways-rules.js'
import {laneOffset,laneMarks,network} from '../public/traffic.js'
import {pack,unpack} from '../public/rounds.js'

test('the tags say what kind of path it is and which side the lanes are on',()=>{
  assert.deepEqual(codes,kinds)
  assert.deepEqual(cycling({highway:'cycleway'},true),{path:[kinds.own,1]})
  assert.deepEqual(cycling({highway:'cycleway',foot:'designated',segregated:'no'},true),{path:[kinds.shared,0]})
  assert.deepEqual(cycling({highway:'path',bicycle:'designated',foot:'designated',segregated:'yes'},true),{path:[kinds.split,1]})
  assert.deepEqual(cycling({highway:'cycleway',foot:'yes',segregated:'yes','cycleway:surface:colour':'none'},true),{path:[kinds.split,0]})
  assert.equal(cycling({highway:'footway'}),null)
  assert.deepEqual(cycling({highway:'secondary',oneway:'yes','cycleway:right':'lane'},true),{lanes:[2,0]})
  assert.deepEqual(cycling({highway:'secondary','cycleway:both':'lane'}),{lanes:[1,1]})
  assert.deepEqual(cycling({highway:'secondary',oneway:'yes',cycleway:'lane'},true),{lanes:[2,0]})
  assert.deepEqual(cycling({highway:'tertiary',cycleway:'lane','cycleway:right:surface:colour':'none'},true),{lanes:[1,2]})
  assert.equal(cycling({highway:'tertiary','cycleway:both':'separate'},true),null)
})
test('a street takes the lanes of the mapped way along it, the sides turned when it runs the other way',()=>{
  const road={path:false,a:2,b:0,line:[[0,0],[60,0]]},path={path:true,a:3,b:1,line:[[0,9],[60,9]]},at=()=>[road,path]
  const [east,west,side,far]=cycle([{line:[[0,.3],[60,.3]],width:8,oneway:true,lanes:2},{line:[[60,0],[0,0]],width:7},{line:[[0,9],[60,9]],width:2},{line:[[0,30],[60,30]],width:7}],at)
  assert.deepEqual(east.cycle,[2,0]);assert.deepEqual(west.cycle,[0,2]);assert.deepEqual(side.bike,[3,1]);assert.ok(side.width<3)
  assert.equal(far.cycle,undefined);assert.equal(west.width,7);assert.equal(cycle([{line:[[0,0],[60,0]],width:7}],()=>[{...road,b:2}])[0].width,8)
})
test('the lane lies between the kerb line and the cars',()=>{
  for(const width of [8,9,12])for(const side of [1,-1]){
    const mid=laneAt(width,side)*side;assert.ok(mid+lane.width/2<width/2-.29);assert.ok(lineAt(width,side)*side<mid-lane.width/2)
  }
  assert.ok(fits(8,[2,2]));assert.ok(!fits(6,[2,2]));assert.deepEqual(taken(6,[2,2]),[0,0]);assert.deepEqual(taken(8,undefined),[0,0])
  const both={width:8,cycle:[2,2]},one={width:9,oneway:true,lanes:2,cycle:[2,0]}
  const car=1,[inner]=[8/2-lane.kerb-lane.width];assert.ok(laneOffset(both,0)+car<=inner+.01&&laneOffset(both,0)-car>=0)
  for(const k of [0,1]){const x=laneOffset(one,k);assert.ok(x+car<9/2-lane.kerb-lane.width&&x-car>-9/2,String(x))}
  // The dashed line stays between the two cars; metres to the left.
  const [m]=laneMarks(one);assert.ok(-m<laneOffset(one,0)&&-m>laneOffset(one,1));assert.deepEqual(laneMarks(both),[0])
  assert.equal(laneOffset({width:7},0),1.52)
})
test('a car coming the other way sees the lanes the other way round, also on streets from the server',()=>{
  const way={line:[[0,0],[50,0]],width:8,cycle:[2,0]},nodes=network([way]),e=[...nodes.values()][0][0]
  assert.deepEqual(seen(e,e.a),[2,0]);assert.deepEqual(seen(e,e.b),[0,2]);assert.equal(seen({a:[0,0],way:{}},[0,0]),undefined)
  assert.deepEqual(unpack(pack(way)).cycle,[2,0])
})
test('painted bicycles stand every 55 m, however the street is cut up, and are the size of a bicycle',()=>{
  const all=[];for(let d=0;d<300;d+=10)all.push(...marks(d,d+10));assert.deepEqual(all,marks(0,300));assert.equal(all.length,6)
  const pts=bicycle().flat(),span=i=>Math.max(...pts.map(p=>p[i]))-Math.min(...pts.map(p=>p[i]))
  assert.ok(span(0)>1.3&&span(0)<1.7&&span(1)>.9&&span(1)<1.2&&span(1)<lane.width);assert.equal(lanes.red,2)
})
