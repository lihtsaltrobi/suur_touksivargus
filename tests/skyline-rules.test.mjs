// B1286: the far skyline: what is packed, the file, which boxes stand now, the haze and the squeezed depth.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {keep,boxOf,pieces,stack,within,tone,RED_ROOF,palette,townSpires,landmarks,churchSpire,encode,decode,pick,budget,tileKey,tileOf,
  haze,squeeze,thick,HAZE,SQUEEZE,windowDensity,glsl,DATUM,regions,inRegion,LONGEST,TALLEST,REPICK,NEAREST,hole,groundIndex,COVER,coverOf,GROUND_STEP} from '../public/skyline-rules.js'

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
    const t=tone({x:k*37,z:k*11,h:60});assert.ok((t&127)<palette.length&&!(t&RED_ROOF))
    assert.ok(tone({x:k*37,z:k*11,h:10},true)&RED_ROOF)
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
test('the ground\'s hole is the 3×3 tiles city.js builds round the camera',()=>{
  assert.deepEqual(hole(10,-20),[-450,-450,450,450])
  assert.deepEqual(hole(160,0),[-150,-450,750,450])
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
test('budget: fewer, bigger boxes and no windows on the low tiers',()=>{
  const b=[0,1,2,3,4].map(budget)
  for(let k=1;k<b.length;k++){assert.ok(b[k].max<=b[k-1].max);assert.ok(b[k].angle>=b[k-1].angle)}
  assert.ok(b[0].windows&&b[1].windows&&!b[2].windows&&!b[4].windows)
  for(let k=1;k<b.length;k++)assert.ok(b[k].ground<=b[k-1].ground)
  // The sharpest tier: boxes (10 triangles each) and the far ground round the camera (2 a 200 m cell) about 50 000.
  assert.ok(b[0].max*10+2*Math.PI*(b[0].ground/GROUND_STEP)**2<=50000)
  assert.ok(REPICK>0&&REPICK<300)
})
test('haze: the street fog up to its end, out of it over the fade, then back into it with distance',()=>{
  const n=58,f=365
  assert.equal(haze(0,n,f),0)
  assert.ok(near(haze(f-.01,n,f),1,1e-3))
  // Continuous at the fog's end, then clearest just past the fade.
  assert.ok(near(haze(f,n,f),1,1e-9))
  // B1715: out of the fog slowly and not all the way, so no pale belt with bright boxes behind it.
  const clear=haze(f+HAZE.fade,n,f)
  assert.ok(clear<.55&&clear>=HAZE.base&&HAZE.base>=.35,clear)
  assert.ok(HAZE.fade>=200,'no pop over a few dozen metres')
  assert.ok(haze(f+90,n,f)>.65,'still mostly fog 90 m past the end')
  let last=clear
  for(let d=f+HAZE.fade;d<20000;d+=250){const h=haze(d,n,f);assert.ok(h>=last-1e-12);last=h}
  assert.ok(haze(9000,n,f)>.9&&haze(9000,n,f)<1,'the TV tower from the old town is faint but there')
  // The spires keep more of their colour, so the landmarks still read; the far ground is a plane a little hazier than
  // the boxes on it, all fog colour only at the edge it is drawn to (no green or dark band along the horizon).
  for(const d of [f+HAZE.fade,1500,3000]){
    const box=haze(d,n,f),land=haze(d,n,f,'ground')
    assert.ok(haze(d,n,f,'points')<box&&land>box&&land-box<.1,d+': '+land+' over '+box)
  }
  for(const level of [0,3]){const g=budget(level).ground;assert.equal(haze(g,n,f,'ground',g),1);assert.ok(haze(g*.5,n,f,'ground',g)<.9)}
  assert.equal(haze(f-1,n,f,'points'),haze(f-1,n,f),'the same street fog inside it')
  assert.ok(near(haze(f,n,f,'points'),1,1e-9)&&near(haze(f,n,f,'ground'),1,1e-9),'continuous at the fog\'s end')
  // In a storm the fog comes to 160 m and the skyline is nearly gone.
  assert.ok(thick(160)>.95&&near(thick(365),HAZE.base))
  assert.ok(haze(800,20,160)>.95)
})
test('squeeze: depth kept to the fog\'s end, then within the band, still in order, inside the camera\'s 1100 m',()=>{
  const f=365
  assert.equal(squeeze(200,f),200)
  let last=f
  for(let d=f+1;d<40000;d*=1.3){const s=squeeze(d,f);assert.ok(s>last&&s<=d&&s<f+SQUEEZE.band);last=s}
  // Two houses 50 m apart a kilometre off are still a depth step apart the depth buffer tells (≈0.2 m at 400 m).
  assert.ok(squeeze(1050,f)-squeeze(1000,f)>.5)
  assert.ok(f+SQUEEZE.band<1100)
})
test('windows: none by day, a sparse share at night',()=>{
  assert.equal(windowDensity({home:0,office:0}),0)
  const night=windowDensity({home:.6,office:.05})
  assert.ok(night>.2&&night<=.5)
  assert.ok(windowDensity({home:1,office:1})<=.5)
})
test('the shader has the same numbers',()=>{
  assert.match(glsl,/float skyHaze\(float d,float fogNear,float fogFar,float base,float ground\)/)
  assert.match(glsl,new RegExp(HAZE.fade.toFixed(4)))
  assert.match(glsl,new RegExp((1-HAZE.edge).toFixed(4)))
  assert.match(glsl,new RegExp(SQUEEZE.scale.toFixed(4)))
})
test('skyline.js is a feature and adds three meshes, none casting shadows',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('features.js'),/import '\.\/skyline\.js' \/\/ B1286\r?\n/)
  const src=read('skyline.js')
  assert.equal(src.match(/scene\.add\(/g).length,2,'instanced() and groundMesh() each add their mesh')
  assert.equal(src.match(/instanced\(/g).length-1,2,'boxes and points')
  assert.ok(!/castShadow\s*=\s*true|receiveShadow\s*=\s*true/.test(src))
  assert.match(src,/fetch\('\/skyline\.bin'\)/)
})
