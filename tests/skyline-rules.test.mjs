// B1286: the far skyline: what is packed, the file, which boxes stand now, the haze and the squeezed depth.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {keep,boxOf,pieces,stack,within,tone,RED_ROOF,palette,townSpires,landmarks,churchSpire,encode,decode,pick,budget,tileKey,tileOf,
  COLOUR,PITCHED,OLD,BLIND,ROOF,roofOf,townBlock,standing,haze,zone,share,turn,viewOf,over,TURN,JUMP,TAKES,unsmooth,squeeze,thick,HAZE,SQUEEZE,windowDensity,glsl,DATUM,regions,inRegion,LONGEST,TALLEST,REPICK,NEAREST,standingTiles,stands,MASK,CELL,SEAM,seam,FINE,fineGround,groundIndex,COVER,coverOf,GROUND_STEP} from '../public/skyline-rules.js'
import {inOldTown} from '../public/oldtown-rules.js'
import {begin} from '../public/build-steps.js'
import {picking,standingUp} from '../public/skyline-rules.js'

const near=(a,b,e=1e-6)=>Math.abs(a-b)<=e
const rect=(x,z,w,d,a=0)=>{const c=Math.cos(a),s=Math.sin(a),p=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+u*c-v*s,z+u*s+v*c]);return [...p,p[0]]}

