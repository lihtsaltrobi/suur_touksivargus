// B2139: nothing of the street stands in the way of a tram or a train. The rule by itself, and tiles built with the game's own
// code and measured with the cars themselves (tools/track-clear.mjs; by hand that goes through the whole town).
import test from 'node:test'
import assert from 'node:assert/strict'
import {KINDS,laying,nearest,joined,strip} from '../public/track-way-rules.js'
import {trackAt,onTrack,onCrossing,inTheWay as barred} from '../public/track-way.js'
import {newRuns,offTracks} from '../server/driven-lines.mjs'
import {finish} from '../public/build-steps.js'

const way=o=>finish(laying({x:0,z:0,...o}))
test('a straight track keeps 1.8 m free on both sides, a curve the swing of the cars more',()=>{
  const straight=way({trams:[[[-100,0],[100,0]]]})
  assert.ok(nearest(straight,0,1.7,.1).gap<0)
  assert.equal(nearest(straight,0,1.95,.1),null)
  const bend=[];for(let a=0;a<=90;a+=5)bend.push([20*Math.sin(a*Math.PI/180),20-20*Math.cos(a*Math.PI/180)])
  const widths=strip({line:bend},'tram').filter((_,i)=>i%5===4),bow=KINDS.tram.chord**2/8/20
  assert.ok(Math.max(...widths)>KINDS.tram.clear+bow*.8,'the bow of the chord is added')
  assert.ok(Math.max(...widths)<KINDS.tram.clear+bow*1.6)
  assert.equal(way({}),null,'no track, nothing to ask')
})

test('pieces the server cut keep the swing at the cut',()=>{
  const bend=[];for(let a=0;a<=90;a+=5)bend.push([20*Math.sin(a*Math.PI/180),20-20*Math.cos(a*Math.PI/180)])
  const cut=joined([bend.slice(0,10),bend.slice(9)]).flatMap(l=>strip(l,'tram')),whole=strip({line:bend},'tram')
  assert.equal(cut.length,whole.length)
  for(let i=0;i<cut.length;i++)assert.ok(Math.abs(cut[i]-whole[i])<.02)
})

test('the tile answers for its tracks, the lines driven beside them and its crossings',()=>{
  const t={x:0,z:0,rails:[],trams:[[[-100,0],[100,0]]],driven:{trams:[[[-100,8],[100,8]]]},ways:[],stops:[],crossWalks:[{x:30,z:40,dx:1,dz:0,hw:4,half:2}]}
  assert.ok(onTrack(t,0,1.5)&&onTrack(t,0,8.5)&&!onTrack(t,0,4))
  const at=trackAt(t,10,1,2)
  assert.ok(Math.abs(at.nx)<1e-9&&at.nz===1&&Math.abs(at.gap+.8)<1e-9,'straight out from the track')
  assert.ok(onCrossing(t,30,44)&&!onCrossing(t,34,44)&&barred(t,30,40)&&!barred(t,60,40))
})

test('the driven lines: each stretch once, and only those off the tracks',()=>{
  const a=[[0,0],[50,0],[100,0],[150,0]],b=[[0,0],[50,0],[100,0],[100,50]]
  assert.deepEqual(newRuns([a,a]),[a])
  assert.deepEqual(newRuns([a,b])[1],[[50,0],[100,0],[100,50]],'with a lead-in for the swing')
  assert.deepEqual(offTracks([a],[[[-10,.1],[200,.1]]]),[])
  assert.deepEqual(offTracks([a],[[[-10,3],[200,3]]]),[a])
})

// The worst places before: big advert screens over the rails, posts, benches and trees (the counts are from before the rule).
for(const [i,j,had] of [[0,-1,39],[4,1,66],[4,-2,5],[-11,-7,45],[-20,29,6]])test('nothing in the way in tile '+i+','+j+' (it had '+had+')',{timeout:240000},async()=>{
  const {build}=await import('../tools/tile-world.mjs'),{inTheWay,swept}=await import('../tools/track-clear.mjs'),{t}=await build(i,j)
  assert.ok(swept(t),'a track runs through it')
  assert.ok(t.things.length>20,'and it has a street')
  assert.deepEqual(inTheWay(t),[])
})

test('the check sees a post put on the rails',{timeout:240000},async()=>{
  const {build}=await import('../tools/tile-world.mjs'),{inTheWay}=await import('../tools/track-clear.mjs'),{t}=await build(-11,-7)
  const line=t.trams.find(l=>l.some(([x,z])=>Math.hypot(x-t.x,z-t.z)<130)),[x,z]=line.find(([x,z])=>Math.hypot(x-t.x,z-t.z)<130)
  t.things.push({kind:'post',x,z,y:t.height(x,z),solids:[]})
  assert.deepEqual(inTheWay(t).map(o=>o.what),['post'])
})
