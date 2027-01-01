// B1982: the rounds of a tile's cars found by the tile worker that laid its streets (round-job-rules.js): the same ways as the
// page finds itself, handed over as numbers, and the page's own when there is no worker.
import {read} from '../public/tape.js'
import {tow} from '../public/trucks-rules.js'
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
  globalThis.self={postMessage:(m,transfer)=>sent.push([m.tape?{...m,tape:undefined,data:finish(read(m.tape))}:m,m.tape?transfer.slice(0,-4):transfer])}
  let data
  try{
    await import('../public/tile-worker.js')
    // Its streets come with those it lays; here the laying itself fails, for want of all the rest, and they are kept all the same.
    await self.onmessage({data:structuredClone({id:3,streets:t})})
    await self.onmessage({data:structuredClone({id:4,rounds:{of:3,asks}})})
    await self.onmessage({data:structuredClone({id:5,rounds:{of:3,asks}})})
    assert.equal(sent[1][0].id,4);assert.equal(sent[1][0].error,undefined)
    data=sent[1][0].data
    assert.deepEqual(new Set(sent[1][1]),new Set([data.counts.buffer,data.closed.buffer,data.free.buffer,data.points.buffer]))
    assert.ok(sent[2][0].error,'streets no longer kept');assert.equal(sent[2][0].data,undefined)
  }finally{delete globalThis.self}
  const found=[...waysOf(data)],kinds=new Set()
  assert.equal(found.length,60)
  found.forEach((got,i)=>{
    const [first,from,seed,type]=list[i],here=onWay(finish(roundOf(nodes,asks[i])),7),there=onWay(got,7),old=drive(nodes,first,from,seed,least(type),LENGTH,7,tow[type]?type:null)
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
  const want=finish(roundOf(nodes,asks[2]))
  assert.equal(found[2].closed,want.closed);assert.deepEqual([...found[2].line],want.line.flatMap(p=>[p[0],p[1],p[2]||0]))
  // No worker laid the streets: nobody is waited for.
  assert.deepEqual(rounds({done:true,data:null},asks),{done:true,data:null})
})
test('B1982 the page\'s own network is only of the streets near by, and its walkers, signs and lanes go as in the whole one',async()=>{
  const {nearNetOf,nearStreets,WALK}=await import('../public/round-job-rules.js'),{walk,edgeBetween}=await import('../public/traffic.js')
  const {gridding,laneGrid,edgeAt}=await import('../public/overtake-rules.js'),{stopLines}=await import('../public/jams-rules.js'),{junctionSigns}=await import('../public/signs-rules.js')
  // Blocks of 70 m over 1500 m: the tile's own in the middle, the rest beyond.
  const own=[],beyond=[]
  for(let i=-11;i<12;i++)for(let j=-11;j<11;j++)for(const line of [[[j*70,i*70],[j*70+30,i*70+4],[j*70+70,i*70]],[[i*70,j*70],[i*70,j*70+70]]]){
    const w=way(line,(i&3)?7:12,{lanes:i&3?2:4,noise:62,name:'T'+i});(line.some(([x,z])=>Math.abs(x)<150&&Math.abs(z)<150)?own:beyond).push(w)
  }
  const t={x:0,z:0,ways:own,reach:[],beyond,bans:[]},all=finish(netOf(t)),few=finish(nearNetOf(t)),near=nearStreets(t)
  assert.ok(near.length<beyond.length*.6,near.length+' of '+beyond.length);assert.ok(few.size<all.size*.7)
  const told=(nodes,line,k,seed)=>walk(nodes,edgeBetween(nodes,line[k-1],line[k]),line[k-1],seed,()=>true,WALK).map(l=>[l.from,l.to,l.width])
  for(const {line} of own)for(let k=1;k<line.length;k++){
    if(Math.max(Math.abs(line[k][0]+line[k-1][0]),Math.abs(line[k][1]+line[k-1][1]))>300)continue
    for(let seed=0;seed<40;seed++)assert.deepEqual(told(few,line,k,seed),told(all,line,k,seed))
  }
  const here=(x,z)=>Math.abs(x)<200&&Math.abs(z)<200,plain=v=>JSON.stringify(v,(k,q)=>k==='way'||k==='edge'?undefined:q)
  assert.equal(plain(stopLines(few,here)),plain(stopLines(all,here)));assert.equal(plain(junctionSigns(few,[],here)),plain(junctionSigns(all,[],here)))
  const a=laneGrid(all),b=finish(gridding(few,undefined,t));assert.ok(b.map.size<a.map.size/4)
  for(let x=-150;x<=150;x+=7)for(let z=-150;z<=150;z+=7)for(const [u,v] of [[1,0],[0,1]])assert.deepEqual(edgeAt(b,x,z,u,v)?.a,edgeAt(a,x,z,u,v)?.a)
})
