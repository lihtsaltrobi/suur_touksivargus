import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {pack,unpack,marks,blockOf,westOf,quarterOf,reachOf,CELLS,POINTS,SIZE,LIFT,GRAIN,TURN,TREES,WATER,REACH as FAR} from '../public/far-rules.js'
import {make,heightOf,buffersOf,MAKE,WOOD,PICTURE,BAND} from '../public/far-make-rules.js'
import {FOREST,FIELD} from '../public/landcover-rules.js'
import {DATUM} from '../public/skyline-rules.js'
import {FILE,TILE,SHARES,CELL,REACH,indexes,wanted,spare,aims,slot,PARTS} from '../public/middle-rules.js'
import {STRIP} from '../public/far-make-rules.js'
import {WALLS} from '../tools/middle-reduce.mjs'
import {farCountry} from '../server/far-country.mjs'

let seed=5;const r=n=>{seed=Math.imul(seed^seed>>>15,0x85ebca6b)+1|0;return (seed>>>0)%n}
const plain=()=>({heights:Int32Array.from({length:POINTS**2},(_,k)=>40+(k%POINTS>>2)),cover:new Uint8Array(CELLS**2).fill(FIELD),roads:[],houses:[]})
test('a block comes back as it was packed, calm or wild',()=>{
  for(const wild of [0,1]){
    const d=plain()
    if(wild){d.heights=d.heights.map(()=>r(900)-20);d.cover=d.cover.map(()=>r(12));d.roads=Array.from({length:300},()=>({width:[4,5.5,7][r(3)],surface:r(6),bridge:!r(9),line:Array.from({length:2+r(20)},()=>[r(4801)-30,r(4801)])}));d.houses=Array.from({length:900},()=>[r(4801),r(4801),1+r(300),1+r(90),r(TURN),4+r(100),r(16),r(4)])}
    const was=structuredClone(d),u=unpack(pack(d),3,-4)
    assert.equal(u.x0,westOf(3));assert.equal(u.z0,westOf(-4))
    assert.ok(u.heights.every((v,k)=>Math.abs(v-(was.heights[k]*LIFT-DATUM))<1e-4))
    assert.deepEqual(u.cover,was.cover)
    assert.deepEqual(u.roads.map(q=>[q.width,q.surface,q.bridge,q.line.map(([x,z])=>[(x-u.x0)/GRAIN,(z-u.z0)/GRAIN])]),was.roads.map(q=>[q.width,q.surface,q.bridge,q.line]))
    assert.deepEqual(u.houses.map(h=>[(h.x-u.x0)/GRAIN,(h.z-u.z0)/GRAIN,h.long/GRAIN,h.wide/GRAIN,Math.round(h.turn/Math.PI*2*TURN),h.high*2,h.wall,h.roof]),was.houses)
  }
  assert.ok(pack(plain()).length<300,'a flat field is next to nothing')
  assert.throws(()=>unpack(new Uint8Array(40),0,0))
})
// A block with a wood in its west half, a road from west to east through it, a pond and two houses.
const block=()=>{
  const d=plain()
  for(let k=0;k<d.cover.length;k++){const i=k%CELLS,j=Math.floor(k/CELLS);if(i<CELLS/2)d.cover[k]=FOREST;if(i>100&&j>100)d.cover[k]=WATER;if(i===90&&j<50)d.cover[k]=TREES}
  d.roads.push({width:7,surface:0,bridge:false,line:[[0,1010],[4800,1010]]});d.houses.push([3000,3000,30,18,5,14,1,1],[600,4000,90,40,0,24,12,0])
  return unpack(pack(d),0,0)
}
test('a square is whole: no corner out of reach, no index past the last, as many numbers as corners',()=>{
  const u=block()
  for(const [level,quarter] of [[0,0],[0,1],[0,2],[0,3],[1,0]]){
    const s=make(u,level,quarter)
    assert.ok(Math.abs(s.stretch/REACH*[600,1200][level]-MAKE[level].size)<1e-9,'the picture lies over all of it once (middle.js vMidUv)')
    assert.equal(s.picture.length,s.size**2*4)
    for(const [part,list] of Object.entries(PARTS))for(const [name,c,Type] of list){assert.ok(s[part][name] instanceof Type,part+name);assert.equal(s[part][name].length,s[part].count*c,part+' '+name)}
    for(const part of ['ground','houses'])for(const i of indexes(s,part))assert.ok(i<s[part].count)
    for(const part of ['ground','houses'])for(let k=0;k<s[part].position.length;k+=4)for(const q of [0,2])assert.ok(Math.abs(s[part].position[k+q]/32767*s.stretch)<=MAKE[level].size/2+12)
    for(let k=1;k<s.ground.position.length;k+=4){const y=s.ground.position[k]/32767*s.stretch;assert.ok(y>=s.low-.1&&y<=s.high+.1)}
    assert.equal(new Set(buffersOf(s)).size,buffersOf(s).length,'each buffer is handed over once')
  }
})
test('the wood is closed, leaves the road open and its trees stand clear of it',()=>{
  const u=block(),s=make(u,0,0),{position:p,tint,index}=s.ground,at=k=>[s.x+p[k*4]/32767*s.stretch,s.y+p[k*4+1]/32767*s.stretch,s.z+p[k*4+2]/32767*s.stretch],ground=heightOf(u),road=u.z0+505
  let lid=0
  for(let k=0;k<index.length;k+=3){
    const t=[0,1,2].map(q=>index[k+q]);if(t.some(q=>tint[q*4+3]===PICTURE||tint[q*4+3]===BAND))continue
    const [a,b,c]=t.map(at),area=Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))/2;lid+=area
    for(const v of [a,b,c])assert.ok(Math.abs(v[2]-road)>3.5,'no lid over the road')
    if(area>20)for(const v of [a,b,c])assert.ok(v[1]-ground(v[0],v[2])>WOOD.high*.3)
  }
  assert.ok(lid>1200*1200*.93,'of the wood '+lid+' m2 is under the lid')
  const {tree,count}=s.trees;assert.ok(count>800)
  for(let k=0;k<count;k++)assert.ok(Math.abs(s.z+tree[k*4+2]/32767*s.stretch-road)>5)
})
test('the far houses have the means of the near walls',()=>assert.deepEqual(STRIP,WALLS.slice(0,STRIP.length)))
test('two squares side by side agree on the ground along their border',()=>{
  const u=block(),line=(s,i)=>Array.from({length:25},(_,j)=>s.y+s.ground.position[(j*25+i)*4+1]/32767*s.stretch),[a,b]=[make(u,0,0),make(u,0,1)]
  line(a,24).forEach((v,k)=>assert.ok(Math.abs(v-line(b,0)[k])<.1))
})
test('a quarter that the city has is left out',()=>{
  const u=block(),all=make(u,1),less=make(u,1,0,[0])
  assert.ok(less.ground.index.length<all.ground.index.length*.85)
  for(let k=0;k<less.trees.count;k++)assert.ok(less.trees.tree[k*4]>=0||less.trees.tree[k*4+2]>=0)
})
test('which squares are wanted: a level 1 square is twice as wide as a file, and none is let go that is wanted',()=>{
  const at={x:-51462,z:52918,up:2},v={x:20,y:0,z:-20},wide=[1,2],reach=reachOf(2,0),list=wanted(at,v,reach,()=>true,wide)
  for(const [level,a,b] of list){
    assert.ok(!spare(at,v,reach,level,a,b,wide[level]))
    const size=FILE*TILE*wide[level],x=a*size-TILE/2+size/2,gap=Math.abs(at.x-x)-size/2;assert.ok(gap<reach[level]+200)
  }
  assert.ok(list.some(([l,a,b])=>l===1&&a===blockOf(at.x)&&b===blockOf(at.z)));assert.ok(list.filter(q=>q[0]===1).length<24)
  assert.deepEqual(reachOf(5,0),FAR.ground[0]);assert.deepEqual(reachOf(200,9),FAR.air[3])
  const [p,q,k]=quarterOf(-43,44);assert.deepEqual([p*2+k%2,q*2+(k>>1)],[-43,44])
})
test('each 600 m goes by the reach of its own kind',()=>{
  const to=new Float32Array(SHARES*SHARES*2);aims({x:0,z:0,up:0},'ground',()=>true,to,a=>a>=0?[900,3600]:[800,2000])
  const east=Math.floor(3000/CELL),west=-Math.ceil(3000/CELL);assert.equal(to[slot(east,0)+1],1);assert.equal(to[slot(west,0)+1],0)
})
test('the server hands out the blocks there are',{skip:!existsSync(new URL('../server/far.bin',import.meta.url))},async()=>{
  const send=farCountry(fileURLToPath(new URL('../server/far.bin',import.meta.url))),ask=async url=>{const res={writeHead(s,h){res.status=s;res.head=h;return res},end(b){res.body=b;return res}};return await send(url,{},res)&&res}
  assert.equal(await ask('/middle/index.json'),false)
  const c=JSON.parse((await ask('/far/index.json')).body),has=marks(c),a=blockOf(-51462),b=blockOf(52918)
  assert.ok(has(a,b));assert.ok(!has(c.a0-1,b));let many=0;for(let j=c.b0;j<c.b0+c.tall;j++)for(let i=c.a0;i<c.a0+c.wide;i++)many+=has(i,j);assert.ok(many>8000)
  const got=await ask(`/far/${c.name}/${a}_${b}`);assert.equal(got.status,200);assert.match(got.head['Cache-Control'],/immutable/)
  const u=unpack(got.body,a,b);assert.ok(u.roads.length>10&&u.houses.length>5);assert.ok(Math.abs(heightOf(u)(-51462,52918)-7.95)<2,'the road lies where the near one does')
  assert.match((await ask(`/far/0000000000/${a}_${b}`)).head['Cache-Control'],/no-store/);assert.equal((await ask(`/far/${c.name}/-999_0`)).status,404);assert.equal((await ask('/far/../secret')).status,404)
})
