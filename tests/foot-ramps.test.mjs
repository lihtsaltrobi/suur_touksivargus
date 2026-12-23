import test from 'node:test'
import assert from 'node:assert/strict'
import {bridgeLevels,besideDeck,crossed} from '../server/bridge-levels.mjs'
import {descend,wayDown,rampLine,gentle,evened,evens,onBank} from '../server/foot-ramps.mjs'
import {prepare,abutment,deckAlong,shape,nearest} from '../public/grades.js'
import {datum,deck,footing,terrain} from '../public/streets.js'
import {bridgeLift,liftAt,rise,clearOf} from '../public/water-rules.js'

// One flat tile, x 450–750, ground at 20 m above sea.
const grid=Array(289).fill(20),approx=(a,b,e=.02)=>assert.ok(Math.abs(a-b)<e,a+' is not '+b)
const path=(line,more={})=>({line,width:2,...more}),road=(line,more={})=>({line,width:8,...more})
async function world(ways,lines=[]){
  const level=bridgeLevels({ways:(i,j)=>i===2&&j===0?ways:[],grid:()=>grid,grades:()=>lines,water:()=>[],surface:async()=>null})
  const own=await Promise.all(ways.map(async w=>{const l=await level(w);return l?{...w,level:l}:{...w}})),ramps=await level.ramps(2,0)
  return {ramps,level,t:{x:600,z:0,grid,ponds:[],ways:own,grades:prepare([...lines,...ramps],datum)}}
}
// The highest step of a walk along x from a to b, on foot, each .25 m; and where it ended.
function walk(t,a,b,z,y=terrain(t,a,z)){
  let worst=0,top=y
  for(let x=a;a<b?x<=b:x>=b;x+=a<b?.25:-.25){const h=footing(t,x,z,y);worst=Math.max(worst,Math.abs(h-y));top=Math.max(top,h);y=h}
  return {worst,top,y}
}
// A viaduct 8 m up at x 540, down to the ground at x 700; the pavement's bridge on it ends at x 580, 6 m up.
const viaduct={kind:'deck',name:'v',width:20,blend:[0,0],line:[[500,0,28],[540,0,28],[700,0,20]]}

