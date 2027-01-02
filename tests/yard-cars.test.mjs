// B2434: the cars in the yards of one-family houses, over real squares of towns and villages.
import test from 'node:test'
import assert from 'node:assert/strict'
process.env.OFFLINE='1'
const {data}=await import('../server/geo.mjs')
const {houses}=await import('../public/housing.js')
const {layYards,HOMES}=await import('../public/country-yard-job.js')
const {carsOf,family,oneFamily,rustic,rusticOf,FIRST}=await import('../public/yard-cars-rules.js')
const {colorsOf}=await import('../public/car-parks-rules.js')
const {styles}=await import('../public/parked-cars.js')
const {hulls}=await import('../public/thing-rules.js')
const {within}=await import('../public/roadway.js')
const {share}=await import('../public/parked-hours-rules.js')
const {finish}=await import('../public/build-steps.js')

const places={Nõmme:[[-12,20],[-10,21],[-11,23]],Tartu:[[390,382]],Kärdla:[[-379,162],[-381,161]],Rakvere:[[308,27]],Haapsalu:[[-227,188]],Otepää:[[351,503]],Viljandi:[[168,398]],Keila:[[-62,49],[-60,50]],Kuressaare:[[-429,435]]}
const bounds=line=>{const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);return {minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}}
async function tileOf(i,j){
  const q=await data('tile',i,j),t={...q,x:i*300,z:j*300,lots:[],ponds:[],props:[],grid:Array.from({length:289},()=>16),lie:null,stops:q.stops||[],rails:q.rails||[],trams:q.trams||[],addresses:[],areas:q.areas||[]}
  const kind=houses({...t,sources:{}})
  t.solids=(q.blocks||[]).map(b=>({line:b.line,h:16+b.h,kind:kind(b,['','','','',''])?.type||'',...bounds(b.line)}))
  // As the game has them (hangHouses): a solid's h is its top, the block knows the foot.
  for(const b of t.blocks||[])b.ground=16
  if(!q.settled)oneFamily(t)
  t.yard={season:'summer',settled:q.settled||null,mask:null,yards:null,keep:[],doors:[],rides:[],boxes:[],beyond:[]}
  return t
}
// A car's outline, a point each half metre.
const outline=q=>{
  const [w,l]=hulls[q.type].size,out=[],s=Math.sin(q.a),c=Math.cos(q.a)
  for(let u=-w/2;u<=w/2+.01;u+=w/4)for(let v=-l/2;v<=l/2+.01;v+=l/10)out.push([q.x+c*u+s*v,q.z-s*u+c*v])
  return out
}
const gap=(line,x,z)=>{let d=1e9;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],u=line[i][0]-a,v=line[i][1]-b,s=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));d=Math.min(d,Math.hypot(a+u*s-x,b+v*s-z))}return d}
const all=[]
for(const [name,list] of Object.entries(places))for(const [i,j] of list){const t=await tileOf(i,j),y=finish(layYards(t));all.push({name,t,y,cars:y?carsOf(y.cars,t,HOMES,colorsOf):[]})}

test('homes in every town have cars in their yards, not all of them',()=>{
  for(const name in places){const mine=all.filter(q=>q.name===name),n=mine.reduce((s,q)=>s+q.cars.length,0),d=mine.reduce((s,q)=>s+(q.y?.count.drives||0),0);assert.ok(n>=2,name+' '+n+' cars, '+d+' drives')}
  const n=all.reduce((s,q)=>s+q.cars.length,0),d=all.reduce((s,q)=>s+q.y.count.drives,0);assert.ok(n/d>FIRST-.12&&n/d<1.25,n+' cars on '+d+' drives')
})
test('no car stands in a wall, on a street, in a tree, a fence or another car',()=>{
  let seen=0
  for(const {name,t,y,cars} of all)for(const q of cars){
    seen++;const pts=outline(q),at=name+' '+q.type+' '+q.x.toFixed(1)+','+q.z.toFixed(1)
    for(const b of t.solids)if(q.x>b.minX-4&&q.x<b.maxX+4&&q.z>b.minZ-4&&q.z<b.maxZ+4)for(const [x,z] of pts)assert.ok(!within(b.line,x,z),at+' in a house')
    for(const w of t.ways)if(w.line?.length>1&&!w.bridge&&!w.tunnel&&w.width>=2.2)for(const [x,z] of pts)assert.ok(gap(w.line,x,z)>w.width/2,at+' on '+(w.name||'a way'))
    for(const [u,v] of y.trees)for(const [x,z] of pts)assert.ok(Math.hypot(u-x,v-z)>.45,at+' in a tree')
    for(const b of y.props)for(const [x,z] of pts)assert.ok(Math.abs((x-b.x)*b.c-(z-b.z)*b.s)>b.w/2||Math.abs((x-b.x)*b.s+(z-b.z)*b.c)>b.d/2,at+' in a fence or a garage')
    for(const o of cars)if(o!==q&&Math.hypot(o.x-q.x,o.z-q.z)<8)for(const [x,z] of outline(o)){const s=Math.sin(q.a),c=Math.cos(q.a),[w,l]=hulls[q.type].size;assert.ok(Math.abs((x-q.x)*c-(z-q.z)*s)>w/2||Math.abs((x-q.x)*s+(z-q.z)*c)>l/2,at+' in another car')}
  }
  assert.ok(seen>150,'cars '+seen)
})
test('the same cars for everybody; one countryside kind to a tile, every kind can stand',()=>{
  for(const {t,y,cars} of all)assert.deepEqual(carsOf(y.cars,t,HOMES,colorsOf),cars)
  for(const type of rustic){assert.ok(styles.includes(type),type);assert.ok(colorsOf(type).length)}
  assert.ok(new Set(Array.from({length:60},(_,i)=>rusticOf(i*300,-i*600))).size>6)
  for(const {cars} of all)for(const q of cars)assert.ok(styles.includes(q.type)&&Number.isFinite(q.color)&&q.use==='yard'&&q.rank>=0&&q.rank<1)
})
test('most are at home at night, half by day; a big house or one with a shop is no home',()=>{
  assert.ok(share('yard',2)>.9&&share('yard',12)<.5&&share('yard',19)>.8);assert.equal(share('yard',0),share('yard',24))
  assert.ok(family({kind:'eramu',high:7,area:120,use:'detached'}));assert.ok(!family({kind:'eramu',high:7,area:120,use:'retail'})&&!family({kind:'eramu',high:7,area:600,use:''})&&!family({kind:'khrushchovka',high:9,area:200,use:''}))
})

test('B2434: a map knows most homes only as "yes"; a shed, a garage and a block of flats are none',()=>{
  const line=[[0,0],[10,0],[10,10],[0,10],[0,0]],of=(use,top=22)=>{const b={line,h:top,kind:'woodhouse'};oneFamily({solids:[b],blocks:[{line,ground:16}],addresses:[[5,5,'','',use]]});return b.one}
  for(const use of ['yes','detached','house',''])assert.equal(of(use),true,use)
  for(const use of ['apartments','garage','shed','service'])assert.equal(of(use),false,use)
  assert.equal(of('yes',30),false,'14 m high')
})
