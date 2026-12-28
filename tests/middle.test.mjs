// B2154: the city's middle level: its files, which squares are asked for and who draws which pixel, how a tile is made simpler, how the files are sent.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer,request} from 'node:http'
import {brotliCompressSync,brotliDecompressSync,gzipSync,gunzipSync} from 'node:zlib'
import {AHEAD,CELL,FAR,FILE,GONE,LEVELS,PARTS,REACH,SHARES,TILE,aims,awake,cellOf,decode,gridCorners,gridCount,indexes,encode,fade,fileOf,fullWanted,middleOf,nameOf,slot,spare,wanted} from '../public/middle-rules.js'
import {fill,pavement,plainWalls,square,stacked,thin} from '../tools/middle-reduce.mjs'
import {inputs,middle} from '../server/middle.mjs'
import {PAVEMENT,PAVING} from '../public/ground-detail-rules.js'

const src=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const some=(n,seed=1)=>Array.from({length:n},(_,k)=>(k*37+seed*91)%120)
const part=(name,n,index)=>({...Object.fromEntries(PARTS[name].map(([a,c,Type],k)=>[a,Type.from(some(n*c,k))])),...(index?{index:Uint16Array.from(index)}:{})})

test('B2154: a file comes back as it was put in, its numbers views of its own bytes',()=>{
  const s={x:600,z:-1200,y:12.5,low:-6,high:40,size:4,picture:Uint8Array.from(some(64)),ground:{...part('ground',3,[0,1,2]),pattern:0},houses:{...part('houses',9,[4,5,6,6,7,8]),pattern:1},trees:part('trees',7)}
  const bytes=encode(0,[s,{...s,x:0}]),back=decode(bytes.buffer)
  assert.equal(back.level,0);assert.equal(back.squares.length,2);assert.equal(back.squares[1].x,0)
  const q=back.squares[0]
  for(const k of ['x','z','y','low','high','size'])assert.equal(q[k],s[k],k)
  assert.deepEqual([...q.picture],[...s.picture])
  for(const [name,list] of Object.entries(PARTS)){
    for(const [a,,Type] of list){assert.ok(q[name][a] instanceof Type);assert.equal(q[name][a].buffer,bytes.buffer,'no copy');assert.deepEqual([...q[name][a]],[...s[name][a]],name+'.'+a)}
    if(name!=='trees')assert.deepEqual([...q[name].index],[...s[name].index])
  }
  assert.deepEqual([q.ground.count,q.houses.count,q.trees.count],[3,9,7])
  assert.deepEqual([...indexes(q,'houses')],[0,2,1,1,2,3,4,5,6,6,7,8],'the walls by their pattern, then the rest');assert.deepEqual([...indexes(q,'ground')],[0,1,2])
  assert.throws(()=>decode(bytes.buffer.slice(0,bytes.length-4)));assert.throws(()=>decode(new ArrayBuffer(64)),/not a middle file/)
})
test('B2154: every attribute is a whole number of four bytes: what WebGPU takes, and what lies in a file without gaps',()=>{
  for(const list of Object.values(PARTS))for(const [name,c,Type] of list)assert.equal(c*Type.BYTES_PER_ELEMENT%4,0,name)
})
test('B2154: the squares and files of a tile, west and north of nought too',()=>{
  assert.deepEqual(fileOf(-1,4),[-1,1]);assert.equal(nameOf(1,-1,2),'1/-1_2')
  assert.deepEqual(middleOf(0,0,0),[150,150]);assert.deepEqual(middleOf(1,-1,0),[-750,450])
  for(const v of [-601,-151,-149,0,449,451,5000]){const a=cellOf(v),[m]=middleOf(0,a,0);assert.ok(Math.abs(v-m)<=CELL/2,`${v} is in ${a}`)}
})
test('B2154: what is seen is asked for before what comes, the coarse level first; what lies ahead at 800 km/h in time',()=>{
  const at={x:0,z:0,up:300},still=wanted(at,{x:0,y:0,z:0},0)
  assert.ok(still.every(f=>f[3]===0));assert.equal(still[0][0],1)
  const level=still.map(f=>f[0]);assert.deepEqual(level,[...level].sort((a,b)=>b-a))
  const v={x:222,y:0,z:0},fast=wanted(at,v,0),reach=l=>Math.max(...fast.filter(f=>f[0]===l).map(f=>(f[1]+1)*FILE*TILE))
  assert.ok(reach(1)>FAR[0][1]+222*AHEAD*.7&&reach(0)>FAR[0][0]*.9+222*AHEAD*.7)
  assert.ok(fast.findIndex(f=>f[3]>0)===fast.filter(f=>f[3]===0).length,'now first')
  assert.ok(!wanted(at,v,0,()=>false).length,'only files there are')
  // High up the finer level is out of reach; with the nose down it is asked for before one is there.
  const high={x:0,z:0,up:1500}
  assert.ok(!wanted(high,{x:100,y:0,z:0},0).some(f=>f[0]===0));assert.ok(wanted(high,{x:100,y:-60,z:0},0).some(f=>f[0]===0))
})
test('B2154: nothing that is wanted is thrown away again',()=>{
  for(const up of [30,300,900])for(const x of [0,55,222])for(const y of [0,-20]){const at={x:70,z:-90,up},v={x,y,z:0};for(const [l,a,b] of wanted(at,v,0))assert.ok(!spare(at,v,0,l,a,b),`${l}/${a}_${b} at ${x} m/s`)}
  // On a straight line each file is fetched once.
  const held=new Set(),fetched=[],v={x:222,y:0,z:40}
  for(let t=0;t<60;t+=.2){const at={x:v.x*t,z:v.z*t,up:400};for(const [l,a,b] of wanted(at,v,0)){const k=nameOf(l,a,b);if(!held.has(k)){held.add(k);fetched.push(k)}}for(const k of held){const [,l,a,b]=k.match(/(\d)\/(-?\d+)_(-?\d+)/).map(Number);if(spare(at,v,0,l,a,b))held.delete(k)}}
  assert.equal(new Set(fetched).size,fetched.length);assert.ok(held.size<fetched.length,'and those behind go')
  assert.ok(spare({x:0,z:0,up:0},{x:0,y:0,z:0},0,0,Math.ceil((FAR[0][0]+GONE)/(FILE*TILE))+1,0))
})
test('B2154: each pixel is one level\'s and no other\'s, whatever comes and goes',()=>{
  const now=new Float32Array(SHARES*SHARES*2),to=now.slice(),at={x:0,z:0,up:100},there=new Set()
  const ready=(l,a,b)=>there.has(l+'/'+a+'_'+b),check=()=>{
    for(let k=0;k<now.length;k+=2){
      assert.ok(now[k+1]>=now[k]-1e-6,'level 0 is within the two')
      for(const n of [0,.3,.7,.999])assert.equal((n<now[k])+(n>=now[k]&&n<now[k+1])+(n>=now[k+1]),1)
    }
  }
  const run=s=>{for(let t=0;t<s;t+=.05){aims(at,0,ready,to);fade(now,to,.05);check()}}
  run(1);assert.ok(now.every(v=>v===0),'nothing there: all of it the skyline\'s')
  there.add('1/0_0');run(.3);const k=slot(0,0);assert.ok(now[k+1]>0&&now[k+1]<1);run(1);assert.deepEqual([now[k],now[k+1]],[0,1])
  there.add('0/0_0');run(1);assert.deepEqual([now[k],now[k+1]],[1,1]);assert.equal(now[slot(1,0)],0)
  there.delete('1/0_0');run(1);assert.deepEqual([now[k],now[k+1]],[1,1],'level 0 needs no other under it')
  there.delete('0/0_0');run(.2);check();run(1);assert.deepEqual([now[k],now[k+1]],[0,0])
})
test('B2154: a square at the edge of its reach does not flicker',()=>{
  const to=new Float32Array(SHARES*SHARES*2),k=slot(0,0),far=FAR[0][0],[mx]=middleOf(0,0,0),x=d=>mx-CELL/2-d
  aims({x:x(far*1.05),z:0,up:0},0,l=>l===0,to);assert.equal(to[k],0)
  aims({x:x(far*.99),z:0,up:0},0,l=>l===0,to);assert.equal(to[k],1)
  aims({x:x(far*1.05),z:0,up:0},0,l=>l===0,to);assert.equal(to[k],1)
  aims({x:x(far*1.15),z:0,up:0},0,l=>l===0,to);assert.equal(to[k],0)
  for(const list of FAR)assert.ok(list[1]*1.1+CELL<SHARES/2*CELL,'the shares\' picture goes round only past it')
})
test('B2154: it wakes in the air and not in the street; full tiles are left out high up and fast, and built where the nose leads',()=>{
  assert.ok(!awake(2,14));assert.ok(awake(30,0));assert.ok(awake(2,60));assert.ok(awake(15,0,true));assert.ok(!awake(5,5,true))
  const level=s=>({x:s,y:0,z:0})
  assert.ok(fullWanted(80,level(55),false));assert.ok(!fullWanted(600,level(55)));assert.ok(!fullWanted(200,level(222)))
  assert.ok(fullWanted(400,{x:60,y:-30,z:0},false),'coming down');assert.ok(fullWanted(60,level(80),false),'landing')
})
test('B2154: a line keeps the points that matter, its height too',()=>{
  assert.equal(thin([[0,0,0],[10,0,0],[20,.1,0]],.5).length,2)
  assert.equal(thin([[0,0,0],[10,3,0],[20,0,0]],.5).length,3)
  const bend=[[0,0,0],[10,0,0],[10,0,10]];assert.deepEqual(thin(bend,.5),bend)
})
test('B2154: a triangle fills the points whose middle it has, two that meet all of them once at least',()=>{
  const n=new Uint8Array(64),put=k=>n[k]++
  fill(8,0,0,1,[0,1,0],[0,1,8],[8,1,0],put);fill(8,0,0,1,[8,1,0],[0,1,8],[8,1,8],put)
  assert.ok(n.every(v=>v>=1));let y=0;fill(1,0,0,1,[0,0,0],[2,2,0],[0,0,2],(k,v)=>{y=v});assert.equal(y,.5)
})
const storey=(k,more={})=>({a:[0,0],b:[12,0],low:k*3,high:k*3+3,u:[0,1],strip:0,storeys:[0,1],c:[[1,1,1],[1,1,1]],room:5+k,...more})
test('B2154: storeys painted alike are one wall, one of another kind or shaded at its foot stays its own',()=>{
  const [w,...rest]=stacked([storey(2),storey(0),storey(1)])
  assert.equal(rest.length,0);assert.deepEqual([w.low,w.high,w.storeys,w.room],[0,9,[0,3],5])
  assert.equal(stacked([storey(0,{strip:6}),storey(1),storey(2)]).length,2)
  assert.equal(stacked([storey(0,{c:[[.5,.5,.5],[1,1,1]]}),storey(1)]).length,2)
  assert.equal(stacked([storey(0),storey(1,{b:[9,0]})]).length,2)
  assert.equal(stacked([storey(0),storey(1,{room:70})]).length,2,'its windows would be lit otherwise')
  const [p]=plainWalls([storey(0),storey(1)]);assert.deepEqual([p.low,p.high],[0,6]);assert.equal(p.u[1],12)
})
// A tile with one house of four walls and a flat roof, a road and a tree.
function tile(){
  const FINE=512,o=[[0,0],[20,0],[20,10],[0,10]],quads=o.map((a,k)=>({a,b:o[(k+1)%4],low:5,high:14,u:[0,2],strip:0,storeys:[0,3],c:[[1,1,1],[1,1,1]],room:7}))
  return {x:0,z:0,rgb:new Float32Array(FINE*FINE*3).fill(.2),lies:new Uint8Array(FINE*FINE).fill(255),heights:new Float32Array(17*17).fill(5),
    roads:[{line:[[-150,5,40],[150,5,40]],half:4,colour:[.1,.1,.1]}],things:[],trees:[{x:50,y:5,z:50,high:9,wide:3,c:[.1,.3,.05],ever:false}],
    houses:[{quads,faces:[{p:[[0,14,0],[0,14,10],[20,14,0]],c:[.3,.3,.3],strip:7,size:100},{p:[[20,14,0],[0,14,10],[20,14,10]],c:[.3,.3,.3],strip:7,size:100}],low:5,high:14,x0:0,x1:20,z0:0,z1:10}]}
}
test('B2154: a pavement has the colours the full city\'s shader gives it, not its corners\'',()=>{
  const code=(kind,bike=0)=>-1-(kind+4*Math.round(bike*10)+.3) // ground-detail-rules.js pavementCode: kind and bike lane, and the wear
  assert.equal(pavement(1,0),null,'a carriageway');assert.equal(pavement(5.4,2),null,'a surface of its own')
  assert.equal(pavement(5.4,code(PAVEMENT.pavers)),null);assert.equal(pavement(5.4,code(PAVEMENT.cobbles)),null)
  const {tar,bike}=pavement(5.4,code(PAVEMENT.split,1.8));assert.ok(Math.abs(bike-1.8)<.01)
  tar.forEach((v,i)=>assert.ok(v>PAVING.asphalt.color[0][i]&&v<PAVING.asphalt.color[1][i]))
  assert.equal(pavement(5.4,code(PAVEMENT.asphalt)).bike,0)
})
test('B2154: a square has its house where it stands, its number inside its own tile',()=>{
  for(const level of [0,1]){
    const s=square(level,0,0,new Map([['0,0',tile()]])),{position:p,house:h,index}=s.houses,at=(k,i)=>p[k*4+i]/32767*REACH+[s.x,s.y,s.z][i]
    assert.equal(p.length/4,4*4+4,'four walls and a roof of one face');assert.deepEqual([s.houses.pattern,index.length],[4,6])
    if(level)assert.equal(s.ground.pattern,0,'one tile of sixteen: its grid is written out')
    let low=Infinity,high=-Infinity
    for(let k=0;k<p.length/4;k++){
      assert.ok(at(k,0)>=-.07&&at(k,0)<=20.07&&at(k,2)>=-.07&&at(k,2)<=10.07,`${at(k,0)} ${at(k,2)}`);low=Math.min(low,at(k,1));high=Math.max(high,at(k,1))
      const x=h[k*4]/127*REACH+s.x,z=h[k*4+2]/127*REACH+s.z;assert.ok(Math.abs(x)<TILE/2&&Math.abs(z)<TILE/2,'in its own tile')
    }
    assert.ok(Math.abs(low-5)<.07&&Math.abs(high-14)<.07);assert.ok(s.high>=high-s.y-.07&&s.low<=-5.9)
    assert.equal(s.picture.length,(LEVELS[level].texels*LEVELS[level].tiles)**2*4)
    assert.equal(s.trees.tree.length,4)
  }
})
test('B2154: a whole square\'s ground is the pattern: what the tool writes out for one with a tile missing, but for that tile',()=>{
  for(const level of [0,1]){
    const n=LEVELS[level].tiles,all=new Map();for(let j=0;j<n;j++)for(let i=0;i<n;i++)all.set(i+','+j,{...tile(),x:i*TILE,z:j*TILE,roads:[],houses:[],trees:[]})
    const s={...square(level,0,0,all),level},g=indexes({level,ground:{...s.ground,count:s.ground.position.length/4}},'ground')
    assert.equal(s.ground.pattern,1);assert.equal(s.ground.index.length,0);assert.equal(g.length,gridCount(level));assert.equal(s.ground.position.length/4,gridCorners(level));assert.ok(Math.max(...g)<gridCorners(level))
    const P=k=>[0,1,2].map(i=>s.ground.position[k*4+i]);let area=0
    for(let k=0;k<g.length;k+=3){const [a,b,c]=[0,1,2].map(i=>P(g[k+i])),up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);assert.ok(up>=0,'faces up');area+=up/2}
    assert.ok(Math.abs(area*(REACH/32767)**2-(n*TILE)**2)<200,'covers the square once')
    all.delete('0,0');assert.equal(square(level,0,0,all).ground.pattern,0)
  }
})
test('B2154: the shaders of the three that share the pixels ask the same number of a pixel',()=>{
  assert.match(src('public/skyline.js'),/if\(\$\{noise\(\)\}<midShare\(vSkyAt\)\.\$\{kind==='points'\?'x':'y'\}\)discard;/)
  assert.match(src('public/middle.js'),/float midNoise=\$\{noise\(\)\}/)
  assert.match(src('public/middle.js'),/if\(midLevel<\.5\?midNoise>=midOwn\.x:midNoise<midOwn\.x\|\|midNoise>=midOwn\.y\)discard;/)
})
test('B2154: the numbers of a square go only when the renderer has them: not after a drawing that patient.js left out',()=>{
  const text=src('public/middle.js').replaceAll('\r\n','\n');assert.ok(!text.includes('onAfterRender='))
  const settled=new Function('loaded','crowns','onCard','return '+text.match(/function settled\(q\)\{[\s\S]*?\n\}/)[0])
  const a=()=>({array:new Uint8Array(4)}),shared=a(),map={image:{data:1},source:{}},q={map,meshes:[{geometry:{attributes:{x:a(),crown:shared},index:a()},userData:{anyway:true}}]},{attributes,index}=q.meshes[0].geometry,card=new Set()
  const run=settled(card,new Set([shared]),v=>card.has(v))
  assert.equal(run(q),false);card.add(map).add(attributes.x);assert.equal(run(q),false,'its index is not there');assert.equal(attributes.x.array.length,4);assert.ok(!q.there)
  card.add(index);assert.equal(run(q),true);assert.deepEqual([attributes.x.array.length,index.array.length,shared.array.length,map.image.data,q.there,q.meshes[0].userData.anyway],[0,0,4,null,true,undefined])
})
test('B2154: the server sends a file as it lies there, packed as the client takes it, and forgets files made from something else',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'middle-')),name='0/1_-2.0123456789.mid',bytes=Buffer.from('some numbers')
  mkdirSync(join(dir,'0'));writeFileSync(join(dir,name+'.br'),brotliCompressSync(bytes));writeFileSync(join(dir,name+'.gz'),gzipSync(bytes))
  const index=made=>writeFileSync(join(dir,'index.json'),JSON.stringify({inputs:made,files:{'0/1_-2':'0123456789'}}))
  const serve=async(send,run)=>{
    const server=createServer(async(q,r)=>{if(!await send(q.url,q,r))r.writeHead(418).end()});await new Promise(f=>server.listen(0,'127.0.0.1',f))
    const get=(path,takes)=>new Promise((f,no)=>request({port:server.address().port,host:'127.0.0.1',path,headers:takes?{'accept-encoding':takes}:{}},r=>{const l=[];r.on('data',d=>l.push(d));r.on('end',()=>f({status:r.statusCode,headers:r.headers,body:Buffer.concat(l)}))}).on('error',no).end())
    try{await run(get)}finally{await new Promise(f=>server.close(f))}
  }
  try{
    index(await inputs())
    await serve(middle(dir),async get=>{
      assert.deepEqual(JSON.parse((await get('/middle/index.json')).body).files,{'0/1_-2':'0123456789'})
      const a=await get('/middle/'+name,'gzip, br');assert.equal(a.headers['content-encoding'],'br');assert.match(a.headers['cache-control'],/immutable/);assert.deepEqual(brotliDecompressSync(a.body),bytes)
      const b=await get('/middle/'+name,'gzip');assert.equal(b.headers['content-encoding'],'gzip');assert.deepEqual(gunzipSync(b.body),bytes)
      const c=await get('/middle/'+name);assert.equal(c.headers['content-encoding'],undefined);assert.deepEqual(c.body,bytes)
      for(const bad of ['/middle/0/1_-2.mid','/middle/../server.mjs','/middle/0/9_9.0123456789.mid'])assert.equal((await get(bad)).status,404,bad)
      assert.equal((await get('/tile/0/0')).status,418,'the others\' addresses are left to them')
    })
    index('of another city')
    await serve(middle(dir,{said(){}}),async get=>assert.equal((await get('/middle/index.json')).status,404))
    await serve(middle(dir,{any:true,said(){}}),async get=>assert.equal((await get('/middle/index.json')).status,200))
    rmSync(join(dir,'index.json'));await serve(middle(dir),async get=>assert.equal((await get('/middle/index.json')).status,404,'none there: today\'s way'))
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('B2154: the files go by what the houses and streets are made with, and by the map',async()=>{
  const now=await inputs();assert.match(now,/^[0-9a-f]{16}$/);assert.equal(await inputs(),now)
  const dir=mkdtempSync(join(tmpdir(),'middle-')),a=join(dir,'a.js'),b=join(dir,'b.js')
  try{
    writeFileSync(a,"import {b} from './b.js'\n");writeFileSync(b,'export const b=1\n');const one=await inputs([a])
    writeFileSync(b,'export const b=1\r\n');assert.equal(await inputs([a]),one,'the ends of the lines are no change')
    writeFileSync(b,'export const b=2\n');assert.notEqual(await inputs([a]),one)
    writeFileSync(b,"const m=new URL('./map.json.gz',import.meta.url)\n");const none=await inputs([a]);writeFileSync(join(dir,'map.json.gz'),'a');const first=await inputs([a]);writeFileSync(join(dir,'map.json.gz'),'b')
    assert.equal(new Set([none,first,await inputs([a])]).size,3,'the map it reads')
  }finally{rmSync(dir,{recursive:true,force:true})}
})