test('three storeys or a big hall go in, a shed does not',()=>{
  assert.ok(keep({h:8,area:60}))
  assert.ok(keep({h:4.5,area:1500}))
  assert.ok(!keep({h:7.9,area:300}))
  assert.ok(!keep({h:3,area:5000}))
})
test('a turned rectangle comes back as its own box',()=>{
  const b=boxOf(rect(100,-40,30,12,.6))
  assert.ok(near(b.x,100,1e-6)&&near(b.z,-40,1e-6))
  // Width and depth may swap with a quarter turn; the box is the same.
  const sizes=[b.w,b.d].sort((p,q)=>p-q)
  assert.ok(near(sizes[0],12,1e-6)&&near(sizes[1],30,1e-6))
  assert.ok(b.a>=0&&b.a<Math.PI)
  assert.ok(near(b.area,360,1e-6))
  assert.ok(within(b,100,-40)&&within(b,100+14*Math.cos(.6),-40+14*Math.sin(.6))&&!within(b,100+16*Math.cos(.6),-40+16*Math.sin(.6)))
})
test('an L-shaped block keeps its floor area, thinned no more than 60 %',()=>{
  const L=[[0,0],[40,0],[40,10],[10,10],[10,40],[0,40],[0,0]]
  const b=boxOf(L)
  assert.ok(near(b.area,700))
  // 700 of 1600 m² is under 60 %: the box keeps 60 % of the rectangle.
  assert.ok(near(b.w*b.d,1600*.6,1e-6))
})
test('a long hall is cut into pieces the file can hold, along its length',()=>{
  const b={x:0,z:0,w:300,d:20,a:Math.PI/2,h:10}
  const p=pieces(b)
  assert.equal(p.length,3)
  assert.ok(p.every(q=>q.w<=LONGEST&&near(q.w,100)&&near(q.x,0,1e-9)))
  assert.deepEqual(p.map(q=>Math.round(q.z)),[-100,0,100])
  assert.equal(pieces({...b,w:50}).length,1)
})
test('a tall part stands as boxes one on the other',()=>{
  const s=stack({x:0,z:0,w:9,d:9},20,0,158)
  assert.equal(s.length,2)
  assert.ok(s.every(q=>q.h<=TALLEST))
  assert.ok(near(s[0].ground,20)&&near(s[1].ground,20+79)&&near(s[1].ground+s[1].h,178))
  const pod=stack({},10,158,176)
  assert.equal(pod.length,1);assert.ok(near(pod[0].ground,168)&&near(pod[0].h,18))
})
test('tones: the same house the same colour, old town and low houses may have red roofs',()=>{
  assert.equal(tone({x:12,z:34,h:20}),tone({x:12,z:34,h:20}))
  for(let k=0;k<50;k++){
    const t=tone({x:k*37,z:k*11,h:60});assert.ok((t&COLOUR)<palette.length&&!(t&~COLOUR))
    const old=tone({x:k*37,z:k*11,h:10},true);assert.ok(old&RED_ROOF&&old&OLD&&!(old&PITCHED))
  }
  const reds=Array.from({length:300},(_,k)=>tone({x:k*13,z:k*7,h:9})&RED_ROOF).filter(Boolean).length
  assert.ok(reds>30&&reds<200,reds)
})
test('the old town spires, the TV tower and church spires',()=>{
  const s=townSpires(),olev=s.find(t=>t.name==='Oleviste')
  assert.ok(olev&&near(olev.top,123.8)&&olev.cut===59&&olev.base===59)
  assert.ok(s.every(t=>t.top>t.base&&t.r>0))
  const tv=landmarks.find(l=>l.name==='Teletorn')
  assert.equal(tv.spire.top,314)
  // The parts stand one on the other with no gap.
  for(let k=1;k<tv.boxes.length;k++)assert.equal(tv.boxes[k][1],tv.boxes[k-1][2])
  assert.equal(tv.boxes.at(-1)[2],tv.spire.base)
  const plan={towers:[6,30,50]}
  assert.ok(churchSpire(plan,5000,5000))
  assert.ok(!churchSpire(plan,olev.x+10,olev.z))
  assert.ok(!churchSpire(null,5000,5000))
})
test('regions: Tallinn and Tartu, with the game\'s datum',()=>{
  assert.equal(inRegion(0,0).name,'Tallinn')
  assert.equal(inRegion(117951,115104).name,'Tartu')
  assert.equal(inRegion(-12610,117480),null)
  assert.ok(regions.every(r=>r.lod2))
  // The same datum as the streets (streets.js).
  assert.match(readFileSync(new URL('../public/streets.js',import.meta.url),'utf8'),new RegExp('export const datum='+DATUM+'\\b'))
})
test('the file comes back to the packed precision',()=>{
  const tiles=[{i:2,j:-1,boxes:[{x:612.34,z:-287.66,w:22.3,d:11.1,a:1.2,h:31.3,ground:-3.4,tone:5|RED_ROOF}],
    spires:[{x:741.9,z:-327.7,ground:1.2,base:59,top:123.8,r:7.6,tone:9}]},
    {i:-3,j:4,boxes:[{x:-900,z:1200,w:300,d:255,a:0,h:400,ground:300,tone:1}],spires:[]}]
  const {boxes,spires}=decode(encode(tiles))
  assert.equal(boxes.n,2);assert.equal(spires.n,1)
  assert.ok(near(boxes.x[0],612.3,.06)&&near(boxes.z[0],-287.7,.06))
  assert.ok(near(boxes.w[0],22.5,.26)&&near(boxes.d[0],11,.26)&&near(boxes.a[0],1.2,Math.PI/256)&&near(boxes.h[0],31.5,.26))
  assert.ok(near(boxes.ground[0],-3.4,.06));assert.equal(boxes.tone[0],5|RED_ROOF);assert.equal(boxes.tile[0],tileKey(2,-1))
  // Too big for the file: held at its limits.
  assert.equal(boxes.w[1],127.5);assert.equal(boxes.h[1],127.5)
  assert.ok(near(spires.x[0],741.9,.06)&&near(spires.top[0],123.8,.06)&&near(spires.base[0],59)&&near(spires.r[0],7.6,.06))
  assert.equal(spires.tile[0],tileKey(2,-1))
  assert.throws(()=>decode(new Uint8Array(12)))
})
test('the far ground comes back to half a metre, with its cover',()=>{
  const g={x0:-15000,z0:-9000,step:GROUND_STEP,w:3,h:2,y:Float32Array.of(-14.8,0,12.3,40,107,-30),cover:Uint8Array.of(0,1,2,2,1,0)}
  const {grounds}=decode(encode([],[g]))
  assert.equal(grounds.length,1)
  const r=grounds[0]
  assert.deepEqual([r.x0,r.z0,r.step,r.w,r.h],[-15000,-9000,GROUND_STEP,3,2])
  assert.deepEqual([...r.cover],[0,1,2,2,1,0])
  for(let k=0;k<5;k++)assert.ok(near(r.y[k],g.y[k],.26),k)
  assert.equal(r.y[5],-20,'held at the lowest the byte holds')
  assert.equal(coverOf(0,9),COVER.sea);assert.equal(coverOf(20,0),COVER.green);assert.equal(coverOf(20,5),COVER.town)
})
test('B1879: boxes and far ground give way only where a tile stands, each tile for itself',()=>{
  const tile=(i,j,built=1)=>({x:i*CELL,z:j*CELL,built}),mask=new Float64Array(2+MASK)
  // Two 3×3 squares, round the player and round a point ahead, two of them not built.
  const tiles=[];for(const [a,b] of [[-2,5],[0,6]])for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(!tiles.some(t=>t.x===(a+i)*CELL&&t.z===(b+j)*CELL))tiles.push(tile(a+i,b+j))
  tiles[0].built=0;tiles.at(-1).built=undefined
  standingTiles(tiles,-600,1500,mask)
  for(let i=-6;i<=5;i++)for(let j=1;j<=10;j++)for(const [u,v] of [[0,0],[-149,149],[149,-149]]){
    const t=tiles.find(t=>t.x===i*CELL&&t.z===j*CELL)
    assert.equal(stands(mask,i*CELL+u,j*CELL+v),!!t?.built,`${i},${j}`)
  }
  // Every tile within the fog's reach fits, wherever in its own tile the camera is; one left far behind by a warp does not count.
  for(const [x,z] of [[0,0],[149,-149],[-149,149],[4000,-7777]]){
    standingTiles([tile(99,99),...Array.from({length:49},(_,k)=>tile(Math.round(x/CELL)+k%7-3,Math.round(z/CELL)+Math.floor(k/7)-3))],x,z,mask)
    for(let a=0;a<6.3;a+=.1)assert.ok(stands(mask,x+700*Math.cos(a),z+700*Math.sin(a)))
    assert.ok(!stands(mask,99*CELL,99*CELL))
  }
  standingTiles([],0,0,mask);assert.ok(!stands(mask,0,0),'after a warp nothing stands: the far ground everywhere')
  assert.match(glsl,/float skyStands\(vec2 at\)/)
})
test('B1879: the seam under a tile\'s edge is for a view from above only',()=>{
  assert.deepEqual(seam(2),[0,0]);assert.deepEqual(seam(SEAM.from),[0,0]);assert.deepEqual(seam(136),[SEAM.sink,SEAM.under])
})
test('B1879: near the camera the far ground is the same surface in finer cells, and each place is covered once',()=>{
  const w=21,g={x0:0,z0:0,step:200,w,h:w},P=[]
  for(let k=0;k<w;k++)for(let i=0;i<w;i++)P.push([i*200,Math.sin(i*1.7+k)*9,k*200])
  const out=new Uint32Array(w*w*6+FINE.cells*FINE.split**2*6),base=P.length
  for(const [x,z] of [[2000,2000],[2090,1931],[100,60]]){
    P.length=base
    const n0=groundIndex([g],x,z,1500,out,FINE.near),n=fineGround([g],x,z,base,(slot,a,wa,b,wb,c,wc)=>{P[base+slot]=[0,1,2].map(m=>P[a][m]*wa+P[b][m]*wb+P[c][m]*wc)},out,n0)
    assert.ok(n>n0&&P.length-base<=FINE.cells*(FINE.split+1)**2)
    const area=(from,to)=>{let s=0;for(let k=from;k<to;k+=3){const [a,b,c]=[0,1,2].map(m=>P[out[k+m]]),d=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);assert.ok(d>0,'faces up');s+=d/2}return s}
    const whole=new Uint32Array(out.length),all=groundIndex([g],x,z,1500,whole)
    assert.equal(Math.round(area(0,n)),all/6*200*200,'the cells left out and nothing else')
    // Each finer triangle lies in the plane of the coarse one round it.
    for(let k=n0;k<n;k++){
      const [X,Y,Z]=P[out[k]],i=Math.min(w-2,Math.floor(X/200)),j=Math.min(w-2,Math.floor(Z/200)),e=X/200-i,f=Z/200-j,y=(i,j)=>P[j*w+i][1]
      const want=e+f<=1?y(i,j)*(1-e-f)+y(i+1,j)*e+y(i,j+1)*f:y(i+1,j+1)*(e+f-1)+y(i+1,j)*(1-f)+y(i,j+1)*(1-e)
      assert.ok(near(Y,want,1e-6))
    }
  }
})
test('the far ground is drawn only round the camera',()=>{
  const g={x0:0,z0:0,step:200,w:51,h:51},g2={x0:50000,z0:0,step:200,w:3,h:3},out=new Uint32Array(50*50*6+4*6)
  const n=groundIndex([g,g2],5000,5000,1000,out)
  // About π·5² cells of 200 m within a kilometre.
  assert.ok(n%6===0&&n/6>60&&n/6<100,n/6)
  for(let k=0;k<n;k++){const v=out[k],x=(v%51)*200,z=Math.floor(v/51)*200;assert.ok(Math.hypot(x-5000,z-5000)<1000+300)}
  // The second region's points come after the first's.
  const far=groundIndex([g,g2],50200,200,500,out)
  assert.ok(far>0);for(let k=0;k<far;k++)assert.ok(out[k]>=51*51)
  // Never more than out holds.
  assert.equal(groundIndex([g],5000,5000,1e6,new Uint32Array(13)),12)
})
test('the packed public/skyline.bin: Tallinn\'s towers and the TV tower are in it, small enough',()=>{
  const raw=readFileSync(new URL('../public/skyline.bin',import.meta.url))
  assert.ok(raw.length<1e6,raw.length)
  const {boxes,spires}=decode(gunzipSync(raw))
  assert.ok(boxes.n>20000&&boxes.n<60000,boxes.n)
  // B1744: the old town stands to its eaves with pitched roofs, and no wide flat tower under the great spires: one slim
  // shaft each, without windows.
  let roofs=0,wide=0
  for(let k=0;k<boxes.n;k++){
    if(boxes.tone[k]&PITCHED)roofs++
    if(boxes.h[k]>50&&!(boxes.tone[k]&PITCHED)&&inOldTown(boxes.x[k],boxes.z[k])){wide++;assert.ok(boxes.w[k]<=16&&boxes.d[k]<=16&&boxes.tone[k]&BLIND,k)}
  }
  assert.ok(roofs>800&&roofs<1500,roofs);assert.equal(wide,2,'Oleviste and Niguliste')
  // Swissôtel, 117 m in LoD2 (Tornimäe), stands in the middle.
  let tall=0
  for(let k=0;k<boxes.n;k++)if(boxes.h[k]>100&&Math.hypot(boxes.x[k]-1530,boxes.z[k]-600)<80)tall++
  assert.ok(tall>=1)
  // The TV tower: its pod in the air and its point at 314 m.
  let pod=false
  for(let k=0;k<boxes.n;k++)if(Math.hypot(boxes.x[k]-8642,boxes.z[k]+3753)<3&&boxes.w[k]>20&&boxes.ground[k]>150)pod=true
  assert.ok(pod)
  let tv=false
  for(let k=0;k<spires.n;k++)if(Math.hypot(spires.x[k]-8642,spires.z[k]+3753)<3&&near(spires.top[k],314,.1))tv=true
  assert.ok(tv)
  // Tartu too.
  let tartu=0
  for(let k=0;k<boxes.n;k++)if(Math.hypot(boxes.x[k]-117951,boxes.z[k]-115104)<3000)tartu++
  assert.ok(tartu>500,tartu)
  const {grounds}=decode(gunzipSync(raw))
  assert.equal(grounds.length,regions.length)
  // The old town stands on land, the bay north of the harbour is sea.
  const at=(g,x,z)=>g.cover[Math.round((z-g.z0)/g.step)*g.w+Math.round((x-g.x0)/g.step)]
  assert.notEqual(at(grounds[0],600,0),COVER.sea)
  assert.equal(at(grounds[0],1300,-2600),COVER.sea)
})

