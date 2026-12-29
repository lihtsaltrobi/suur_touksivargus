// B1459: the made-up make Põrsas, cars that only stand, and how the ones close by become real.
import test from 'node:test'
import assert from 'node:assert/strict'
import {T,vehicle,dispose} from '../public/art.js'
import {styles,standing,closeUps,show,park} from '../public/parked-cars.js'
import {swap,real,near} from '../public/parked-rules.js'
import {vehicles} from '../public/motion.js'
import {hulls} from '../public/thing-rules.js'
import {wheelSpots} from '../public/tyres.js'
import {spots} from '../public/lamp-rules.js'
import {layouts} from '../public/seats.js'
import {profiles} from '../public/sound.js'
import {rides} from '../public/whoosh-rules.js'
import {soft} from '../public/lean-rules.js'
import {cars} from '../public/parody-names.js'

const lot=n=>Array.from({length:n},(_,i)=>({x:i*3,y:1,z:-5,a:.4,type:styles[i%styles.length],color:0x102030+i}))
test('every car body is in all the tables of vehicles',()=>{
  for(const type of ['Coupe','Crossover','Sport','SUV','Estate','Car'])for(const [name,table] of Object.entries({vehicles,hulls,wheelSpots,spots,layouts,profiles,rides,soft,cars}))assert.ok(type in table,type+' in '+name)
  // Real makes and badges stay out of the game.
  for(const type of ['Coupe','Crossover'])assert.match(cars[type],/^Põrsas /)
})
test('a standing car has the outline of the one that drives, in far fewer triangles',()=>{
  for(const type of styles){
    const g=new T.Group(),[q]=standing(g,[{x:0,y:0,z:0,a:0,type,color:0xffffff}]),full=vehicle(new T.Group(),type,0xffffff),mesh=closeUps(g).meshes.get(type)
    mesh.geometry.computeBoundingBox()
    const a=mesh.geometry.boundingBox,b=new T.Box3().setFromObject(full),count=o=>{let n=0;o.traverse(m=>{if(m.isMesh)n+=m.geometry.attributes.position.count/3});return n}
    // Mirrors, roof rails and the like are left out.
    for(const k of ['x','y','z'])assert.ok(Math.abs(a.max[k]-b.max[k])<.26&&Math.abs(a.min[k]-b.min[k])<.26,type+' '+k+' '+[a.min[k],b.min[k],a.max[k],b.max[k]])
    // B1537: round corners and hub caps near by, six-sided wheels with rims and flat lamps from afar.
    assert.ok(count(mesh)<700&&count(mesh)*2.5<count(full),type+' '+count(mesh))
    // From afar, when hundreds are in sight, under half of that will do.
    assert.ok(count(q.mesh)<300,type+' '+count(q.mesh))
    dispose(g)
  }
})
test('a car park is one mesh a style, and a car that has been taken is not drawn',()=>{
  const n60=Math.max(60,styles.length),g=new T.Group(),list=standing(g,lot(n60)),m=new T.Matrix4()
  assert.equal(g.children.length,styles.length)
  assert.equal(g.children.reduce((n,o)=>n+o.count,0),n60)
  const q=list[7];q.mesh.getMatrixAt(q.i,m);assert.ok(Math.abs(m.elements[12]-21)<1e-5&&m.determinant()>.99)
  show(q,false);q.mesh.getMatrixAt(q.i,m);assert.equal(m.determinant(),0)
  show(q);q.mesh.getMatrixAt(q.i,m);assert.ok(m.determinant()>.99)
  const t={props:[]};park(t,list)
  assert.equal(new Set(t.standing.map(q=>q.id)).size,n60);assert.equal(t.props.length,n60)
  for(const q of t.standing)assert.ok(q.slab.h>2&&q.slab.h<3)
})
test('a standing car gets its wheels near the player, becomes real beside him and stays away once somebody has taken it',()=>{
  assert.equal(swap('far',near[0]+1,false),'far');assert.equal(swap('far',near[0]-1,false),'near');assert.equal(swap('near',near[0]+1,false),'near')
  assert.equal(swap('near',near[1]+1,false),'far');assert.equal(swap('near',real[0]+1,false),'near');assert.equal(swap('near',real[0]-1,false),'real')
  assert.equal(swap('real',real[0]+1,false),'real');assert.equal(swap('real',real[1]+1,false),'near')
  for(const is of ['far','near','real','taken'])for(const away of [1,500])assert.equal(swap(is,away,true),'taken')
  assert.equal(swap('taken',500,false),'far')
})
test('the close meshes hold what they can and give back the rest',()=>{
  const g=new T.Group(),close=closeUps(g,5),list=lot(styles.length*7),over=close.fill(list)
  assert.equal(over.length,styles.length*2)
  for(const mesh of close.meshes.values())assert.equal(mesh.count,5)
  assert.deepEqual(close.fill(list.slice(0,1)),[])
  assert.equal([...close.meshes.values()].filter(m=>m.visible).length,1)
})
test('B1982: filled again, only the styles whose cars are others are sent, and only what is in use',()=>{
  const g=new T.Group(),close=closeUps(g,9),list=lot(styles.length*2),of=type=>close.meshes.get(type),versions=()=>styles.map(t=>of(t).instanceMatrix.version+of(t).instanceColor.version+of(t).geometry.attributes.standFade.version)
  close.fill(list,()=>.3);const was=versions()
  close.fill(list,()=>.3);assert.deepEqual(versions(),was)
  const {type}=list[1];list[1]={...list[1],x:77}
  close.fill(list,()=>.3);assert.deepEqual(versions().map((v,i)=>v!==was[i]),styles.map(t=>t===type))
  assert.deepEqual(of(type).instanceMatrix.updateRanges.map(({start,count})=>[start,count]),[[0,32]])
  assert.equal(of(type).instanceMatrix.array[12],77)
  // One more, one fewer, none, and back.
  const now=versions();close.fill(list.filter(q=>q!==list[1]),()=>.3);assert.equal(of(type).count,1);assert.notDeepEqual(versions(),now)
  close.fill([]);assert.equal(of(type).visible,false)
  const none=versions();close.fill(list,()=>.3);assert.ok(versions().every((v,i)=>v>none[i]));assert.equal(of(type).count,2)
})
test('B1982: a parked ride is laid on the ground again only when it, or the ground, is another, and once a second',async()=>{
  const {stays,stoodAt}=await import('../public/parked-rules.js'),v={x:1,z:2,a:.3,wear:0},s=stoodAt(v,7,null,10)
  assert.ok(stays(s,{...v},7,null,10.5));assert.ok(!stays(undefined,v,7,null,10))
  for(const o of [{x:1.01},{z:3},{a:.31},{wear:3},{dirt:.2}])assert.ok(!stays(s,{...v,...o},7,null,10.5))
  assert.ok(!stays(s,v,8,null,10.5)&&!stays(s,v,7,{},10.5)&&!stays(s,v,7,null,11)&&!stays(s,v,7,null,9))
})
test('B1982: what a vehicle may hit in a step is the same out of the walls round it as out of all of them',async()=>{
  const {sweepWalls}=await import('../public/physics.js'),{nearby}=await import('../public/shoulder.js')
  let k=3;const r=()=>(k=k*16807%2147483647)/2147483647
  const walls=Array.from({length:900},(_,i)=>{const x=r()*800-400,z=r()*800-400,w=1+r()*30,d=1+r()*30;return i%3?{x,z,w,d,h:9,a:r()*3}:{line:[],minX:x-w,maxX:x+w,minZ:z-d,maxZ:z+d,h:9}});walls.kept=walls.slice()
  let found=0,left=0
  for(let i=0;i<200;i++){const p={x:r()*700-350,y:0,z:r()*700-350},far=r()*12,full=sweepWalls(p,walls,far,9,1),near=sweepWalls(p,nearby(walls,p.x,p.z,32),far,9,1)
    // The square of sweepWalls takes a big box in from further round its corners: one left out lies wholly out of the step's reach.
    const kept=new Set(near);assert.deepEqual(full.filter(b=>kept.has(b)),near);found+=near.length
    for(const b of full)if(!kept.has(b)){assert.ok(!b.line&&Math.hypot(b.x-p.x,b.z-p.z)-(b.w+b.d)/2>=32&&far+9+Math.SQRT2<23);left++}}
  assert.ok(found>200&&left<found/10,found+' '+left)
  const src=(await import('node:fs')).readFileSync(new URL('../public/rides.js',import.meta.url),'utf8');assert.match(src,/const WALLS=32\r?\n/)
  // The longest step there is: the fastest ride with a turbo's third more, in the longest picture (0.1 s), its length and width.
  const {vehicles}=await import('../public/motion.js');for(const [name,v] of Object.entries(vehicles))assert.ok((v.speed||0)*1.35*.1+v.length+v.r*Math.SQRT2<32,name)
})
