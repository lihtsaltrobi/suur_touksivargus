// B1602: the Toompea park dressing, checked against the game's own tiles and OpenStreetMap round Toompea
// (tests/fixtures/toompark.json: houses, paths and streets, the pond, the parks, the carriageways of Toompuiestee).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {finish} from '../public/build-steps.js'
import {onToompea} from '../public/oldtown-rules.js'
import {wall,thick,paths,pathWidth,furniture,size,head,trees,owns,square,touches,normals,lengths,lerp,clip,section,strip,cut,keeps}
  from '../public/toompark-rules.js'

const data=JSON.parse(readFileSync(new URL('./fixtures/toompark.json',import.meta.url)))
const W=wall.map(([x,z])=>[x,z])
function segment(x,z,[ax,az],[bx,bz]){
  const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)):0
  return Math.hypot(x-ax-t*dx,z-az-t*dz)
}
const toLine=(l,x,z)=>{let m=Infinity;for(let i=1;i<l.length;i++)m=Math.min(m,segment(x,z,l[i-1],l[i]));return m}
function within(l,x,z){
  let hit=false
  for(let i=0,j=l.length-1;i<l.length;j=i++){const [a,c]=l[i],[e,f]=l[j];if((c>z)!==(f>z)&&x<(e-a)*(z-c)/(f-c)+a)hit=!hit}
  return hit
}
// Metres outside a footprint (negative inside).
const toHouse=(l,x,z)=>within(l,x,z)?-toLine(l,x,z):toLine(l,x,z)
const inPark=(x,z)=>data.parks.some(p=>within(p,x,z))
// Points along a line every `step` metres.
function along(line,step=.5){
  const out=[]
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/step))
    for(let k=0;k<n;k++)out.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n])
  }
  out.push(line.at(-1))
  return out
}

test('B1602 the wall runs along the western edge of Toompea, a little down the slope from the town wall',()=>{
  const len=lengths(W).at(-1)
  assert.ok(len>220&&len<260,'about 240 m from the Patkuli platform to the castle: '+len.toFixed(0))
  const n=normals(W)
  W.forEach(([x,z],i)=>{
    assert.ok(onToompea(x,z),'on Toompea: '+x+','+z)
    // Within 3 m of the mapped town wall, on its outer side (away from the plateau, towards Toompuiestee).
    const d=Math.min(...data.cityWall.map(l=>toLine(l,x,z)))
    assert.ok(d>.8&&d<3,'next to the town wall: '+d.toFixed(2)+' at '+x+','+z)
    assert.ok(n[i][0]<0,'faces west, down the slope')
    assert.ok(Math.min(...data.cityWall.map(l=>toLine(l,x-n[i][0]*d,z-n[i][1]*d)))<d,'the town wall is behind it')
  })
  for(const [,,top] of wall)assert.ok(top>27&&top<36,'top in metres over the Toompuiestee datum: '+top)
})

test('B1602 the wall stays out of every house, the old wall pieces and the footway along its foot',()=>{
  const n=normals(W)
  for(let i=1;i<W.length;i++){
    for(const k of [0,.25,.5,.75]){
      const [x,z]=lerp(j=>W[j],i-1+k),[nx,nz]=lerp(j=>n[j],i-1+k)
      for(const s of [-.5,0,.5]){
        const px=x+nx*thick*s,pz=z+nz*thick*s
        for(const h of data.houses)assert.ok(toHouse(h,px,pz)>.05,'clear of a house at '+px.toFixed(1)+','+pz.toFixed(1))
      }
    }
  }
})

test('B1602 the gravel paths are the slope paths of the parks, clear of houses and water',()=>{
  for(const line of paths){
    for(const [x,z] of along(line))assert.ok(inPark(x,z),'in Toompark or the park below the castle: '+x.toFixed(1)+','+z.toFixed(1))
    for(const q of strip(line))for(const [x,z] of q){
      for(const h of data.houses)assert.ok(toHouse(h,x,z)>.5)
      for(const p of data.ponds)assert.ok(!within(p,x,z))
    }
  }
  const quads=strip(paths[1])
  for(const q of quads){
    const w=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])
    assert.ok(Math.abs(w-pathWidth/2)<.05&&q.map(p=>p[2]).sort().join()==='0,0,1,1'||q.map(p=>p[2]).sort().join()==='-1,-1,0,0')
  }
  assert.ok(toLine(paths[0],...W[30])>15,'the paths keep off the wall')
})