const sample=()=>({boxes:{n:4,x:Float32Array.of(0,1000,3000,600),z:Float32Array.of(500,0,0,0),w:Float32Array.of(10,20,30,20),d:Float32Array.of(10,20,30,20),
  a:new Float32Array(4),h:Float32Array.of(20,12,50,30),ground:new Float32Array(4),tone:new Uint8Array(4),tile:Int32Array.of(tileKey(0,2),tileKey(3,0),tileKey(10,0),tileKey(2,0))},
  spires:{n:1,x:Float32Array.of(8642),z:Float32Array.of(-3753),ground:new Float32Array(1),base:Float32Array.of(282),top:Float32Array.of(314),r:Float32Array.of(1.6),tone:new Uint8Array(1),tile:Int32Array.of(tileKey(29,-13))}})
test('pick: big enough for its distance, not in the player\'s face, the spires far out',()=>{
  const data=sample()
  const all=pick(data,0,0,0)
  // 12 m at 1 km fills .012 rad; 50 m at 3 km .017; all stand on the sharpest tier.
  assert.deepEqual(all.boxes.sort(),[0,1,2,3]);assert.deepEqual(all.spires,[0])
  // The lowest tier wants a bigger angle: the 12 m house 1 km off goes, the 50 m tower 3 km off stays.
  assert.deepEqual(pick(data,0,0,3).boxes.sort(),[0,2,3])
  assert.equal(tileKey(...tileOf(612,-287)),tileKey(2,-1))
  // Nothing in the player's face while the tiles round them still load.
  assert.deepEqual(pick(data,0,400,0).boxes.includes(0),false)
  assert.ok(NEAREST>=200)
})
test('pick keeps the biggest when there are too many',()=>{
  const n=12000,data={boxes:{n,x:new Float32Array(n),z:new Float32Array(n),w:new Float32Array(n).fill(10),d:new Float32Array(n).fill(10),a:new Float32Array(n),
    h:new Float32Array(n),ground:new Float32Array(n),tone:new Uint8Array(n),tile:new Int32Array(n)},spires:{n:0}}
  for(let k=0;k<n;k++){data.boxes.x[k]=1000+k%100*10;data.boxes.z[k]=Math.floor(k/100)*10;data.boxes.h[k]=10+k%50}
  const {boxes}=pick(data,0,0,1)
  assert.equal(boxes.length,budget(1).max)
  const lowest=Math.min(...boxes.map(k=>data.boxes.h[k]/Math.hypot(data.boxes.x[k],data.boxes.z[k])))
  // Nothing left out is bigger than the smallest kept.
  for(let k=0;k<n;k++)if(!boxes.includes(k))assert.ok(data.boxes.h[k]/Math.hypot(data.boxes.x[k],data.boxes.z[k])<=lowest+1e-9)
})
test('B1744: an old house is a box to its eaves with a gable, a slim tower gets a point, a wide block stays flat',()=>{
  const house=roofOf({w:20,d:10,h:14,tone:PITCHED})
  assert.ok(!house.point&&near(house.eaves+house.rise,14)&&near(house.rise,10*ROOF.slope))
  const tower=roofOf({w:9,d:8,h:24,tone:PITCHED})
  assert.ok(tower.point&&tower.rise<=24*ROOF.pointShare+1e-9&&tower.eaves>12)
  assert.equal(roofOf({w:20,d:10,h:14,tone:0}),null)
  assert.equal(roofOf({w:60,d:40,h:20,tone:PITCHED}),null)
  for(const [w,d,h] of [[4,30,9],[30,31,8],[12,12,60],[6,6,8]]){const f=roofOf({w,d,h,tone:PITCHED});assert.ok(f.eaves>0&&f.rise>0&&near(f.eaves+f.rise,h),[w,d,h]+'')}
})
test('B1744: what a surveyed block becomes in the old town and on a church',()=>{
  const spires=[{x:0,z:0,cut:59,r:7.6}],at=(x,z,w,d,h)=>({x,z,w,d,h,a:0,area:w*d})
  assert.equal(townBlock(at(0,0,14.7,18,57.9),{old:true,church:true,spires}),null,'the tower under the spire: its shaft stands')
  const nave=townBlock(at(22,0,28,14,41),{old:true,church:true,spires})
  assert.ok(nave.h===41&&nave.tone&PITCHED&&nave.tone&BLIND&&!(nave.tone&OLD))
  // A whole church in one block as high as its tower: a nave.
  const whole=townBlock(at(10,0,50,20,120),{church:true,spires})
  assert.ok(whole.h<59*.6&&whole.tone&PITCHED&&whole.tone&BLIND)
  const house=townBlock(at(80,0,20,10,14),{old:true,spires})
  assert.ok(house.h===14&&house.tone&PITCHED&&house.tone&OLD&&house.tone&RED_ROOF&&!(house.tone&BLIND))
  assert.ok(townBlock(at(80,0,8,8,30),{old:true}).tone&BLIND,'a wall tower has no lit windows')
  assert.ok(townBlock(at(80,0,80,60,30),{old:true}).h<25,'a courtyard block not to its highest corner')
  // Elsewhere nothing changes.
  assert.deepEqual(townBlock(at(80,0,20,10,30)),{...at(80,0,20,10,30),tone:tone({x:80,z:0,h:30})})
})
test('B1744: far to near, a roof on its house while it can be seen, never more than the budget',()=>{
  const n=1500,one=v=>new Float32Array(n).fill(v),data={boxes:{n,x:Float32Array.from({length:n},(_,k)=>400+k*4),z:one(0),w:one(20),d:one(10),h:one(14),tone:new Uint8Array(n).fill(PITCHED|OLD)}}
  const list=Array.from({length:n},(_,k)=>k)
  for(const level of [0,2,3]){
    const got=[];const count=standing(data,list,0,0,level,(k,lo,hi,kind)=>got.push([k,lo,hi,kind]))
    assert.equal(count,got.length)
    const walls=got.filter(g=>!g[3]),roofs=got.filter(g=>g[3])
    assert.equal(walls.length,Math.min(n,budget(level).max));assert.ok(roofs.length>0&&roofs.length<=budget(level).roofs)
    for(let k=1;k<walls.length;k++)assert.ok(walls[k][0]<walls[k-1][0],'far to near')
    // Every roof right after its walls, from the eaves to the ridge.
    got.forEach((g,k)=>{if(g[3]){assert.equal(got[k-1][0],g[0]);assert.equal(got[k-1][2],g[1]);assert.equal(g[2],14)}})
    assert.equal(got.at(-1)[3],1,'the nearest house has its roof');assert.equal(roofs.at(-1)[0],0)
    if(level===0)assert.equal(walls[0][2]<14&&walls[0][2]>8,true,'too far for a roof: up to its middle')
  }
})
test('budget: fewer, bigger boxes and no windows on the low tiers',()=>{
  const b=[0,1,2,3,4].map(budget)
  for(let k=1;k<b.length;k++){assert.ok(b[k].max<=b[k-1].max);assert.ok(b[k].angle>=b[k-1].angle)}
  assert.ok(b[0].windows&&b[1].windows&&!b[2].windows&&!b[4].windows)
  for(let k=1;k<b.length;k++)assert.ok(b[k].ground<=b[k-1].ground)
  for(let k=1;k<b.length;k++)assert.ok(b[k].roofs<=b[k-1].roofs)
  // The sharpest tier: boxes and pitched roofs (10 triangles each) and the far ground round the camera (2 a 200 m cell).
  assert.ok((b[0].max+b[0].roofs)*10+2*Math.PI*(b[0].ground/GROUND_STEP)**2<=55000)
  assert.ok(REPICK>0&&REPICK<300)
})
// The street fog's near and far (weather.js visibility) from a clear day to a storm.
const fogs=[0,.23,.31,.57,.74,1].map(rain=>[300-245*rain,365-205*rain])
const street=(d,n,f)=>{const t=Math.max(0,Math.min(1,(d-n)/(f-n)));return t*t*(3-2*t)}
test('B1762: the haze never falls with distance, in any weather, so nothing nearer is a hole in what stands behind it',()=>{
  for(const [n,f] of fogs)for(const kind of ['boxes','points','ground']){
    assert.equal(haze(0,n,f,kind),0)
    let last=0
    for(let d=1;d<14000;d+=d<600?1:50){const h=haze(d,n,f,kind);assert.ok(h>=last-1e-12&&h<=1,[n,f,kind,d]+'');assert.ok(h-last<.1);last=h}
  }
})
test('haze: the street fog as far as the box\'s own, then slowly into the distance',()=>{
  const [n,f]=fogs[0],[from,to]=zone(n,f)
  assert.ok(near(haze(from-1,n,f),street(from-1,n,f),1e-9),'as its real house up to where it takes over')
  assert.ok(near(haze(from,n,f),HAZE.base,1e-9)&&from>n&&to<f&&to-from>15,'a cross-fade over some metres, done before the fog ends: '+[from,to])
  assert.ok(haze(f,n,f)<.3&&haze(1500,n,f)<.6)
  assert.ok(haze(9000,n,f)>.9&&haze(9000,n,f)<1,'the TV tower from the old town is faint but there')
  // The spires keep more of their colour, so the landmarks still read; the far ground is a plane a little hazier than
  // the boxes on it, all fog colour only at the edge it is drawn to (no green or dark band along the horizon).
  for(const d of [f,1500,3000]){
    const box=haze(d,n,f),land=haze(d,n,f,'ground')
    assert.ok(haze(d,n,f,'points')<box&&land>box&&land-box<.1,d+': '+land+' over '+box)
  }
  for(const level of [0,3]){const g=budget(level).ground;assert.equal(haze(g,n,f,'ground',g),1);assert.ok(haze(g*.5,n,f,'ground',g)<.9)}
  // In a storm the fog comes to 160 m and the skyline is nearly gone.
  assert.ok(thick(160)>.95&&near(thick(365),HAZE.base))
  assert.ok(haze(800,55,160)>.95)
})
test('zone: the boxes take over between their own haze and a real house nearly lost, in every weather',()=>{
  for(const v of [0,.1,.5,.93,1])assert.ok(near(street(unsmooth(v),0,1),v,1e-9))
  for(const [n,f] of fogs){
    const [from,to]=zone(n,f)
    assert.ok(from>n&&to>from&&to<f+1,[n,f,from,to]+'')
    assert.ok(near(street(from,n,f),thick(f),1e-6))
    assert.equal(share(from,[from,to]),0);assert.equal(share(to,[from,to]),1)
  }
})
test('B1838: a box takes over as a whole and by time, so none stays half drawn where the camera stands',()=>{
  const z=zone(300,365),at=z[0]+(z[1]-z[0])*TAKES,way=[0,0,-1],box=[0,20,-at],s={}
  // The share of a box's pixels, as the shader has it (skyTaken).
  const look=(eye,now)=>{const t=turn(s,viewOf(eye,way,z),eye,now);return +over(box,s.from)*(1-t)+ +over(box,s.to)*t}
  assert.ok(at>z[0]&&at<z[1])
  assert.equal(look([0,2,-3],0),0,'first look: at once');assert.equal(look([0,2,-3],5),0)
  // Driving back at 14 m/s over the place: gone from none to all within two turns, never back.
  let was=0,z0=-3,between=0,t=5
  for(;t<6.5;t+=1/60){z0+=14/60;const f=look([0,2,z0],t);assert.ok(f>=was-1e-9,t+': '+f);if(f>0&&f<1)between++;was=f}
  assert.equal(was,1);assert.ok(between>5&&between<=TURN*60+1,between+'')
  // Wherever the camera stops, after two turns each box is whole or not there.
  for(let stop=-2;stop<=2;stop+=.05){
    for(let k=0;k<4;k++)look([0,2,stop],t+=TURN*.7)
    const f=look([0,2,stop],t);assert.ok(f===0||f===1,stop+': '+f);assert.equal(f===1,over(box,viewOf([0,2,stop],way,z)))
  }
  // A jump of the camera: at once.
  look([0,2,-JUMP*2],t+=.01);assert.equal(look([0,2,-JUMP*2],t),0)
  for(const [n,f] of fogs){const [a,b]=zone(n,f),d=a+(b-a)*TAKES;if(b-a>15)assert.ok(d-squeeze(d,n,f)>3,'already before its own house')}
})
test('squeeze: before the real house and all the fog has eaten, still in order, inside the camera\'s 1100 m',()=>{
  for(const [n,f] of fogs){
    const [from,to]=zone(n,f)
    const start=from-(to-from)*SQUEEZE.lead;assert.equal(squeeze(start-5,n,f),start-5)
    let last=start
    for(let d=start+1;d<40000;d*=1.1){const s=squeeze(d,n,f);assert.ok(s>last&&s<=d);last=s}
    // The furthest box is still before a real house at the fog's end; one just taken over stands metres before its house.
    assert.ok(last<f,[n,f,last]+'')
    if(to-from>15)assert.ok(from-squeeze(from,n,f)>2&&to-squeeze(to,n,f)>8,[from,to,squeeze(to,n,f)]+'')
  }
})
test('windows: none by day, a sparse share at night',()=>{
  assert.equal(windowDensity({home:0,office:0}),0)
  const night=windowDensity({home:.6,office:.05})
  assert.ok(night>.2&&night<=.5)
  assert.ok(windowDensity({home:1,office:1})<=.5)
})
test('the shader has the same numbers',()=>{
  assert.match(glsl,/float skyHaze\(float d,float fogNear,float fogFar,float more,float ground\)/)
  assert.match(glsl,new RegExp('b='+HAZE.base.toFixed(4)))
  assert.match(glsl,new RegExp((1-HAZE.edge).toFixed(4)))
  assert.match(glsl,new RegExp(SQUEEZE.scale.toFixed(4)))
})
test('skyline.js is a feature and adds four meshes, none casting shadows',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('features.js'),/import '\.\/skyline\.js' \/\/ B1286\r?\n/)
  const src=read('skyline.js')
  assert.equal(src.match(/scene\.add\(/g).length,3,'instanced(), groundMesh() and loadTown() (B1963) each add their mesh')
  assert.equal(src.match(/instanced\(/g).length-1,2,'boxes and points')
  assert.ok(!/castShadow\s*=\s*true|receiveShadow\s*=\s*true/.test(src))
  assert.match(src,/fetch\('\/skyline\.bin'\)/)
})
test('B1963: the bay comes into the far sea\'s haze by and by, and is as hazy as it where it takes over',async()=>{
  const {bayHaze,ownHaze,seaHaze}=await import('../public/water-look-rules.js')
  const [from]=zone(300,365);assert.ok(Math.abs(bayHaze(from,300,365)-haze(from+8,300,365,'ground'))<.06)
  // Seen from 15 m over the water no step of a hundredth of the way down the picture takes on more than a twelfth of it.
  let last=0;for(let y=.3;y>15/from;y-=.003){const h=bayHaze(15/y,300,365);assert.ok(h>=last-1e-9&&h-last<seaHaze(365)/6,(15/y).toFixed(0)+' m '+(h-last).toFixed(3));last=h}
  assert.equal(bayHaze(80,300,365),0) // the waves close by keep their look
  for(const d of [30,60,90])assert.ok(ownHaze(d,90,200)<.1) // in rain the fog is gradual by itself
})
test('B1982: chosen and stood up in steps, the far town is the same as at once',()=>{
  const n=6000,q=(k,m)=>(k*7919%m)-m/2,boxes={n,x:[],z:[],w:[],d:[],h:[],a:[],ground:[],tone:[]}
  for(let k=0;k<n;k++){boxes.x.push(q(k,9973));boxes.z.push(q(k*3,9001));boxes.w.push(12+k%17);boxes.d.push(10+k%7);boxes.h.push(8+k%23);boxes.a.push(0);boxes.ground.push(0);boxes.tone.push(k%3?k%5:PITCHED|OLD)}
  const data={boxes,spires:{n:2,x:[500,-900],z:[0,40],top:[60,80]}}
  const at=job=>{let steps=1;for(;;){begin();const r=job.next();if(r.done)return {value:r.value,steps};steps++}}
  for(const level of [0,2])for(const nearest of [0,240]){
    const whole=pick(data,30,-60,level,nearest),bits=at(picking(data,30,-60,level,nearest))
    assert.deepEqual(bits.value,whole);assert.ok(bits.steps>1)
    const a=[],b=[],put=to=>(...v)=>to.push(v.join())
    const count=standing(data,whole.boxes,30,-60,level,put(a)),r=at(standingUp(data,whole.boxes,30,-60,level,put(b)))
    assert.equal(r.value,count);assert.ok(count>100);assert.deepEqual(b,a);assert.ok(r.steps>1)
  }
})
