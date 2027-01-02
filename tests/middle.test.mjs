// B2154: the city's middle level: its files, which squares are asked for and who draws which pixel, how a tile is made simpler. (How the files are kept,
// brought and sent: middle-pack.test.mjs.)
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {airborne,aloft,comes,leadPoint,passed,sky} from '../public/tile-ahead.js'
import {AHEAD,CELL,FAR,FILE,GONE,LEVELS,PARTS,REACH,SHARES,TILE,RAYS,aims,awake,freeWay,rayOf,cellOf,decode,gridCorners,gridCount,indexes,encode,fade,fileOf,fullReach,fullWanted,middleOf,nameOf,slot,spare,wanted} from '../public/middle-rules.js'
import {fill,pavement,plainWalls,square,stacked,thin} from '../tools/middle-reduce.mjs'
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
test('B2422: on the ground it wakes where the view is open, and not in a street',()=>{
  const house=(x,z,w,d,h,a=0)=>({x,z,w,d,h,a,c:Math.cos(a),s:Math.sin(a)}),open=(list,y=1.7)=>Array.from({length:RAYS},(_,k)=>+freeWay(list,0,y,0,...rayOf(k))).reduce((a,b)=>a+b)
  assert.equal(new Set(Array.from({length:RAYS},(_,k)=>rayOf(k).map(v=>v.toFixed(6)).join())).size,RAYS,'every way once')
  const row=(x,h=12)=>Array.from({length:30},(_,i)=>house(x,-300+i*20,10,18,h))
  assert.equal(open([]),RAYS);assert.ok(!awake(2,5,false,open([...row(-12),...row(12)])),'a street');assert.ok(!awake(2,5,true,open([...row(-12),...row(12)])))
  assert.ok(awake(2,5,false,open(row(-12))),'a shore road: houses on one side');assert.ok(awake(2,5,false,open([...row(-12,1),...row(12,1)])),'over fences')
  for(const a of [0,.4,1.3]){const b=house(0,-50,10,10,9,a);assert.ok(!freeWay([b],0,2,0,0,-1));assert.ok(freeWay([b],0,2,0,0,1));assert.ok(freeWay([b],0,2,0,1,0));assert.ok(freeWay([b],0,2,0,0,-1,30))}
  const k=(far,level)=>wanted({x:0,z:0,up:0},{x:0,y:0,z:0},far).filter(q=>q[0]===level).length
  assert.ok(k('ground',1)<k(0,1)/2&&k('ground',0)<=k(0,0)&&k('ground',1)>0,'not as far as from the air')
  const ring={line:[[-5,-60],[5,-60],[5,-50],[-5,-50],[-5,-60]],minX:-5,maxX:5,minZ:-60,maxZ:-50,h:9}
  assert.ok(!freeWay([ring],0,2,0,0,-1));assert.ok(freeWay([ring],0,2,0,0,1))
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
  card.add(index);assert.equal(run(q),false,'its houses are still to be made');q.whole=true;assert.equal(run(q),true);assert.deepEqual([attributes.x.array.length,index.array.length,shared.array.length,map.image.data,q.there,q.meshes[0].userData.anyway],[0,0,4,null,true,undefined])
})
test('B2154: a square is made in pieces: no picture takes more than a piece past its share, nor two things to be drawn for the first time',()=>{
  const text=src('public/middle.js').replaceAll('\r\n','\n'),body=text.match(/const PIECE=[\s\S]*?\nfunction further\(\)\{[\s\S]*?\n\}/)[0]
  // The pieces of two squares, a part of what put() says: bytes, and Infinity for a thing put up to be drawn.
  const said=[64e3,40e3,Infinity,110e3,50e3,110e3,50e3,30e3,Infinity,5e3,3e3,Infinity]
  const run=new Function('LEVELS','TILE','files','squares','fresh','nameOf','keyOf','coming','pieces',body.replace(/function\* put\(q,s\)\{[\s\S]*?\n\}/,'function* put(q){for(const n of pieces){log.push([q.x,n]);yield n}q.whole=true}').replace('let making','const log=[];let making')+';return {further,log,PIECE}')
  const f={level:0,a:0,b:0},gone={level:0,a:9,b:9},squares=new Map(),{further,log,PIECE}=run(LEVELS,TILE,new Map([['0/0_0',f]]),squares,new Set(),nameOf,(l,s)=>l+'/'+s.x,[[f,{x:0,z:0,y:0}],[gone,{x:7,z:0,y:0}],[f,{x:600,z:0,y:0}]],said)
  let rounds=0
  for(let before=0;rounds<40;rounds++){
    further();const now=log.slice(before);before=log.length;if(!now.length)break
    assert.ok(now.filter(q=>q[1]===Infinity).length<=1);assert.ok(now.slice(0,-1).reduce((n,q)=>n+q[1],0)<PIECE)
  }
  assert.equal(log.length,said.length*2,'both, and not the one whose file was let go');assert.ok(rounds>=6&&rounds<=12,rounds+' pictures');assert.ok([...squares.values()].every(q=>q.whole))
})
// A flight over a city that the middle level covers whole, sixty pictures a second: how many tiles are asked for, how many stand at the most, and which
// are asked for a second time. Each comes 12 pictures after it was asked for. old: by the rules without the middle level (city.js: the nine and those round
// the point ahead).
function fly(from,to,v,up,wobble=0,old=false){
  const T=new Map(),again=[],seen=new Set(),D=Math.hypot(to[0]-from[0],to[1]-from[1]);let asked=0,most=0,bare=0,reach=Infinity
  for(let k=0;k<D/v*60;k++){
    const s=k/60*v/D,turn=Math.sin(k/40)*wobble,dx=(to[0]-from[0])/D,dz=(to[1]-from[1])/D,x=from[0]+(to[0]-from[0])*s,z=from[1]+(to[1]-from[1])*s,vx=(dx-dz*turn)*v,vz=(dz+dx*turn)*v
    reach=fullReach(up+Math.sin(k/25)*wobble*20,{x:vx,y:0,z:vz},reach)
    const air=airborne(v,up),lead=leadPoint(x,z,vx,vz,air)||[x,z],near=(t,p)=>Math.abs(t.x-300*Math.round(p[0]/300))<=300&&Math.abs(t.z-300*Math.round(p[1]/300))<=300
    const stays=t=>old?(near(t,[x,z])||near(t,lead))&&!(air&&passed(t,x,z,vx,vz,sky.gone)):comes(t,x,z,vx,vz,reach,k-t.at>12?aloft.keep:aloft.begun)<Infinity,wants=t=>old?(near(t,[x,z])||near(t,lead))&&!(air&&passed(t,x,z,vx,vz,sky.behind)):comes(t,x,z,vx,vz,reach)<Infinity
    for(const [key,t] of T)if(!stays(t))T.delete(key)
    for(let j=Math.round(z/300)-3;j<=Math.round(z/300)+3;j++)for(let i=Math.round(x/300)-3;i<=Math.round(x/300)+3;i++){
      const key=i+','+j,t={x:i*300,z:j*300};if(T.has(key)||!wants(t))continue
      T.set(key,{...t,at:k});asked++;if(seen.has(key))again.push(key);seen.add(key)
    }
    if(k>60&&reach>=0&&!(T.get(Math.round(x/300)+','+Math.round(z/300))?.at<k-12))bare++
    most=Math.max(most,T.size)
  }
  return {asked,most,bare,again:again.length}
}
test('B2154: the full tiles in the air: all of them on the ground, the fewer the higher and the faster, always the one below and those ahead',()=>{
  const level=s=>({x:s,y:0,z:0}),r=(up,v,was=70)=>fullReach(up,level(v),was)
  for(const v of [0,14,55])for(const up of [0,2,12,39])assert.equal(fullReach(up,level(v)),Infinity,'as today: '+up+' m, '+v+' m/s')
  assert.equal(r(35,20),Math.sqrt(fullReach(35,level(20),70)**2),'35 m: stays as it was');assert.ok(r(35,20)<Infinity);assert.equal(r(20,20),Infinity)
  assert.ok(r(45,0)>140&&r(45,0)<150);for(const [a,b] of [[r(50,10),r(100,10)],[r(70,20),r(70,55)],[r(70,55),r(70,85)]])assert.ok(a>b,a+' > '+b)
  assert.equal(r(200,50),30,'the way itself');assert.equal(r(400,50),-1);assert.equal(r(200,222),-1)
  assert.equal(fullReach(70,{x:20,y:-9,z:0},60),Infinity,'coming down: the nine again before one is there')
  // Which tiles that is.
  const at=(i,j)=>({x:i*300,z:j*300}),c=(t,v,reach,kept)=>comes(t,0,0,v,0,reach,kept)
  assert.equal(c(at(0,0),55,30),0);assert.ok(c(at(1,0),55,30)<3);assert.equal(c(at(0,1),55,30),Infinity);assert.equal(c(at(0,1),55,60,aloft.keep),0,'one that is there stays a while')
  assert.equal(c(at(-1,0),55,30),Infinity,'not behind');assert.equal(c(at(4,0),55,30),Infinity,'not yet');assert.equal(c(at(0,0),55,-1),Infinity)
  assert.ok(c(at(1,0),0,151)===0&&c(at(1,0),0,140)===Infinity,'hanging still: what is near')
})
test('B2154: a flight over the city asks for far fewer full tiles, none twice, and the one below is always there',()=>{
  const way=[[600,0],[7700,7100]],old=fly(...way,55,70,.05,true),before=old.asked-old.again // each once: the game keeps the lead's for some seconds more, so few come twice
  const f=fly(...way,55,70,.05);assert.ok(f.asked<before*.65,f.asked+' of '+before);assert.equal(f.again,0);assert.equal(f.bare,0);assert.ok(f.most<=9,'at the most '+f.most)
  const fast=fly(...way,85,70,.05);assert.ok(fast.asked<=f.asked);assert.equal(fast.bare,0)
  const slow=fly([600,0],[1800,900],20,50,.2);assert.equal(slow.bare,0);assert.ok(slow.again<=1,'twice: '+slow.again)
})

test('on where nothing else is said, but not on a phone; the address goes before what the browser keeps',async()=>{
  const {chosen}=await import('../public/middle-switch.js')
  assert.equal(chosen('',null,false),true)
  assert.equal(chosen('',null,true),false)
  assert.equal(chosen('',null,true,4),false);assert.equal(chosen('',null,true,8),true,'B2447: a phone with memory to spare')
  assert.equal(chosen('?middle=0','1',false),false)
  assert.equal(chosen('?a=1&middle=1','0',true),true)
  assert.equal(chosen('','0',false),false)
  assert.equal(chosen('','1',true),true)
  assert.equal(chosen('','junk',false),true)
})