test('B1602 the furniture stands on the park side of Toompuiestee, off the carriageway, the paths and the houses',()=>{
  const counts={}
  for(const q of furniture){
    counts[q.kind]=(counts[q.kind]||0)+1
    const r=size[q.kind],east=toLine(data.east,q.x,q.z),west=toLine(data.west,q.x,q.z)
    assert.ok(east>=5.5+r&&east<14,q.kind+' beyond the pavement of the east carriageway: '+east.toFixed(1))
    assert.ok(west>east+5,'the park side, away from the other carriageway')
    const out=[q.x-nearest(q.x,q.z)[0],q.z-nearest(q.x,q.z)[1]],l=Math.hypot(...out)
    assert.ok([0,3,6].some(k=>inPark(q.x+out[0]/l*k,q.z+out[1]/l*k)),'in or just before the park')
    for(const [w,l] of data.ways)assert.ok(toLine(l,q.x,q.z)>=w/2+r,'off a path or side street')
    for(const h of data.houses)assert.ok(toHouse(h,q.x,q.z)>1)
    for(const p of data.ponds)assert.ok(toHouse(p,q.x,q.z)>1)
    for(const [x,z] of data.treesThere)assert.ok(Math.hypot(x-q.x,z-q.z)>1,'not in a tree')
    for(const o of furniture)if(o!==q)assert.ok(Math.hypot(o.x-q.x,o.z-q.z)>1.5)
    // Benches turn their seat (local -x) to the street, lamps their arm (local +z).
    const to=[-out[0]/l,-out[1]/l]
    if(q.kind==='bench')assert.ok(-Math.cos(q.a)*to[0]+Math.sin(q.a)*to[1]>.8,'bench faces the street')
    if(q.kind==='lamp'){
      assert.ok(Math.sin(q.a)*to[0]+Math.cos(q.a)*to[1]>.8,'lamp arm over the pavement')
      const [hx,hy,hz]=head(q,10);assert.ok(Math.abs(hy-15.13)<1e-9&&toLine(data.east,hx,hz)<east)
    }
  }
  assert.ok(counts.lamp>=12&&counts.bench>=10&&counts.bin>=10&&counts.planter>=2,JSON.stringify(counts))
  const lamps=furniture.filter(q=>q.kind==='lamp')
  for(const a of lamps)for(const b of lamps)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>20,'lamps some 30 m apart')
  for(const q of furniture)assert.ok(keeps().some(([x,z,r])=>x===q.x&&z===q.z&&r>=1.2),'its ground is kept')
})
function nearest(x,z){
  let best=null,d=Infinity
  for(let i=1;i<data.east.length;i++){
    const [ax,az]=data.east[i-1],[bx,bz]=data.east[i],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l))
    const p=[ax+t*dx,az+t*dz],e=Math.hypot(x-p[0],z-p[1])
    if(e<d){d=e;best=p}
  }
  return best
}

test('B1602 the trees grow on the slope in the parks, the firs where the tiles plant spruces',()=>{
  // grove.js: a tree without a chosen kind is a spruce for seeds 1 and 2, a birch for 3 and 6, else a broadleaf.
  const seed=(x,z)=>Math.abs(Math.round(x)*31+Math.round(z)*17)%11
  for(const [x,z,fir] of trees){
    assert.ok(inPark(x,z))
    const s=seed(x,z)
    assert.ok(fir?s===1||s===2:![1,2,3,6].includes(s),'kind at '+x+','+z)
    assert.ok(toLine(W,x,z)>5.5)
    for(const p of paths)assert.ok(toLine(p,x,z)>3.4)
    for(const [w,l] of data.ways)assert.ok(toLine(l,x,z)>w/2+2)
    for(const h of data.houses)assert.ok(toHouse(h,x,z)>2.5)
    for(const [u,v] of data.treesThere)assert.ok(Math.hypot(u-x,v-z)>3.5,'apart from the trees there')
  }
  assert.ok(trees.filter(t=>t[2]).length>=6&&trees.length>=25)
})

