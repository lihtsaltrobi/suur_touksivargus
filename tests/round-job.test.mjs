// B1982: the rounds of a tile's cars found by the tile worker that laid its streets (round-job-rules.js): the same ways as the
// page finds itself, handed over as numbers, and the page's own when there is no worker.
import {unpack} from '../public/quick-lists.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {netOf,ask,roundOf,layRounds,waysOf,LENGTH} from '../public/round-job-rules.js'
import {drive,onWay} from '../public/traffic.js'
import {least} from '../public/trucks-rules.js'
import {finish} from '../public/build-steps.js'
import {rounds} from '../public/tile-pool.js'

const way=(line,width,more={})=>({line,width,name:'Proovi',surface:'asphalt',...more})
// A town of blocks with one-way streets, turn lanes, a banned turn, cycle lanes and noise, a cul-de-sac and a road out.
function streets(){
  const ways=[]
  for(let i=-3;i<=3;i++){
    const row=[],col=[]
    for(let j=-3;j<=3;j++){row.push([j*60,i*70+(j&1)*3]);col.push([i*60,j*70+(i&1)*3])}
    ways.push(way(row,i%3?7:14,{noise:50+i*4,...i===1&&{oneway:true,lanes:2},...!i&&{lanes:4,turns:['L|T|R','L|T']}}),way(col,i===2?5:9,{...i===-1&&{cycle:[1.5,1.5]}}))
  }
  ways.push(way([[0,0],[25,30]],5),way([[900,-900],[1300,-880],[1700,-900]],7))
  return {ways,reach:[way([[180,3],[400,40]],9)],beyond:[way([[400,40],[1300,300]],9)],bans:[[0,0,0,0,270]]}
}
const cars=nodes=>{
  const all=[...new Set([...nodes.values()].flat())],kinds=['Car','Van','Rig','Truck','Aiksamm'],out=[]
  for(let i=0;i<60;i++){const e=all[i*37%all.length];out.push([e,i%2?e.a:e.b,i*13+1,kinds[i%5]])}
  return out
}
test('B1982 the worker finds each car the way the page would',async()=>{
  const t=streets(),nodes=finish(netOf(t)),list=cars(nodes),asks=list.map(c=>ask(nodes,...c)),sent=[]
  globalThis.self={postMessage:(m,transfer)=>sent.push([m.packed?{...m,data:unpack(m.data)}:m,m.packed?transfer.slice(0,-3):transfer])}
  let data
  try{
    await import('../public/tile-worker.js')
    // Its streets come with those it lays; here the laying itself fails, for want of all the rest, and they are kept all the same.
    await self.onmessage({data:structuredClone({id:3,streets:t})})
    await self.onmessage({data:structuredClone({id:4,rounds:{of:3,asks}})})
    await self.onmessage({data:structuredClone({id:5,rounds:{of:3,asks}})})
    assert.equal(sent[1][0].id,4);assert.equal(sent[1][0].error,undefined)
    data=sent[1][0].data
    assert.deepEqual(new Set(sent[1][1]),new Set([data.counts.buffer,data.closed.buffer,data.points.buffer]))
    assert.ok(sent[2][0].error,'streets no longer kept');assert.equal(sent[2][0].data,undefined)
  }finally{delete globalThis.self}
  const found=[...waysOf(data)],kinds=new Set()
  assert.equal(found.length,60)
  found.forEach((got,i)=>{
    const [first,from,seed,type]=list[i],here=onWay(finish(roundOf(nodes,asks[i])),7),there=onWay(got,7),old=drive(nodes,first,from,seed,least(type),LENGTH,7)
    kinds.add(got.closed)
    assert.equal(there.seconds,old.seconds)
    for(let s=0;s<old.seconds;s+=old.seconds/50){assert.deepEqual(there.peek(s),old.peek(s));assert.deepEqual(here.peek(s),old.peek(s))}
  })
  assert.equal(kinds.size,2,'rounds, and roads from one end to the other')
})
test('B1982 one car whose way fails leaves the others theirs, and is the page\'s to do',()=>{
  const t=streets(),nodes=finish(netOf(t)),asks=cars(nodes).slice(0,4).map(c=>ask(nodes,...c))
  asks[1]=['no such corner',0,0,0,1,'Car']
  const found=[...waysOf(layRounds(t,asks))]
  assert.equal(found[1],null);assert.ok(found[0]&&found[2]&&found[3])
  assert.deepEqual(found[2],finish(roundOf(nodes,asks[2])))
  // No worker laid the streets: nobody is waited for.
  assert.deepEqual(rounds({done:true,data:null},asks),{done:true,data:null})
})
