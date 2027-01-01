// B2223: the number plates: made up from the car's id, and laid where the models have their empty plates.
import test from 'node:test'
import assert from 'node:assert/strict'
import {plateOf,textOf,clean,letters,packed,platesIn,slots,size,atlas,band,wordOf,cellOf,small,smallSize,smallSlots,smallReads,trailerId,lorryOf} from '../public/plates-rules.js'
import {blender} from '../public/sport-model.js'
import {T,vehicle,models} from '../public/art.js'
import '../public/trucks-art.js'
import '../public/sidecar-art.js'
import {trailer} from '../public/haul-art.js'
import {liteShape} from '../public/car-lite.js'
import {built,ready} from '../public/transit-model.js'

test('B2223: a car has one number, the same wherever it is asked, also when it is driven off',()=>{
  assert.deepEqual(plateOf('3,4,17'),plateOf('traffic:3,4,17'));assert.notDeepEqual(plateOf('3,4,17'),plateOf('3,4,18'))
  const digits=new Set(),words=new Map(),n=60000
  for(let i=0;i<n;i++){const q=plateOf('p'+i*.1+':'+(i*7.3%911).toFixed(1));assert.match(textOf(q),/^\d{3} [A-Z]{3}$/);assert.ok(q.n>=1&&q.n<=999);assert.ok(clean(q.l),q.l);digits.add(q.n);words.set(q.l,(words.get(q.l)||0)+1)}
  assert.equal(digits.size,999,'every number is about');assert.ok(words.size>8000)
  assert.equal(plateOf('a',{a:7}).n,7);assert.equal(plateOf('traffic:a',{a:7}).n,7);assert.equal(plateOf('a',{a:7}).l,plateOf('a').l)
})
test('B2223: no word one would not say aloud',()=>{
  for(const l of ['SEX','KKK','HUJ','PER','ASS','SSX'])assert.ok(!clean(l),l)
  let n=0;const L=letters.length;for(let i=0;i<L**3;i++)if(clean(wordOf(i)))n++
  assert.ok(n>L**3*.98)
})
test('B2223: the cells of a plate as the shader takes them apart',()=>{
  const q={n:42,l:'KXB'},[a,b]=packed(q),digit=s=>Math.floor(a/10**(3-s)+.001)%10,cell=s=>Math.floor(b/64**(6-s)+.0001)%64
  assert.deepEqual([1,2,3].map(digit),[0,4,2]);assert.deepEqual([4,5,6].map(cell),[...'KXB'].map(cellOf))
  assert.ok(Math.fround(b)===b&&packed({n:999,l:'ZZZ'})[1]<2**24);assert.ok(band+1<atlas.cols*atlas.rows)
  let x=0;for(const [from,to] of slots){assert.ok(Math.abs(from-x)<1e-9&&to>from);x=to}
  assert.ok(Math.abs(x-size[0])<1e-9);assert.deepEqual(slots.map(s=>s[2]).filter(s=>s<7),[0,1,2,3,4,5,6])
})
test('B2223: the empty plates are found on a model, one at each end, facing out',()=>{
  const g=blender.Car.get('white'),n=g.attributes.position.count,color=new Float32Array(n*3);for(let i=0;i<n;i++)color.set([1,.947,.807],i*3)
  const [a,b]=platesIn(g.attributes.position.array,color,g.index.array)
  assert.equal(a.way,-1);assert.equal(b.way,1);assert.ok(Math.abs(a.z+2.25)<.03&&Math.abs(b.z-1.93)<.03,a.z+' '+b.z);for(const q of [a,b])assert.ok(Math.abs(q.x)<.01&&q.w>.5&&q.w<.53)
  assert.deepEqual(platesIn(g.attributes.position.array,new Float32Array(n*3),g.index.array),[])
})
// B2362: lorries, trailers, buses and motorcycles.
const on=(g,two=false)=>platesIn(g.attributes.position.array,g.attributes.color.array,g.index?.array,two),ends=g=>on(g).map(q=>q.way).join()
const body=o=>{let found=null;o.traverse(m=>{if(!found&&m.isMesh&&[...models.values()].includes(m.geometry))found=m.geometry});return found}
const made=(type,color)=>{const g=new T.Group();vehicle(g,type,color);return body(g)}
// How far the body stands before the plate's corners: the plate may be behind nothing.
function before(g,q){
  const flat=g.index?g.toNonIndexed():g,p=flat.attributes.position.array;let most=-9
  for(const [u,v] of [[0,0],[.46,.4],[-.46,.4],[.46,-.4],[-.46,-.4]]){
    const x=q.x+u*q.w,y=q.y+v*q.h
    for(let i=0;i<p.length;i+=9){
      const [ax,ay,az,bx,by,bz,cx,cy,cz]=p.subarray(i,i+9),d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-9)continue
      const l=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,m=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d,n=1-l-m
      if(l>=0&&m>=0&&n>=0)most=Math.max(most,(l*az+m*bz+n*cz-q.z-(y-q.y)*q.lean)*q.way)
    }
  }
  return most
}
test('B2362: every lorry has an empty plate at both ends, a trailer at the rear, near and far, with nothing before it',()=>{
  const all=[...[['Truck',0x2f6db3],['Rig',0xd23b2e],['Timber',0xc8392f],['BinLorry',0xe8842a],['Uisapaisa',0x5b6040]].map(q=>[q[0],made(...q),'-1,1']),
    ...['Truck','TruckTeal','Rig','Timber','Uisapaisa'].map(t=>['far '+t,liteShape(t),'-1,1']),['Trailer',made('Trailer',0xd23b2e),'1'],['LogTrailer',made('LogTrailer',0xc8392f),'1'],
    ['haul',body(trailer(new T.Group(),'klaas').g),'1']]
  for(const [name,g,want] of all){assert.equal(ends(g),want,name);for(const q of on(g)){assert.ok(q.w>.5&&q.w<.54,name+' '+q.w);assert.ok(before(g,q)<.0035,name+' '+q.way+' '+before(g,q))}}
})
test('B2362: a bus has one on its nose and one on its tail, also seen from afar',async()=>{
  await ready
  for(const [kind,i,want] of [[1,0,'-1,1'],[2,0,'-1,1'],[8,0,'-1,1'],['long',0,'-1'],['long',1,'1']]){
    const {mesh,far}=built(new T.Group(),kind,i)
    for(const g of [mesh.geometry,far[0]]){assert.equal(ends(g),want,kind+' '+i);for(const q of on(g))assert.ok(before(g,q)<.0035,kind+' '+q.way)}
  }
})
test('B2362: a motorcycle has a small one behind, in two rows that fit on it',()=>{
  for(const [type,color] of [['Moto',0xf44422],['Sidecar',0x3a5a40]]){
    assert.ok(small.has(type));const g=made(type,color);assert.equal(ends(g),'',type)
    for(const shape of [g,g.userData.lite].filter(Boolean)){const l=on(shape,true);assert.equal(l.length,1,type);assert.equal(l[0].way,1);assert.ok(Math.abs(l[0].w-smallSize[0])<.03)}
  }
  assert.deepEqual(smallSlots.map(s=>s.length),slots.map(()=>4));let area=0
  for(const [i,[l,r,low,top]] of smallSlots.entries()){
    assert.ok(l>-1e-9&&r<smallSize[0]+1e-9&&r>l&&low>-1e-9&&top<smallSize[1]+1e-9&&top>low);area+=(r-l)*(top-low)
    for(const [a,b,c,d] of smallSlots.slice(i+1))assert.ok(Math.min(r,b)-Math.max(l,a)<1e-9||Math.min(top,d)-Math.max(low,c)<1e-9,'none over another')
  }
  assert.ok(Math.abs(area-smallSize[0]*smallSize[1])<1e-9,'no gap');assert.ok(smallReads>smallSize[0]&&smallReads<size[0])
  // The shader takes the digits apart all the same.
  const [a]=packed({n:42,l:'KXB'},true),digit=s=>Math.floor(a/10**(3-s)+.001)%10;assert.deepEqual([1,2,3].map(digit),[0,4,2]);assert.ok(a>999.5&&packed({n:999,l:'KXB'})[0]<999.5)
})
test('B2362: a trailer has a number of its own, the same whether its lorry drives in the traffic or was taken',()=>{
  assert.equal(trailerId('traffic:3,4,17'),trailerId('3,4,17'));assert.notDeepEqual(plateOf(trailerId('3,4,17')),plateOf('3,4,17'));assert.equal(lorryOf(trailerId('3,4,17')),'3,4,17')
})