test('B1602 each tile builds its own piece; the pieces meet at the seams; no other tile is touched',()=>{
  const tiles=[]
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)if(touches(square({x:i*300,z:j*300})))tiles.push(i+','+j)
  assert.deepEqual(tiles.sort(),['0,0','0,1','1,0','1,1'])
  for(const q of furniture)assert.ok(tiles.includes(Math.round(q.x/300)+','+Math.round(q.z/300)))
  // The wall crosses the seam z = 150 once: tile (1,0) ends where tile (1,1) begins, on the seam.
  const a=clip(W,square({x:300,z:0})),b=clip(W,square({x:300,z:300}))
  assert.equal(a.length,1);assert.equal(b.length,1)
  assert.equal(a[0][0],0);assert.equal(b[0].at(-1),W.length-1)
  assert.ok(Math.abs(a[0].at(-1)-b[0][0])<1e-9)
  assert.ok(Math.abs(lerp(i=>W[i][1],b[0][0])-150)<1e-9)
  assert.deepEqual(clip(W,square({x:0,z:0})),[])
  assert.ok(owns({x:300,z:0},200,149.9)&&!owns({x:300,z:0},200,150.1))
  // A path quad cut by a tile keeps its corners on the box and its share of the area.
  const area=p=>Math.abs(p.reduce((s,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return s+x*v-u*z},0))/2
  let whole=0,parts=0
  for(const q of strip(paths[0])){
    whole+=area(q)
    for(const t of [{x:0,z:0},{x:300,z:0},{x:0,z:300},{x:300,z:300}]){
      const c=cut(q,square(t));if(c.length)parts+=area(c)
      for(const [x,z] of c)assert.ok(x>=t.x-150-1e-9&&x<=t.x+150+1e-9&&z>=t.z-150-1e-9&&z<=t.z+150+1e-9)
    }
  }
  assert.ok(Math.abs(whole-parts)<1e-6,'nothing lost or doubled at the seams')
})

test('B1602 the wall never sinks: its top keeps over the ground on both sides',()=>{
  const p={x:0,z:0,top:30},n=[1,0]
  const flat=section(p,n,()=>29)
  assert.equal(flat.top,30);assert.equal(flat.lowIn,29-.6);assert.deepEqual(flat.outer,[thick/2,0])
  assert.equal(section(p,n,()=>40).top,40.5,'ground higher than planned: still half a metre of wall')
  assert.equal(section(p,n,(x)=>x>0?20:31).top,31.5)
})

test('B1602 a tile builds its pieces: the wall on the ground with a solid, the paths, lit lamps, benches and trees',async()=>{
  const {T}=await import('../public/art.js')
  const {floors}=await import('../public/clearings.js')
  await import('../public/toompark.js')
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/toompark\.js'/)
  // A slope: the plateau at 31 m in the east, falling 0.6 m a metre to 0 m in the west.
  const ground=(x,z)=>Math.max(0,Math.min(31,31-.6*(200+.6*z-x)))
  const tile=(i,j)=>({x:i*300,z:j*300,g:new T.Group(),height:ground,keep:[],solids:[],props:[],things:[],lamps:[],benches:[],details:[['tree',1,2]]})
  const all=[tile(0,0),tile(1,0),tile(0,1),tile(1,1)],far=tile(5,5)
  const build=t=>{for(const f of floors){const job=f(t);if(job?.next)finish(job)}} // as city.js
  for(const t of [...all,far])build(t)
  assert.equal(far.g.children.length,0);assert.equal(far.keep.length,0);assert.equal(far.toompark,undefined)
  const sum=k=>all.reduce((s,t)=>s+t.toompark[k],0)
  assert.ok(Math.abs(sum('wall')-lengths(W).at(-1))<.01,'the whole wall, once')
  assert.ok(Math.abs(sum('path')-paths.reduce((s,l)=>s+lengths(l).at(-1),0)*pathWidth)<40,'the paths, once')
  assert.equal(sum('furniture'),furniture.length);assert.equal(sum('trees'),trees.length)
  const walls=all.flatMap(t=>t.g.children.filter(o=>o.name==='Toompea müür'))
  assert.equal(walls.length,2)
  for(const m of walls){
    const p=m.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      assert.ok(Number.isFinite(y)&&y>=ground(x,z)-.6-.75,'into the ground no deeper than the footing')
    }
  }
  // Something solid along the wall's whole length, as high as its top.
  for(const [x,z,top] of wall)assert.ok(all.some(t=>t.solids.some(b=>b.h>=top-1&&Math.hypot(b.x-x,b.z-z)<2.5)))
  const lamps=all.flatMap(t=>t.lamps)
  assert.equal(lamps.length,furniture.filter(q=>q.kind==='lamp').length)
  for(const [x,y,z] of lamps)assert.ok(Math.abs(y-ground(x,z)-5.13)<.7)
  assert.equal(all.flatMap(t=>t.benches).length,furniture.filter(q=>q.kind==='bench').length)
  // The trees join the tile's own; building again does not plant them twice.
  const t=all[1],n=t.details.length;build(t);assert.equal(t.details.length,n)
  assert.ok(t.details.some(d=>d[0]==='tree'&&d[1]===1),'the tile keeps its own trees')
})
