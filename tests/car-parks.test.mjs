// B959, B1443: car parks from the map, the yards of blocks of flats, and the cars in them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {layout,spaces,rows,clash,free,within,away,box,area,breadth,outline} from '../tools/parking-layout.mjs'
import {outlines,rowsOf,places,parkedIn,linesOf,carAt} from '../public/car-parks-rules.js'

const square=(w,d,x=0,z=0)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]
const turned=(ring,a)=>ring.map(([x,z])=>[x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a)])
const way=(line,width)=>({line,width,box:box(line)}),house=ring=>({ring,box:box(ring)})
const sound=bays=>{for(let i=0;i<bays.length;i++)for(let j=0;j<i;j++)assert.ok(!clash(bays[i],bays[j]),i+' over '+j)}

test('an open car park fills with rows that leave lanes to drive, whichever way it is turned',()=>{
  for(const a of [0,.3,1.2]){
    const ring=turned(square(40,32),a),bays=layout([ring],{ways:[],houses:[]})
    assert.ok(bays.length>=48&&bays.length<=62,a+' '+bays.length);sound(bays)
    for(const q of bays)for(const [x,z] of outline(q,[1.8,4.2]))assert.ok(within(ring,x,z))
    // Nobody is boxed in: six metres are free in front of every car or behind it.
    for(const q of bays){
      const open=s=>[4,5.5,7].every(d=>!bays.some(o=>o!==q&&within([0,1,2,3].map(k=>outline(o)[[0,4,14,10][k]]),q.x-Math.sin(q.a)*d*s,q.z-Math.cos(q.a)*d*s)))
      assert.ok(open(1)||open(-1))
    }
  }
})
test('mapped lanes, houses and footpaths stay clear',()=>{
  const ring=square(60,18),lane=way([[-5,9],[65,9]],4),path=way([[30,-5],[30,25]],2),wall=house(square(8,8,0,0)),bays=layout([ring],{ways:[lane,path],houses:[wall]})
  assert.ok(bays.length>24,String(bays.length));sound(bays)
  for(const q of bays)for(const [x,z] of outline(q)){assert.ok(away(lane.line,x,z)>2.2);assert.ok(away(path.line,x,z)>1.1);assert.ok(!within(wall.ring,x,z))}
})
test('a strip beside a street holds one row: across it when deep, nose to tail when narrow',()=>{
  const deep=layout([square(26,5)],{ways:[],houses:[]}),thin=layout([square(26,2.4)],{ways:[],houses:[]})
  assert.equal(deep.length,10);assert.equal(thin.length,4)
  assert.ok(Math.abs(Math.sin(deep[0].a))<1e-6);assert.ok(Math.abs(Math.cos(thin[0].a))<1e-6)
})
test('mapped places are kept as they are, one by one or in a row',()=>{
  assert.equal(spaces(square(2.5,5)).length,1);assert.equal(spaces(square(25,5)).length,10);assert.equal(spaces(square(18,2.3)).length,3)
  assert.equal(spaces(square(1,5)).length,0)
  const [q]=spaces(turned(square(2.5,5),.4));assert.ok(Math.abs(Math.abs(Math.sin(q.a+.4))-0)<.01)
})
test('where only a few places of a lot are mapped, the rest is laid out round them',()=>{
  const ring=square(60,32),few=[0,1,2].map(i=>({x:4+i*3.6,z:3,a:0})),all=layout([ring],{ways:[],houses:[]},few)
  assert.ok(all.length>50,String(all.length));assert.deepEqual(all.slice(0,3),few);sound(all)
  for(const q of few)for(const d of [4.5,-4.5])assert.ok(!all.slice(3).some(o=>clash(o,{...q,z:q.z+d})))
  assert.equal(layout([square(12,16)],{ways:[],houses:[]},few).length,3)
})
test('rows pack and unpack to the same places',()=>{
  const bays=layout([turned(square(40,32),.3)],{ways:[],houses:[]}),flat=rows(bays).flatMap(([x,z,...r])=>[Math.round(x*10),Math.round(z*10),...r])
  const back=rowsOf({b:flat}).flatMap(places)
  assert.equal(back.length,bays.length);assert.ok(flat.length/6<bays.length/4)
  for(const q of bays)assert.ok(back.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<.2&&Math.cos(p.a-q.a)>.999))
  const [r]=rowsOf({b:flat});assert.equal(linesOf(r).length,r.n+1)
})
test('most places are taken, the same for everybody, by the cars of the district',()=>{
  let cars=0,back=0;const types={}
  for(let i=0;i<2000;i++){const q={x:i*2.7,z:(i%9)*6,a:0},c=parkedIn(q);assert.deepEqual(c,parkedIn(q));if(c){cars++;types[c.type]=(types[c.type]||0)+1;if(Math.cos(c.a)<0)back++}}
  assert.ok(cars>1100&&cars<1350,String(cars));assert.ok(back/cars>.15&&back/cars<.35)
  assert.ok(types.Car>types.Coupe&&types.Coupe>0);assert.ok(Number.isInteger(carAt(1,2,0).color))
})
const packed=JSON.parse(gunzipSync(readFileSync(new URL('../server/parking.json.gz',import.meta.url))))
test('the packed country: places lie in their own tile, and the towns have their hundreds of thousands',()=>{
  let n=0
  for(const t of Object.values(packed)){
    assert.equal(t.b.length%6,0)
    for(let k=0;k<t.b.length;k+=6){const [x,z,a,count,pitch]=t.b.slice(k,k+6);n+=count;assert.ok(Math.abs(x)<=1500&&Math.abs(z)<=1500&&a>=0&&a<3600&&(count===1||pitch>=220&&pitch<=700))}
  }
  assert.ok(n>200000&&n<700000,String(n));assert.ok(Object.keys(packed).length>4000)
})
test('in blocks of flats no parked car stands on a street, a path or a house',async()=>{
  const {data}=await import('../server/geo.mjs')
  for(const [i,j] of [[-15,10],[-8,-6],[398,383]]){
    const t=await data('tile',i,j),cars=rowsOf(t.parking,i*300,j*300).flatMap(places)
    assert.ok(cars.length>50,[i,j]+' '+cars.length);assert.ok(outlines(t.parking,i*300,j*300).every(r=>area(r)>8))
    for(const q of cars){
      for(const w of t.ways)assert.ok(w.passage||away(w.line,q.x,q.z)>w.width/2+.8,[i,j]+' tee '+[q.x,q.z])
      for(const b of t.blocks)assert.ok(!within(b.line,q.x,q.z),[i,j]+' maja '+[q.x,q.z])
    }
  }
})
test('B1982 a point against a whole list is what each of it says',async()=>{
  const {solid,inside,distance,anyAt,anyNear}=await import('../public/shapes.js')
  let seed=7;const rnd=(a,b)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647},list=[],lines=[]
  for(let i=0;i<12;i++)list.push(solid(rnd(-60,60),rnd(-60,60),rnd(1,9),rnd(1,20),4,rnd(0,6)))
  for(let i=0;i<8;i++){
    const x=rnd(-60,60),z=rnd(-60,60),w=rnd(4,20),line=[[x,z],[x+w,z+2],[x+w-3,z+w],[x-2,z+w],[x,z]],xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
    list.push({line,holes:i%2?[[[x+2,z+4],[x+w/2,z+4],[x+w/2,z+w/2],[x+2,z+4]]]:null,...i%3?{}:{gaps:[{line:[[x-5,z+3],[x+w+5,z+3]],half:1}]},minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)})
    lines.push([[x,z],[x+w,z],[x+w,z-w]])
  }
  let hits=0
  for(let i=0;i<4000;i++){
    const x=rnd(-75,75),z=rnd(-75,75),r=[undefined,0,.4,2][i%4],a=list.some(b=>inside(b,x,z,r)),d=.5+i%5
    assert.equal(anyAt(list,x,z,r),a);assert.equal(anyNear(lines,x,z,d),lines.some(l=>distance(l,x,z)<d));hits+=a
  }
  assert.ok(hits>200&&hits<3000,hits+'')
  assert.equal(anyAt([],0,0),false);assert.equal(anyNear([],0,0,3),false)
})