test('B1892: the pavement of a viaduct goes on down beside its road to the ground',async()=>{
  const {t,ramps}=await world([path([[505,8],[580,8]],{bridge:true}),path([[580,8],[590,8],[720,12]]),road([[505,0],[580,0]],{bridge:true})],[viaduct])
  assert.ok(ramps.length>=1&&ramps.every(g=>g.foot&&g.width<5))
  const next=t.ways[1]
  approx(deck(t,580,8,next),deck(t,580,8,t.ways[0]))
  // As high as the road beside it, not down on a slope of its own.
  approx(deck(t,640,9.5,next),23-datum,.4)
  let last=deck(t,580,8,next)
  for(let x=580.25;x<715;x+=.25){const z=x<590?8:8+(x-590)*4/130,h=deck(t,x,z,next)??terrain(t,x,z);assert.ok(Math.abs(h-last)<.1,'step at '+x);last=h}
  approx(last,20-datum)
})
test('B1892: a footbridge beside a road bridge runs at the height of its deck, and its paths come down',async()=>{
  const deckLine={kind:'deck',name:'d',width:9,blend:[0,0],abut:[8,8],default:true,line:[[572,0,25.5],[628,0,25.5]]}
  const span=path([[575,8],[625,8]],{bridge:true}),{t,level}=await world([path([[470,8],[575,8]]),span,path([[625,8],[740,8]])],[deckLine])
  assert.equal(besideDeck(prepare([deckLine],0),span)?.name,'d')
  assert.equal(besideDeck(prepare([deckLine],0),path([[600,-30],[600,30]],{bridge:true})),null)
  assert.ok((await level(span)).beside)
  for(let x=575;x<=625;x+=5)approx(deck(t,x,8,t.ways[1]),25.5-datum)
  for(const [a,b] of [[470,740],[740,470]]){const w=walk(t,a,b,8);assert.ok(w.worst<.12,'a step of '+w.worst);approx(w.top,25.5-datum);approx(w.y,20-datum)}
})
test('B1892: a footbridge too low over a road is raised where its paths can come down on a gentle slope, else left',async()=>{
  // The road under it lies 3 m down in a cut.
  const cut={kind:'road',width:9,blend:0,shoulder:2,line:[[600,-150,17],[600,150,17]]},under=road([[600,-150],[600,150]])
  const span=path([[580,8],[620,8]],{bridge:true}),{t,ramps}=await world([path([[470,8],[580,8]]),span,path([[620,8],[740,8]]),under],[cut])
  assert.ok(t.ways[1].level.raised);assert.equal(ramps.length,2)
  assert.ok(deck(t,600,8,t.ways[1])-(17-datum)>=4.5)
  for(const g of ramps)for(let k=1;k<g.line.length;k++){const [a,b]=[g.line[k-1],g.line[k]];assert.ok((a[2]-b[2])/Math.hypot(b[0]-a[0],b[1]-a[1])<=gentle+.02)}
  for(const [a,b] of [[470,740],[740,470]]){const w=walk(t,a,b,8);assert.ok(w.worst<.12,'a step of '+w.worst);assert.ok(w.top>21-datum)}
  // 6 m of path and then a street: too short.
  const short=await world([path([[470,8],[580,8]]),span,path([[620,8],[626,8]]),road([[626,-100],[626,100]]),under],[cut])
  assert.equal(short.t.ways[1].level,undefined);assert.equal(short.ramps.length,0)
  // A bridge that lies on its road in the ground model is no low bridge.
  assert.equal((await world([path([[470,8],[580,8]]),span,path([[620,8],[740,8]]),under])).t.ways[1].level,undefined)
  assert.deepEqual(crossed([[0,0],[10,0]],[[4,-5],[4,5]]),[[4,0,4]])
})
test('B1892: the way down takes every path of a fork, as steep as it must, and never ends in the air',async()=>{
  const ways=[path([[0,0],[10,0]]),path([[10,0],[200,0]]),path([[10,0],[10,200]])],at=list=>({base:async()=>0,ways:async p=>list.filter(w=>w.line.some(q=>q[0]===p[0]&&q[1]===p[1]))})
  const down=await wayDown([0,0],3,at(ways))
  assert.equal(down.length,3);for(const r of down.slice(1)){approx(r.line[0][2],down[0].line.at(-1)[2],1e-9);approx(r.line.at(-1)[2],0)}
  const street=road([[10,-50],[10,50],[10,0]])
  const steep=await wayDown([0,0],2,at([ways[0],street]));approx(steep[0].line.at(-1)[2],0)
  assert.equal(await wayDown([0,0],6,at([ways[0],street])),null)
  assert.equal(await descend([0,0],3,gentle,at([ways[0]])),null,'the path ends 1.75 m up')
})
test('B1892: only a path rides its ramp: no car or tram beside it',()=>{
  const g=prepare([rampLine({width:2,line:[[0,0,5],[40,0,2]]},'r')],0)
  assert.equal(abutment(g,path([[0,0],[90,0]]),20,0),g[0]);assert.equal(abutment(g,road([[0,2],[90,2]]),20,2),null)
  assert.equal(abutment(g,path([[0,3],[90,3]]),20,3),null);assert.equal(deckAlong(g,[[0,0],[90,0]],20,0),null)
})
test('B1892: a short footbridge over a ditch has a hump one walks over; a road bridge keeps its own',()=>{
  const steep=(length,foot)=>{const l=bridgeLift([[0,0],[length,0]],()=>0,()=>0,()=>true,foot);let m=0;for(let s=.1;s<=length;s+=.1)m=Math.max(m,Math.abs(liftAt(l,s)-liftAt(l,s-.1))/.1);return {m,l}}
  for(const n of [2,3,5,8,30])assert.ok(steep(n,true).m<=.37,n+' m: '+steep(n,true).m)
  assert.ok(steep(3,false).m>.8);approx(steep(30,true).l.lift,rise+clearOf(true),1e-9)
})
// A tile whose ground is 20 m, with paths over it.
const flat={ways:ways=>p=>ways.filter(w=>w.line.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.1)),base:()=>20}
const steepest=line=>Math.max(...line.slice(1).map((b,k)=>Math.abs(b[2]-line[k][2])/Math.hypot(b[0]-line[k][0],b[1]-line[k][1])))
test('B1901: a path that leaves the edge of a road deck is let down to the ground, no steeper than it must',async()=>{
  const way=path([[500,0],[530,0]]),env={ways:flat.ways([way]),base:()=>20,own:(w,[x])=>x<=510?20.6:null}
  const [r,...more]=await evened([500,0],20.6,env)
  assert.equal(more.length,0);assert.ok(!r.cut)
  approx(r.line[0][2],20.6);approx(r.line.at(-1)[2],20,.06);assert.ok(steepest(r.line)<=evens[0]+.001)
  // With 2 m of path before a street it is steeper, but still down before the street.
  const short=path([[500,0],[512,0]]),street=road([[512,-50],[512,50]]),[s]=await evened([500,0],20.6,{...env,ways:flat.ways([short,street])})
  approx(s.line.at(-1)[2],20,.06);assert.ok(steepest(s.line)<=evens.at(-1)+.001)
  // What one walks over without a step stays as it is.
  assert.deepEqual(await evened([500,0],20.05,{ways:flat.ways([way]),base:()=>20}),[])
})
test('B1901: a wall across a path is filled up on its low side, not cut',async()=>{
  const way=path([[500,0],[530,0]]),base=x=>x<510?22:20,out=await evened([500,0],22,{ways:flat.ways([way]),base})
  assert.ok(out.length===1&&!out[0].cut)
  for(const [x,,h] of out[0].line)assert.ok(h>=base(x)-.05)
  assert.ok(steepest(out[0].line)<=evens.at(-1)+.001)
})
test('B1901: only a path that starts on a deck under the ground is cut into it',async()=>{
  const way=path([[500,0],[530,0]]),out=await evened([500,0],20,{ways:flat.ways([way]),base:x=>x<510?21:20,own:(w,[x])=>x<=503?20:null})
  assert.ok(out.length===1&&out[0].cut)
  const g=rampLine(out[0],'r'),lines=prepare([g],0)
  assert.ok(g.cut&&shape(lines,506,0,21)<=nearest(lines[0].line,506,0).h) // the ground is cut down to it
  assert.equal(shape(prepare([{...g,cut:false}],0),506,0,21),21)
})
test('B1901: the end of a footbridge on a steep bank stands as high as its path comes to it',async()=>{
  const way=path([[500,0],[530,0]]),env=base=>({ways:flat.ways([way]),base})
  approx(await onBank([500,0],20,env(x=>x<502?20:22)),21.5)
  assert.equal(await onBank([500,0],20,env(()=>20)),20)
})
